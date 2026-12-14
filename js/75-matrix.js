/* v6 L-matrix: 비교표·결론 카드 공용 도우미 + ⚠ 규칙 한 곳(window.MX)
   - 자금: PREFS.money(P)만 사용(없으면 SD.sdMoney와 같은 식) → #money·#recommend와 부족액이 같음
   - 기준가: PREFS.basis('med' 기본 / 'recent'), 대표 면적대 = #money와 같은 CMPV.pick(it)
   - 통근: 네이버 평일 07:30 출발 기준(data.json의 seoul.naver) > 직선거리 추정
   - MX.risks(it) → [{level:'warn'|'info', key, text}] (warn만 ⚠ 개수에 셈). 다음 웨이브(T3-2)에서 다른 섹션도 이 함수를 씀 */
(()=>{const MX=window.MX=window.MX||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?(Math.round(n*100)/100).toFixed(2)+'억':'—';
const Y=new Date().getFullYear();
const SIZE={'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'};
const ORDER={'59':59,'70':70,'84':84,'90+':95};
const DEF={cash:6,reserve:0.3,ltv:40,rate:4.3,tol:0.5,basis:'med',low:true,schoolMax:800,stationMax:1000,commuteMax:70,minHh:300,vlMax:0,firstHome:false};
/* 내 조건(없으면 기존 입력칸 → 기본값) */
function prefs(){const P=window.PREFS;if(P&&P.get)return {...DEF,...P.get()};
 const n=(id,d)=>{const e=document.getElementById(id);const v=e?parseFloat(e.value):NaN;return isFinite(v)?v:d};
 return {...DEF,cash:n('cash',DEF.cash),reserve:n('reserve',DEF.reserve),ltv:n('ltv',DEF.ltv),rate:n('rate',DEF.rate),tol:n('rcTol',DEF.tol)}}
function pmtOf(loan,rate){const i=Math.max(0,rate)/1200,L=loan*1e4;return i?L*i/(1-Math.pow(1+i,-360)):L/360}
/* 공통 자금 계산: {P,loan,need,margin,grp,pmt,dsrWarn?} */
function money(P){const PF=window.PREFS;if(PF&&PF.money)return PF.money(P);
 const S=window.SD,p=prefs();if(S&&S.sdMoney){const o=S.money();return {P,...S.sdMoney(P,o),pmt:pmtOf(S.sdMoney(P,o).loan,p.rate)}}
 const cap=P<=15?6:P<=25?4:2,loan=Math.min(P*p.ltv/100,cap),need=P-loan+P*.04,margin=p.cash+p.reserve-need;
 return {P,loan,need,margin,grp:margin>=-1e-9?1:(-margin<=p.tol+1e-9?2:3),pmt:pmtOf(loan,p.rate)}}
const inRange=it=>(it.sizes||[]).filter(s=>s.inRange!==false);
/* 대표 면적대(#money·#evaluate와 같은 식) */
function rep(it){const V=window.CMPV;if(V&&V.pick)return V.pick(it)||null;
 const S=window.SD;let s=S?S.sdPickSize(it,{...S.money(),minArea:59}):null;
 if(!s){const r=inRange(it).slice().sort((a,b)=>a.med-b.med)[0];if(r)s={...r,P:r.med/1e4}}return s||null}
/* 기준가: #recommend와 같은 규칙(최근 실거래 기준 + 1~3층 제외인데 최근 거래가 저층이면 중위가) */
function priceOf(s,p){p=p||prefs();if(!s)return null;const rc=s.recent||{};
 if(p.basis==='recent'&&rc.a){if(p.low===false&&rc.f!=null&&rc.f<=3)return {P:s.med/1e4,src:'med',lowFb:true};return {P:rc.a/1e4,src:'recent'}}
 return {P:s.med/1e4,src:'med'}}
/* 네이버 실측 */
let NV=null,nvTried=false;const subs=[];
function loadNaver(){if(nvTried)return;nvTried=true;const SD=window.SEOUL_DATA;
 NV=SD.naver||null;}
function commute(it){loadNaver();const n=NV&&NV.items&&NV.items[it.id];
 if(n&&n.ttuk&&n.bong&&n.ttuk.min!=null&&n.bong.min!=null){const far=n.ttuk.min>=n.bong.min?'ttuk':'bong';
  return {min:Math.max(n.ttuk.min,n.bong.min),src:'naver',far,tr:n[far].tr,date:n[far].date||'',at:n[far].at||'',ttuk:n.ttuk.min,bong:n.bong.min}}
 if(it.estMin!=null)return {min:it.estMin,src:'est'};return null}
const CM_LABEL={naver:'07:30 출발',est:'직선거리 추정'};/* v6-5: 값 옆 짧은 표기. 긴 문구는 COMMUTE.long */
/* ⚠ 규칙 (기존 #summary 주의 · #inspection 자동 점검 · #evaluate 단점 · #seoul 배지 조건을 한 곳에) */
const RULES={lowShare:.5,parkLow:1.0,vlHigh:300,age30Warn:5};
function risks(it,o){o=o||{};const p=o.prefs||prefs(),out=[];const add=(level,key,text)=>out.push({level,key,text});
 if(!it)return out;
 if(!it.inDb){add('warn','noDb','서울 후보 DB에 없음 · 자동 계산 제외');return out}
 const R=inRange(it);if(!R.length)add('warn','noRange','범위 안 면적대 없음(가격 비교 불가)');
 R.filter(s=>s.n<3).forEach(s=>add('warn','fewTrades:'+s.b,(SIZE[s.b]||s.b)+' 거래 '+s.n+'건 · 표본이 적어 가격이 흔들릴 수 있음'));
 const s=o.size!==undefined?o.size:rep(it);
 if(s&&s.low>=RULES.lowShare)add('warn','lowShare',(SIZE[s.b]||s.b)+' 1~3층 거래 비중 '+Math.round(s.low*100)+'% · 가격이 낮게 잡혔을 수 있음');
 if(s){const pr=priceOf(s,p),m=money(pr.P);if(pr.P>15)add('warn','over15','기준가 15억 초과 · 대출 상한이 더 낮음');
  if(m&&m.dsrWarn)add('warn','dsr','스트레스 DSR 40% 초과(연소득 기준)')}
 const c=o.commute!==undefined?o.commute:commute(it);
 if(c&&p.commuteMax&&c.min>p.commuteMax)add('warn','commute','통근 '+(c.src==='est'?'직선거리 추정 약 '+c.min+'분':(c.at||'07:30')+' 출발 '+c.min+'분')+' · 상한 '+p.commuteMax+'분 초과');
 else if(c&&c.src==='est')add('info','commuteEst','통근 직선거리 추정 약 '+c.min+'분(네이버 조회 전)');
 if(p.stationMax&&(!it.station||it.station.m>p.stationMax))add('warn','station',it.station?'역 '+it.station.m+'m · 상한 '+p.stationMax+'m 초과':'가까운 역 정보 없음');
 if(p.schoolMax&&(!it.school||it.school.m>p.schoolMax))add('warn','school',it.school?'초등학교 '+it.school.m+'m · 상한 '+p.schoolMax+'m 초과':'초등학교 정보 없음');
 if(p.minHh&&it.hhld&&it.hhld<p.minHh)add('warn','hhld',it.hhld+'세대 · 최소 '+p.minHh+'세대 미만');
 if(it.year){const y30=it.year+30;if(y30>Y+RULES.age30Warn)add('warn','age30','30년 도래 '+y30+'년(앞으로 '+(y30-Y)+'년) · 재건축은 먼 이야기');
  else if(y30>Y)add('info','age30','30년 도래 '+y30+'년(앞으로 '+(y30-Y)+'년)')}
 if(it.vlRat==null)add('info',it.landPerHh==null?'futNull':'vlNull',it.landPerHh==null?'미래가치 미확인(용적률·대지지분 없음)':'용적률 미확인 · 점수 제외');
 else if(it.vlRat>=RULES.vlHigh)add('warn','vlHigh','용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%')+' · 재건축 사업성 부담');
 else if(p.vlMax&&it.vlRat>p.vlMax)add('warn','vlMax','용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%')+' · 상한 '+p.vlMax+'% 초과');
 if(it.pkPerHh!=null&&it.pkPerHh<RULES.parkLow)add('info','parking','세대당 주차 '+it.pkPerHh+'대');
 if(/주공|시영/.test(it.nm||'')&&it.year<=1990)add('info','rebuildStage','재건축 추진 단계 확인 필요');
 return out.sort((a,b)=>(a.level==='warn'?0:1)-(b.level==='warn'?0:1))}
const warnCount=it=>risks(it).filter(r=>r.level==='warn').length;
/* 다시 그리기: cmp:change · prefs:change · 기존 입력칸(input) · 네이버 데이터 도착 */
let q=0;function later(){if(q)return;q=setTimeout(()=>{q=0;subs.forEach(f=>{try{f()}catch(e){console.error(e)}})},40)}
function onRender(fn){subs.push(fn)}
const IDS=['cash','ltv','rate','reserve','rcTol'];
document.addEventListener('cmp:change',later);document.addEventListener('prefs:change',later);
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight]')||IDS.includes(t.id)))later()});
if(window.CMP&&window.CMP.ready)window.CMP.ready.then(later);
Object.assign(MX,{esc,fmt,SIZE,ORDER,Y,prefs,money,pmtOf,inRange,rep,priceOf,commute,CM_LABEL,risks,warnCount,RULES,onRender,later,
 naver:()=>NV,basisLabel:b=>b==='recent'?'최근 실거래':'6개월 중위가'});
})();

;

/* v6 L-matrix T2-2: 비교표(매트릭스) #matrix. 열 = 비교 단지(window.CMP.items(), 최대 6)
   기본 5줄 + 펼침 그룹 4개(가격 위치/생활/미래/리스크). 줄마다 최고값 굵게(.mx-best) · 최저값 연한 빨강(.mx-worst) · 추정값 회색(.mx-est)
   '최고/최저'는 그 줄에서 좋은 쪽/나쁜 쪽(가격·통근·거리는 낮을수록 좋음) */
(()=>{const MX=window.MX,C=window.CMP,box=document.getElementById('matrix');
if(!MX||!C||!box)return;
const {esc,fmt,SIZE}=MX;
const GL={1:['① 바로 가능','b-blue'],2:['② 조금 부족','b-grey'],3:['③ 예산 초과','b-red']};
/* 기존 4개 단지 수동 조사(2026-12-04, #price 표·KB 표). 있는 단지만 표시 */
const MANUAL=window.REPORT_DATA.legacy.matrixNotes;
const open=new Set();
const won=n=>Math.round(n).toLocaleString()+'만원';
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
const dd=d=>d?String(d).slice(2).replace(/-/g,'.'):'';
/* 단지별 계산 묶음 */
function ctx(its){const p=MX.prefs();
 const list=its.map(it=>{const a=(()=>{try{return C.autoScore(it)}catch(e){return null}})();
  const s=MX.rep(it),pr=MX.priceOf(s,p),m=pr?MX.money(pr.P):null,cm=MX.commute(it),rk=MX.risks(it,{prefs:p,size:s,commute:cm});
  return {it,a,s,pr,m,cm,rk,man:C.manualScore?C.manualScore(it):null}});
 list.filter(x=>x.a).sort((x,y)=>y.a.score-x.a.score).forEach((x,i)=>{x.rank=i+1});
 return {p,list}}
/* 줄 정의: v(숫자, 비교용) · h(html) · est(추정) · dir(+1 높을수록 좋음, -1 낮을수록 좋음, 0 비교 안 함) */
const BASIC=[
 {k:'score',l:'종합 점수·순위',dir:1,f:x=>{if(!x.a)return {h:'<span class="mx-na">자동 점수 없음</span>'+man(x)};
  const g=x.m?GL[x.m.grp]:null;return {v:x.a.score,h:'<span class="mx-v">'+x.a.score.toFixed(1)+'</span> <span class="mx-rank">'+x.rank+'위</span>'+(g?' <span class="tag '+g[1]+'">'+g[0]+'</span>':'')+man(x)}}},
 {k:'price',l:'기준가 (대표 면적)',dir:-1,f:x=>{if(!x.s)return {h:'<span class="mx-na">범위 안 면적대 없음</span>'};const n=x.s.n;
  return {v:x.pr.P,h:'<span class="mx-v">'+fmt(x.pr.P)+'</span><small class="mx-sub">'+(SIZE[x.s.b]||x.s.b)+' · '+(x.pr.src==='recent'?'최근 실거래':'6개월 중위')+(x.pr.lowFb?'(최근 저층→중위)':'')+'</small><span class="tag '+(n<3?'warn':'b-grey')+' mx-n">'+(n<3?'⚠ ':'')+'거래 '+n+'건</span>'}}},
 {k:'money',l:'부족/잔여 · 월 원리금',dir:1,f:x=>x.m?{v:x.m.margin,h:sig(x.m.margin)+'<small class="mx-sub">필요 '+fmt(x.m.need)+' · 대출 '+fmt(x.m.loan)+' · 월 '+won(x.m.pmt)+'</small>'+(x.m.dsrWarn?'<span class="tag warn">DSR 40% 초과</span>':'')}:{h:'—'}},
 {k:'commute',l:'통근 (먼 목적지)',dir:-1,f:x=>{const c=x.cm;if(!c)return {h:'—'};const over=x.p.commuteMax&&c.min>x.p.commuteMax;
  return {v:c.min,est:c.src==='est',h:'<span class="tag cl-cm '+(c.src==='naver'?'b-green':'b-grey')+'"'+(window.COMMUTE?' title="'+esc(COMMUTE.full(c))+'"':'')+'>'+MX.CM_LABEL[c.src]+'</span> <span class="mx-v">'+(c.src==='est'?'약 ':'')+c.min+'분</span>'+(over?' <span class="tag warn">상한 '+x.p.commuteMax+'분 초과</span>':'')+
  '<small class="mx-sub"'+(c.src==='naver'&&window.COMMUTE&&COMMUTE.full?' title="'+esc(COMMUTE.full(c))+'"':'')+'>'+(c.ttuk!=null?'뚝섬 '+c.ttuk+' · 봉은사 '+c.bong+'분':'직선거리로 만든 대략값')+'</small>'}}},
 {k:'future',l:'미래가치 점수',dir:1,f:x=>{if(!x.a)return {h:'—'};if(x.a.s5[0]==null)return {est:true,h:'<span class="mx-na" title="용적률·대지지분이 모두 없어 미래가치를 매기지 않고 종합 점수에서 뺀">미확인(용적률·대지지분 없음)</span>'};const mt=window.BLDREF?BLDREF.missTxt(x.a,'fut'):(x.it.vlRat==null?'용적률 미확인 · 점수 제외':'');return {v:x.a.s5[0],est:!!mt,h:'<span class="mx-v">'+x.a.s5[0].toFixed(1)+'</span><small> / 10</small>'+(mt?'<small class="mx-sub">'+mt+'</small>':'')}}}];
/* 어린이집 한 곳: 이름 · 거리 / 유형 · 정원·현원 / 보육 유형 태그(일반 제외, 연장·야간·시간제·휴일 등) */
function mxCc(CC,q,type){const e=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));const sp=String(q.spec||'').split(',').map(s=>s.trim()).filter(s=>s&&s!=='일반');const cap=CC.num(q.cap),cur=CC.num(q.cur);
 return '<div class="mx-cc"><span class="mx-cc-nm">'+e(q.nm||'')+'</span> <small>'+CC.dist(q.m)+'</small><small class="mx-sub">'+[type?e(type):'',cap!=null?'정원 '+cap:'',cur!=null?'현원 '+cur:''].filter(Boolean).join(' · ')+'</small>'+(sp.length?'<span class="mx-cc-tg">'+sp.map(s=>'<i'+(/연장|야간|24시간/.test(s)?' class="ext"':'')+'>'+e(s)+'</i>').join('')+'</span>':'')+'</div>'}
function man(x){return x.man?'<small class="mx-sub mx-est">수동 평가 '+x.man.score.toFixed(1)+' · 2026-12-04</small>':''}
const GROUPS=[
 {g:'price',l:'가격 위치',rows:[
  {l:'최근 거래와 차이',dir:0,f:x=>{const rc=x.s&&x.s.recent;if(!rc||!rc.a)return {h:'—'};const d=(rc.a-x.s.med)/x.s.med*100;
   return {h:fmt(rc.a/1e4)+' <small>('+(d>=0?'+':'')+d.toFixed(1)+'% vs 중위)</small><small class="mx-sub">'+dd(rc.d)+' · '+rc.f+'층</small>'}}},
  {l:'저층(1~3층) 비중',dir:-1,f:x=>x.s&&x.s.low!=null?{v:x.s.low,h:Math.round(x.s.low*100)+'%'}:{h:'—'}},
  {l:'범위 밖 면적대',dir:0,f:x=>{const o=(x.it.sizes||[]).filter(s=>s.inRange===false);return {h:o.length?o.map(s=>(SIZE[s.b]||s.b)+' '+fmt(s.med/1e4)+'('+s.n+'건)').join('<br>'):'—'}}},
  
  ]},
 {g:'life',l:'생활',rows:[
  {l:'역 · 도보',dir:-1,f:x=>{const s=x.it.station;return s&&s.m!=null?{v:s.m,h:esc(s.n)+'<small class="mx-sub">'+s.m+'m · 도보 약 '+Math.max(1,Math.round(s.m/80))+'분</small>'}:{h:'—'}}},
  {l:'초등학교',dir:-1,f:x=>{const s=x.it.school;return s&&s.m!=null?{v:s.m,h:s.m+'m<small class="mx-sub">'+esc(String(s.n).replace(/^서울/,''))+'</small>'}:{h:'—'}}},
  {l:'어린이집·유치원(500m)',dir:1,f:x=>x.it.ps3!=null?{v:x.it.ps3,h:x.it.ps3+'곳'}:{h:'—'}},
   {l:'국공립 어린이집(500m)',dir:1,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c||c.pub500==null)return {h:CC&&CC.done&&!CC.ok?'<span class="mx-na">공시 데이터 준비 중</span>':'—'};const p=c.pubNear;return {v:+c.pub500,h:c.pub500+'곳'+(p&&CC.num(p.m)!=null?'<small class="mx-sub">가장 가까운 곳 '+CC.dist(p.m)+(c.pub1k!=null?' · 1km 안 '+c.pub1k+'곳':'')+'</small>':'')}}},
  {l:'국공립 가까운 3곳',dir:0,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c)return {h:CC&&CC.done&&!CC.ok?'<span class="mx-na">공시 데이터 준비 중</span>':'—'};const L=(Array.isArray(c.pubList)&&c.pubList.length?c.pubList:c.pubNear?[c.pubNear]:[]).slice(0,3);if(!L.length)return {h:'<span class="mx-na">2km 안 없음</span>'};return {h:L.map(q=>mxCc(CC,q)).join('')}}},
  {l:'가장 가까운 어린이집',dir:0,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c||!c.near)return {h:'—'};return {h:mxCc(CC,c.near,c.near.type)}}},
  {l:'세대당 주차',dir:1,f:x=>{const h=window.BLDREF?BLDREF.html(x.it,'pk'):null;return x.it.pkPerHh!=null?{v:x.it.pkPerHh,h:h||x.it.pkPerHh+'대'}:{h:h||'<span class="mx-na">미확인</span>'}}},
  {l:'세대수',dir:1,f:x=>x.it.hhld?{v:x.it.hhld,h:x.it.hhld.toLocaleString()+'세대'}:{h:'—'}}]},
 {g:'future',l:'미래',rows:[
  {l:'연식 · 30년 도래',dir:0,f:x=>x.it.year?{h:x.it.year+'년 <small>('+(MX.Y-x.it.year)+'년차)</small><small class="mx-sub">30년 도래 '+(x.it.year+30)+'년</small>'}:{h:'—'}},
  {l:'용적률',dir:-1,f:x=>{const h=window.BLDREF?BLDREF.html(x.it,'vlRat'):null;return x.it.vlRat!=null?{v:x.it.vlRat,h:h||Math.round(x.it.vlRat)+'%'}:{h:h||'<span class="mx-na">미확인</span>'}}},
  {l:'세대당 대지(추정)',dir:1,f:x=>x.it.landPerHh!=null?{v:x.it.landPerHh,est:true,h:x.it.landPerHh+'㎡ <small>('+(x.it.landPerHh/3.3058).toFixed(1)+'평)</small>'}:{h:'<span class="mx-na">미확인</span>'}}]},
 {g:'risk',l:'리스크',rows:[
  {l:'⚠ 상세',dir:0,f:x=>({h:x.rk.length?'<ul class="mx-risk">'+x.rk.map(r=>'<li class="mx-r-'+r.level+'">'+(r.level==='warn'?'⚠ ':'· ')+esc(r.text)+'</li>').join('')+'</ul>':'<span class="mx-na">자동 점검 약점 없음</span>'})}]}];
/* 한 줄 그리기: 최고·최저 표시 */
function row(def,c,cls,hidden){const cells=c.list.map(x=>{try{return def.f({...x,p:c.p})}catch(e){console.error(e);return {h:'—'}}});
 let hi=null,lo=null;if(def.dir){const vs=cells.map(z=>z.v).filter(v=>Number.isFinite(v));
  if(vs.length>=2&&Math.max(...vs)!==Math.min(...vs)){hi=def.dir>0?Math.max(...vs):Math.min(...vs);lo=def.dir>0?Math.min(...vs):Math.max(...vs)}}
 return '<tr class="'+(cls||'')+(def.k==='money'?' mx-money-row':'')+'"'+(hidden?' hidden':'')+'><th scope="row" class="mx-k">'+def.l+'</th>'+cells.map(z=>'<td class="mx-c'+(hi!=null&&z.v===hi?' mx-best':'')+(lo!=null&&z.v===lo?' mx-worst':'')+(z.est?' mx-est':'')+'">'+z.h+'</td>').join('')+'</tr>'}
function head(c){return '<thead><tr><th class="mx-k mx-corner" scope="col">단지</th>'+c.list.map(x=>{const it=x.it,w=x.rk.filter(r=>r.level==='warn').length;
 return '<th scope="col" class="mx-c mx-h '+esc(it.cls)+'"><span class="mx-nm"><i class="cx-dot"></i>'+esc(it.name)+'</span><small class="mx-sub">'+esc([it.gu,it.dong].filter(Boolean).join(' '))+'</small>'+
 (w?'<button type="button" class="mx-warn" data-mx-open="risk" title="⚠ 상세 펼치기">⚠ '+w+'</button>':'<span class="mx-ok">⚠ 0</span>')+'</th>'}).join('')+'</tr></thead>'}
function render(){const its=(C.items()||[]).slice(0,C.MAX||6);
 const p=MX.prefs(),link=document.getElementById('pfMust')?'#pfMust':'#prefs';
 const top='<div class="mx-top"><h3 class="mx-title">비교표 <span class="tag b-blue">'+its.length+'개 단지</span></h3><span class="mx-basis">기준: <b>'+MX.basisLabel(p.basis)+'</b> <a href="'+link+'">[바꾸기]</a></span></div>';
 if(!its.length){box.innerHTML=top+'<div class="rc-empty">'+(C.loaded?'비교할 단지가 없습니다. 맨 위 <a href="#cmpPick">비교할 단지 고르기</a>나 <a href="#seoul">서울 후보 단지</a>의 \'비교 담기\'로 단지를 넣으세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const c=ctx(its);let body='<tbody>'+BASIC.map(d=>row(d,c,'mx-basic')).join('')+'</tbody>';
 GROUPS.forEach(G=>{const on=open.has(G.g);
  body+='<tbody class="mx-grp" data-g="'+G.g+'"><tr class="mx-gh"><th colspan="'+(its.length+1)+'" scope="rowgroup"><button type="button" class="mx-tog" data-mx-tog="'+G.g+'" aria-expanded="'+on+'">'+(on?'▾ ':'▸ ')+G.l+' <small>('+G.rows.length+'줄)</small></button></th></tr>'+G.rows.map(d=>row(d,c,'mx-sub-row',!on)).join('')+'</tbody>'});
 box.innerHTML=top+'<p class="small mx-scroll-guide">항목은 왼쪽에 고정됩니다. 표를 좌우로 밀어 다른 단지를 확인하세요.</p><div class="mx-wrap" tabindex="0" aria-label="비교표, 가로로 스크롤" style="--mx-n:'+Math.min(2,its.length)+'"><table class="mx-tbl" data-n="'+its.length+'" style="--mx-cols:'+its.length+'">'+head(c)+body+'</table></div>'}
box.addEventListener('click',e=>{const t=e.target.closest('[data-mx-tog],[data-mx-open]');if(!t)return;
 const g=t.dataset.mxTog||t.dataset.mxOpen;if(t.dataset.mxTog&&open.has(g))open.delete(g);else open.add(g);render();
 if(t.dataset.mxOpen){const r=box.querySelector('[data-g="'+g+'"]');if(r&&r.scrollIntoView)r.scrollIntoView({block:'nearest'})}});
MX.renderMatrix=render;MX.ctx=ctx;
MX.onRender(render);render();
if(window.CHILDCARE&&CHILDCARE.ready)CHILDCARE.ready.then(()=>{try{render()}catch(e){console.error(e)}})})();

;

/* v6 L-matrix T2-3: 핵심 결론 카드 3장(#summary). 종합 1위 / 바로 살 수 있는 최저가 / 통근 최단 + ⚠ 요약
   기존 #summary 자동 블록(#cmpSummary)을 대체. '기존 4개 단지 메모'(#cmpMemo) 접힘 블록은 그대로 두고 표시 조건만 이어받음
   계산은 비교표와 같은 MX 도우미(자금 PREFS.money, 기준가 PREFS.basis, 통근 실측 우선) */
(()=>{const MX=window.MX,C=window.CMP,box=document.getElementById('ccBox');
if(!MX||!C||!box)return;
const {esc,fmt,SIZE}=MX;
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
function card(tag,cls,big,it,small,extra){return '<div class="card cc-card"><span class="tag'+(cls?' '+cls:'')+'">'+tag+'</span><span class="big">'+big+'</span>'+
 (it?'<span class="kpi-name '+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.name)+'</span>':'')+'<small>'+small+'</small>'+(extra||'')+'</div>'}
function render(){const its=C.items()||[];
 const h=document.querySelector('#summary > h2');if(h)h.textContent='핵심 결론 · 선택 단지 '+its.length+'개';
 const memo=document.getElementById('cmpMemo');if(memo)memo.hidden=!its.some(it=>it.curated);
 if(!its.length){box.innerHTML='<div class="rc-empty">'+(C.loaded?'비교할 단지가 없습니다. <a href="#cmpPick">비교할 단지 고르기</a>에서 담으세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const p=MX.prefs(),c=MX.ctx(its),L=c.list;
 /* 1) 종합 1위 */
 const best=L.filter(x=>x.a).sort((a,b)=>b.a.score-a.a.score)[0];
 /* 2) 바로 살 수 있는 최저가: 범위 안 모든 면적대 × 내 조건 기준가 */
 const bands=[];L.forEach(x=>MX.inRange(x.it).forEach(s=>{const pr=MX.priceOf(s,p);bands.push({it:x.it,s,pr,m:MX.money(pr.P)})}));
 const buy=bands.filter(b=>b.m.grp===1).sort((a,b)=>a.pr.P-b.pr.P)[0];
 const near=bands.slice().sort((a,b)=>b.m.margin-a.m.margin)[0];
 /* 3) 통근 최단(네이버 07:30 출발 기준 > 직선거리 추정) */
 const cm=L.filter(x=>x.cm).sort((a,b)=>a.cm.min-b.cm.min||((a.cm.src==='est')-(b.cm.src==='est')))[0];
 const bl=p.basis==='recent'?'최근 실거래':'6개월 중위';
 let html='<div class="cc-grid">';
 html+=best?card('종합 1위','b-blue',best.a.score.toFixed(1)+'<small> 점</small>',best.it,(best.s?(SIZE[best.s.b]||best.s.b)+' '+fmt(best.pr.P)+' · '+sig(best.m.margin):'')+(best.man?' · <span class="cc-man">수동 평가 '+best.man.score.toFixed(1)+'(2026-12-04)</span>':''))
  :card('종합 1위','','-',null,'자동 점수를 낼 수 있는 단지가 없습니다');
 html+=buy?card('예산상 가능한 기준가 중 최저','',fmt(buy.pr.P),buy.it,(SIZE[buy.s.b]||buy.s.b)+' '+bl+' · 거래 '+buy.s.n+'건'+(buy.s.n<3?' ⚠':'')+' · '+sig(buy.m.margin)+' · 월 '+Math.round(buy.m.pmt).toLocaleString()+'만원')
  :card('예산상 가능한 기준가 중 최저','b-red','없음',near?near.it:null,near?'가장 가까운 '+(SIZE[near.s.b]||near.s.b)+' '+fmt(near.pr.P)+' · '+sig(near.m.margin):'범위 안 면적대 가격 없음');
 html+=cm?card('통근 최단','',(cm.cm.src==='est'?'약 ':'')+cm.cm.min+'<small> 분</small>',cm.it,(cm.cm.src==='est'?'직선거리 추정(네이버 조회 전 대략값)':'네이버 평일 '+(cm.cm.at||'07:30')+' 출발 기준')+' · 뚝섬역·봉은사역 중 먼 곳')
  :card('통근 최단','','-',null,'통근 정보 없음');
 html+='</div><p class="small">예산상 가능 판단은 선택 단지의 면적대별 '+esc(bl)+' 기준이며 실제 매물 최저가가 아닙니다. '+(!p.income?'연소득 미입력으로 DSR은 확인하지 않았습니다. ':'')+'실제 대출 한도와 매물은 별도 확인하세요.</p><p class="small">종합 요약의 각 단지는 대표 면적대가 서로 다를 수 있습니다. 같은 면적대는 <a href="#recommend">평형별 비교</a>에서 확인하세요.</p>';
 /* ⚠ 요약: 단지별 ⚠ 개수 + 앞의 2개 */
 const ws=L.map(x=>({x,w:x.rk.filter(r=>r.level==='warn')})).filter(o=>o.w.length).sort((a,b)=>b.w.length-a.w.length);
 html+='<div class="note cc-warn"><b>⚠ 요약</b> · '+(ws.length?'단지별 확인할 점 (전체는 <a href="#matrix" data-cc-risk>비교표 리스크</a>)':'자동 점검에서 걸린 단지가 없습니다.')+
  (ws.length?'<ul class="cmp-warn">'+ws.map(o=>'<li><span class="'+esc(o.x.it.cls)+'"><i class="cx-dot"></i><b>'+esc(o.x.it.name)+'</b></span> ⚠ '+o.w.length+' · '+o.w.slice(0,2).map(r=>esc(r.text)).join(' / ')+(o.w.length>2?' 외 '+(o.w.length-2)+'개':'')+'</li>').join('')+'</ul>':'')+
  '</div>';
 box.innerHTML=html}
box.addEventListener('click',e=>{if(e.target.closest('[data-cc-risk]')){const b=document.querySelector('#matrix [data-mx-tog="risk"][aria-expanded="false"]');if(b)b.click()}});
MX.renderCards=render;MX.onRender(render);render()})();

;

