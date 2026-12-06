// 서울 시장 실거래 자체 집계. 후보 및 개인 필터와 독립. 가격 단위: 만원.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { monthList, ymAdd } from './trend.mjs';

export const BANDS = { all:'전체 전용면적', '59':'59㎡급 (55㎡ 이상, 63㎡ 미만)', '84':'84㎡급 (80㎡ 이상, 90㎡ 이하)' };
const DAY = 86400000, DATE = /^\d{4}-\d{2}-\d{2}$/;
const day = s => Date.parse(s + 'T00:00:00Z');
const iso = t => new Date(t).toISOString().slice(0, 10);
const move = (s,n) => iso(day(s)+n*DAY);
const ym = s => s.slice(0,7).replace('-', '');
const monthLabel = m => m.slice(0,4)+'-'+m.slice(4);
const first = m => monthLabel(m)+'-01';
const last = m => move(first(ymAdd(m,1)),-1);
const yms = (a,b) => monthList(ym(a),ym(b));
const band = a => a >= 55 && a < 63 ? '59' : a >= 80 && a <= 90 ? '84' : null;
const round = (v,p=0) => { const z = 10**p; return Math.round(v*z)/z || 0; };
const med = v => { if (!v.length) return null; const a=v.slice().sort((x,y)=>x-y),i=a.length>>1; return (a[i]+a[a.length%2?i:i-1])/2; };
const decode = s => String(s ?? '').trim().replace(/&(?:amp|lt|gt|quot|apos|#39);/g,k=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"}[k]));

export function marketPlan(asOf) {
  if (!DATE.test(asOf)||!Number.isFinite(day(asOf))||iso(day(asOf))!==asOf) throw new Error('잘못된 KST 집계일');
  // 30일 신고 기한 + 공개 시차 1일. 이후에도 지연 신고·해제 정정 가능.
  const mature=move(asOf,-31), range=(from,to)=>({from,to,provisional:to>mature});
  const calendar=m=>range(first(m),last(m));
  const prevMonth=ymAdd(ym(asOf),-1), dow=new Date(day(asOf)).getUTCDay();
  const monday=move(asOf,-((dow+6)%7));
  const periods={
    week:{current:range(move(monday,-7),move(monday,-1)),previous:range(move(monday,-14),move(monday,-8))},
    month:{current:calendar(prevMonth),previous:calendar(ymAdd(prevMonth,-1))},
    year:{current:calendar(prevMonth),previous:calendar(ymAdd(prevMonth,-12))},
  };
  const matureYm=ym(mature), rankEnd=last(matureYm)<=mature ? matureYm : ymAdd(matureYm,-1);
  const ranking={from:first(ymAdd(rankEnd,-5)),to:last(rankEnd),minTrades:3,metric:'median'};
  const monthKeys=monthList(ymAdd(prevMonth,-11),prevMonth);
  const required=[...new Set([...monthKeys,...yms(ranking.from,ranking.to),...Object.values(periods).flatMap(r=>[...yms(r.current.from,r.current.to),...yms(r.previous.from,r.previous.to)])])].sort();
  return {periods,ranking,monthKeys,required,months:monthKeys.map(m=>({month:monthLabel(m),provisional:calendar(m).provisional}))};
}

// [단지 ID, 공식 단지명, 법정동, 전용㎡, 가격, 계약일]. 공개 필드가 모두 같은 행만 중복 제거.
export function normalizeMarketTrades(code,m,trades) {
  if (!Array.isArray(trades)) throw new Error('실거래 자료 형식 오류');
  const rows=[], seen=new Set();
  for (const t of trades) {
    const date=String(t.ymd||''),amt=Number(t.amt),area=Number(t.area);
    if (/^(O|Y|○|해제|취소)$/i.test(String(t.cdeal||'').trim())||/^\d{4}[-/.]?\d{2}[-/.]?\d{2}$/.test(String(t.cancelDate||'').trim())||!Number.isFinite(amt)||amt<=0) continue;
    if (!DATE.test(date)||!Number.isFinite(day(date))||iso(day(date))!==date||ym(date)!==m||String(t.sggCd||code)!==code) continue;
    const name=decode(t.aptNm),neighborhood=decode(t.umdNm);
    const land=String(t.jibun||'').trim()||(String(t.bonbun||'').trim()?String(t.bonbun).trim()+'-'+String(t.bubun||'0').trim():'');
    const site=String(t.aptSeq||'').trim()||(name&&neighborhood&&land?[neighborhood,land,name].join('|'):null);
    const id=site?code+':'+site:null;
    const fingerprint=JSON.stringify([id,neighborhood,land,name,date,amt,area,t.floor??'',String(t.aptDong||'').trim(),String(t.dealingGbn||'').trim()]);
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint);
    rows.push([id,name,neighborhood,Number.isFinite(area)&&area>0?area:null,amt,date]);
  }
  return rows;
}

const blank=()=>({n:0,sum:0});
const inc=(o,v)=>{o.n++;o.sum+=v;};
const pct=(a,b)=>a==null||b==null||b===0?null:round((a/b-1)*100,4);
const snapshot=(v,complete)=>({n:complete?v.n:null,avg:complete&&v.n?round(v.sum/v.n,2):null});
const inRange=(d,r)=>r.from<=d&&d<=r.to;
function metricsFor(codes,byGM,periods) {
  function collect(range) {
    let complete=true;
    const vals={all:blank(),'59':blank(),'84':blank()};
    for (const code of codes) for (const m of yms(range.from,range.to)) {
      const rows=byGM.get(code+'_'+m);
      if (!rows) {complete=false;continue;}
      for (const r of rows) if (inRange(r[5],range)) {inc(vals.all,r[4]);const b=band(r[3]);if(b) inc(vals[b],r[4]);}
    }
    return {complete,vals};
  }
  return Object.fromEntries(Object.entries(periods).map(([k,{current,previous}])=>{
    const c=collect(current),p=collect(previous);
    return [k,Object.fromEntries(Object.keys(BANDS).map(b=>{
      const cu=c.vals[b],pv=p.vals[b],u=snapshot(cu,c.complete),v=snapshot(pv,p.complete);
      return [b,{current:u,previous:v,countPct:pct(u.n,v.n),pricePct:pct(u.avg==null?null:cu.sum/cu.n,v.avg==null?null:pv.sum/pv.n)}];
    }))];
  }));
}
function rankingsFor(code,byGM,plan) {
  const {ranking,monthKeys}=plan, rankMonths=yms(ranking.from,ranking.to);
  if (rankMonths.some(m=>!byGM.has(code+'_'+m))) return {'59':null,'84':null};
  const groups={'59':new Map(),'84':new Map()};
  for (const m of rankMonths) for (const [id,name,neighborhood,area,amt] of byGM.get(code+'_'+m)) {
    const b=band(area); if(!id||!name||!b) continue;
    if(!groups[b].has(id)) groups[b].set(id,{id,name,neighborhood,prices:[]});
    const g=groups[b].get(id);g.name=name;g.neighborhood=neighborhood;g.prices.push(amt);
  }
  return Object.fromEntries(Object.entries(groups).map(([b,g])=>{
    const top=[...g.values()].filter(r=>r.prices.length>=ranking.minTrades)
      .map(({prices,...r})=>({...r,count:prices.length,median:med(prices)})).sort((a,z)=>z.median-a.median||z.count-a.count||a.name.localeCompare(z.name,'ko')||a.id.localeCompare(z.id)).slice(0,10);
    const series=monthKeys.map(m=>{
      if(!byGM.has(code+'_'+m)) return null;
      const ids=new Map(top.map(r=>[r.id,[]]));
      for(const [id,,,area,amt] of byGM.get(code+'_'+m)) if(band(area)===b&&ids.has(id)) ids.get(id).push(amt);
      return ids;
    });
    return [b,top.map(r=>({...r,series:series.map(s=>s?{n:s.get(r.id).length,median:med(s.get(r.id))}:{n:null,median:null})}))];
  }));
}

export function buildMarketStats({gu,asOf,byGM,mode='live'}) {
  const codes=Object.keys(gu),plan=marketPlan(asOf);
  if(codes.some(c=>!/^11[0-9]{3}$/.test(c))) throw new Error('서울 자치구 코드 오류');
  const missing=codes.flatMap(code=>plan.required.filter(m=>!byGM.has(code+'_'+m)).map(m=>code+'_'+m));
  return {version:1,asOf,mode,source:'국토교통부 아파트 매매 실거래 상세 API (계약일 기준 자체 집계)',bands:BANDS,periods:plan.periods,months:plan.months,ranking:plan.ranking,
    coverage:{districts:codes.length,expected:codes.length*plan.required.length,missing},city:{metrics:metricsFor(codes,byGM,plan.periods)},
    districts:codes.map(code=>({code,name:gu[code],metrics:metricsFor([code],byGM,plan.periods),rankings:mode==='cache'?{'59':null,'84':null}:rankingsFor(code,byGM,plan)}))};
}

// 최신 3계약월 매번, 오래된 달은 아카이브를 순환 갱신. 캐시는 GitHub Actions에만 보관.
export async function runMarketStats({gu,windowTrades,fetchTrades,asOf,dir,cacheDir,log=()=>{}}) {
  const plan=marketPlan(asOf),codes=Object.keys(gu);
  if(codes.length!==25) throw new Error('서울 자치구는 25개여야 합니다.');
  await mkdir(cacheDir,{recursive:true});
  const byGM=new Map(),errors=[];
  const freshFrom=ymAdd(ym(asOf),-2);
  for(const m of plan.required.slice().reverse()) for(const code of codes) {
    const k=code+'_'+m,filename=cacheDir+'/'+k+'.json';
    let cached=null;
    try {
      const j=JSON.parse(await readFile(filename,'utf8'));
      if(j.version===1&&j.code===code&&j.month===m&&DATE.test(j.fetchedOn)&&Array.isArray(j.rows)) cached=j;
    } catch {}
    // 구·월별 갱신 위상을 분산해 백필 이후 오래된 달 전체 재수집을 피한다.
    const maxAge=20+Number(m.slice(4))%10+Number(code)%7;
    if(m<freshFrom&&cached&&cached.fetchedOn>=move(asOf,-maxAge)&&cached.fetchedOn<=asOf) {byGM.set(k,cached.rows);continue;}
    try {
      const raw=windowTrades.has(k)?windowTrades.get(k):await fetchTrades(code,m);
      const rows=normalizeMarketTrades(code,m,raw);
      byGM.set(k,rows);
      if(m<freshFrom) await writeFile(filename,JSON.stringify({version:1,code,month:m,fetchedOn:asOf,rows})+'\n');
    } catch {errors.push(k);}
  }
  const output=buildMarketStats({gu,asOf,byGM}), missing=output.coverage.missing;
  if(missing.length) {
    log('시장 통계: 구·월 '+missing.length+'건 미수집. 종전 결과 보존.');
    return {published:false,missing,errors};
  }
  const target=dir+'/market.json',tmp=target+'.tmp';
  await writeFile(tmp,JSON.stringify(output)+'\n');await rename(tmp,target);
  log('시장 통계: 서울 '+codes.length+'개 구 · '+output.coverage.expected+'개 구·월 · '+asOf);
  return {published:true,missing,errors};
}
