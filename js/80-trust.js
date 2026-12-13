/* v6 L-menu: 섹션 번호 배지, 보유자금 문구(PREFS), 지도 단지 카드+상세 한 카드로 */
(()=>{const $=id=>document.getElementById(id);
/* 1) 섹션 제목 번호 = 상위 메뉴 번호(h2 속성이라 다른 스크립트가 h2 글자를 바꿔도 유지) */
const G={prefs:0,seoul:1,explore:1,summary:2,matrixSec:2,recommend:2,nvMap:2,price:3,money:3,map:4,life:4,rebuild:5,projects:5,upgrade:5,evaluate:6,inspection:6,decision:6,sources:7,data:7};
Object.keys(G).forEach(id=>{const s=$(id);const h=s&&s.querySelector('h2');if(h)h.setAttribute('data-nv',String(G[id]))});
/* 2) 머리말·#money 제목의 보유자금 = PREFS.cash */
const fmt=v=>{const n=Math.round((+v||0)*100)/100;return n+'억원'};
function cash(){if(!window.PREFS||!PREFS.get)return;const c=PREFS.get().cash;document.querySelectorAll('.nv-cash').forEach(e=>{const t=fmt(c);if(e.textContent!==t)e.textContent=t})}
document.addEventListener('prefs:change',cash);cash();
/* 3) #nvMap: 선택한 단지 카드 바로 아래에 상세(면적대별 시세·링크)를 붙여 한 카드처럼(DOM 이동 없이 CSS order) */
const pl=$('propertyList'),sd=$('selectedDetails');
function arrange(){if(!pl||!sd)return;const cs=[...pl.children];let at=-1;
 cs.forEach((c,i)=>{const o=String(i*2);if(c.style.order!==o)c.style.order=o;if(c.classList.contains('selected'))at=i});
 const so=String(at>=0?at*2+1:cs.length*2+1);if(sd.style.order!==so)sd.style.order=so;
 const inl=at>=0;if(sd.classList.contains('nv-inline')!==inl)sd.classList.toggle('nv-inline',inl)}
if(pl&&sd){new MutationObserver(arrange).observe(pl,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});new MutationObserver(arrange).observe(sd,{childList:true});arrange()}
})();

;

/* v6 L-trust T3-2 리스크 통합 + T3-3 통근 연결 (MX 다음에 로드)
   - 모든 ⚠는 window.MX.risks(it) 한 규칙(L-matrix mx_risk.js)에서 나옴. 여기서는 통근만 COMMUTE.get으로 바꿔 끼우는 래핑(원본 파일 수정 없음)
   - TSR.badge(it): 단지명 옆 '⚠ n'(항상 보임) + 누르면 상세 한 줄
   - #summary(결론 카드, MX.ctx) · #inspection(inspLi) · #evaluate 단점(minus) · #seoul 배지(seoulFlags) · #matrix 머리칸이 같은 결과를 씀 */
(()=>{const MX=window.MX,CM=window.COMMUTE,TS=window.TS;if(!MX||!MX.risks||!CM||!TS)return;
const esc=TS.esc;
/* 1) 통근: 비교표·결론 카드·⚠가 같은 COMMUTE.get */
const origRisks=MX.risks;
MX.commute=CM.get;
MX.risks=function(it,o){o=o||{};const c=o.commute!==undefined?o.commute:CM.get(it);
 const out=origRisks(it,Object.assign({},o,{commute:c}));
 return out};
MX.warnCount=it=>MX.risks(it).filter(r=>r.level==='warn').length;
/* 2) 배지 */
const open=new Set();
function list(it,size){try{return MX.risks(it,size!==undefined?{size}:undefined)}catch(e){console.error(e);return []}}
function badge(it,o){o=o||{};const rk=o.rk||list(it,o.size),w=rk.filter(r=>r.level==='warn'),k=String(it.id),on=open.has(k);
 if(o.plain)return '<span class="ts-rk'+(w.length?'':' ts-rk-0')+'"><span class="ts-rk-b" title="⚠ 개수(자동 점검)">⚠ '+w.length+'</span></span>';
 const line=rk.length?rk.map(r=>(r.level==='warn'?'⚠ ':'')+r.text).join(' · '):'자동 점검 약점 없음';
 return '<span class="ts-rk'+(w.length?'':' ts-rk-0')+'"><button type="button" class="ts-rk-b" data-ts-rk="'+esc(k)+'" aria-expanded="'+on+'" title="'+esc(w.length?'⚠ '+w.length+'개 · 눌러서 상세':'⚠ 없음')+'">⚠ '+w.length+'</button>'+
  '<span class="ts-rk-d"'+(on?'':' hidden')+'>'+esc(line)+'</span></span>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ts-rk]');if(!b)return;e.preventDefault();e.stopPropagation();
 const k=b.dataset.tsRk,on=!open.has(k);on?open.add(k):open.delete(k);
 document.querySelectorAll('[data-ts-rk="'+(window.CSS&&CSS.escape?CSS.escape(k):k)+'"]').forEach(x=>{x.setAttribute('aria-expanded',on);const d=x.nextElementSibling;if(d)d.hidden=!on})},true);
/* 3) 섹션별 */
function minus(it,r){const rk=list(it,r&&r.size?r.size:undefined);return rk.slice(0,5).map(x=>(x.level==='warn'?'⚠ ':'')+esc(x.text))}
function seoulFlags(it,r){if(it.inDb===undefined)it=Object.assign({},it,{inDb:true});/* #seoul 목록 = 서울 후보 DB 항목 */const rk=list(it,r&&r.size);return CM.tag(it)+badge(it,{rk})}
function inspLi(it){const rk=list(it);
 return '<li><span class="'+esc(it.cls)+'"><i class="cx-dot"></i><b>'+esc(it.label||it.name)+'</b></span> '+badge(it,{rk,plain:true})+' · '+(rk.length?rk.map(x=>(x.level==='warn'?'⚠ ':'')+esc(x.text)).join(' · '):'자동 점검 약점 없음')+'</li>'}
function rule(){const p=MX.prefs();return '면적대 거래 3건 미만, 대표 면적 저층 비중 50% 이상, 기준가 15억 초과, 스트레스 DSR 40% 초과, 통근 '+p.commuteMax+'분 초과, 역 '+p.stationMax+'m 초과, 초등학교 '+p.schoolMax+'m 초과, '+p.minHh+'세대 미만, 30년 도래 5년 넘게 남음, 용적률 300% 이상'}
function inspNote(){return ''}
window.TSR={badge,list,minus,seoulFlags,inspLi,inspNote,rule,open};
/* 4) 다시 그리기: 이미 그려진 섹션을 새 규칙으로(#seoul은 #recommend 요약 변경을 보고 다시 그림) */
function rerender(){try{window.CMP_REC&&CMP_REC();window.CMP_EVAL&&CMP_EVAL();window.CMPV&&CMPV.later&&CMPV.later();MX.later&&MX.later()}catch(e){console.error(e)}}
if(CM.reset)CM.reset();
rerender();
/* 내 조건(기준가·상한 등)이 바뀌면 #money·#evaluate·#inspection도 다시(기존에는 자금 입력칸 input에만 반응) */
let q=0;document.addEventListener('prefs:change',()=>{if(q)return;q=setTimeout(()=>{q=0;rerender()},80)});
})();

;

/* v6 L-trust T3-4 갈아타기(#upgrade): 매수 후보 = 지금 비교 단지(window.CMP) × 범위 안 면적대, 가격 = 내 조건 기준가(TS.P)
   대출 실행액 = PREFS.money(P).loan (#money·비교표·#recommend와 같은 값). 비교 단지가 바뀌면 후보도 바뀜.
   비교 단지에 가격 있는 면적대가 하나도 없으면 원래 4개 단지 고정 후보로 되돌림(기능 삭제 없음).
   upgrade() 본문은 patch.mjs가 'window.TSUP&&TSUP.ok()'일 때 TSUP.P()·TSUP.loan()·TSUP.maxLoan()을 쓰게 바꿈 */
(()=>{const $=id=>document.getElementById(id),sel=$('upChoice'),C=window.CMP,TS=window.TS,MX=window.MX;
if(!sel||!C||!TS)return;
const esc=TS.esc,fmt=n=>(Math.round(n*100)/100).toFixed(2)+'억';
const ORIG=sel.innerHTML,origVal=sel.value;
let opts=[],lastKey=null,loanDirty=false;
const money=P=>window.PREFS&&PREFS.money?PREFS.money(P):(MX&&MX.money?MX.money(P):null);
const SIZE={'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'};
function build(){const its=(C.items()||[]);const out=[];
 its.forEach(it=>{const rep=MX&&MX.rep?MX.rep(it):null;(it.sizes||[]).filter(s=>s.inRange!==false).sort((a,b)=>(C.order?C.order(a.b)-C.order(b.b):0)).forEach(s=>{const P=TS.P(s);if(!P)return;
  out.push({key:it.id+'|'+s.b,it,s,P,rep:!!(rep&&rep.b===s.b)})})});
 return out}
function cur(){const v=sel.value;if(!/^ts:/.test(v))return null;return opts[+v.slice(3)]||null}
function ok(){return !!cur()}
function P(){const o=cur();return o?o.P:0}
function loan(){const m=money(P());return m?(Math.round(m.loan*100)/100).toFixed(2):'0'}
function maxLoan(p){const m=money(p);return m?Math.round(m.loan*100)/100+.005:Math.min(p*.4,p<=15?6:p<=25?4:2)}
function note(){let n=$('tsUpNote');const w=$('upWarning');if(!n&&w){n=document.createElement('div');n.id='tsUpNote';n.className='note ts-up-note';w.parentNode.insertBefore(n,w)}
 if(!n)return;const o=cur();if(!o){n.innerHTML='비교 단지에 가격이 있는 면적대가 없어 기존 4개 단지 고정 후보로 계산합니다. <a href="#cmpPick">비교할 단지 고르기</a>';return}
 const m=money(o.P),pmt=m?m.pmt:0;
 n.innerHTML='<b>'+esc(o.it.name)+' '+(SIZE[o.s.b]||o.s.b)+'</b> '+fmt(o.P)+' <small>('+esc(TS.bl())+')</small>'+TS.nb(o.s.n)+' · 대출 '+fmt(m.loan)+' · 필요 자기자금 '+fmt(m.need)+' · <span class="'+(m.margin<0?'val-minus':'val-plus')+'"><span class="sign">'+(m.margin<0?'부족':'잔여')+'</span> '+fmt(Math.abs(m.margin))+'</span> · 월 원리금 약 '+Math.round(pmt).toLocaleString()+'만원'+
  '<br>'}
function fire(el){el.dispatchEvent(new Event('input',{bubbles:true}))}
function sync(force){opts=build();
 if(!opts.length){if(sel.innerHTML!==ORIG){sel.innerHTML=ORIG;sel.value=origVal;lastKey=null;sel.dispatchEvent(new Event('change',{bubbles:true}))}note();return}
 const keep=cur()?cur().key:lastKey;
 const html='<optgroup label="지금 비교 단지 · '+esc(TS.bl())+'">'+opts.map((o,i)=>'<option value="ts:'+i+'">'+esc(o.it.name)+' '+(SIZE[o.s.b]||o.s.b)+' · '+fmt(o.P)+TS.nt(o.s.n)+(o.rep?' · 대표':'')+'</option>').join('')+'</optgroup>';
 if(sel.innerHTML!==html)sel.innerHTML=html;
 let i=opts.findIndex(o=>o.key===keep);
 if(i<0){/* 기본: 비교표 1위 단지의 대표 면적 → 없으면 첫 후보 */
  let top=null;try{const c=MX&&MX.ctx?MX.ctx(C.items()):null;top=c&&c.list.filter(x=>x.a).sort((a,b)=>b.a.score-a.a.score)[0]}catch(e){}
  i=top?opts.findIndex(o=>o.it.id===top.it.id&&o.rep):-1;if(i<0)i=opts.findIndex(o=>o.rep);if(i<0)i=0}
 sel.value='ts:'+i;const k=opts[i].key,changed=k!==lastKey;lastKey=k;
 const L=$('upLoan');if(L&&(changed||force||!loanDirty)){const v=loan();if(L.value!==v){L.value=v}loanDirty=false}
 note();if(L)fire(L)}
const L=$('upLoan');if(L)L.addEventListener('input',e=>{if(e.isTrusted)loanDirty=true});
sel.addEventListener('change',()=>{if(ok()){lastKey=cur().key;loanDirty=false;const v=loan();if($('upLoan'))$('upLoan').value=v;note()}else note()});
let q=0;const later=f=>{if(q)return;q=setTimeout(()=>{q=0;try{sync(f)}catch(e){console.error(e)}},60)};
document.addEventListener('cmp:change',()=>later());document.addEventListener('prefs:change',()=>later(true));
if(C.ready&&C.ready.then)C.ready.then(()=>later());
window.TSUP={ok,P,loan,maxLoan,sync,opts:()=>opts.slice(),cur};
sync();
})();

;

/* v6 L-trust 섹션 보강(렌더 뒤 DOM 훅, 섹션 위치와 무관)
   - T3-3 #map '선택 단지 통근' 표 = COMMUTE.get (실측 우선, 추정 회색)
   - T3-5 예전 4개 단지 조사 블록(.cmp-cur): '해당: 묵동아이파크 1곳' 라벨, 해당 없으면 숨김(기존 curated()와 같은 조건)
   - T3-5 비교표 '가격 위치' 그룹에 12개월·최근 3개월 거래 수 줄 추가(있는 단지만·기준일). 전세가율·KB는 비교표에 이미 있음
   - T3-1 결론 카드 '종합 1위' 가격 옆 거래 수 */
(()=>{const C=window.CMP,V=window.CMPV,MX=window.MX,TS=window.TS,CM=window.COMMUTE;if(!C||!TS)return;
const esc=TS.esc,$=id=>document.getElementById(id);
const km=m=>m==null?'—':(m/1000).toFixed(1)+'km';
/* --- #map 통근 표 --- */
function mapCommute(its){const box=$('cmpStation');if(!box||!CM)return;
 const h=[...box.querySelectorAll('h3')].find(x=>/선택 단지 통근/.test(x.textContent));if(!h)return;
 const wrap=h.nextElementSibling,tb=wrap&&wrap.querySelector('table');if(!tb)return;
 h.innerHTML='선택 단지 통근 <span class="tag b-green">네이버 07:30 출발 기준</span>';
 tb.className='tbl t-gen t-gcm ts-gcm';
 tb.innerHTML='<thead><tr><th>단지</th><th>뚝섬역 직선</th><th>봉은사역 직선</th><th>통근(먼 곳)</th><th>뚝섬 · 봉은사</th><th>근거</th></tr></thead><tbody>'+its.map(it=>{const d=it.dist||[],c=CM.get(it);
  return '<tr class="'+(c&&c.src==='est'?'ts-est':'')+'"><td>'+(V?V.nameCell(it):esc(it.name))+'</td><td class="num">'+km(d[0])+'</td><td class="num">'+km(d[1])+'</td><td class="num"><b>'+(c?(c.src==='est'?'약 ':'')+c.min+'분':'—')+'</b></td><td class="num">'+(c&&c.ttuk!=null?c.ttuk+' · '+c.bong+'분':'—')+'</td><td>'+(c?'<span class="tag '+(c.src==='naver'?'b-green':'b-grey')+'" title="'+esc(CM.full(c))+'">'+esc(c.src==='naver'?'네이버 평일 '+(c.at||'07:30')+' 출발 기준':'직선거리 추정')+'</span>':'—')+'</td></tr>'}).join('')+'</tbody>';
 const p=wrap.nextElementSibling;if(p&&p.matches('p.small'))p.hidden=true,p.innerHTML='표시 규칙(비교표·점수·지도·서울 후보 공통): <b>네이버 지도 대중교통 평일 07:30 출발 기준</b>'+(window.COMMUTE&&COMMUTE.fullNote?COMMUTE.fullNote():'')+' → 없으면 직선거리 추정(회색, 실제와 크게 다를 수 있음). 심야·새벽 전용·맞춤 버스(N○○, 8○○○ 등)처럼 출근 시간에 탈 수 없는 경로는 뺐습니다.'}
/* --- 예전 4개 단지 조사 블록 라벨 --- */
function curLabel(its){const o=its.filter(it=>it.origKey),names=o.map(it=>it.label||it.name);
 document.querySelectorAll('.cmp-cur').forEach(d=>{const sm=d.querySelector(':scope>summary');if(!sm)return;
  if(!o.length){d.hidden=true;return}
  let l=sm.querySelector('.ts-cur-l');if(!l){l=document.createElement('span');l.className='tag b-blue ts-cur-l';sm.appendChild(l)}
  const t='해당: '+names.join('·')+' '+names.length+'곳';if(l.textContent!==t)l.textContent=t;
  const n=sm.querySelector('.cur-n');if(n&&n.textContent)n.textContent=''})}
/* --- 비교표 '가격 위치' 추가 줄 --- */
const MAN=window.REPORT_DATA.legacy.volumeNotes;
function trendOf(it,b){const T=(window.TREND&&TREND.data)||(window.SEOUL_DATA&&SEOUL_DATA.trend)||null;const a=T&&T.items&&T.items[it.id]&&T.items[it.id][b];
 if(!a||!a.length)return null;const q=a.slice().sort((x,y)=>String(x.p).localeCompare(String(y.p)));const last=q.slice(-4);
 return {y:last.reduce((s,x)=>s+(x.n||0),0),q:(q[q.length-1]||{}).n||0,asOf:(T.generatedAtKST||'').slice(0,10),p:(q[q.length-1]||{}).p}}
function mxRows(){const box=$('matrix');if(!box||!MX||!MX.ctx)return;const g=box.querySelector('tbody[data-g="price"]');if(!g||g.querySelector('.ts-mxrow'))return;
 const its=(C.items()||[]).slice(0,C.MAX||6);if(!its.length)return;const c=MX.ctx(its);
 const hid=!!(g.querySelector('.mx-sub-row')&&g.querySelector('.mx-sub-row').hidden);
 const cells=c.list.map(x=>{const b=x.s&&x.s.b;const t=b&&trendOf(x.it,b);
  if(t)return '<td class="mx-c">12개월 '+t.y+'건 · 최근 분기 '+t.q+'건<small class="mx-sub">'+esc(MX.SIZE[b]||b)+' · 분기 집계 '+esc(t.p||'')+(t.asOf?' · '+esc(t.asOf):'')+'</small></td>';
  return '<td class="mx-c"><span class="mx-na">자료 없음</span></td>'});
 if(!cells.some(h=>h.indexOf('mx-na')<0))return;
 const tr=document.createElement('tr');tr.className='mx-sub-row ts-mxrow';tr.hidden=hid;tr.innerHTML='<th scope="row" class="mx-k">12개월·최근 3개월 거래 수</th>'+cells.join('');
 g.appendChild(tr);const sm=g.querySelector('.mx-tog small');if(sm)sm.textContent='('+g.querySelectorAll('.mx-sub-row').length+'줄)'}
/* --- 결론 카드 1번 가격 옆 거래 수 --- */
function ccBadge(){const box=$('ccBox');if(!box||!MX||!MX.ctx)return;const card=box.querySelector('.cc-card');if(!card||card.querySelector('.ts-n'))return;
 const its=C.items()||[];if(!its.length)return;const best=MX.ctx(its).list.filter(x=>x.a).sort((a,b)=>b.a.score-a.a.score)[0];if(!best||!best.s)return;
 const sm=card.querySelector(':scope>small');if(sm)sm.insertAdjacentHTML('afterbegin',TS.nb(best.s.n).trim()+' ')}
function decorate(){try{mxRows();ccBadge()}catch(e){console.error(e)}}
if(window.MutationObserver){['matrix','ccBox'].forEach(id=>{const el=$(id);if(el)new MutationObserver(()=>decorate()).observe(el,{childList:true})})}
if(V&&V.onAll)V.onAll(its=>{mapCommute(its);curLabel(its)});
if(MX&&MX.onRender)MX.onRender(decorate);
decorate();if(V&&V.later)V.later();
window.TSSEC={mapCommute,curLabel,mxRows,ccBadge};
})();

;

/* v6 L-trust T3-6 결정 카드 3줄(#evaluate 맨 위). 단지별 카드:
   살 수 있나(부족/잔여·월 상환) / 살기 좋나(통근·학교·보육) / 손해 안 보나(미래가치·거래 수·⚠) + 현장 확인 3개
   계산은 비교표와 같은 MX.ctx(자금 PREFS.money, 기준가 PREFS.basis, 통근 COMMUTE, ⚠ MX.risks). 모바일은 옆으로 넘기기 */
(()=>{const C=window.CMP,MX=window.MX,TS=window.TS,CM=window.COMMUTE,sec=document.getElementById('evaluate');
if(!C||!MX||!MX.ctx||!TS||!sec)return;
const esc=TS.esc,fmt=MX.fmt,SIZE=MX.SIZE;
let box=document.getElementById('tsDecide');
if(!box){box=document.createElement('div');box.id='tsDecide';box.className='ts-dc';box.setAttribute('aria-live','polite');
 const bar=sec.querySelector(':scope>.cmp-bar'),head=sec.querySelector(':scope>.judge-head');
 if(bar)bar.after(box);else if(head)head.after(box);else sec.prepend(box)}
/* ⚠ 종류 → 현장에서 확인할 것 */
const CHECK={fewTrades:'거래가 적음 → 중개사에 최근 체결가·호가 2~3건 확인',lowShare:'저층 거래가 많음 → 희망 동·층 실거래 따로 확인',over15:'15억 초과 → 은행에 실제 대출 한도 확인',
 dsr:'DSR 초과 → 은행 사전 상담으로 실제 대출액 확인',commute:'통근 상한 초과 → 출근 시간에 직접 타 보기',commuteEst:'통근 추정값 → 07:30 출근길 직접 재기',
 station:'역이 멂 → 현관→역 실제 도보 시간',school:'초등학교가 멂 → 통학로·배정 학교 확인',hhld:'세대수 적음 → 관리비·장기수선충당금 확인',
 age30:'재건축 먼 단지 → 배관·누수·결로 상태 확인',vlHigh:'용적률 높음 → 재건축 기대 말고 리모델링·관리 상태 확인',vlNull:'용적률 미확인 → 건축물대장으로 확인',futNull:'용적률·대지지분 미확인 → 건축물대장·등기부로 확인',
 parking:'주차 부족 → 밤 9시 실제 주차 확인',rebuildStage:'정비사업 단계 → 구청·정보몽땅 공고 확인',noRange:'범위 안 면적대 없음 → 원하는 평형 매물 직접 확인',noDb:'자동 자료 없음 → 실거래·건축물대장 직접 확인'};
const BASE=['희망 동·층 최근 거래·매물 가격 확인','밤 9시 실제 주차 확인','엘리베이터·배관·누수·결로·층간소음 확인'];
function checks(rk){const out=[];rk.forEach(r=>{const k=String(r.key).split(':')[0],t=CHECK[k];if(t&&!out.includes(t))out.push(t)});BASE.forEach(t=>{if(out.length<3&&!out.includes(t))out.push(t)});return out.slice(0,3)}
const lv=(ok,warn)=>ok?'ts-ok':warn?'ts-bad':'ts-mid';
function card(x){const it=x.it,m=x.m,s=x.s,w=x.rk.filter(r=>r.level==='warn'),c=x.cm;
 const buy=m?'<span class="'+(m.margin<0?'val-minus':'val-plus')+'"><span class="sign">'+(m.margin<0?'부족':'잔여')+'</span> '+fmt(Math.abs(m.margin))+'</span> · 월 '+Math.round(m.pmt).toLocaleString()+'만원'+(m.dsrWarn?' <span class="tag warn">DSR 40% 초과</span>':'')+
  '<small>'+(SIZE[s.b]||s.b)+' '+fmt(x.pr.P)+' ('+esc(TS.bl())+')'+'</small>':'<span class="mx-na">가격 자료 없음</span>';
 const live=[c?'통근 '+(c.src==='est'?'<span class="ts-cm-est">직선거리 추정 약 '+c.min+'분</span>':'<span title="'+esc(CM?CM.full(c):'')+'">'+esc(CM?CM.shortTxt(c):c.min+'분')+'</span>'):'통근 —',
  it.school?'초등 '+it.school.m+'m':'초등 —',it.ps3!=null?'보육 '+it.ps3+'곳':'보육 —'].join(' · ');
 const p=x.p,liveBad=(c&&p.commuteMax&&c.min>p.commuteMax)||(it.school&&p.schoolMax&&it.school.m>p.schoolMax);
 const fut=!x.a?'—':x.a.s5[0]==null?'<span class="cl-na">미확인(용적률·대지지분 없음)</span>':x.a.s5[0].toFixed(1)+'/10'+(window.BLDREF&&BLDREF.missTxt(x.a,'fut')?' ('+BLDREF.missTxt(x.a,'fut')+')':'');
 const keep='미래가치 '+fut+' · '+(s?'거래 '+s.n+'건'+(s.n<3?' ⚠':''):'거래 —')+' · '+TSR_badge(it,x.rk);
 const ck=checks(x.rk);
 return '<article class="ts-dc-card '+esc(it.cls)+'"><h3><i class="cx-dot"></i>'+esc(it.name)+(x.rank?' <span class="ts-dc-rank">'+x.rank+'위</span>':'')+'</h3>'+
  '<dl><div class="'+lv(m&&m.margin>=0,m&&m.grp===3)+'"><dt>살 수 있나</dt><dd>'+buy+'</dd></div>'+
  '<div class="'+lv(!liveBad&&c&&c.src!=='est',liveBad)+'"><dt>살기 좋나</dt><dd>'+live+'</dd></div>'+
  '<div class="'+lv(!w.length,w.length>=3)+'"><dt>미래가치·위험</dt><dd>'+keep+'</dd></div></dl>'+
  '<div class="ts-dc-ck"><b>현장 확인</b><ol>'+ck.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol></div></article>'}
function TSR_badge(it,rk){return window.TSR?TSR.badge(it,{rk}):'⚠ '+rk.filter(r=>r.level==='warn').length}
function render(){const its=(C.items()||[]).slice(0,C.MAX||6);
 if(!its.length){box.innerHTML='';box.hidden=true;return}box.hidden=false;
 const c=MX.ctx(its),L=c.list.map(x=>Object.assign(x,{p:c.p})).sort((a,b)=>(a.rank||99)-(b.rank||99));
 box.innerHTML='<div class="ts-dc-head"><h3>결정 카드 <span class="tag b-blue">'+its.length+'개 단지</span></h3></div>'+
  '<div class="ts-dc-row">'+L.map(card).join('')+'</div>'}
MX.onRender(render);render();window.TSCARD={render};
})();

;

