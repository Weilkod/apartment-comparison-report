/* v6 L-polish T5-1: 상단 고정 비교 단지 바(#poBar) 1개
   - 섹션마다 반복되던 .cmp-bar(v5-B bars()가 채움)는 CSS로 숨김. 요소·내용은 남겨 두어 다른 코드(L-trust 등)가 참조해도 오류 없음
   - 칩: 단지명(누르면 비교표로 이동·그 열 강조) · ×(빼기, 1개 남으면 비활성) · 뺀 직후 [되돌리기] · [단지 바꾸기](#cmpPick) · [비교표](#matrixSec)
   - .content 맨 위에 넣고 position:sticky. 1099px 이하에서는 위쪽 고정 메뉴(.toc) 높이만큼 아래(--po-top)에 붙음. 모바일은 한 줄 가로 스크롤 */
(()=>{const C=window.CMP;const content=document.querySelector('.content');if(!C||!content||document.getElementById('poBar'))return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bar=document.createElement('div');bar.id='poBar';bar.className='po-bar';bar.setAttribute('role','region');bar.setAttribute('aria-label','비교 중인 단지');
content.insertBefore(bar,content.firstElementChild);
let undo=null,undoT=0,msgT=0;
function say(t){const m=bar.querySelector('.po-msg');if(m)m.textContent=t||'';clearTimeout(msgT);if(t)msgT=setTimeout(()=>{const m2=bar.querySelector('.po-msg');if(m2)m2.textContent=''},4000)}
function paint(){let its=[];try{its=C.items()||[]}catch(e){its=[]}const one=its.length<=C.MIN;const keepMsg=(bar.querySelector('.po-msg')||{}).textContent||'';
 bar.innerHTML='<span class="po-lab">비교 중 '+its.length+'개</span>'+its.map(it=>'<span class="po-chip '+esc(it.cls)+'" data-po-id="'+esc(it.id)+'"><button type="button" class="po-go" data-po-go="'+esc(it.id)+'" title="비교표에서 '+esc(it.name)+' 보기"><i class="cx-dot"></i><span>'+esc(it.name)+'</span></button>'
  +'<button type="button" class="po-x" data-po-x="'+esc(it.id)+'" aria-label="'+esc(it.name)+' 비교에서 빼기" title="'+(one?'비교 단지는 최소 '+C.MIN+'개':'빼기')+'"'+(one?' disabled':'')+'>×</button></span>').join('')
  +'<span class="po-acts">'+(undo?'<button type="button" class="po-undo" data-po-undo>되돌리기</button>':'')+'<a href="#cmpPick">'+(its.length<C.MAX?'단지 담기·바꾸기':'단지 바꾸기')+'</a><a href="#matrixSec">비교표</a></span>'
  +'<p class="po-msg" role="status" aria-live="polite">'+esc(keepMsg)+'</p>';
 measure()}
function flash(id){const sec=document.getElementById('matrixSec')||document.getElementById('matrix');if(!sec)return;sec.scrollIntoView({behavior:'smooth',block:'start'});
 const its=C.items();const i=its.findIndex(x=>x.id===id);const tb=sec.querySelector('table');if(!tb||i<0)return;
 const ths=tb.tHead?[...tb.tHead.rows[0].cells]:[];const off=ths.length>its.length?ths.length-its.length:1;const col=i+off;
 [...tb.rows].forEach(r=>{const c=r.cells[col];if(c&&r.cells.length>col){c.style.transition='background-color .3s';c.style.backgroundColor='rgba(49,130,246,.12)';setTimeout(()=>{c.style.backgroundColor=''},1600)}});
 const w=tb.parentElement;const th=ths[col];if(w&&th&&w.scrollWidth>w.clientWidth){const k=tb.querySelector('th:first-child,td:first-child');w.scrollLeft=Math.max(0,th.offsetLeft-(k?k.offsetWidth:0)-4)}}
bar.addEventListener('click',e=>{const x=e.target.closest('[data-po-x]'),g=e.target.closest('[data-po-go]'),u=e.target.closest('[data-po-undo]');
 if(x){const id=x.dataset.poX,nm=C.labelOf(id),prev=C.ids;if(!C.remove(id)){say('비교 단지는 최소 '+C.MIN+'개가 있어야 합니다.');return}
  undo=prev;clearTimeout(undoT);undoT=setTimeout(()=>{undo=null;paint()},10000);paint();say(nm+' 비교에서 뺐습니다. (지금 '+C.ids.length+'개)');
  const nx=bar.querySelector('.po-x:not([disabled])')||bar.querySelector('.po-undo');if(nx)nx.focus({preventScroll:true});return}
 if(u){const p=undo;undo=null;clearTimeout(undoT);if(p&&C.set(p)){paint();say('되돌렸습니다. (지금 '+C.ids.length+'개)')}else paint();return}
 if(g){flash(g.dataset.poGo)}});
/* 고정 위치: 1099px 이하에서는 .toc가 top:0 sticky → 그 아래에 붙음 */
const toc=document.querySelector('.toc');const mq=window.matchMedia?matchMedia('(max-width:1099px)'):{matches:false};
function measure(){const root=document.documentElement;let top=0;
 if(toc&&mq.matches){const cs=getComputedStyle(toc);if(cs.position==='sticky'||cs.position==='fixed'){top=Math.round(toc.getBoundingClientRect().height)}}
 root.style.setProperty('--po-top',top+'px');root.style.setProperty('--po-h',Math.round(bar.getBoundingClientRect().height)+'px');stuck()}
let raf=0;function stuck(){raf=0;const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--po-top'))||0;
 bar.classList.toggle('po-stuck',bar.getBoundingClientRect().top<=top+0.5&&window.scrollY>0)}
addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(stuck)},{passive:true});
addEventListener('resize',measure);
if(window.ResizeObserver){const ro=new ResizeObserver(()=>measure());if(toc)ro.observe(toc);ro.observe(bar)}
C.onChange(paint);document.addEventListener('prefs:change',measure);if(C.ready)C.ready.then(paint);paint();
window.PO=Object.assign(window.PO||{},{bar:{el:bar,paint,measure}});
})();

;

/* v6 L-polish T5-3: 표 첫 열 고정(sticky left:0)이 스크롤 상자의 안쪽 여백(.scroll padding 20px) 안쪽에 붙어
   왼쪽 틈으로 뒤 열 글자가 비치고 둘째 열이 가려 보이던 문제 → 스크롤 상자마다 왼쪽 여백을 --po-pl로 재서 첫 열을 상자 끝에 붙임(po.css)
   첫 열 폭 제한(≤760px)은 po.css. 표가 나중에 다시 그려져도 CSS 변수는 부모(스크롤 상자)에 있으므로 유지됨 */
(()=>{let q=0;
function fix(){q=0;document.querySelectorAll('table').forEach(t=>{const sc=t.parentElement;if(!sc||sc===document.body)return;
 const cs=getComputedStyle(sc);if(!/(auto|scroll)/.test(cs.overflowX))return;const pl=parseFloat(cs.paddingLeft)||0;const v=pl?pl+'px':'0px';
 if(sc.style.getPropertyValue('--po-pl')!==v)sc.style.setProperty('--po-pl',v);sc.classList.add('po-tw')})}
const later=()=>{if(!q)q=setTimeout(fix,80)};
addEventListener('resize',later);document.addEventListener('cmp:change',later);document.addEventListener('prefs:change',later);
if(window.MutationObserver){new MutationObserver(m=>{if(m.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.tagName==='TABLE'||n.querySelector&&n.querySelector('table')))))later()}).observe(document.body,{childList:true,subtree:true})}
if(window.CMP&&CMP.ready)CMP.ready.then(later);fix();
})();

;

