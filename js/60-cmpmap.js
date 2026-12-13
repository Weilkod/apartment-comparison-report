/* v5-C: 선택 단지 개념 위치도(SVG, 지도 타일 없음). window.CMPMAP.svg(items, opt) -> SVG 내용 문자열
   투영: 등장방형(경도×cos(중심 위도)), 단지 좌표로 자동 맞춤(최소 폭 2km×1.6km), 한강은 대략적 중심선(다리 위치 근사) */
(()=>{const W=720,H=510,PX=96,PT=64,PB=70;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 한강 중심선 [경도, 위도] 서→동, 다리 위치 기준 근사값 */
const HAN=window.REPORT_DATA.legacy.riverCoordinates;
const DEST=window.REPORT_DATA.legacy.destinations;
/* 글자 폭 대략(한글 1, 숫자·영문 .6) */
const tw=(t,fs)=>[...String(t)].reduce((a,c)=>a+(/[\u3131-\uD7A3]/.test(c)?1:.6),0)*fs;
const short=(t,n)=>{const a=[...String(t)];return a.length>n?a.slice(0,n-1).join('')+'…':a.join('')};
function niceKm(k){const c=[.1,.2,.25,.5,1,2,2.5,5,10];return c.find(v=>v>=k)||10}
function svg(items,opt){opt=opt||{};const pts=items.filter(it=>Number.isFinite(it.x)&&Number.isFinite(it.y));
 if(!pts.length)return {html:'<rect width="'+W+'" height="'+H+'" fill="#f9fafb"/><text x="360" y="255" text-anchor="middle" fill="#6b7684" font-size="16">좌표가 있는 단지가 없습니다</text>',placed:0};
 let x0=Math.min(...pts.map(p=>p.x)),x1=Math.max(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y)),y1=Math.max(...pts.map(p=>p.y));
 const lat0=(y0+y1)/2,kx=111.32*Math.cos(lat0*Math.PI/180),ky=110.57;
 let cx=(x0+x1)/2,cy=(y0+y1)/2,spx=Math.max((x1-x0)*kx,2),spy=Math.max((y1-y0)*ky,1.6);
 const s=Math.min((W-2*PX)/spx,(H-PT-PB)/spy);/* px per km */
 const P=(lng,lat)=>[W/2+(lng-cx)*kx*s,PT+(H-PT-PB)/2-(lat-cy)*ky*s];
 const inV=([x,y],m)=>x>=m&&x<=W-m&&y>=m&&y<=H-m;
 let o='<defs><clipPath id="amClip"><rect width="'+W+'" height="'+H+'"/></clipPath></defs><rect width="'+W+'" height="'+H+'" fill="#f9fafb"/><g clip-path="url(#amClip)">';
 /* 한강: 실제 폭 약 1km를 축척에 맞춰 8~40px */
 const rw=Math.max(8,Math.min(40,s*.9));const hp=HAN.map(([a,b])=>P(a,b));
 o+='<polyline points="'+hp.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'" fill="none" stroke="#dcebfd" stroke-width="'+rw.toFixed(1)+'" stroke-linejoin="round" stroke-linecap="round"/>';
 const hv=hp.map((p,i)=>[p,i]).filter(([p])=>inV(p,40));let river=false;
 if(hv.length){river=true;const [p]=hv[Math.floor(hv.length/2)];o+='<text x="'+p[0].toFixed(0)+'" y="'+(p[1]+rw/2+16).toFixed(0)+'" font-size="13" fill="#4e7fb8" text-anchor="middle">한강</text>'}
 o+='</g>';
 /* 구 이름: 같은 구 단지들의 평균 위치 아래 옅게 */
 const gus={};pts.forEach(it=>{if(!it.gu)return;(gus[it.gu]=gus[it.gu]||[]).push(P(it.x,it.y))});
 /* 목적지: 화면 안이면 표시, 밖이면 가장자리 화살표 */
 const ov=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
 const boxes=[],dots=pts.map(it=>P(it.x,it.y));const ctr=[W/2,PT+(H-PT-PB)/2];
 const centroid=[pts.reduce((a,p)=>a+p.x,0)/pts.length,pts.reduce((a,p)=>a+p.y,0)/pts.length];
 const dkm=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
 let dst='';DEST.forEach(d=>{const p=P(d.x,d.y);
  if(inV(p,24)){dst+='<g class="am-dest"><rect x="'+(p[0]-8)+'" y="'+(p[1]-8)+'" width="16" height="16" rx="3" fill="#191f28" transform="rotate(45 '+p[0]+' '+p[1]+')"/><text x="'+(p[0]+14)+'" y="'+(p[1]+5)+'" font-size="13" font-weight="700" fill="#191f28">'+d.n+'</text></g>';boxes.push([p[0]-10,p[1]-12,tw(d.n,13)+30,24])}
  else{const dx=p[0]-ctr[0],dy=p[1]-ctr[1];const t=Math.min((W/2-30)/Math.abs(dx||1e-9),((H-PT-PB)/2+PT-34)/Math.abs(dy||1e-9));const e=[ctr[0]+dx*t,ctr[1]+dy*t];const ang=Math.atan2(dy,dx)*180/Math.PI;
   const lab=d.n+' '+dkm(centroid,[d.x,d.y]).toFixed(1)+'km';const lw=tw(lab,12)+8;let lx=Math.max(4,Math.min(W-lw-4,e[0]-lw/2)),ly=e[1]+(dy>0?-14:24);
   for(let k=0;k<4&&boxes.some(b=>ov([lx,ly-13,lw,18],b)>0);k++)ly+=dy>0?-19:19;
   dst+='<g class="am-dest off"><path d="M-9 -6 L5 0 L-9 6 Z" fill="#191f28" transform="translate('+e[0].toFixed(1)+' '+e[1].toFixed(1)+') rotate('+ang.toFixed(0)+')"/><text x="'+lx.toFixed(0)+'" y="'+ly.toFixed(0)+'" font-size="12" font-weight="700" fill="#333d4b">'+lab+'</text></g>';boxes.push([lx,ly-13,lw,18])}});
 for(const g in gus){const a=gus[g];const gx=a.reduce((s,p)=>s+p[0],0)/a.length,gy=Math.max(...a.map(p=>p[1]));o+='<text x="'+gx.toFixed(0)+'" y="'+Math.min(H-PB+30,gy+86).toFixed(0)+'" font-size="20" font-weight="800" fill="#e5e8eb" text-anchor="middle">'+esc(g)+'</text>'}
 o+=dst;
 /* 단지 핀: 점은 실제 위치, 라벨 상자는 겹치지 않는 자리로(겹침+화면 밖 벌점 최소) */
 const lab=pts.map((it,i)=>{/* 라벨 */const l1=short(it.label||it.name,10),l2=opt.price?opt.price(it):'',st=it.station&&it.station.n?String(it.station.n).split(' ')[0]+' '+it.station.m+'m':'';
  const w=Math.max(tw(l1,15),tw(l2,14),tw(st,12)+12)+22,h=st?66:50;return {it,i,l1,l2,st,w,h,d:dots[i]}});
 const order=lab.slice().sort((a,b)=>a.d[1]-b.d[1]);let g='';
 order.forEach(L=>{const [x,y]=L.d,w=L.w,h=L.h,gap=16;const cand=[];
  [1,2.4,4].forEach(m=>{const G=gap*m;cand.push([x-w/2,y-h-G],[x-w/2,y+G],[x+G,y-h/2],[x-w-G,y-h/2],[x+G*.7,y-h-G*.7],[x-w-G*.7,y-h-G*.7],[x+G*.7,y+G*.7],[x-w-G*.7,y+G*.7])});
  let best=null,bs=Infinity;cand.forEach((c,ci)=>{const r=[c[0],c[1],w,h];let sc=ci*.5;
   boxes.forEach(b=>sc+=ov(r,b)*3);dots.forEach(d=>sc+=ov(r,[d[0]-9,d[1]-9,18,18])*6);
   const out=Math.max(0,4-r[0])+Math.max(0,r[0]+w-(W-4))+Math.max(0,4-r[1])+Math.max(0,r[1]+h-(H-28));sc+=out*h*4;if(sc<bs){bs=sc;best=r}});
  boxes.push(best);const [bx,by]=best;const ex=Math.max(bx,Math.min(bx+w,x)),ey=Math.max(by,Math.min(by+h,y));
  g+='<g class="map-pin am-pin '+esc(L.it.cls)+(opt.dim&&opt.dim(L.it)?' am-dim':'')+'" data-id="'+esc(L.it.id)+'" tabindex="0" role="button" aria-label="'+esc((L.it.label||L.it.name)+' 선택'+(L.l2?' · '+L.l2:''))+'">'
   +'<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+ex.toFixed(1)+' '+ey.toFixed(1)+'" stroke="var(--c)" stroke-width="2" fill="none"/>'
   +'<rect x="'+bx.toFixed(1)+'" y="'+by.toFixed(1)+'" width="'+w.toFixed(0)+'" height="'+h+'" rx="11"/>'
   +'<text x="'+(bx+11).toFixed(1)+'" y="'+(by+21).toFixed(1)+'" font-size="15" font-weight="800">'+esc(L.l1)+'</text>'
   +(L.l2?'<text x="'+(bx+11).toFixed(1)+'" y="'+(by+40).toFixed(1)+'" font-size="14" font-weight="700" class="am-price">'+esc(L.l2)+'</text>':'')
   +(L.st?'<circle cx="'+(bx+15).toFixed(1)+'" cy="'+(by+54).toFixed(1)+'" r="4" fill="#fff" stroke="#6b7684" stroke-width="2"/><text x="'+(bx+24).toFixed(1)+'" y="'+(by+58).toFixed(1)+'" font-size="12" class="am-st">'+esc(L.st)+'</text>':'')
   +'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="7" fill="var(--c)" stroke="#fff" stroke-width="3"/></g>'});
 o+=g;
 /* 방위·축척·안내 */
 const km=niceKm(110/s),bl=km*s;
 o+='<g font-size="12" fill="#6b7684"><text x="16" y="24">↑ 북</text><path d="M16 '+(H-18)+'v-6M16 '+(H-18)+'H'+(16+bl).toFixed(1)+'v-6" stroke="#4e5968" stroke-width="2" fill="none"/><text x="'+(22+bl).toFixed(0)+'" y="'+(H-17)+'">'+(km<1?km*1000+'m':km+'km')+'</text>'
  +'<text x="'+(W-12)+'" y="'+(H-17)+'" text-anchor="end">개념 위치도(대략적 위치, 축척·도로 아님)</text></g>';
 return {html:o,placed:pts.length,river,missing:items.length-pts.length}}
window.CMPMAP={svg,W,H}})();

;

/* v5-C: #explore 지도·단지 목록을 선택 단지로. 핀·카드 클릭 -> 상세(#selectedDetails), 필터 59/84/대형은 해당 면적대(수집 범위 안)가 없는 단지를 흐리게 */
(()=>{const C=window.CMP,V=window.CMPV,M=window.CMPMAP;if(!C||!V||!M)return;const $=id=>document.getElementById(id),esc=V.esc;
/* 기존 4개 단지 손글씨 정보(도보 안내·태그)는 그대로 살림 */
const CUR=window.REPORT_DATA.legacy.mapNotes;
const FB={'59':b=>b==='59','84':b=>b==='84',large:b=>b==='90+'};
let filter='all',picked='';
function bands(it){const f=FB[filter];return V.inRange(it).filter(s=>!f||f(s.b))}
function price(it){if(filter!=='all'){const b=bands(it).sort((a,b)=>a.med-b.med)[0];return b?{P:b.med/1e4,b:b.b}:null}const s=V.pick(it);return s?{P:s.P,b:s.b}:null}
const priceTxt=it=>{const p=price(it);return p?'매매 '+V.fmt(p.P)+'<small class="am-psz">'+C.sizeLabel(p.b)+' · 6개월 중위</small>':esc(filter!=='all'?'이 면적대 없음('+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안)':it.inDb?'범위 안 가격 없음':'DB 밖 · 가격 미연동')};
function tags(it){const t=[];{if(it.school)t.push(String(it.school.n).replace(/^서울/,'').replace(/등학교$/,'')+' '+it.school.m+'m');if(it.pkPerHh)t.push('주차 '+(window.BLDREF?BLDREF.txt(it,'pk'):it.pkPerHh+'대'))}
 {const _c=window.COMMUTE&&COMMUTE.get(it);if(_c&&_c.src!=='est')t.push('통근 '+COMMUTE.shortTxt(_c))}return t}
function list(){const its=C.items();let cs=its.slice();const sort=$('sortSelect').value;
 if(sort==='price')cs.sort((a,b)=>((price(a)||{P:99}).P)-((price(b)||{P:99}).P));else if(sort==='distance')cs.sort((a,b)=>((a.station||{}).m||9e9)-((b.station||{}).m||9e9));
 const shown=cs.filter(it=>filter==='all'||bands(it).length);
 $('resultCount').textContent='아파트 '+shown.length+'개'+(shown.length<its.length?' / '+its.length:'');
 $('propertyList').innerHTML=cs.map(it=>{const has=filter==='all'||bands(it).length;const st=it.station||{};
  return '<button type="button" class="property '+esc(it.cls)+(picked===it.id?' selected':'')+(has?'':' am-dim')+'" data-card="'+esc(it.id)+'"><div class="price">'+priceTxt(it)+'</div><div class="name">'+esc(it.label)+'</div><div class="meta">'+esc([it.gu+' '+it.dong,it.hhld?it.hhld.toLocaleString()+'세대':'',it.year?it.year+'년':''].filter(Boolean).join(' · '))+'<br>'+esc(V.stName(it))+' '+('도보 약 '+V.walk(st.m))+' ('+(st.m??'—')+'m)</div><div style="margin-top:7px">'+tags(it).map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'</div><div class="action">면적대별 시세 보기</div></button>'}).join('')}
function map(){const its=C.items(),svg=$('autoMap');if(!svg)return;if(!C.loaded){svg.innerHTML='<rect width="720" height="510" fill="#f9fafb"/><text x="360" y="255" text-anchor="middle" fill="#6b7684" font-size="16">단지 좌표를 불러오는 중입니다</text>';return}
 const r=M.svg(its,{price:it=>{const p=price(it);return p?V.fmt(p.P):''},dim:it=>filter!=='all'&&!bands(it).length});
 svg.innerHTML=r.html;svg.querySelectorAll('.am-pin').forEach(p=>p.classList.toggle('is-active',p.dataset.id===picked));
 const lg=$('amLegend');if(lg)lg.innerHTML=its.map(it=>'<span class="'+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.label)+'</span>').join('')+'<span><i class="dot" style="background:#191f28;border-radius:2px;transform:rotate(45deg)"></i>통근 목적지(뚝섬역·봉은사역)</span>'+(r.river?'<span><i class="dot" style="background:#dcebfd"></i>한강(대략)</span>':'');
 const h=$('amHint');if(h)h.textContent='개념 위치도(대략적 위치, 축척·도로 아님) · 서울 후보 DB의 단지 좌표(카카오)로 자동 배치, 라벨은 겹치지 않게 옮겨 선으로 연결 · 가격은 '+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 대표 면적대 6개월 중위가'+(r.missing?' · 좌표 없는 단지 '+r.missing+'개 제외':'');
 const n=$('amAll');if(n)n.textContent=its.length;
 /* v6-5 R2: 접힘 기존 4개 단지 개념도 삭제 → 흐림 처리·정비사업 버튼 숨김 제거 */}
function detail(){const d=$('selectedDetails');const it=C.items().find(x=>x.id===picked);if(!it){d.classList.remove('on');d.innerHTML='';return}
 const all=(it.sizes||[]);d.classList.add('on');
 d.innerHTML='<h3>'+esc(it.label)+' · 면적대별 6개월 중위가</h3><div class="mini">'+(all.length?all.map(s=>'<span class="pill'+(s.inRange===false?' am-out':'')+'">'+C.sizeLabel(s.b)+' '+V.eok(s.med)+' ('+s.n+'건)'+(s.inRange===false?' · 범위 밖':'')+'</span>').join(''):'<span class="pill">DB 가격 없음 · 아래 01. 실거래가 참고</span>')+'</div>'
  +'<p class="small" style="margin:6px 0">'+esc([it.gu+' '+it.dong+(it.jibun?' '+it.jibun:''),V.stName(it)+' '+((it.station||{}).m??'—')+'m',it.school?it.school.n+' '+it.school.m+'m':''].filter(Boolean).join(' · '))+'</p>'
  +(window.CLX?CLX.detail(it):'')+'<a href="'+V.naver(it)+'" target="_blank" rel="noopener">실제 지도 보기</a>　<a href="#price">실거래가</a>　<a href="#money">대출 계산</a>　<a href="#life">학군·상권</a>'}
function select(id){picked=id;const it=C.items().find(x=>x.id===id);if(it&&filter!=='all'&&!bands(it).length){filter='all';document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('on',b.dataset.filter==='all'))}
 render();const d=$('selectedDetails');if(d.classList.contains('on'))d.scrollIntoView({behavior:'smooth',block:'nearest'})}
function render(){if(picked&&!C.items().some(x=>x.id===picked))picked='';list();map();detail()}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;picked='';document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('on',x===b));render()}));
$('sortSelect').addEventListener('change',list);
$('propertyList').addEventListener('click',e=>{const b=e.target.closest('[data-card]');if(b)select(b.dataset.card)});
/* v6-5 R2: 접힘 기존 4개 단지 개념도 삭제 → SVG 핀(#autoMap .am-pin)만 연결. 네이버 지도 핀은 이 SVG 핀 클릭으로 넘어옴(L65-map nm_map.js) */
const pinGo=e=>{const p=e.target.closest&&e.target.closest('.am-pin');if(!p)return false;select(p.dataset.id);return true};
{const el=$('autoMap');if(el){el.addEventListener('click',pinGo);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){if(pinGo(e))e.preventDefault()}})}}
V.onAll(render);render()})();

;

