/* v6-5 L65-nav R5: 2단 메뉴(v4.2 스크립트 대체). 보이는 섹션의 하위 메뉴를 강조하고 그 상위 메뉴를 펼친다
   - 기준선: 대상마다 실제 scroll-margin-top(계산값) + 12px. 화면 폭·고정 바 높이가 바뀌어도 매번 계산
   - 메뉴(상위·하위·하단) 클릭 → 스크롤이 멈출 때(scrollend 또는 150ms 정지)까지 누른 항목 고정. 페이지 끝이라 더 못 내려가도 누른 항목 유지
   - PC(≥1100px): 카테고리 이름 = 이동+펼침, 옆 화살표(.nv-tg) = 열고 닫기만. 스크롤은 현재 카테고리 펼침만 하고 다른 카테고리는 닫지 않음
   - 1099px 이하(위쪽 메뉴·하단 메뉴): 현재 카테고리 하나만 표시(기존 자동 전환) */
(()=>{const nav=document.querySelector('.toc');if(!nav||nav.dataset.nvNav)return;nav.dataset.nvNav='1';
const SLACK=12,QUIET=150,FIRST=400,MAXLOCK=4000;
const mq=window.matchMedia?matchMedia('(min-width:1100px)'):null;const isPC=()=>mq?mq.matches:window.innerWidth>=1100;
const tops=[...nav.querySelectorAll('.toc-top')],subs=[...nav.querySelectorAll('.toc-sub')],bn=[...document.querySelectorAll('.bottomnav a[data-g]')];
const byHref=h=>{if(!h||h[0]!=='#')return null;try{return document.getElementById(decodeURIComponent(h.slice(1)))}catch(e){return null}};
const links=[...nav.querySelectorAll('.toc-sub a[href^="#"]')];
const items=links.map(a=>({a,g:a.parentElement.dataset.g,t:byHref(a.getAttribute('href'))})).filter(x=>x.t);
if(!items.length)return;
const open=new Set();let cur=null,curG=null,lock=null,quietT=0,held=null,heldY=0,raf=0;
/* PC 화살표 버튼: 상위 링크를 .nv-row로 감싸고 옆에 button 추가(1099px 이하에서는 .nv-row가 display:contents라 기존 탭 그대로) */
const tg={};
const label=a=>[...a.childNodes].filter(n=>!(n.nodeType===1&&n.classList.contains('n'))).map(n=>n.textContent).join('').trim();
tops.forEach(a=>{const g=a.dataset.g,sub=subs.find(s=>s.dataset.g===g);if(g==null||!sub)return;
 if(!sub.id)sub.id='nvSub'+g;
 let row=a.parentElement;if(!row.classList.contains('nv-row')){row=document.createElement('div');row.className='nv-row';row.style.order=a.style.order;a.parentNode.insertBefore(row,a);row.appendChild(a)}
 let b=row.querySelector('.nv-tg');if(!b){b=document.createElement('button');b.type='button';b.className='nv-tg';row.appendChild(b)}
 b.dataset.g=g;b.setAttribute('aria-controls',sub.id);b.dataset.name=label(a);tg[g]=b});
function sm(el){const v=parseFloat(getComputedStyle(el).scrollMarginTop);return isFinite(v)?v:0}
function shown(el){return !!el&&el.getClientRects().length>0}
function maxY(){return Math.max(0,document.documentElement.scrollHeight-window.innerHeight)}
function atBottom(){const m=maxY();return m>0&&window.scrollY>=m-4}
/* 스크롤 위치로 현재 항목 계산: 대상 top ≤ 그 대상의 scroll-margin + 12px 인 것 중 가장 아래 */
function compute(){const vis=items.filter(x=>shown(x.t));if(!vis.length)return null;let best=null,bt=-Infinity;
 if(atBottom()){vis.forEach(x=>{const tt=x.t.getBoundingClientRect().top;if(tt>bt){bt=tt;best=x}});return best}
 vis.forEach(x=>{const tt=x.t.getBoundingClientRect().top;if(tt<=sm(x.t)+SLACK&&tt>bt){bt=tt;best=x}});
 return best||vis[0]}
function center(box,a){if(!box||!a||!shown(a)||box.scrollWidth<=box.clientWidth+2)return;const r=a.getBoundingClientRect(),b=box.getBoundingClientRect();
 box.scrollTo({left:Math.max(0,box.scrollLeft+r.left-b.left-b.width/2+r.width/2),behavior:'smooth'})}
/* PC: 메뉴 상자(.toc)가 화면보다 길면 상자 안에서만 스크롤해 현재 항목이 보이게(창은 안 움직임) */
function reveal(){if(!cur)return;if(!isPC()){center(nav.querySelector('.toc-tops'),tops.find(a=>a.dataset.g===curG));center(cur.a.parentElement,cur.a);return}
 if(nav.scrollHeight<=nav.clientHeight+2)return;const el=shown(cur.a)?cur.a:tops.find(a=>a.dataset.g===curG);if(!shown(el))return;
 const r=el.getBoundingClientRect(),b=nav.getBoundingClientRect(),pad=12;let d=0;
 if(r.top<b.top+pad)d=r.top-b.top-pad;else if(r.bottom>b.bottom-pad)d=r.bottom-b.bottom+pad;
 if(d)nav.scrollTo({top:nav.scrollTop+d,behavior:'smooth'})}
function paint(){const pc=isPC(),g=curG,os=pc?open:new Set(g==null?[]:[g]);
 tops.forEach(a=>{const ag=a.dataset.g,on=ag===g,op=os.has(ag);a.classList.toggle('active',on);a.classList.toggle('open',op);
  if(pc)a.removeAttribute('aria-expanded');else a.setAttribute('aria-expanded',String(op))});
 subs.forEach(s=>s.classList.toggle('open',os.has(s.dataset.g)));
 Object.keys(tg).forEach(k=>{const b=tg[k],op=open.has(k);b.setAttribute('aria-expanded',String(op));b.setAttribute('aria-label',(b.dataset.name||'')+' 하위 메뉴 '+(op?'접기':'펼치기'));b.title=op?'접기':'펼치기'});
 bn.forEach(a=>a.classList.toggle('active',a.dataset.g===g));
 links.forEach(a=>{const on=!!cur&&a===cur.a;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 nav.toggleAttribute('data-nv-lock',!!lock)}
/* 현재 항목 바꾸기. 카테고리가 바뀔 때만 그 카테고리를 펼침(PC는 다른 카테고리를 닫지 않음) */
function setCur(it,force){if(!it)return;if(it===cur&&!force){nav.toggleAttribute('data-nv-lock',!!lock);return}
 const gc=it.g!==curG;cur=it;curG=it.g;if(gc)addOpen(it.g);paint();reveal()}
/* 1099px 이하는 한 카테고리만 표시하므로 열린 목록도 하나만 유지 */
function addOpen(g){if(!isPC())open.clear();open.add(g)}
function pick(){raf=0;if(lock){setCur(lock.it);return}
 if(held){if(Math.abs(window.scrollY-heldY)<=2)return;held=null}
 setCur(compute())}
function arm(ms){clearTimeout(quietT);quietT=setTimeout(settle,ms)}
/* 스크롤이 멈춤: 누른 대상이 제자리(scroll-margin ±)거나 페이지 끝이라 못 올라온 경우면 누른 항목 유지, 아니면 위치로 계산 */
function settle(){clearTimeout(quietT);if(!lock)return;const L=lock;lock=null;const b=compute();let keep=false;
 if(b!==L.it&&shown(L.t)){const r=L.t.getBoundingClientRect(),m=sm(L.t);
  keep=Math.abs(r.top-m)<=SLACK+2||(atBottom()&&r.top>m&&r.top<window.innerHeight)}
 if(keep||!b){held=L.it;heldY=window.scrollY;setCur(L.it,true)}else{held=null;setCur(b,true)}}
function release(){if(!lock)return;clearTimeout(quietT);lock=null;held=null;setCur(compute(),true)}
function startLock(it,t){held=null;lock={it,t:t||it.t,t0:Date.now()};addOpen(it.g);cur=null;setCur(it,true);arm(FIRST)}
function openTarget(el){if(!el)return;if(el.tagName==='DETAILS')el.open=true;let p=el.parentElement&&el.parentElement.closest('details');while(p){if(!p.open)p.open=true;p=p.parentElement&&p.parentElement.closest('details')}}
/* 링크 → 고정할 항목: 하위 링크는 그 항목, 상위·하단 링크는 같은 주소의 하위 항목 또는 그 카테고리 첫 항목 */
function itemFor(a){const it=items.find(x=>x.a===a);if(it)return it;const h=a.getAttribute('href'),g=a.dataset.g;
 return items.find(x=>x.a.getAttribute('href')===h&&(g==null||x.g===g))||items.find(x=>x.g===g)||null}
function go(e){const b=e.target.closest('.nv-tg');if(b&&nav.contains(b)){e.preventDefault();toggle(b.dataset.g);return}
 const a=e.target.closest('a[href^="#"]');if(!a)return;const el=byHref(a.getAttribute('href'));openTarget(el);
 const it=itemFor(a);if(it)startLock(it,el);else if(a.dataset.g!=null){curG=a.dataset.g;addOpen(curG);paint()}}
function toggle(g){if(g==null)return;if(open.has(g))open.delete(g);else open.add(g);paint()}
nav.addEventListener('click',go);bn.forEach(a=>a.addEventListener('click',go));
/* rAF가 느린(가려진 창 등) 경우를 위해 120ms 타이머 예비 */
function schedule(){if(raf)return;raf=requestAnimationFrame(pick);setTimeout(()=>{if(raf){cancelAnimationFrame(raf);pick()}},120)}
window.addEventListener('scroll',()=>{if(lock){if(Date.now()-lock.t0>MAXLOCK)settle();else arm(QUIET);return}schedule()},{passive:true});
window.addEventListener('scrollend',e=>{if(lock&&(e.target===document||e.target===window))settle()});
/* 사용자가 직접 스크롤하면(휠·터치·키) 고정 해제 */
const userMove=e=>{if(lock&&!(e.target&&e.target.closest&&(nav.contains(e.target)||e.target.closest('.bottomnav'))))release()};
window.addEventListener('wheel',userMove,{passive:true});window.addEventListener('touchstart',userMove,{passive:true});
window.addEventListener('keydown',e=>{if(/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| )$/.test(e.key))userMove(e)});
let wasPC=isPC();
function onResize(){const pc=isPC();if(pc!==wasPC){wasPC=pc;if(pc){open.clear();if(curG!=null)open.add(curG)}}held=null;if(lock){setCur(lock.it,true);return}setCur(compute(),true)}
window.addEventListener('resize',onResize);if(mq&&mq.addEventListener)mq.addEventListener('change',onResize);
setCur(compute(),true);
nav.nvMenu={state:()=>({cur:cur&&cur.a.getAttribute('href'),g:curG,open:[...open].sort(),lock:!!lock,held:!!held,pc:isPC()}),calc:()=>{const b=compute();return b&&b.a.getAttribute('href')},toggle,open:g=>{open.add(String(g));paint()},close:g=>{open.delete(String(g));paint()},closeAll:()=>{open.clear();paint()},settle,SLACK};
})();

;

