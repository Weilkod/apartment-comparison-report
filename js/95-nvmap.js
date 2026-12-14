/* v6-5 L65-map C1 */
/* v6-5 L65-map C1: #nvMap '한눈에 보기' 지도 = 네이버 Dynamic Map(공용 로더 window.NVL, maps.js 1회).
   기존 SVG 개념 위치도(#autoMap, map())는 그대로 그려 두고 네이버 지도가 뜨면 숨김. 실패(파일·등록 안 된 주소·스크립트 실패·인증 실패·8초 초과)면 SVG + 안내 한 줄.
   상태 원천 = map()이 그린 SVG 핀(.am-pin: data-id·am-dim·is-active·.am-price) → 핀 클릭은 SVG 핀 클릭으로 넘겨 기존 select(목록 카드·상세) 연동.
   정비구역: '정비사업 지도 보기'(PJ.on) 켜면 반투명 Polygon(기본 끔). 강제: ?pjmap=svg / ?pjmap=naver(#projects 지도와 같은 스위치) */
(()=>{const C=window.CMP,V=window.CMPV,svg=document.getElementById('autoMap');if(!C||!V||!svg||!window.NVL)return;
const $=id=>document.getElementById(id),TO=8000,NEAR_KM=2,HOSTS=/^(weilkod\.github\.io|localhost|127\.0\.0\.1)$/,panel=svg.parentNode;
const DEST=[{n:'뚝섬역',l:'2호선',x:127.04738727881,y:37.547241554679},{n:'봉은사역',l:'9호선',x:127.060233935114,y:37.5142554489848}];
const st={mode:'',why:'',map:null,pins:new Map(),dest:[],polys:[],pjKey:'',pjKinds:[],pjN:0,fitKey:'',started:false,drag:true,touch:false,svgHint:null};
const tw=(t,fs)=>[...String(t)].reduce((a,c)=>a+(/[\u3131-\uD7A3]/.test(c)?1:.62),0)*fs;
const shortNm=t=>{const s=String(t||'').replace(/\s*\(.*?\)\s*/g,'').replace(/아파트$/,'').trim()||String(t||''),a=[...s];return a.length>6?a.slice(0,5).join('')+'…':s};
const its=()=>(C.items()||[]).filter(it=>Number.isFinite(it.x)&&Number.isFinite(it.y));
const svgPin=id=>[...svg.querySelectorAll('.am-pin')].find(p=>p.dataset.id===id);
const filt=()=>{const b=document.querySelector('[data-filter].on');return b?b.dataset.filter:'all'};
let wrap=null,note=null;
function say(t){if(!note){note=document.createElement('p');note.className='nm-note';note.id='nmNote';svg.insertAdjacentElement('afterend',note)}note.textContent=t||'';note.hidden=!t}
/* 안내 줄·범례: 네이버 모드일 때만 바꿈(SVG 문구는 되돌릴 수 있게 보관) */
function hint(){if(st.mode!=='naver')return;const h=$('amHint'),lg=$('amLegend');
 if(h){if(!/^바탕: 네이버/.test(h.textContent))st.svgHint=[h.textContent,lg?lg.innerHTML:null];
  h.textContent='바탕: 네이버 지도 · 핀을 누르면 목록 카드와 상세가 열립니다 · 가격은 '+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 대표 면적대 6개월 중위가 · '+(st.touch?'두 손가락으로 확대, 한 손가락 이동은 [지도 이동] 켜기':'끌어서 이동, +/− 버튼 또는 Ctrl+휠로 확대')+' · 이름표가 겹치면 줄여 표시(확대하면 전체)'}
 if(lg)lg.querySelectorAll('span').forEach(s=>{if(/한강\(대략\)/.test(s.textContent))s.remove()})}
/* ---- 대체: SVG 개념 위치도 ---- */
function fallback(why){if(st.mode==='svg')return;st.mode='svg';st.why=why||'';
 if(st.map){try{st.pins.forEach(P=>P.mk.setMap(null));st.dest.forEach(d=>d.mk.setMap(null));pjOff();st.map.destroy()}catch(e){}st.map=null}
 st.pins.clear();st.dest=[];if(wrap){wrap.remove();wrap=null}panel.classList.remove('nm-on');
 if(st.svgHint){const h=$('amHint'),lg=$('amLegend');if(h)h.textContent=st.svgHint[0];if(lg&&st.svgHint[1]!=null)lg.innerHTML=st.svgHint[1]}
 say('네이버 지도를 쓸 수 없어 개념 위치도로 표시합니다'+(st.why?' ('+st.why+')':'')+'.');
 const P=window.PJ;if(P&&P.on&&P.redraw)P.redraw()}
/* ---- 네이버 지도 ---- */
function create(){const N=naver.maps;st.touch=matchMedia('(pointer:coarse)').matches||innerWidth<=760;st.drag=!st.touch;
 wrap=document.createElement('div');wrap.className='nm-wrap'+(st.touch?' nm-touch':'');wrap.id='nmWrap';
 wrap.innerHTML='<div class="nm-map" id="nmMap" role="region" aria-label="선택 단지 위치 네이버 지도"></div><div class="nm-tools"><button type="button" class="nm-btn" data-nm="fit" title="선택 단지 전체가 보이게">전체 보기</button><button type="button" class="nm-btn nm-dragbtn" data-nm="drag" aria-pressed="false">지도 이동</button></div>';
 svg.insertAdjacentElement('beforebegin',wrap);st.mode='naver';panel.classList.add('nm-on');say('');
 const el=$('nmMap');
 st.map=new N.Map(el,{center:new N.LatLng(37.57,127.0),zoom:12,minZoom:9,scaleControl:true,mapDataControl:false,mapTypeControl:false,
  zoomControl:true,zoomControlOptions:{style:N.ZoomControlStyle.SMALL,position:N.Position.TOP_RIGHT},scrollWheel:false,draggable:st.drag,pinchZoom:true,keyboardShortcuts:false});
 el.classList.toggle('nm-coop',!st.drag);
 N.Event.addListener(st.map,'idle',layout);N.Event.addListener(st.map,'zoom_changed',layout);
 DEST.forEach(d=>{const e=document.createElement('div');e.className='nm-dest';e.title=d.n+'('+d.l+') · 통근 목적지';e.innerHTML='<i></i><span>'+d.n+'</span>';
  const mk=new N.Marker({map:st.map,position:new N.LatLng(d.y,d.x),icon:{content:e,anchor:new N.Point(6,6)},clickable:false,zIndex:40});st.dest.push({mk,w:tw(d.n,11)+10})});
 el.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||!st.map)return;e.preventDefault();st.map.setZoom(st.map.getZoom()+(e.deltaY<0?1:-1),true)},{passive:false});
 wrap.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nm]');if(!b||!st.map)return;
  if(b.dataset.nm==='fit')return fit();st.drag=!st.drag;st.map.setOptions({draggable:st.drag});el.classList.toggle('nm-coop',!st.drag);
  b.setAttribute('aria-pressed',st.drag);b.textContent=st.drag?'지도 이동 끄기':'지도 이동'});
 if('ResizeObserver' in window){let w0=0,h0=0;new ResizeObserver(()=>{if(!st.map)return;const w=el.clientWidth,h=el.clientHeight;if(!w||!h||(w===w0&&h===h0))return;w0=w;h0=h;
  st.map.setSize(new N.Size(w,h));layout()}).observe(el)}
 const pi=$('pjInfo');if(pi)new MutationObserver(restyle).observe(pi,{childList:true,attributes:true});
 document.addEventListener('pj:toggle',pj)}
function pick(id){const p=svgPin(id);if(p){p.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
 const c=[...document.querySelectorAll('#propertyList [data-card]')].find(b=>b.dataset.card===id);if(c)c.click()}
/* SVG 핀 상태 → 네이버 핀(색 = 단지 색 클래스, 흐림 = 평형 필터, 강조 = 선택) */
function sync(){if(st.mode!=='naver'||!st.map)return;const N=naver.maps,a=its(),seen=new Set();
 a.forEach((it,i)=>{const sp=svgPin(it.id),pe=sp&&sp.querySelector('.am-price'),price=pe?pe.textContent.trim():'',dim=!!sp&&sp.classList.contains('am-dim'),
   act=!!sp&&sp.classList.contains('is-active'),nm=it.label||it.name||'',pos=new N.LatLng(it.y,it.x),id=it.id;let P=st.pins.get(id);
  if(!P){const el=document.createElement('div');el.tabIndex=0;el.setAttribute('role','button');
   el.innerHTML='<i class="nm-dot"></i><span class="nm-lab"><b class="nm-f"></b><b class="nm-s"></b><em></em></span>';
   const mk=new N.Marker({map:st.map,position:pos,icon:{content:el,anchor:new N.Point(9,9)},zIndex:200});
   N.Event.addListener(mk,'click',()=>pick(id));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(id)}});
   P={el,mk,z:200};el.addEventListener('mouseenter',()=>mk.setZIndex(400));el.addEventListener('mouseleave',()=>mk.setZIndex(P.z));st.pins.set(id,P)}
  else P.mk.setPosition(pos);
  seen.add(id);Object.assign(P,{nm,price,dim,act,ord:i,z:act?300:dim?100:200});
  P.el.className='nm-pin '+(it.cls||'')+(dim?' is-dim':'')+(act?' is-active':'');
  P.el.querySelector('.nm-f').textContent=nm;P.el.querySelector('.nm-s').textContent=shortNm(nm);P.el.querySelector('em').textContent=price;
  const lab=nm+(price?' · '+price:'');P.el.title=lab;P.el.setAttribute('aria-label',lab+' 선택');P.mk.setZIndex(P.z)});
 st.pins.forEach((P,id)=>{if(!seen.has(id)){P.mk.setMap(null);st.pins.delete(id)}});
 const key=a.map(it=>it.id).join(',')+'|'+filt();
 if(key!==st.fitKey){st.fitKey=key;fit()}
 else{const A=[...st.pins.values()].find(P=>P.act),b=A&&st.map.getBounds();if(b&&b.hasLatLng&&!b.hasLatLng(A.mk.getPosition()))st.map.panTo(A.mk.getPosition())}
 layout();hint();pj()}
/* 자동 맞춤: 선택 단지 전체(목적지 역은 넣지 않음) + 여백(오른쪽은 이름표 자리) */
function fit(){if(!st.map)return;const N=naver.maps,a=its();
 if(!a.length){st.map.setCenter(new N.LatLng(37.57,127.0));st.map.setZoom(11);return}
 if(a.length===1){st.map.setCenter(new N.LatLng(a[0].y,a[0].x));st.map.setZoom(15);return}
 const b=new N.LatLngBounds(new N.LatLng(a[0].y,a[0].x),new N.LatLng(a[0].y,a[0].x));a.forEach(it=>b.extend(new N.LatLng(it.y,it.x)));
 const sm=(st.map.getSize().width||0)<520;st.map.fitBounds(b,sm?{top:48,right:40,bottom:30,left:36}:{top:56,right:70,bottom:40,left:50});
 if(st.map.getZoom()>16)st.map.setZoom(16)}
/* 이름표 겹침: 선택>보통>흐림 순서로 오른쪽·왼쪽·위·아래 중 지도 안 빈 자리에 전체(이름·가격), 없으면 줄인 이름, 그래도 없으면 점만(확대·이동 후 다시 계산) */
const BX=(x,y,w,h,s)=>s==='r'?[x+12,y-h/2,w,h]:s==='l'?[x-12-w,y-h/2,w,h]:s==='t'?[x-w/2,y-12-h,w,h]:[x-w/2,y+12,w,h];
const OV=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];
function layout(){if(!st.map)return;const pr=st.map.getProjection();if(!pr)return;const boxes=[],H=22,sz=st.map.getSize(),c=pr.fromCoordToOffset(st.map.getCenter());
 const vx=c.x-sz.width/2,vy=c.y-sz.height/2,IN=r=>r[0]>=vx+4&&r[1]>=vy+4&&r[0]+r[2]<=vx+sz.width-4&&r[1]+r[3]<=vy+sz.height-4;
 boxes.push([vx+6,vy+6,st.touch?160:96,38],[vx+sz.width-50,vy+6,44,72]);/* 왼쪽 위 버튼·오른쪽 위 확대/축소 */
 const L=[...st.pins.values()].map(P=>{const o=pr.fromCoordToOffset(P.mk.getPosition());boxes.push([o.x-10,o.y-10,20,20]);return {P,x:o.x,y:o.y}});
 st.dest.forEach(d=>{const o=pr.fromCoordToOffset(d.mk.getPosition());boxes.push([o.x-7,o.y-8,d.w+12,16])});
 L.sort((a,b)=>(b.P.act-a.P.act)||(a.P.dim-b.P.dim)||(a.P.ord-b.P.ord)).forEach(({P,x,y})=>{
  const wf=tw(P.nm,12)+(P.price?tw(P.price,12)+4:0)+18,ws=tw(shortNm(P.nm),12)+18;let got=null;
  for(const [m,w] of [['f',wf],['s',ws]]){if(m==='s'&&P.act)break;for(const s of ['r','l','t','b']){const r=BX(x,y,w,H,s);if(IN(r)&&!boxes.some(b=>OV(r,b))){got={m,s,r};break}}if(got)break}
  if(!got&&P.act)got={m:'f',s:'r',r:BX(x,y,wf,H,'r')};
  if(got)boxes.push(got.r);P.el.dataset.lab=got?got.m:'n';P.el.dataset.side=got?got.s:'r'})}
/* ---- 정비구역(PJ 레이어 자료 재사용): 선택 단지 2km 안, 반투명 ---- */
function pjOff(){st.polys.forEach(o=>o.pg.setMap(null));st.polys=[];st.pjKey=''}
function pj(){const PJ=window.PJ;if(!st.map||!PJ)return;if(!PJ.on)return pjOff();
 if(!PJ.data){PJ.load().then(()=>{if(PJ.on)pj()});return}
 const a=its(),key=a.map(it=>it.id).join(',');if(key===st.pjKey)return restyle();
 pjOff();st.pjKey=key;const N=naver.maps,seen=new Map(),kinds=new Set();a.forEach(it=>PJ.near(it,NEAR_KM).forEach(({R})=>seen.set(R.z.zoneId,R)));
 seen.forEach(R=>{const z=R.z,k=PJ.kind(z.type||'');kinds.add(k);
  R.polys.forEach(poly=>{const pg=new N.Polygon({map:st.map,paths:poly.map(r=>r.map(([x,y])=>new N.LatLng(y,x))),fillColor:PJ.COLOR[k],fillOpacity:.14,strokeColor:PJ.COLOR[k],strokeOpacity:.7,strokeWeight:1.2,clickable:true,zIndex:10});
   N.Event.addListener(pg,'click',()=>zone(z.zoneId));st.polys.push({pg,z,col:PJ.COLOR[k],done:PJ.DONE.test(z.stage||'')})})});
 st.pjKinds=[...kinds].sort();st.pjN=seen.size;restyle()}
function restyle(){const PJ=window.PJ;if(!st.map||!PJ||!PJ.on)return;const act=PJ.active;
 st.polys.forEach(o=>{const a=act===o.z.zoneId;o.pg.setOptions({fillColor:o.col,fillOpacity:a?.42:o.done?.05:.14,strokeColor:a?'#191f28':o.col,strokeOpacity:a?1:.7,strokeWeight:a?3:1.2,strokeStyle:o.done&&!a?'shortdash':'solid',zIndex:a?20:10})});
 const lg=$('pjLegend');if(lg&&st.pjKey){lg.hidden=false;lg.innerHTML=PJ.legendHtml(st.pjKinds,st.pjN,'선택 단지 '+NEAR_KM+'km 안')}}
function zone(id){const PJ=window.PJ;if(!PJ)return;if(PJ.setActive)PJ.setActive(id);else PJ.focus(id);restyle()}
/* ---- 시작: #nvMap이 화면 600px 안에 들어오면 ---- */
function start(){if(st.started)return;st.started=true;
 const q=location.search,why=/[?&]pjmap=svg/.test(q)?'주소 설정 pjmap=svg':location.protocol==='file:'?'파일로 연 화면':!HOSTS.test(location.hostname)&&!/[?&]pjmap=naver/.test(q)?'등록 안 된 주소 '+location.hostname:'';
 if(why)return fallback(why);
 NVL.onFail(()=>fallback('네이버 지도 인증 실패'));
 NVL.load(TO).then(()=>{if(st.mode==='svg')return;try{create();sync()}catch(e){fallback('지도 그리기 오류')}}).catch(e=>fallback(e&&e.message||'지도 로드 실패'))}
new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>!(n.classList&&(n.classList.contains('pj-layer')||n.classList.contains('pj-layer-lab'))))))sync()}).observe(svg,{childList:true});
const sec=$('nvMap')||panel;
if(!('IntersectionObserver' in window))start();else{const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();start()}},{rootMargin:'600px 0px'});io.observe(sec)}
window.NVMAP={start,fit,get mode(){return st.mode},get why(){return st.why},get map(){return st.map},get polys(){return st.polys.length},
 pins:()=>[...st.pins.values()].map(P=>({nm:P.nm,price:P.price,lab:P.el.dataset.lab,side:P.el.dataset.side,act:P.act,dim:P.dim}))}})();
