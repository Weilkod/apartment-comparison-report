/* v5-C: 나머지 메뉴 공용 도우미 window.CMPV
   - 선택 단지(window.CMP) 기준 자동 표, 기존 4개 단지 조사(.cmp-cur)는 기존 단지가 선택돼 있을 때만 보이고
     표의 행·카드는 선택된 기존 단지만 남긴다(첫 칸 이름 또는 .cx-<key> 표시로 판별) */
(()=>{const C=window.CMP;if(!C)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eok=man=>(Math.round(man/100)/100).toFixed(2)+'억';
const fmt=n=>Number.isFinite(n)?(Math.round(n*100)/100).toFixed(2)+'억':'—';
const NAMES=window.REPORT_DATA.legacy.complexAliases;
function keyOfText(t){t=String(t||'').replace(/\s+/g,' ').trim();for(const k in NAMES)if(NAMES[k].some(n=>t.startsWith(n)))return k;return null}
function keyOfEl(el){const m=el.querySelector('[class*="cx-"]');if(m){const k=[...m.classList].map(c=>c.slice(3)).find(c=>NAMES[c]);if(k)return k}
 const h=el.querySelector('h3,td');return h?keyOfText(h.textContent):null}
/* 기존 단지 선택 상태 */
function origSel(){return new Set(C.items().filter(it=>it.origKey).map(it=>it.origKey))}
/* 대표 면적대: #seoul과 같은 식(sdPickSize). 거래 2건 미만뿐이면 범위 안 면적대 중 가장 싼 것 */
function inRange(it){return (it.sizes||[]).filter(s=>s.inRange!==false)}
function money(){return window.SD?window.SD.money():null}
function pick(it,o){o=o||money();const S=window.SD;let s=S&&o?S.sdPickSize(it,{...o,minArea:59}):null;
 if(!s){const r=inRange(it).slice().sort((a,b)=>a.med-b.med)[0];if(r){s={...r,P:r.med/1e4};if(S&&o)Object.assign(s,S.sdMoney(s.P,o))}}return s||null}
function walk(m){return m==null?'—':Math.max(1,Math.round(m/80))+'분'}
function km(m){return m==null?'—':(m/1000).toFixed(1)+'km'}
function stName(it){return it.station&&it.station.n?String(it.station.n):'—'}
function naver(it){return 'https://map.naver.com/p/search/'+encodeURIComponent([it.gu,it.dong,it.label||it.name].filter(Boolean).join(' '))}
function nameCell(it){return '<span class="'+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.label||it.name)+'</span>'}
function noDb(its){const n=its.filter(it=>!it.inDb);return n.length?'<p class="small">서울 후보 DB에 없는 단지('+n.map(it=>esc(it.name)).join(', ')+')는 자동 표에서 빠집니다.</p>':''}
function cmTxt(it){const c=window.COMMUTE&&COMMUTE.get(it);if(!c||c.src==='est')return '<span class="tag b-grey">조회 전</span>';return '뚝섬 '+c.ttuk+'분 · 봉은사 '+c.bong+'분'}
/* 기존 4개 조사 블록 표시/필터 */
let wasDefault=null;
function curated(){const sel=origSel(),def=C.isDefault();
 document.querySelectorAll('.cmp-cur').forEach(d=>{d.hidden=!sel.size;if(wasDefault!==def&&d.tagName==='DETAILS')d.open=def&&!d.classList.contains('keep-closed');
  const s=d.querySelector(':scope>summary .cur-n');if(s)s.textContent=sel.size<4?' · 선택된 '+sel.size+'개만 표시':''});
 document.querySelectorAll('.cmp-cur tr, .cmp-cur .card, .cmp-cur .child-box, .cmp-cur .barrow').forEach(el=>{if(el.closest('.cmp-cur-all'))return;
  let k=el.dataset.ok;if(k===undefined){k=el.matches('tr')?keyOfText((el.querySelector('td')||{}).textContent):keyOfEl(el);if(!k&&el.matches('.barrow')){const m=[...el.classList].find(c=>c.startsWith('cx-'));k=m?m.slice(3):''}el.dataset.ok=k||''}
  if(k)el.hidden=!sel.has(k)});
 wasDefault=def}
/* 머리말 문구 */
function header(){const n=C.items().length;
 document.title='우리집 찾기'}
const fns=[];
function onAll(fn){fns.push(fn)}
function run(){header();curated();fns.forEach(f=>{try{f(C.items())}catch(e){console.error(e)}});if(C.paintToggles)C.paintToggles()}
let q=0;const later=()=>{if(q)return;q=setTimeout(()=>{q=0;run()},40)};
const MONEY_IDS=['cash','ltv','rate','reserve','rcCash','rcLtv','rcRate','rcReserve','rcTol','sdCash','sdReserve','sdLtv','sdTol'];
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight],[data-rcw]')||MONEY_IDS.includes(t.id)))later()});
C.onChange(later);C.ready.then(later);
window.CMPV={esc,eok,fmt,inRange,pick,money,walk,km,stName,naver,nameCell,noDb,cmTxt,origSel,onAll,run,later,keyOfText}})();

;

