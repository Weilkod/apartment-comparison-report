/* v5-B: 비교 단지 선택 공유 상태 window.CMP
   ids: 후보 id 배열(서울 후보 DB의 id, DB에 없는 기존 단지는 'orig:<key>')
   이벤트: document 'cmp:change' (detail {ids, items}) · 저장: localStorage 'house-cmp-v1' · URL ?c=id1,id2 */
(()=>{const LS='house-cmp-v1',MAX=6,MIN=1;
/* 기존 4개 단지: 지번으로 서울 후보 DB와 연결. id는 2026-12-06 DB 기준(지번 코드라 바뀌지 않음) */
const ORIG=window.REPORT_DATA.legacy.complexes;
const PAL=['cx-p0','cx-p1','cx-p2','cx-p3','cx-p4','cx-p5'];
let data=null,byId=new Map(),origId={},ids=[],loaded=false;const subs=[];
const uniq=a=>[...new Set(a.map(String).filter(Boolean))];
function parseUrl(){try{const c=new URLSearchParams(location.search).get('c');return c?uniq(c.split(',').map(s=>s.trim())).slice(0,MAX):null}catch{return null}}
function parseLs(){try{const v=JSON.parse(localStorage.getItem(LS)||'null');return Array.isArray(v)&&v.length?uniq(v).slice(0,MAX):null}catch{return null}}
function defaults(){return ORIG.map(o=>origId[o.key]||'orig:'+o.key)}
/* 'orig:key' ↔ DB id 정규화. DB에 없는 id는 버림 */
function norm(list){const out=[];for(let id of list){const o=ORIG.find(o=>id==='orig:'+o.key||id===o.id);
 if(o)id=origId[o.key]||'orig:'+o.key;else if(!byId.has(id))continue;if(!out.includes(id))out.push(id)}return out.slice(0,MAX)}
function origOf(id){if(String(id).startsWith('orig:'))return ORIG.find(o=>'orig:'+o.key===id)||null;return ORIG.find(o=>origId[o.key]===id)||null}
function stub(o){return {id:'orig:'+o.key,nm:o.name,alt:[],gu:o.gu,dong:o.dong,jibun:o.jibun,year:o.year,hhld:o.hhld,station:o.station,sizes:[],inDb:false}}
function items(){let p=0;return ids.map(id=>{const o=origOf(id);const base=byId.get(id)||(o?stub(o):null);if(!base)return null;
 return {...base,id,inDb:byId.has(id),name:o?o.name:base.nm,label:o?o.name:base.nm,curated:!!o,origKey:o?o.key:null,cls:o?'cx-'+o.key:PAL[(p++)%PAL.length]}}).filter(Boolean)}
function writeUrl(){try{const u=new URL(location.href);u.searchParams.set('c',ids.join(','));history.replaceState(history.state,'',u.pathname+'?'+u.searchParams.toString().replace(/%2C/gi,',')+u.hash)}catch{}}
function save(){try{localStorage.setItem(LS,JSON.stringify(ids))}catch{}}
function emit(){const it=items();subs.forEach(fn=>{try{fn(ids.slice(),it)}catch(e){console.error(e)}});document.dispatchEvent(new CustomEvent('cmp:change',{detail:{ids:ids.slice(),items:it}}))}
function commit(next){next=loaded?norm(next):uniq(next).slice(0,MAX);if(next.length<MIN)return false;if(next.join(',')===ids.join(','))return true;ids=next;save();writeUrl();emit();return true}
const CMP={MAX,MIN,ORIG,LS,
 get ids(){return ids.slice()},get loaded(){return loaded},get data(){return data},
 items,byId:id=>byId.get(String(id))||null,isDefault:()=>ids.join(',')===defaults().join(','),
 has:id=>ids.includes(String(id))||(!!origOf(id)&&ids.includes(origId[origOf(id).key]||'orig:'+origOf(id).key)),
 add(id){id=String(id);if(CMP.has(id))return true;if(ids.length>=MAX)return false;return commit([...ids,id])},
 remove(id){id=String(id);const o=origOf(id);const k=o?(origId[o.key]||'orig:'+o.key):id;if(!ids.includes(k))return true;if(ids.length<=MIN)return false;return commit(ids.filter(x=>x!==k))},
 toggle(id){return CMP.has(id)?CMP.remove(id):CMP.add(id)},
 set(list){return commit(Array.isArray(list)?list:String(list||'').split(','))},
 reset(){return commit(defaults())},
 onChange(fn){if(typeof fn==='function')subs.push(fn);return ()=>{const i=subs.indexOf(fn);if(i>=0)subs.splice(i,1)}},
 /* 지금 입력값(#money·#evaluate)으로 자동 점수. window.SD(#seoul 스크립트)가 있어야 함 */
 money(){return window.SD?window.SD.money():null},
 autoScore(it,o){const S=window.SD;if(!S||!it||!it.inDb)return null;return S.sdScore(it,{...(o||S.money()),minArea:59})},
 manualScore(it){return null;if(!it||!it.origKey)return null;const A=(window.REPORT_ASSESS||[]).find(a=>a.name===(it.origKey==='daewoo'?'이문대우 1차':it.name));if(!A)return null;
  const w=[...document.querySelectorAll('[data-weight]')].map(x=>Math.max(0,+x.value||0));const sum=w.reduce((a,b)=>a+b,0);return {s5:A.s,score:sum?A.s.reduce((a,b,i)=>a+b*w[i]/10,0)*100/sum:0,plus:A.plus,minus:A.minus}},
 order:b=>({'59':59,'70':70,'84':84,'90+':95})[b]||0,
 labelOf(id){const o=origOf(String(id));if(o)return o.name;const it=byId.get(String(id));return it?it.nm:String(id)},
 sizeLabel:b=>({'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'})[b]||b,
 range(){const c=data&&data.candidates;if(!c)return null;return {floor:c.priceFloor?c.priceFloor/1e4:null,ceil:c.priceCeiling?c.priceCeiling/1e4:null}},
 rangeText(){const r=CMP.range();if(!r||(!r.floor&&!r.ceil))return '수집 범위';if(r.floor&&r.ceil)return r.floor+'억~'+r.ceil+'억';return r.ceil?r.ceil+'억 이하':r.floor+'억 이상'}};
ids=parseUrl()||parseLs()||ORIG.map(o=>'orig:'+o.key);

const src=Promise.resolve([window.SEOUL_DATA.candidates,window.SEOUL_DATA.meta]);
CMP.ready=src.then(([c,m])=>{data={candidates:c,meta:m};c.items.forEach(it=>byId.set(String(it.id),it));
 ORIG.forEach(o=>{const hit=c.items.find(it=>it.gu===o.gu&&it.dong===o.dong&&String(it.jibun)===o.jibun);if(hit)origId[o.key]=String(hit.id)});return data})
 .catch(e=>{console.warn('CMP: 후보 데이터를 불러오지 못함',e);data=null;return null})
 .then(d=>{loaded=true;const fromUrl=!!parseUrl();ids=norm(ids);if(!ids.length)ids=defaults();if(fromUrl||!CMP.isDefault())writeUrl();save();emit();return d});
window.CMP=CMP})();

;

/* v5-B: 비교 단지 선택 화면(#cmpPick), 섹션 상단 '비교 중' 바(.cmp-bar), 어디서나 쓰는 [data-cmp-toggle] 버튼 */
(()=>{const C=window.CMP;if(!C)return;const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eok=v=>(Math.round(v/100)/100).toFixed(2)+'억';
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,'');
function sizesTxt(it){const s=(it.sizes||[]).filter(s=>s.inRange!==false);if(!s.length)return it.inDb?'범위 안 면적대 없음':'DB에 없음 · 수동 자료';return s.map(s=>C.sizeLabel(s.b)+' '+eok(s.med)+' (거래 '+s.n+'건'+(s.n<3?' ⚠':'')+')').join(' · ')}
function meta(it){return [it.gu+' '+it.dong,it.year?it.year+'년':'',it.hhld?it.hhld.toLocaleString()+'세대':''].filter(Boolean).join(' · ')}
let toastT=0;function toast(t){let el=document.getElementById('cmpToast');if(!el){el=document.createElement('div');el.id='cmpToast';el.className='cmp-toast';el.setAttribute('role','status');document.body.appendChild(el)}
 el.textContent=t;el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2600)}
function msg(t,far){const m=$('cmpMsg');if(m)m.textContent=t||'';if(far&&t)toast(t)}
function toggle(id,far){const had=C.has(id),nm=C.labelOf(id);if(had){if(!C.remove(id))msg('비교 단지는 최소 1개가 있어야 합니다.',far);else msg(nm+' 비교에서 뺐습니다. (지금 '+C.ids.length+'개)',far)}
 else if(!C.add(id))msg('최대 '+C.MAX+'개까지 담을 수 있습니다. 먼저 하나를 빼 주세요.',far);else msg(nm+' 비교에 담았습니다. (지금 '+C.ids.length+'개)',far)}
/* 어디서나: data-cmp-toggle="id" 버튼 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-cmp-toggle]');if(!b)return;e.preventDefault();toggle(b.dataset.cmpToggle,!b.closest('#cmpPick'))});
function paintToggles(){document.querySelectorAll('[data-cmp-toggle]').forEach(b=>{const on=C.has(b.dataset.cmpToggle);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
 const t=on?(b.dataset.on||'빼기'):(b.dataset.off||'담기');if(b.textContent!==t)b.textContent=t})}
C.paintToggles=paintToggles;
function chips(){const box=$('cmpChips');if(!box)return;const its=C.items();
 box.innerHTML=its.map(it=>'<span class="cmp-chip '+it.cls+'"><i class="cx-dot"></i><span class="nm">'+esc(it.name)+'</span><small>'+esc(it.gu)+'</small><button type="button" data-cmp-del="'+esc(it.id)+'" aria-label="'+esc(it.name)+' 비교에서 빼기" title="빼기">×</button></span>').join('');
 const n=$('cmpPickCount');if(n)n.textContent=its.length+' / '+C.MAX;const r=$('cmpReset');if(r)r.disabled=C.isDefault()}
function bars(){const its=C.items();const html='<span>비교 중 '+its.length+'개</span>'+its.map(it=>'<span class="pill '+it.cls+'"><i class="cx-dot"></i>'+esc(it.name)+'</span>').join('')+'<a href="#cmpPick">단지 바꾸기</a>';
 document.querySelectorAll('.cmp-bar').forEach(b=>{b.innerHTML=html})}
function guOpts(){const s=$('cmpGu');if(!s||!C.data)return;const cnt={};C.data.candidates.items.forEach(it=>{cnt[it.gu]=(cnt[it.gu]||0)+1});
 s.innerHTML='<option value="">서울 전체 ('+C.data.candidates.items.length+')</option>'+Object.keys(cnt).sort((a,b)=>a.localeCompare(b,'ko')).map(g=>'<option value="'+esc(g)+'">'+esc(g)+' ('+cnt[g]+')</option>').join('')}
function results(){const box=$('cmpResults');if(!box)return;
 if(!C.data){box.innerHTML='<div class="rc-empty">'+(C.loaded?'후보 데이터를 불러오지 못해 기존 4개 단지만 비교합니다. GitHub Pages 주소에서 열어 주세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const q=norm($('cmpQ').value),gu=$('cmpGu').value;let list;
 if(!q&&!gu){list=C.items();box.innerHTML='<div class="cmp-r"></div>'+list.map(row).join('');paintToggles();return}
 const all=C.data.candidates.items.filter(it=>(!gu||it.gu===gu)&&(!q||norm([it.nm,...(it.alt||[]),it.gu,it.dong,it.gu+it.dong,it.road||''].join('|')).includes(q)||C.ORIG.some(o=>norm(o.name).includes(q)&&o.gu===it.gu&&o.dong===it.dong&&o.jibun===String(it.jibun))));
 all.sort((a,b)=>(C.has(b.id)-C.has(a.id))||(b.hhld||0)-(a.hhld||0));
 list=all.slice(0,30).map(it=>C.items().find(x=>x.id===String(it.id))||{...it,name:C.labelOf(it.id),curated:C.ORIG.some(o=>o.id===String(it.id)),inDb:true,cls:''});
 box.innerHTML=(all.length?list.map(row).join(''):'<div class="rc-empty">검색 결과가 없습니다. 서울 후보 DB는 최근 6개월 거래가 있는 300세대 이상 단지만 담고 있습니다.</div>')+(all.length>30?'<div class="cmp-r"><div class="t2">'+all.length+'개 중 세대수 많은 30개만 보여줍니다. 검색어를 더 입력하세요.</div></div>':'');paintToggles()}
function row(it){const on=C.has(it.id);return '<div class="cmp-r'+(on?' on':'')+'"><div><div class="t1">'+(it.cls?'<i class="cx-dot '+it.cls+'"></i>':'')+esc(it.name||it.nm)+(window.COMMUTE?COMMUTE.tag(it):'')+'</div><div class="t2">'+esc(meta(it))+' · '+esc(sizesTxt(it))+'</div></div><button type="button" class="cmp-btn" data-cmp-toggle="'+esc(it.id)+'" data-on="빼기" data-off="담기" aria-pressed="'+on+'">'+(on?'빼기':'담기')+'</button></div>'}
function all(){chips();bars();results();paintToggles()}
let qt=0;const later=()=>{clearTimeout(qt);qt=setTimeout(results,120)};
if($('cmpQ')){$('cmpQ').addEventListener('input',later);$('cmpGu').addEventListener('change',results);
 $('cmpChips').addEventListener('click',e=>{const b=e.target.closest('[data-cmp-del]');if(b){if(!C.remove(b.dataset.cmpDel))msg('비교 단지는 최소 1개가 있어야 합니다.');else msg('')}});
 $('cmpReset').addEventListener('click',()=>{C.reset();msg('기존 4개 단지로 되돌렸습니다.')})}
C.onChange(all);C.ready.then(()=>{guOpts();all()});all()})();

;

