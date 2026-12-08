// Monthly FAR snapshot. Public CSV form matches Seoul Open Data's sheet download.
const CSV_URL='https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do';
const CSV_REF='https://data.seoul.go.kr/dataList/OA-22424/S/1/datasetView.do';
const API_REF='https://www.data.go.kr/data/15134735/openapi.do';
const num=(x)=>Number(String(x??'').replaceAll(',',''))||0;
const rate=(x)=>num(x)>50&&num(x)<=2000;
const eq=(a,b)=>Math.abs(a-b)<0.05;
const clean=(s)=>String(s??'').trim();
const sum=(rows,k)=>rows.reduce((a,x)=>a+num(x[k]),0);
const area=(rows)=>[...new Set(rows.map(r=>num(r.platArea)).filter(v=>v>0))];
const residential=(x)=>/아파트/.test(x.etcPurps||'')||(/^(공동주택|아파트)$/.test(x.mainPurpsCdNm||'')&&/^\d+동$/.test(clean(x.dongNm))&&num(x.hhldCnt)>0);
const verifiedLand={'112301100000450000':{area:17593.5,homes:490,blocks:7,mandatory:'102동',note:'기존 조사 이문동 45번지 토지면적을 분모로 사용(건축법상 대지 범위 미확정)'}};
export function parseSeoulTitle(text,gu){
  const split=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
  const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/), h=split(lines.shift());
  const cols=['시군구코드명','법정동코드명','대지구분코드명','주지번','부지번','건축물대장일련번호','동명','대지면적','연면적','용적률산정연면적','용적률','주용도코드명','기타용도내용','세대수','사용승인일자'];
  const at=cols.map(k=>h.indexOf(k)); if(at.some(i=>i<0)) throw Error('CSV 헤더 불일치');
  const idx=new Map(), district='서울특별시 '+gu; let found=0;
  for(const line of lines){
    if(!line.includes(district))continue;
    const cells=split(line); if(cells.length!==h.length)continue;
    const [g,d,kind,b,j,pk,dong,land,total,farArea,far,use,etc,hh,year]=at.map(i=>clean(cells[i]));
    if(g!==district||kind!=='대지'||!pk||!b)continue; found++;
    const k=d+'|'+num(b)+'|'+num(j);
    if(!idx.has(k))idx.set(k,[]);
    idx.get(k).push({mgmBldrgstPk:pk,dongNm:dong,platArea:land,totArea:total,vlRatEstmTotArea:farArea,vlRat:far,mainPurpsCdNm:use,etcPurps:etc,hhldCnt:hh,useAprDay:year});
  }
  if(!found)throw Error('CSV 자치구 검증 실패'); return idx;
}
export async function fetchSeoulTitle(gu,get=fetch){
  const body=new URLSearchParams({srvType:'S',infId:'OA-22424',serviceKind:'1',pageNo:'1',gridTotalCnt:'',ssUserId:'SAMPLE_VIEW',strWhere:'',strOrderby:'',filterCol:'SGG_CD_NM',txtFilter:'서울특별시 '+gu});
  const r=await get(CSV_URL,{method:'POST',body,signal:AbortSignal.timeout(90000)}); if(!r.ok)throw Error('서울 표제부 CSV HTTP '+r.status);
  return parseSeoulTitle(new TextDecoder('euc-kr').decode(await r.arrayBuffer()),gu);
}
function validRows(rows){
  return Array.isArray(rows)&&rows.length>0&&rows.every(r=>clean(r.mgmBldrgstPk))&&new Set(rows.map(r=>clean(r.mgmBldrgstPk))).size===rows.length;
}
function resolveTitle(g,recap,rows,source,today,homes){
  if(!validRows(rows))return null;
  const byYear=rows.filter(residential), yr=String(g.year||'');
  if(yr&&byYear.some(x=>clean(x.useAprDay)&&!clean(x.useAprDay).startsWith(yr)))return null;
  const l=area(rows), recapLand=num(recap?.platArea), recapArea=num(recap?.vlRatEstmTotArea), titleArea=sum(rows,'vlRatEstmTotArea');
  const totalKnown=recapArea>0&&eq(recapArea,titleArea)&&(!num(recap.mainBldCnt)||rows.length>=num(recap.mainBldCnt));
  const householdMatch=homes>0&&(sum(rows,'hhldCnt')===homes||sum(byYear,'hhldCnt')===homes);
  const single=rows.length===1&&num(recap?.mainBldCnt)===1&&eq(num(recap?.totArea),num(rows[0].totArea))&&num(recap?.totArea)>0;
  const url=source==='csv'?CSV_REF:API_REF, src=source==='csv'?'서울시 건축물대장 CSV':'건축HUB 동별 표제부';
  const v=rows[0].vlRat;
  if(single&&rate(v)&&totalKnown&&l.length===1&&eq(titleArea/l[0]*100,num(v)))return {v:num(v),ref:{src,url,at:today}};
  const allAreas=rows.every(x=>num(x.vlRatEstmTotArea)>0);
  if(totalKnown&&householdMatch&&allAreas&&l.length<=1&&(!recapLand||!l.length||eq(recapLand,l[0]))){
    const land=recapLand||l[0]; if(land)return estimated(titleArea,land,{src,url,at:today});
  }
  const k=verifiedLand[g.jk];
  if(source==='csv'&&k&&allAreas&&l.length===0&&byYear.length===k.blocks&&sum(byYear,'hhldCnt')===k.homes&&byYear.some(r=>clean(r.dongNm)===k.mandatory)){
    return estimated(titleArea,k.area,{src,url,at:today,note:k.note});
  }
  return null;
}
function estimated(n,d,ref){const v=+(n/d*100).toFixed(2);return rate(v)?{v,ref:{...ref,estimated:true,numerator:n,denominator:d}}:null;}
export async function resolveFar({g,homes,lookup,csv,today}){
  const rec=await lookup(g,'getBrRecapTitleInfo');
  const r=Array.isArray(rec)&&rec.length===1?rec[0]:null;
  if(r&&rate(r.vlRat))return {v:num(r.vlRat),ref:{src:'건축물대장'}};
  if(r&&num(r.platArea)>0&&num(r.vlRatEstmTotArea)>0){
    const val=estimated(num(r.vlRatEstmTotArea),num(r.platArea),{src:'건축HUB 총괄표제부',url:API_REF,at:today}); if(val)return val;
  }
  const expected=homes||num(r?.hhldCnt);
  const api=resolveTitle(g,r,await lookup(g,'getBrTitleInfo'),'api',today,expected);
  if(api)return api;
  return resolveTitle(g,r,await csv(g),'csv',today,expected);
}
export function monthlyNeeded(state,today,offline){return !offline&&state?.month!==today.slice(0,7);}
export function retainFar(next,old,baseline){
  if(!next)return old||baseline||null;
  // A calculated fallback must never replace a previously verified official value.
  if(next.ref?.estimated&&old&&!old.ref?.estimated&&/건축물대장|건축HUB/.test(old.ref?.src||''))return old;
  return next;
}
export function legacyFar(value,ref){return rate(value)?{v:num(value),ref:{...ref,...(/직접계산|추정/.test(ref?.src||'')?{estimated:true}:{})}}:null;}
