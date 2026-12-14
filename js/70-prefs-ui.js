/* v6 L-prefs: 내 조건 섹션(#prefs) 입력 ↔ window.PREFS, 상단 요약 바(#pfBar) */
(()=>{const P=window.PREFS;if(!P)return;const $=id=>document.getElementById(id);const sec=$('prefs');if(!sec)return;
const f2=n=>(Math.round(n*100)/100).toFixed(2)+'억',r2=n=>Math.round(n*100)/100;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 입력칸 → PREFS */
sec.querySelectorAll('[data-pf]').forEach(el=>{const k=el.dataset.pf;
 const ev=el.type==='checkbox'||el.tagName==='SELECT'?'change':'input';
 el.addEventListener(ev,()=>{let v=el.type==='checkbox'?el.checked:el.value;
  if(k==='income'){v=String(v).trim()===''?null:+v}else if(el.type==='number'){if(String(v).trim()===''||!isFinite(+v))return;v=+v}
  P.set({[k]:v},'ui')})});
sec.querySelectorAll('[data-pf-opt]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.pfOpt,v=b.dataset.v;
 P.set({[k]:k==='basis'?v:k==='low'?v==='1':+v},'ui')}));
sec.querySelectorAll('[data-pf-preset]').forEach(b=>b.addEventListener('click',()=>P.set({preset:b.dataset.pfPreset},'ui')));
const wIn=[...sec.querySelectorAll('[data-pf-w]')];
wIn.forEach(el=>el.addEventListener('input',()=>{if(String(el.value).trim()===''||!isFinite(+el.value))return;P.set({w:wIn.map(x=>Math.max(0,+x.value||0))},'ui')}));
/* PREFS → 입력칸(포커스 중인 칸은 덮어쓰지 않음) */
function paint(p){sec.querySelectorAll('[data-pf]').forEach(el=>{const k=el.dataset.pf,v=p[k];if(document.activeElement===el)return;
  if(el.type==='checkbox')el.checked=!!v;else el.value=v==null?'':String(v)});
 const ltv=$('pfLtv');if(ltv){ltv.disabled=!!p.firstHome;ltv.title=p.firstHome?'생애최초는 LTV 70% · 대출 최대 6억 자동 적용':''}
 sec.querySelectorAll('[data-pf-opt]').forEach(b=>{const k=b.dataset.pfOpt,v=b.dataset.v;const on=k==='basis'?p.basis===v:k==='low'?String(p.low?1:0)===v:+v===p[k];b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 sec.querySelectorAll('[data-pf-preset]').forEach(b=>{const on=b.dataset.pfPreset===p.preset;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 wIn.forEach((el,i)=>{if(document.activeElement!==el)el.value=p.w[i]});
 const sum=p.w.reduce((a,b)=>a+b,0);$('pfWSum').textContent='현재 '+p.w.join(' / ')+' (합계 '+sum+(sum!==100?', 100점으로 환산':'')+') · 미래가치/육아·학군/가격·대출/교통·통근/생활·주차'+(p.preset==='custom'?' · 직접 설정':' · '+P.PRESET_NAME[p.preset]);
 out(p);bar(p)}
/* 자금 요약: 바로 살 수 있는 상한 + 스트레스 DSR */
function dsrLine(p,m){if(!p.income)return '연소득 미입력으로 DSR은 확인하지 않았습니다. 실제 대출 한도와 매물은 별도 확인하세요.';
 const t='스트레스 금리 '+r2(m.stressRate)+'%('+P.RATE_NAME[p.rateType]+' +'+P.STRESS[p.rateType]+'%p) 기준 연 상환 '+Math.round(m.annualPay).toLocaleString()+'만원 · DSR '+(m.dsr*100).toFixed(1)+'%';
 return m.dsrWarn?'<span class="pf-warn">⚠ '+t+' → 40% 초과. 소득 기준 대출 가능액 약 '+f2(m.dsrMaxLoan)+'(대출액은 자동으로 줄이지 않음)</span>':t+' (40% 이내)'}
function out(p){const B=P.budget(),m=P.money(B);const alt=P.budget({firstHome:!p.firstHome});
 $('pfMoneyOut').innerHTML='쓸 수 있는 돈 <b>'+f2(p.cash+p.reserve)+'</b>(보유 '+r2(p.cash)+' + 예비 '+r2(p.reserve)+'; 예비자금도 매수에 사용) · 예산상 매수 가능 상한 <b>약 '+f2(B)+'</b>'
  +' <span class="small">('+(p.firstHome?'생애최초 LTV 70%·최대 6억':'대출비율 '+p.ltv+'%·15억 이하 최대 6억')+' · 부대비용 4% · '+(p.firstHome?'일반이면 ':'생애최초면 ')+'약 '+f2(alt)+')</span>'
  +'<br>상한 가격에서 대출 '+f2(m.loan)+' · 월 원리금 '+Math.round(m.pmt).toLocaleString()+'만원(금리 '+p.rate+'%, 30년) · '+dsrLine(p,m);
 $('pfStressNote').textContent=P.STRESS_NOTE+'. 은행 DSR 한도 40%, 실제 한도는 기타 대출·심사에 따라 다릅니다.'}
/* 상단 요약 바: header 바로 아래 */
function bar(p){let b=$('pfBar');if(!b){const hd=document.querySelector('main>header');if(!hd)return;b=document.createElement('div');b.className='pf-bar';b.id='pfBar';b.setAttribute('aria-live','polite');hd.after(b)}
 const g=p.gu.length?(p.gu.length<=2?p.gu.join('·'):p.gu.slice(0,2).join('·')+' 외 '+(p.gu.length-2)):'서울 전체';
 b.innerHTML='<span>'+esc(P.summary(p)).replace(/^내 조건: /,'<b>내 조건</b> ')+'</span><span class="pf-bar-x">상한 약 '+f2(P.budget())+' · '+(p.basis==='med'?'6개월 중위가':'최근 실거래')+' · '+esc(g)+'</span><a href="#prefs">수정</a>'}
P.onChange(p=>paint(p));paint(P.get());
if(P.fromLink())$('pfMsg').textContent='링크로 받은 조건을 보고 있습니다. 값을 바꾸면 이 브라우저에 저장됩니다.';
$('pfShare').addEventListener('click',async()=>{const u=P.shareUrl();let ok=false;try{await navigator.clipboard.writeText(u);ok=true}catch{}
 $('pfMsg').textContent=ok?'조건 링크를 복사했습니다.':'복사가 막혀 있어 주소를 아래에 표시합니다: '+u});
$('pfReset').addEventListener('click',()=>{P.reset();$('pfMsg').textContent='기본값으로 되돌렸습니다.'});
})();

;

/* v6 L-prefs 브리지: 기존 섹션의 중복 입력칸을 숨기고(삭제 안 함) PREFS 값을 써 넣은 뒤 input 이벤트로 기존 렌더를 그대로 돌림
   #recommend(rc*·[data-rcw]·프리셋·저층·기준가·허용폭) #evaluate([data-weight]) #money(#cash #ltv #rate #reserve) #seoul(sd*·필터 버튼·구) #upgrade(가용자금·금리 기본값) */
(()=>{const P=window.PREFS;if(!P)return;const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2=n=>(Math.round(n*100)/100).toFixed(2)+'억';
const hide=el=>{if(el)el.classList.add('pf-hide')};
const fire=(el,ev)=>{if(el)el.dispatchEvent(new Event(ev||'input',{bubbles:true}))};
const setv=(el,v)=>{if(!el)return false;v=String(v);if(el.value===v)return false;el.value=v;return true};
/* 1. 중복 입력칸 숨기기 + 요약 줄 자리 */
function line(where,id,pos){if(!where||$(id))return;const p=document.createElement('p');p.className='pf-sum';p.id=id;p.setAttribute('aria-live','polite');where.insertAdjacentElement(pos||'beforebegin',p)}
const rc=document.querySelector('#recommend .rc-panel');
if(rc){hide(rc.querySelector('.rc-money'));hide(rc.querySelector('.rc-weights'));
 ['[data-rc-preset]','[data-rc-low]','[data-rc-basis]','#rcTol'].forEach(s=>{const b=rc.querySelector(s);hide(b&&b.closest('.rc-row'))});
 line(rc,'pfSumRec','afterbegin')}
const wc=$('weightControls');if(wc){hide(wc);const n=wc.nextElementSibling;if(n&&n.matches('p.small'))hide(n);line(wc,'pfSumEval')}
const cg=$('cash')&&$('cash').closest('.grid');if(cg){hide(cg);line(cg,'pfSumMoney')}
const bd=$('budget');if(bd&&!$('pfMoneyDsr')){const d=document.createElement('p');d.className='small';d.id='pfMoneyDsr';bd.after(d)}
const sp=document.querySelector('#seoul .rc-panel');
if(sp){hide(sp.querySelector('.sd-money'));['minArea','minHh','schoolMax','stationMax','vlMax'].forEach(k=>{const b=sp.querySelector('[data-sd="'+k+'"]');hide(b&&b.closest('.rc-row'))});
 sp.querySelectorAll('[data-sd="commuteMax"]').forEach(hide);
 {const cb=sp.querySelector('[data-sd="commuteMax"]'),row=cb&&cb.closest('.rc-row');if(row&&![...row.children].some(c=>!c.classList.contains('rc-label')&&!c.classList.contains('pf-hide')))hide(row)} /* 버튼이 모두 숨은 '통근' 줄은 이름표만 남지 않게 줄째 숨김 */
 line(sp,'pfSumSeoul','afterbegin')}
/* 구 선택: #seoul의 구 칩(#sdGu, 기존 코드·건수 표시 그대로)을 내 조건 ②로 옮김 */
const gu=$('sdGu'),slot=$('pfGuSlot');if(gu&&slot){slot.innerHTML='';slot.appendChild(gu);
 gu.addEventListener('click',()=>setTimeout(()=>{if(window.SD_GU)P.set({gu:window.SD_GU.get()},'bridge')},0))}
/* 2. 요약 줄 */
function sumHtml(p,extra){const B=P.budget(),m=P.money(B);
 return '<span>'+esc(P.summary(p))+' · 허용 '+p.tol+'억'+(extra||'')+'</span>'+(m.dsrWarn?'<span class="pf-dsr-w">⚠ 상한 가격 기준 스트레스 DSR '+(m.dsr*100).toFixed(0)+'% (40% 초과)</span>':'')+'<a href="#prefs">수정</a>'}
const BASIS={med:'6개월 중위가',recent:'최근 실거래'};
function paintSums(p){const s=(id,h)=>{const e=$(id);if(e)e.innerHTML=h};
 s('pfSumRec',sumHtml(p,' · '+(p.low?'1~3층 포함':'1~3층 제외'))+'<span>기준: <b>'+BASIS[p.basis]+'</b></span><a href="#pfMust">바꾸기</a>');
 s('pfSumEval',sumHtml(p,' · '+(p.preset==='custom'?'중요도 직접 설정':P.PRESET_NAME[p.preset])));
 s('pfSumMoney',sumHtml(p,' · 금리 '+p.rate+'%'));
 const g=p.gu.length?p.gu.length+'개 구':'서울 전체';
  {const B=P.budget(),m=P.money(B);s('pfSumSeoul',(m.dsrWarn?'<span class="pf-dsr-w">⚠ 상한 가격 기준 스트레스 DSR '+(m.dsr*100).toFixed(0)+'% (40% 초과)</span>':'')+'<a href="#prefs" title="내 조건(예산·대출·구·면적·거리·통근) 수정">수정</a>')} /* v7: 요약 글자 삭제, 수정 링크만 */
 const d=$('pfMoneyDsr');if(d){const B=P.budget(),m=P.money(B);
  d.innerHTML=(p.firstHome?'<b>생애최초 적용</b>: 대출 = min(매매가×70%, 6억). ':'')+(p.income?'상한 가격('+f2(B)+') 기준 스트레스 금리 '+(Math.round(m.stressRate*100)/100)+'% · 연 상환 '+Math.round(m.annualPay).toLocaleString()+'만원 · DSR '+(m.dsr*100).toFixed(1)+'%'+(m.dsrWarn?' <span class="pf-dsr-w">⚠ 40% 초과, 소득 기준 대출 가능액 약 '+f2(m.dsrMaxLoan)+'</span>':' (40% 이내)'):'연소득을 <a href="#prefs">내 조건</a>에 넣으면 스트레스 DSR(40%)을 확인합니다.')+' '+esc(P.STRESS_NOTE)+'.'}}
/* 3. PREFS → 숨은 기존 입력 */
let upDirty={};['upCash','upRate'].forEach(id=>{const e=$(id);if(e)e.addEventListener('input',ev=>{if(ev.isTrusted)upDirty[id]=true})});
function clickIf(sel){const b=document.querySelector(sel);if(b&&!b.classList.contains('on'))b.click()}
function apply(p,changed,src){const all=!changed;const has=k=>all||changed.includes(k);
 /* 자금: #cash #ltv #rate #reserve #rcTol (rc*·sd* 거울 칸은 기존 동기화 코드가 따라감) */
 if(all||['cash','reserve','ltv','rate','tol','firstHome','rateType','income'].some(has)){
  [['cash',p.cash],['ltv',p.ltv],['rate',p.rate],['reserve',p.reserve]].forEach(([id,v])=>{if(setv($(id),v))fire($(id))});
  if(setv($('rcTol'),p.tol))fire($('rcTol'));fire($('cash'))}
 /* 가중치 → [data-weight]([data-rcw]는 기존 코드가 따라감) */
 if(has('w')){const wIn=[...document.querySelectorAll('[data-weight]')];wIn.forEach((e,i)=>{if(setv(e,p.w[i]))fire(e)})}
 /* #recommend 기준가·저층·면적 보기 */
 if(has('basis'))clickIf('[data-rc-basis="'+(p.basis==='recent'?'recent':'median')+'"]');
 if(has('low'))clickIf('[data-rc-low="'+(p.low?'1':'0')+'"]');
 if(has('minArea'))clickIf('[data-rc-area="'+(p.minArea>=84?'84':'all')+'"]');
 /* #seoul 필터 버튼 */
 ['minArea','minHh','schoolMax','stationMax','commuteMax','vlMax'].forEach(k=>{if(has(k))clickIf('#seoul [data-sd="'+k+'"][data-v="'+p[k]+'"]')});
 if(has('gu')&&window.SD_GU&&JSON.stringify(window.SD_GU.get().slice().sort())!==JSON.stringify(p.gu.slice().sort()))window.SD_GU.set(p.gu);
 /* #upgrade 가용자금·금리 기본값(사용자가 직접 고치면 그 값 유지) */
 let up=false;if(has('cash')&&!upDirty.upCash&&setv($('upCash'),p.cash))up=true;if(has('rate')&&!upDirty.upRate&&setv($('upRate'),p.rate))up=true;if(up)fire($('upCash'));
 paintSums(p)}
P.onChange((p,changed,src)=>apply(p,changed,src));
apply(P.get(),null,'init');
/* 데이터가 늦게 오면 구 선택을 한 번 더 맞춤 */
let tries=0;const t=setInterval(()=>{tries++;if(window.SD_GU){const p=P.get();if(JSON.stringify(window.SD_GU.get().slice().sort())!==JSON.stringify(p.gu.slice().sort()))window.SD_GU.set(p.gu);clearInterval(t)}else if(tries>40)clearInterval(t)},250);
})();

;

