/* v4: 서울 후보 단지 (#seoul). 데이터 data/seoul/*.json 은 GitHub Actions가 매일 채운다. 통근은 네이버 평일 07:30 출발 기준(COMMUTE) → 직선거리 추정.
   점수·필터 코드는 scripts/seoul_score.mjs와 같다(이 파일에는 export만 뺀 사본). */
(()=>{const $=id=>document.getElementById(id);if(!$('seoul'))return;
// 서울 후보 단지 점수·필터 (update_data.mjs와 index.html #seoul 섹션이 같은 코드를 씀)
// index.html에는 이 파일 내용이 'export '만 뺀 채로 들어가 있다. 한쪽을 고치면 다른 쪽도 같이 고칠 것.
const SD_ORDER = { '59': 59, '70': 70, '84': 84, '90+': 95 };
const SD_SIZE_LABEL = { '59': '59㎡급', '70': '70㎡급', '84': '84㎡급', '90+': '90㎡ 초과' };
const SD_CURVES = {
  vlRat: [[150, 10], [200, 8], [250, 6], [300, 3.5], [350, 1.5]],
  age: [[10, 1], [20, 4], [25, 6], [30, 9], [35, 10]],
  land: [[15, 1], [25, 4], [35, 7], [45, 10]],
  hhld: [[300, 3], [700, 6], [1500, 9], [2500, 10]],
  school: [[150, 10], [300, 9], [500, 7], [800, 4], [1200, 1]],
  ps3: [[0, 1], [3, 5], [8, 8], [15, 10]],
  commute: [[35, 10], [45, 8.5], [55, 6.5], [65, 4], [75, 1]],
  station: [[200, 10], [500, 8], [800, 5], [1200, 2]],
  parking: [[0.5, 2], [0.8, 5], [1.0, 7], [1.3, 10]],
  mart: [[300, 10], [800, 7], [1500, 4], [2000, 2]]
};
function sdLin(v, pts) {
  if (v == null || Number.isNaN(+v)) return null;
  v = +v;
  if (v <= pts[0][0]) return pts[0][1];
  if (v >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (v - x0) / (x1 - x0); }
  return null;
}
// 대출: min(가격×대출비율, 주택가격별 상한 6/4/2억), 필요 자기자금 = 가격 − 대출 + 가격×4%
// 잔여/부족 = 보유자금 + 예비자금 − 필요 자기자금 (v4.1: 예비자금을 쓸 수 있는 돈에 더함. #money와 같은 식, 15억 초과 상한만 추가)
function sdMoney(P, o) {
  if (window.PREFS && window.PREFS.ready) { const m = window.PREFS.money(P); return { loan: m.loan, need: m.need, margin: m.margin, grp: m.grp }; } /* v6: PREFS.money */
  const cap = P <= 15 ? 6 : P <= 25 ? 4 : 2;
  const loan = Math.min(P * o.ltv / 100, cap);
  const need = P - loan + P * 0.04;
  const margin = o.cash + o.reserve - need;
  return { loan, need, margin, grp: margin >= -1e-9 ? 1 : (-margin <= o.tol + 1e-9 ? 2 : 3) };
}
// 평형 선택: 바로 살 수 있는 평형 중 가장 넓은 것, 없으면 필요 자기자금이 가장 적은 평형
/* v7-B: o.pr 없이 부르는 다른 섹션(비교표·집중 비교·매수 평가·자금계획)은 #seoul 가격 범위(PREFS pMin/pMax) 안 면적대를 먼저 보고, 없으면 기존처럼 전체에서 고름 */
function sdPickSize(it, o) {
  if (!o.pr) { const g = window.PREFS && window.PREFS.ready ? window.PREFS.get() : null;
    if (g && g.pMin != null && g.pMax != null) { const s = sdPickIn(it, { ...o, pr: [g.pMin, g.pMax] }); if (s) return s; }
  }
  return sdPickIn(it, o);
}
function sdPickIn(it, o) {
  const pr = o.pr; /* v7: #seoul 가격 범위 [최소, 최대](억). 가격 = 내 조건 가격 기준(TS.P: 6개월 중위가 / 최근 실거래) */
  const inR = s => { if (!pr) return s.inRange !== false; const P = window.TS ? window.TS.P(s) : s.med / 10000; return P != null && P >= pr[0] - 1e-9 && P <= pr[1] + 1e-9; };
  const sizes = (it.sizes || []).filter(s => inR(s) && s.n >= (o.minTrades || 2) && SD_ORDER[s.b] >= (o.minArea || 59));
  if (!sizes.length) return null;
  const ev = sizes.map(s => { const P = window.TS ? window.TS.P(s) : s.med / 10000; return { ...s, P, ...sdMoney(P, o) }; });
  const g1 = ev.filter(s => s.grp === 1).sort((a, b) => SD_ORDER[b.b] - SD_ORDER[a.b]);
  if (g1.length) return g1[0];
  return ev.sort((a, b) => a.need - b.need)[0];
}
// v6-5 C2: 가중 평균. 값이 null(미확인)인 항목은 빼고 남은 가중치 합으로 나눈다(빈칸을 5점으로 메우지 않음). 전부 null이면 null
function sdWavg(parts) {
  let a = 0, w = 0;
  for (const [wt, v] of parts) if (v != null && !Number.isNaN(v) && wt > 0) { a += wt * v; w += wt; }
  return w > 0 ? a / w : null;
}
// 5개 항목(미래가치/육아·학군/가격·대출/교통·통근/생활·주차) 0~10점, 종합 = Σ(점수×가중치)×10/Σ가중치 (#evaluate judge()와 같은 환산)
// v6-5 C2: 용적률·대지지분·주차가 빈칸이면 그 세부 항목을 빼고 같은 항목 안 나머지 가중치로 환산(miss = 빠진 세부 항목). 규칙: lanes/v65/L65-data/SCORE_RULE.md
// v6-5 C2-v2: 용적률과 대지지분이 둘 다 없으면 미래가치 sFut = null(미확인) → 종합은 sdWavg가 null을 빼고 나머지 4개 큰 항목 가중치로 환산. 하나라도 있으면 위 규칙 그대로
// 통근 = 네이버 평일 07:30 출발 기준(화면 COMMUTE.get, scripts는 o.commuteOf). 없으면 직선거리 추정 estMin
function sdScore(it, o) {
  const s = sdPickSize(it, o);
  if (!s) return null;
  const C = SD_CURVES;
  const age = (o.year || new Date().getFullYear()) - it.year;
  const sFut = it.vlRat == null && it.landPerHh == null ? null : sdWavg([[0.35, sdLin(it.vlRat, C.vlRat)], [0.25, sdLin(age, C.age)], [0.25, sdLin(it.landPerHh, C.land)], [0.15, sdLin(it.hhld, C.hhld)]]);
  const sKid = 0.6 * sdLin(it.school ? it.school.m : 2000, C.school) + 0.4 * sdLin(it.ps3 ?? 0, C.ps3);
  const sPrice = Math.max(0, Math.min(10, 5 + s.margin * 10));
  const _cm = window.COMMUTE ? window.COMMUTE.get(it) : null; /* 화면: 네이버 07:30 출발 기준 → 추정 */
  const tm = _cm ? (_cm.src !== 'est' ? _cm.min : null) : (o.commuteOf ? o.commuteOf(it) ?? null : null);
  const commute = tm ?? it.estMin;
  const sTr = 0.7 * sdLin(commute, C.commute) + 0.3 * sdLin(it.station ? it.station.m : 1500, C.station);
  const sLife = sdWavg([[0.6, sdLin(it.pkPerHh, C.parking)], [0.4, sdLin(it.mart ? it.mart.m : 2000, C.mart)]]);
  const s5 = [sFut, sKid, sPrice, sTr, sLife];
  const w = o.w || [30, 25, 20, 15, 10];
  const score = (sdWavg(s5.map((v, i) => [Math.max(0, w[i]), v])) ?? 0) * 10;
  const miss = [['vlRat', it.vlRat], ['landPerHh', it.landPerHh], ['pkPerHh', it.pkPerHh]].filter(([, v]) => v == null).map(([k]) => k);
  return { size: s, s5, score, commute, verified: tm != null, miss };
}
// 필터. f: { minHh, schoolMax, stationMax, commuteMax, estSlack, verifiedOnly, groups:[1,2] }
function sdPass(it, r, f) {
  if (!r) return false;
  if ((it.hhld || 0) < f.minHh) return false;
  if (f.schoolMax && (!it.school || it.school.m > f.schoolMax)) return false;
  if (f.stationMax && (!it.station || it.station.m > f.stationMax)) return false;
  if (f.vlMax && !(it.vlRat >= 50 && it.vlRat <= 2000 && it.vlRat <= f.vlMax)) return false; // 미확인·이상값은 상한 적용 시 제외
  if (r.verified) { if (r.commute > f.commuteMax) return false; }
  else { if (f.verifiedOnly) return false; if (it.estMin > f.commuteMax + (f.estSlack ?? 15)) return false; }
  return f.groups.includes(r.size.grp);
}
/* v5-B: 다른 섹션(#recommend·#evaluate·#summary)이 같은 식을 쓰도록 공개 */
window.SD={sdScore:(it,o)=>sdScore(it,o),sdMoney:(P,o)=>sdMoney(P,o),sdPickSize:(it,o)=>sdPickSize(it,o),money:()=>money(),SIZE:SD_SIZE_LABEL,ORDER:SD_ORDER};
const SD_DEFAULTS = {
  money: { cash: 6, ltv: 40, reserve: 0.3, tol: 0.5, w: [30, 25, 20, 15, 10], minArea: 59, minTrades: 2 },
  filter: { minHh: 300, schoolMax: 800, stationMax: 1000, commuteMax: 70, estSlack: 15, verifiedOnly: false, groups: [1, 2] }
};

const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(Math.round(n*100)/100).toFixed(2)+'억';
const signed=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
const GL={1:['① 바로 가능','b-blue'],2:['② 조금 부족','b-grey'],3:['③ 예산 초과','b-red']};
const SD_REG=[['동북권',['성동구','광진구','동대문구','중랑구','성북구','강북구','도봉구','노원구']],['동남권',['서초구','강남구','송파구','강동구']],['도심권',['종로구','중구','용산구']],['서북권',['은평구','서대문구','마포구']],['서남권',['양천구','강서구','구로구','금천구','영등포구','동작구','관악구']]];
const GU_LS='house-seoul-gu-v1';let guSel=new Set();try{const g=JSON.parse(localStorage.getItem(GU_LS)||'[]');if(Array.isArray(g))guSel=new Set(g.filter(x=>SD_REG.some(r=>r[1].includes(x))))}catch{}
function saveGu(){try{localStorage.setItem(GU_LS,JSON.stringify([...guSel]))}catch{}}
function guLabel(){const a=[...guSel];return a.length<=3?a.join('·'):a.slice(0,2).join('·')+' 외 '+(a.length-2)+'개 구'}
function buildGu(){$('sdGu').innerHTML='<div class="sd-gu-head"><span class="rc-label">구 선택</span><button type="button" class="filter" data-gu-all aria-pressed="false">서울 전체</button><span class="small" id="sdGuNote"></span></div>'+
SD_REG.map(([r,gs])=>'<div class="sd-gu-row"><button type="button" class="sd-gu-reg" data-reg="'+r+'" aria-pressed="false" title="'+r+' 구 모두 고르기/빼기">'+r+'</button><div class="sd-gu-chips">'+gs.map(g=>'<button type="button" class="filter" data-gu="'+g+'" aria-pressed="false">'+g+'<i>0</i></button>').join('')+'</div></div>').join('')}
function paintGu(cnt){const box=$('sdGu');if(!box)return;const all=!guSel.size;
const ab=box.querySelector('[data-gu-all]');ab.classList.toggle('on',all);ab.setAttribute('aria-pressed',all);
box.querySelectorAll('[data-gu]').forEach(b=>{const g=b.dataset.gu,on=guSel.has(g),n=cnt[g]||0;b.classList.toggle('on',on);b.classList.toggle('zero',!n);b.setAttribute('aria-pressed',on);b.querySelector('i').textContent=n});
box.querySelectorAll('[data-reg]').forEach(b=>{const gs=SD_REG.find(r=>r[0]===b.dataset.reg)[1];const on=gs.every(g=>guSel.has(g));b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
$('sdGuNote').textContent=all?'여러 구를 함께 고를 수 있습니다 · 숫자는 지금 조건을 통과한 단지 수':'선택: '+guLabel()+' · 다시 누르면 빠집니다'}
const S={data:null,meta:null,limit:50,f:{minArea:59,minHh:300,schoolMax:800,stationMax:1000,commuteMax:70,vlMax:0,show3:0,sort:'score'}};
const num=(id,d)=>{const e=$(id);const v=e?parseFloat(e.value):NaN;return isFinite(v)?v:d};
function money(){const D=SD_DEFAULTS.money;let w=[...document.querySelectorAll('[data-weight]')].map(x=>Math.max(0,+x.value||0));if(w.length!==5)w=D.w;
return {cash:num('cash',D.cash),ltv:Math.max(0,Math.min(90,num('ltv',D.ltv))),reserve:num('reserve',D.reserve),tol:Math.max(0,num('rcTol',D.tol)),w,minTrades:2,year:new Date().getFullYear()}}
function flags(it,r){if(window.TSR)return TSR.seoulFlags(it,r);const b=[];if(r.verified)b.push('<span class="tag b-green">07:30 출발 '+r.commute+'분</span>');else if(r.commute>S.f.commuteMax)b.push('<span class="tag warn">통근 확인 필요</span>');
if(r.size.n<=2)b.push('<span class="tag warn">거래 '+r.size.n+'건</span>');if(r.size.low>=.5)b.push('<span class="tag b-grey">저층 거래 많음</span>');
if(it.vlRat==null)b.push('<span class="tag b-grey">용적률 미확인</span>');if(/주공|시영/.test(it.nm)&&it.year<=1990)b.push('<span class="tag b-grey">재건축 단계 확인</span>');
if(r.size.P>15)b.push('<span class="tag b-red">15억 초과</span>');return b.join('')}
function cm(it,r){if(window.COMMUTE)return COMMUTE.cell(it,r);return '<div data-l="통근(먼 곳)" class="sd-cm" title="직선거리 추정">'+(r.verified?'':'약 ')+r.commute+'분</div>'}
function cmpBtn(it){const on=!!(window.CMP&&window.CMP.has(it.id));return '<button type="button" class="sd-cmp'+(on?' on':'')+'" data-cmp-toggle="'+esc(it.id)+'" data-on="비교 빼기" data-off="비교 담기" aria-pressed="'+on+'">'+(on?'비교 빼기':'비교 담기')+'</button>'}
function row(x,i){const it=x.it,r=x.r,s=r.size,rc=s.recent||{};
const map='https://map.kakao.com/link/map/'+encodeURIComponent(it.nm)+','+it.y+','+it.x;
const t2=[it.gu+' '+it.dong,it.year+'년',it.hhld.toLocaleString()+'세대',SD_SIZE_LABEL[s.b]+(rc.ar?' (전용 '+rc.ar+'㎡)':''),'6개월 '+s.n+'건',rc.d?'최근 '+rc.d.slice(2).replace(/-/g,'.')+' '+rc.f+'층 '+fmt(rc.a/1e4):''].filter(Boolean).join(' · ');
const t3=[it.school?'초등 '+esc(it.school.n.replace(/^서울/,''))+' '+it.school.m+'m':'초등 정보 없음',it.station?esc(it.station.n)+' '+it.station.m+'m':'',it.ps3!=null?'어린이집·유치원 '+it.ps3+'곳(500m'+(it.ps3Near&&it.ps3Near.m!=null?', 가장 가까운 곳 '+it.ps3Near.m+'m':'')+')':'',(()=>{const c=ccOf(it);if(!c||c.pub500==null)return '';const m=ccPubM(it);return '국공립 '+c.pub500+'곳(500m'+(m!=null?', 가장 가까운 곳 '+Math.round(m)+'m':'')+')'})(),window.BLDREF?'용적률 '+BLDREF.html(it,'vlRat'):it.vlRat!=null?'용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%'):'',window.BLDREF?'주차 '+BLDREF.html(it,'pk',{fmt:v=>v+'대/세대'}):it.pkPerHh!=null?'주차 '+it.pkPerHh+'대/세대':''].filter(Boolean).join(' · ')+' · <a href="'+map+'" target="_blank" rel="noopener">지도</a>';
return '<div class="rc-item sd-item" data-g="'+s.grp+'"><div class="rc-main"><div class="t1"><span class="sd-rank">'+(i+1)+'</span><b>'+esc(it.nm)+'</b><span class="tag '+GL[s.grp][1]+'">'+GL[s.grp][0]+'</span>'+flags(it,r)+cmpBtn(it)+'</div><div class="t2">'+esc(t2)+'</div><div class="t3">'+t3+'</div></div>'+
'<div data-l="'+(window.TS?TS.bl():'6개월 중위가')+'">'+fmt(s.P)+(window.TS?TS.nb(s.n):'')+'</div><div data-l="필요 자기자금">'+fmt(s.need)+'</div><div data-l="잔여/부족">'+signed(s.margin)+'</div>'+cm(it,r)+'<div data-l="점수" class="v-score" title="미래가치 '+(r.s5[0]==null?'미확인':r.s5[0].toFixed(1))+' · 육아·학군 '+r.s5[1].toFixed(1)+' · 가격·대출 '+r.s5[2].toFixed(1)+' · 교통·통근 '+r.s5[3].toFixed(1)+' · 생활·주차 '+r.s5[4].toFixed(1)+(window.BLDREF&&BLDREF.missTxt(r,'all')?' · '+BLDREF.missTxt(r,'all'):'')+'">'+r.score.toFixed(1)+'</div></div>'}
const TH='<div class="rc-item rc-th" aria-hidden="true"><div class="rc-main">단지 · 후보 평형</div><div>6개월 중위가</div><div>필요 자기자금</div><div>잔여/부족</div><div>통근(먼 곳)</div><div>점수</div></div>';
/* v6-5 L65-list R6: #seoul 후보 표(PC 761px 이상). 760px 이하는 기존 카드(row) 그대로.
   같은 pass(필터·구 선택 통과)·S.limit(더 보기 +50)·sdScore 결과(r)를 그대로 씀. 점수 계산은 안 건드림(읽기만).
   - 머리글(별도 표, 페이지 스크롤 기준 sticky) + 본문 표(상자 안 가로 스크롤). 가로 위치는 서로 맞춤. 순위·단지 열 왼쪽 고정
   - 머리글 클릭 정렬(같은 열 다시 누르면 반대, ▲▼). 빈 값은 항상 맨 아래. 기존 '정렬' 버튼을 누르면 표 정렬 해제(버튼 순서로)
   - 순위 = 지금 조건 통과 단지 중 점수 순위 */
const LT={k:null,d:0,sx:0,fk:null,mq:window.matchMedia?matchMedia('(min-width:761px)'):null};
const ltPC=()=>!LT.mq||LT.mq.matches;
const ltBL=()=>window.TS&&TS.bl?TS.bl():'6개월 중위가';
const ltRecent=s=>s.recent&&Number.isFinite(+s.recent.a)&&+s.recent.a>0?+s.recent.a/1e4:null;
const ltRef=(it,k)=>window.BLDREF?BLDREF.ref(it,k):(k==='vlRat'?(it.vlRat!=null?{v:it.vlRat}:null):(it.pkPerHh!=null?{v:it.pkPerHh}:null));
const ltN=v=>v==null||v===''||(typeof v==='number'&&!isFinite(v));
/* 열: k 키 · h 머리글 · sub 작은 글자 · w 폭 · n 숫자(오른쪽 정렬) · d 처음 누를 때 방향(1 오름, -1 내림) · v 정렬값 · s 글자 정렬 · v2 같을 때 다음 값(오름) */
/* 국공립 어린이집(window.CHILDCARE). 정렬값 = 가장 가까운 국공립 거리(오름, 빈 값 맨 아래) */
const ccOf=it=>window.CHILDCARE?CHILDCARE.get(it.id):null;
const ccPubM=it=>{const c=ccOf(it),p=c&&c.pubNear;return p&&window.CHILDCARE.num(p.m)!=null?+p.m:null};
const LT_COLS=[
 {k:'rank',h:'순위',w:46,n:1,d:1,v:x=>x.rk,t:'지금 조건을 통과한 단지 중 점수 순위'},
 {k:'nm',h:'단지',sub:'배지 · ⚠ · 비교',w:240,d:1,s:1,v:x=>x.it.nm},
 {k:'gu',h:'구 · 동',w:104,d:1,s:1,v:x=>x.it.gu+' '+x.it.dong},
 {k:'year',h:'준공',w:62,n:1,d:-1,v:x=>x.it.year},
 {k:'hhld',h:'세대수',w:70,n:1,d:-1,v:x=>x.it.hhld},
 {k:'size',h:'평형',sub:'전용㎡',w:96,n:1,d:1,v:x=>{const s=x.r.size,rc=s.recent||{};return rc.ar!=null?+rc.ar:(SD_ORDER[s.b]||null)}},
 {k:'price',h:'최근 실거래',sub:'6개월 거래 수',w:132,n:1,d:1,v:x=>ltRecent(x.r.size)},
 {k:'need',h:'필요 자기자금',w:108,n:1,d:1,v:x=>x.r.size.need},
 {k:'margin',h:'잔여/부족',w:108,n:1,d:-1,v:x=>x.r.size.margin},
 {k:'cm',h:'통근',sub:'먼 곳',w:104,n:1,d:1,v:x=>x.r.commute},
 {k:'st',h:'역',sub:'거리 · 이름',w:118,n:1,d:1,v:x=>x.it.station?x.it.station.m:null},
 {k:'sc',h:'초등학교',sub:'거리 · 이름',w:122,n:1,d:1,v:x=>x.it.school?x.it.school.m:null},
 {k:'ps3',h:'어린이집·유치원',sub:'500m 안 · 가장 가까운 곳',w:150,n:1,d:-1,v:x=>x.it.ps3,v2:x=>x.it.ps3Near?x.it.ps3Near.m:null},
 {k:'pub',h:'국공립 어린이집',sub:'500m · 가장 가까운 곳',w:220,d:1,v:x=>ccPubM(x.it),v2:x=>{const c=ccOf(x.it);return c&&c.pub500!=null?-c.pub500:null},t:'서울시 어린이집 정보(서울 열린데이터광장) 공시 · 가장 가까운 국공립 어린이집 거리'},
 {k:'vl',h:'용적률',sub:'근거',w:136,n:1,d:1,v:x=>{const r=ltRef(x.it,'vlRat');return r?r.v:null}},
 {k:'pk',h:'주차',sub:'대/세대 · 근거',w:128,n:1,d:-1,v:x=>{const r=ltRef(x.it,'pk');return r?r.v:null}},
 {k:'score',h:'점수',w:88,n:1,d:-1,v:x=>x.r.score}];
const LT_W=LT_COLS.reduce((a,c)=>a+c.w,0);
const LT_EQ={score:'score:-1',price:':1',commute:'cm:1'};/* 기존 가격 버튼은 내 조건의 기준가 순(최근 실거래 열 자체 정렬과 구별) */
function ltEff(){if(LT.k)return {k:LT.k,d:LT.d};const m=(LT_EQ[S.f.sort]||LT_EQ.score).split(':');return {k:m[0]||null,d:+m[1]}}
/* render()에서 pass.sort(key) 바로 뒤: 점수 순위 매기고, 머리글 정렬이 있으면 다시 정렬 */
function ltSort(pass){LT.last=pass;pass.slice().sort((a,b)=>b.r.score-a.r.score).forEach((x,i)=>{x.rk=i+1});
 if(!LT.k)return;const c=LT_COLS.find(z=>z.k===LT.k);if(!c)return;const d=LT.d;
 pass.sort((a,b)=>{const va=c.v(a),vb=c.v(b),na=ltN(va),nb=ltN(vb);
  if(na||nb){if(na&&nb)return b.r.score-a.r.score;return na?1:-1}/* 빈 값은 방향과 관계없이 맨 아래 */
  let r=c.s?String(va).localeCompare(String(vb),'ko'):va-vb;r*=d;if(r)return r;
  if(c.v2){const a2=c.v2(a),b2=c.v2(b);if(ltN(a2)!==ltN(b2))return ltN(a2)?1:-1;if(!ltN(a2)&&a2!==b2)return a2-b2}
  return b.r.score-a.r.score})}
const ltCols=()=>'<colgroup>'+LT_COLS.map(c=>'<col style="width:'+c.w+'px">').join('')+'</colgroup>';
function ltHead(){const e=ltEff();
 return '<tr>'+LT_COLS.map((c,i)=>{const on=e.k===c.k,srt=on?(e.d>0?'ascending':'descending'):'none',h=typeof c.h==='function'?c.h():c.h;
  return '<th scope="col" class="'+(c.n?'n ':'')+(i===0?'lt-rk':i===1?'lt-nm':'')+'" aria-sort="'+srt+'"><button type="button" data-lt-k="'+c.k+'" title="'+esc((c.t?c.t+' · ':'')+h+' 기준으로 정렬 (다시 누르면 반대 순서)')+'"><span class="lt-hl">'+esc(h)+(c.sub?'<small>'+esc(c.sub)+'</small>':'')+'</span><i class="lt-ar" aria-hidden="true">'+(on?(e.d>0?'▲':'▼'):'')+'</i></button></th>'}).join('')+'</tr>'}
const ltF2=v=>v==null||!isFinite(v)?'—':v.toFixed(1);
function ltScoreTip(r){const n=['미래가치','육아·학군','가격·대출','교통·통근','생활·주차'];const m=window.BLDREF?BLDREF.missTxt(r,'all'):'';
 return n.map((x,i)=>x+' '+(r.s5[i]==null?'미확인':ltF2(r.s5[i]))).join(' · ')+(m?' · '+m:'')}
function ltPub(it){const CC=window.CHILDCARE,c=ccOf(it);
 if(!c||c.pub500==null){const wait=CC&&CC.done&&!CC.ok;return '<td class="lt-pub" title="'+(wait?'어린이집 공시 데이터 준비 중':CC&&CC.ok?'이 단지는 어린이집 공시 자료 없음':'')+'">—'+(wait?'<small>어린이집 공시 데이터 준비 중</small>':'')+'</td>'}
 const p=c.pubNear,R=CC.meta&&CC.meta.radius,mx=R&&R.max?R.max:2000,cc=p?CC.capCur(p):'';
 const l2=p?'가장 가까운 '+esc(p.nm||'')+' '+CC.dist(p.m)+(p.ext?' <span class="tag b-green ccp-ext">연장</span>':'')+(cc?' · '+cc:''):(mx/1000)+'km 안 국공립 없음';
 const tip='국공립 어린이집 500m '+c.pub500+'곳'+(c.pub1k!=null?' · 1km '+c.pub1k+'곳':'')+(p?' · 가장 가까운 '+(p.nm||'')+' '+CC.dist(p.m)+(cc?' · '+cc:'')+(p.ext?' · 연장보육':'')+(p.spec?' · '+p.spec:''):'')+(CC.meta&&CC.meta.dataDate?' · 기준일 '+CC.meta.dataDate:'');
 return '<td class="lt-pub" title="'+esc(tip)+'">500m '+c.pub500+'곳<small>'+l2+'</small></td>'}
function ltRow(x){const it=x.it,r=x.r,s=r.size,rc=s.recent||{},sm=v=>'<small>'+v+'</small>';
 const map='https://map.kakao.com/link/map/'+encodeURIComponent(it.nm)+','+it.y+','+it.x;
 let wb='';if(window.TSR&&TSR.badge){const i2=it.inDb===undefined?Object.assign({},it,{inDb:true}):it;wb=TSR.badge(i2,{rk:TSR.list(i2,s)})}
 const recent=ltRecent(s);
 const pTip='자금 계산 기준: '+ltBL()+' '+fmt(s.P)+' · 6개월 '+s.n+'건'+(rc.d&&recent!=null?' · 최근 '+rc.d+' '+rc.f+'층 '+fmt(recent):'')+(s.n<3?' · 거래 3건 미만(가격 표본 적음)':'');
 const pSub='<span class="'+(s.n<3?'lt-few':'')+'">거래 '+s.n+'건</span>'+(rc.d?' · '+esc(rc.d.slice(2).replace(/-/g,'.')):'');
 const nr=it.ps3Near,st=it.station,sc=it.school,fna=!!(window.BLDREF&&BLDREF.futNA&&BLDREF.futNA(r));
 const td=(c,h,t)=>'<td class="'+c+'"'+(t?' title="'+esc(t)+'"':'')+'>'+h+'</td>';
 return '<tr data-g="'+s.grp+'" data-lt-id="'+esc(it.id)+'">'+
  td('n lt-rk',x.rk)+
  td('lt-nm','<div class="lt-n1"><b title="'+esc(it.nm)+'">'+esc(it.nm)+'</b><a class="lt-map" href="'+map+'" target="_blank" rel="noopener" title="카카오맵에서 위치 보기">지도</a></div><div class="lt-n2"><span class="tag '+GL[s.grp][1]+'">'+GL[s.grp][0].replace(/^[①②③] /,'')+'</span>'+wb+cmpBtn(it)+'</div>')+
  td('',esc(it.gu)+sm(esc(it.dong)))+
  td('n',it.year+'년')+
  td('n',(it.hhld||0).toLocaleString())+
  td('n',SD_SIZE_LABEL[s.b]+(rc.ar?sm('전용 '+rc.ar+'㎡'):''))+
  td('n',(recent==null?'—':fmt(recent))+sm(pSub),pTip)+
  td('n',fmt(s.need))+
  td('n lt-mg',signed(s.margin))+
  td('n lt-cm',cm(it,r))+
  td('n',st?st.m.toLocaleString()+'m'+sm(esc(st.n)):'—',st?st.n:'')+
  td('n',sc?sc.m.toLocaleString()+'m'+sm(esc(sc.n.replace(/^서울/,''))):'—',sc?sc.n:'')+
  td('n',it.ps3!=null?it.ps3+'곳'+sm(nr&&nr.m!=null?'가장 가까운 곳 '+nr.m.toLocaleString()+'m':'—'):'—',nr&&nr.n?'가장 가까운 어린이집·유치원: '+nr.n+' '+nr.m+'m':'')+
   ltPub(it)+
  td('n lt-ref',window.BLDREF?BLDREF.html(it,'vlRat'):it.vlRat!=null?(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%'):'—')+
  td('n lt-ref',window.BLDREF?BLDREF.html(it,'pk',{fmt:v=>v+'대'}):it.pkPerHh!=null?it.pkPerHh+'대':'—')+
  td('n v-score','<b>'+r.score.toFixed(1)+'</b>'+(fna?'<small class="cl-na">미래가치 미확인</small>':''),ltScoreTip(r))+'</tr>'}
/* 표 HTML: 안내 줄 + 머리글 표(sticky) + 본문 표(가로 스크롤). 본문 표에도 화면에 안 보이는 머리글(스크린리더용) */
function ltHtml(pass){const old=document.querySelector('#sdList .lt-tw');if(old)LT.sx=old.scrollLeft;
 const st='style="width:'+LT_W+'px"',hd=ltHead(),e=ltEff();
 return '<div class="lt-wrap">'+
  '<div class="lt-hd"><table class="lt lt-h" '+st+' role="presentation">'+ltCols()+'<thead>'+hd+'</thead></table></div>'+
  '<div class="lt-tw" tabindex="0" aria-label="서울 후보 단지 표 (좌우로 스크롤)"><table class="lt lt-b" '+st+'>'+ltCols()+
  '<thead class="lt-sr"><tr>'+LT_COLS.map(c=>'<th scope="col" aria-sort="'+(e.k===c.k?(e.d>0?'ascending':'descending'):'none')+'">'+esc(typeof c.h==='function'?c.h():c.h)+'</th>').join('')+'</tr></thead><tbody>'+
  pass.slice(0,S.limit).map(ltRow).join('')+'</tbody></table></div></div>'}
/* render() 끝: 정렬 버튼 상태, 가로 위치 맞춤·복원, 머리글 포커스 복원 */
function ltAfter(){const e=ltEff();
 document.querySelectorAll('#seoul [data-sd="sort"]').forEach(b=>{const on=LT.k?LT_EQ[b.dataset.v]===e.k+':'+e.d:S.f.sort===b.dataset.v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 const w=document.querySelector('#sdList .lt-wrap');if(!w)return;const hd=w.querySelector('.lt-hd'),tw=w.querySelector('.lt-tw');
 const mark=()=>w.classList.toggle('lt-sx',tw.scrollLeft>2);
 const sync=(a,b)=>()=>{if(Math.abs(b.scrollLeft-a.scrollLeft)>0.5)b.scrollLeft=a.scrollLeft;LT.sx=a.scrollLeft;mark()};
 hd.addEventListener('scroll',sync(hd,tw),{passive:true});tw.addEventListener('scroll',sync(tw,hd),{passive:true});
 if(LT.sx){tw.scrollLeft=LT.sx;hd.scrollLeft=tw.scrollLeft}mark();
 if(LT.fk){const b=hd.querySelector('[data-lt-k="'+LT.fk+'"]');LT.fk=null;if(b)try{b.focus({preventScroll:true})}catch(_){}}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#sdList [data-lt-k]');if(!b)return;e.preventDefault();
 const k=b.dataset.ltK,c=LT_COLS.find(z=>z.k===k);if(!c)return;const cur=ltEff();LT.d=cur.k===k?-cur.d:c.d;LT.k=k;LT.fk=k;render()});
/* 기존 '정렬' 버튼: 누르면 표 정렬 해제(버튼 기준). 캡처 단계라 기존 처리(render)보다 먼저 */
{const sec=$('seoul');if(sec)sec.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-sd="sort"]'))LT.k=null},true)}
if(LT.mq){const f=()=>{if(S.data)render()};LT.mq.addEventListener?LT.mq.addEventListener('change',f):LT.mq.addListener&&LT.mq.addListener(f)}
/* 시험·다른 섹션용(읽기): 상태, 열 키, 정렬, 지금 순서의 정렬값·id */
window.SD_LIST={state:()=>({k:LT.k,d:LT.d,sx:LT.sx,pc:ltPC(),eff:ltEff(),n:LT.last?LT.last.length:0}),vals:k=>{const c=LT_COLS.find(z=>z.k===k);return c&&LT.last?LT.last.map(x=>c.v(x)):[]},ids:()=>LT.last?LT.last.map(x=>String(x.it.id)):[],cols:()=>LT_COLS.map(c=>c.k),sort:(k,d)=>{LT.k=k||null;LT.d=d||(LT_COLS.find(z=>z.k===k)||{}).d||-1;render()}};
function render(){if(!S.data)return;const o=money(),f=S.f;
$('sdCond').innerHTML='';
const ceil=(S.data.priceCeiling||120000)/1e4,flo=(S.data.priceFloor||0)/1e4,rg=flo?flo+'억~'+ceil+'억':ceil+'억 이하';document.querySelectorAll('[data-sd-range]').forEach(e=>{e.textContent=rg});let maxP=0;for(let p=1;p<=30;p+=.01){if(sdMoney(p,o).margin+o.tol>=0)maxP=p}
if(maxP>ceil)$('sdCond').innerHTML='<b>지금 조건으로는 약 '+fmt(maxP)+'까지 살 수 있지만, 데이터에는 면적대 중위가 '+rg+' 단지만 있어 더 비싼 단지는 빠져 있습니다.</b>';
else if(flo&&maxP<flo)$('sdCond').innerHTML='데이터는 면적대 중위가 '+rg+' 단지만 담고 있어, 지금 조건(약 '+fmt(maxP)+'까지, \'조금 부족\' 포함)으로는 ① 바로 가능 단지가 적거나 없을 수 있습니다.';
const groups=f.show3?[1,2,3]:[1,2];
const pr=prGet();const all=S.data.items.map(it=>({it,r:sdScore(it,{...o,minArea:f.minArea,pr})})).filter(x=>x.r);prPaint(pr,all.length);
const passAll=all.filter(x=>sdPass(x.it,x.r,{minHh:f.minHh,schoolMax:f.schoolMax,stationMax:f.stationMax,vlMax:f.vlMax,commuteMax:f.commuteMax,estSlack:15,groups}));
const guCnt={};passAll.forEach(x=>{guCnt[x.it.gu]=(guCnt[x.it.gu]||0)+1});paintGu(guCnt);
const pass=guSel.size?passAll.filter(x=>guSel.has(x.it.gu)):passAll;
if(guSel.size)$('sdCond').innerHTML+=($('sdCond').innerHTML?' · ':'')+'지역 <b>'+esc(guLabel())+'</b>';
const key={score:(a,b)=>b.r.score-a.r.score,price:(a,b)=>a.r.size.P-b.r.size.P||b.r.score-a.r.score,commute:(a,b)=>a.r.commute-b.r.commute||b.r.score-a.r.score}[f.sort];pass.sort(key);ltSort(pass);
const cnt=g=>pass.filter(x=>x.r.size.grp===g).length,ver=pass.filter(x=>x.r.verified).length;
const top=pass.slice().sort((a,b)=>b.r.score-a.r.score)[0];const m=S.meta;
let topHtml=top?'<span class="tag b-blue">지금 조건 점수 1위</span><span class="big">'+esc(top.it.nm)+'</span><small>'+esc(top.it.gu+' '+top.it.dong)+' · '+SD_SIZE_LABEL[top.r.size.b]+' '+fmt(top.r.size.P)+(window.TS?TS.nb(top.r.size.n):'')+' · '+signed(top.r.size.margin)+' · 점수 '+top.r.score.toFixed(1)+'</small>':'<span class="tag">지금 조건 점수 1위</span><span class="big">후보 없음</span><small>필터를 넓히거나 \'③ 예산 초과까지\'를 눌러 보세요.</small>';
$('sdSummary').innerHTML='<div class="card rc-top sd-top">'+topHtml+'</div>'+
'<div class="card rc-cnt"><span class="tag">조건 통과</span><span class="big">'+pass.length+'개</span><small>① '+cnt(1)+' · ② '+cnt(2)+(f.show3?' · ③ '+cnt(3):'')+(guSel.size?' · '+esc(guLabel())+' (서울 전체 '+passAll.length+'개)':'')+'</small></div>'+
'<div class="card rc-cnt"><span class="tag b-green">통근 네이버 07:30 출발 기준</span><span class="big">'+ver+'개</span><small>통과 단지 중 · 나머지는 직선거리 추정</small></div>'+
'<div class="card rc-cnt"><span class="tag b-grey">데이터 기준</span><span class="big" style="font-size:18px">'+(m&&m.generatedAtKST?esc(m.generatedAtKST.slice(5).replace('-','.')):'-')+'</span><small>'+(m&&m.window?'계약 '+esc(m.window.from.slice(2).replace(/-/g,'.'))+'~'+esc(m.window.to.slice(2).replace(/-/g,'.'))+' · ':'')+'후보 '+S.data.items.length+'개 중</small></div>';
$('sdList').innerHTML=pass.length?ltPC()?ltHtml(pass):(window.TS?TH.replace('<div>6개월 중위가</div>','<div>'+TS.bl()+'</div>'):TH)+pass.slice(0,S.limit).map(row).join(''):'<div class="rc-empty">'+(guSel.size&&passAll.length?'고른 구('+esc(guLabel())+')에는 지금 조건에 맞는 단지가 없습니다. 구를 더 고르거나 \'서울 전체\'를 누르세요. 서울 전체로는 '+passAll.length+'개입니다.':'지금 조건에 맞는 단지가 없습니다. 가격 범위나 초등학교·지하철역 거리, 통근 상한을 넓혀 보세요.')+'</div>';
const more=$('sdMore');more.hidden=pass.length<=S.limit;more.textContent='더 보기 (+'+Math.min(50,Math.max(0,pass.length-S.limit))+') · 지금 '+Math.min(S.limit,pass.length)+' / '+pass.length+'개';ltAfter()}
document.querySelectorAll('#seoul [data-sd]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.sd;let v=b.dataset.v;S.f[k]=k==='sort'?v:+v;S.limit=50;
document.querySelectorAll('#seoul [data-sd="'+k+'"]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});render()}));
$('sdMore').addEventListener('click',()=>{S.limit+=50;render()});
/* v7: 가격 범위 메뉴(#sdPr). 값은 PREFS.pMin/pMax(억, 저장·조건 링크 포함), 없으면 이 화면 안에서만 */
let prLocal=[1,100];
function prGet(){const P=window.PREFS;if(P&&P.ready){const p=P.get();if(p.pMin!=null&&p.pMax!=null)return [p.pMin,p.pMax]}return prLocal.slice()}
function prSet(a,b){a=Number(a);b=Number(b);if(!isFinite(a)||!isFinite(b))return;a=Math.max(0,Math.min(100,a));b=Math.max(0,Math.min(100,b));if(a>b){const t=a;a=b;b=t}
 const P=window.PREFS;if(P&&P.ready&&'pMin' in (P.DEFAULTS||{}))P.set({pMin:a,pMax:b},'ui');else{prLocal=[a,b];S.limit=50;render()}}
const prTxt=n=>String(Math.round(n*100)/100);
function prPaint(pr,n){const box=$('sdPr');if(!box)return;
 box.querySelectorAll('[data-sd-pr]').forEach(b=>{const v=b.dataset.sdPr.split('-').map(Number),on=v[0]===pr[0]&&v[1]===pr[1];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 [['sdPrMin',pr[0]],['sdPrMax',pr[1]]].forEach(([id,v])=>{const e=$(id);if(e&&document.activeElement!==e&&Number(e.value)!==v)e.value=prTxt(v)});
 const nt=$('sdPrNote');if(nt)nt.textContent=prTxt(pr[0])+'억~'+prTxt(pr[1])+'억 · '+(window.TS?TS.bl():'6개월 중위가')+' 기준 · 이 범위에 거래 2건 이상 면적대가 있는 단지 '+n.toLocaleString()+'개 (후보 '+S.data.items.length.toLocaleString()+'개 중, 다른 조건 적용 전)'}
{const box=$('sdPr');if(box){box.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sd-pr]');if(!b)return;const v=b.dataset.sdPr.split('-');prSet(v[0],v[1])});
 const onIn=()=>{const a=$('sdPrMin'),b=$('sdPrMax');if(!a||!b||String(a.value).trim()===''||String(b.value).trim()==='')return;prSet(a.value,b.value)};
 ['sdPrMin','sdPrMax'].forEach(id=>{const e=$(id);if(!e)return;e.addEventListener('change',onIn);e.addEventListener('keydown',ev=>{if(ev.key==='Enter')onIn()})})}}
if(window.PREFS&&PREFS.onChange)PREFS.onChange((p,changed)=>{if(changed&&(changed.includes('pMin')||changed.includes('pMax'))&&S.data){S.limit=50;render();
 /* v7-B: 대표 평형을 쓰는 다른 섹션(input 이벤트로만 다시 그리는 #evaluate·#money·선택 단지 화면)도 다시 그림 */
 const c=$('cash');if(c)c.dispatchEvent(new Event('input',{bubbles:true}));if(window.CMPV&&CMPV.later)CMPV.later()}});
buildGu();paintGu({});
$('sdGu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
if(b.hasAttribute('data-gu-all'))guSel.clear();
else if(b.dataset.gu){const g=b.dataset.gu;guSel.has(g)?guSel.delete(g):guSel.add(g)}
else if(b.dataset.reg){const gs=SD_REG.find(r=>r[0]===b.dataset.reg)[1];if(gs.every(g=>guSel.has(g)))gs.forEach(g=>guSel.delete(g));else gs.forEach(g=>guSel.add(g))}
if(guSel.size===25)guSel.clear();saveGu();S.limit=50;render()});
window.SD_GU={get:()=>[...guSel],set:a=>{guSel=new Set((a||[]).filter(x=>SD_REG.some(r=>r[1].includes(x))));if(guSel.size===25)guSel.clear();S.limit=50;paintGu({});render()}};/* v6: PREFS.gu 연결 */
/* v4.2: 이 섹션의 자금 입력칸을 자금계획(#money)·'조금 부족' 허용폭(#recommend)과 양방향 연결 */
[['sdCash','cash'],['sdReserve','reserve'],['sdLtv','ltv'],['sdTol','rcTol']].forEach(([a,b])=>{const A=$(a),B=$(b);if(!A||!B)return;A.value=B.value;
A.addEventListener('input',()=>{B.value=A.value;B.dispatchEvent(new Event('input',{bubbles:true}))});B.addEventListener('input',()=>{if(A.value!==B.value)A.value=B.value})});
let q=0;const later=()=>{if(q)return;q=setTimeout(()=>{q=0;render()},30)};
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight],[data-rcw]')||['cash','ltv','reserve','rcCash','rcLtv','rcReserve','rcTol'].includes(t.id)))later()});
const rs=$('rcSummary');if(rs&&window.MutationObserver)new MutationObserver(later).observe(rs,{childList:true});
if(window.CHILDCARE&&CHILDCARE.ready)CHILDCARE.ready.then(()=>{if(S.data)render()});/* 어린이집 공시 읽힌 뒤 표·카드 다시 그림(점수·필터·정렬 기준은 그대로) */
Promise.resolve().then(()=>{S.data=window.SEOUL_DATA.candidates;S.meta=window.SEOUL_DATA.meta;render()})})();

;

