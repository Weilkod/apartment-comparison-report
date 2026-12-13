/* v6 T4-3: 정비구역 레이어 window.PJ - #explore 개념 위치도(#autoMap, CMPMAP.svg와 같은 투영) 위에 선택 단지 주변 정비구역 경계를 SVG path로.
   데이터: data.json의 projects. 켜기/끄기 = 기존 '정비사업 지도 보기'(#projectToggle) 버튼. */
(()=>{const C=window.CMP,V=window.CMPV,M=window.CMPMAP;if(!C||!V||!M)return;
const $=id=>document.getElementById(id),esc=V.esc,W=M.W||720,H=M.H||510,PX=96,PT=64,PB=70,NEAR_KM=2;
const DONE=/준공|이전고시|조합해산|조합청산/;
const KCLS=t=>/재건축/.test(t)?'rb':/도시정비형/.test(t)?'dt':/재정비촉진/.test(t)?'rp':/재개발|결합/.test(t)?'rd':/주거환경/.test(t)?'ev':'etc';
const KLAB={rb:'재건축',rd:'재개발',dt:'도시정비형 재개발',rp:'재정비촉진',ev:'주거환경개선·관리',etc:'기타 정비'};
/* ---- 데이터 ---- */
let D=null,loading=null,fail='';
function prep(P){const zs=(P.zones&&P.zones.items)||[],by=new Map();
 zs.forEach(z=>by.set(z.zoneId,{z,polys:null,bb:null}));
 ((P.boundaries&&P.boundaries.features)||[]).forEach(f=>{const id=f.properties&&f.properties.zoneId,g=f.geometry;if(!g)return;
  const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];let r=by.get(id);
  if(!r){r={z:Object.assign({x:null,y:null,gu:''},f.properties),polys:null,bb:null};by.set(id,r)}
  r.polys=polys;let b=[1e9,1e9,-1e9,-1e9];polys.forEach(p=>p[0].forEach(([x,y])=>{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}));r.bb=b});
 const meta=P.meta||{},gen=(P.zones&&P.zones.generatedAt)||meta.generatedAt||'';
 return {list:[...by.values()].filter(r=>r.polys&&r.polys.length),by,meta,date:gen?new Date(new Date(gen).getTime()+9*3600e3).toISOString().slice(0,10).replace(/-/g,'.'):''}}
function load(){if(D)return Promise.resolve(D);if(!loading)loading=Promise.resolve().then(()=>{D=prep(window.PJ_DATA);document.dispatchEvent(new CustomEvent('pj:data',{detail:D}));return D});return loading}
/* ---- 기하: 점 -> 구역 경계 거리(km, 안이면 0) ---- */
const KX=88.2,KY=111.0;
function inRing(x,y,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function dist(x,y,R){if(!R||!R.polys)return Infinity;const b=R.bb;if(x<b[0]-.03||x>b[2]+.03||y<b[1]-.03||y>b[3]+.03){/* 3km 밖 빠른 근사 */
  return Math.hypot((Math.max(b[0]-x,0,x-b[2]))*KX,(Math.max(b[1]-y,0,y-b[3]))*KY)}
 let best=Infinity;for(const p of R.polys){if(inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)))return 0;const r=p[0];
  for(let i=1;i<r.length;i++){const ax=(r[i-1][0]-x)*KX,ay=(r[i-1][1]-y)*KY,dx=(r[i][0]-r[i-1][0])*KX,dy=(r[i][1]-r[i-1][1])*KY,l=dx*dx+dy*dy;
   let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax+t*dx,ay+t*dy);if(d<best)best=d}}return best}
/* 단지 it 주변 maxKm 안 구역 [{R,d}] 거리순 */
function near(it,maxKm){if(!D||!Number.isFinite(it.x)||!Number.isFinite(it.y))return[];const o=[];
 D.list.forEach(R=>{const d=dist(it.x,it.y,R);if(d<=maxKm)o.push({R,d})});return o.sort((a,b)=>a.d-b.d)}
/* ---- 투영: CMPMAP.svg와 같은 식(단지 좌표 자동 맞춤, 최소 2km×1.6km) ---- */
function proj(items){const pts=items.filter(it=>Number.isFinite(it.x)&&Number.isFinite(it.y));if(!pts.length)return null;
 const x0=Math.min(...pts.map(p=>p.x)),x1=Math.max(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y)),y1=Math.max(...pts.map(p=>p.y));
 const lat0=(y0+y1)/2,kx=111.32*Math.cos(lat0*Math.PI/180),ky=110.57,cx=(x0+x1)/2,cy=(y0+y1)/2,spx=Math.max((x1-x0)*kx,2),spy=Math.max((y1-y0)*ky,1.6);
 const s=Math.min((W-2*PX)/spx,(H-PT-PB)/spy);return {pts,s,P:(lng,lat)=>[W/2+(lng-cx)*kx*s,PT+(H-PT-PB)/2-(lat-cy)*ky*s]}}
/* ---- 상태 ---- */
const st={on:true,active:''}; /* 기본 = 정비사업 지도 켬(사용자 요청 2026-12-06) */
function fmtArea(m){return m?Math.round(m).toLocaleString()+'㎡ (약 '+Math.round(m/3.3058).toLocaleString()+'평)':'—'}
function zoneCls(z,active){return 'pj-zone pj-k-'+KCLS(z.type||'')+(DONE.test(z.stage||'')?' pj-done':'')+(active===z.zoneId?' is-active':'')}
/* 범용: svg(viewBox 720×510, CMPMAP.svg 결과 위)에 items 주변 nearKm 안 구역 경계를 그림 -> {n,kinds} */
function paint(svg,items,nearKm,active){svg.querySelectorAll('.pj-layer,.pj-layer-lab').forEach(n=>n.remove());
 const pr=proj(items);if(!pr||!D)return {n:0,kinds:[]};const {P}=pr;const seen=new Map();
 pr.pts.forEach(it=>near(it,nearKm).forEach(({R,d})=>{const k=R.z.zoneId;if(!seen.has(k)||seen.get(k).d>d)seen.set(k,{R,d})}));
 const vis=[...seen.values()].filter(({R})=>{const a=P(R.bb[0],R.bb[3]),b=P(R.bb[2],R.bb[1]);return b[0]>=0&&a[0]<=W&&b[1]>=0&&a[1]<=H}).sort((a,b)=>(b.R.z.areaM2||0)-(a.R.z.areaM2||0));
 const tabN=new Set(vis.slice().sort((a,b)=>a.d-b.d).slice(0,60).map(v=>v.R.z.zoneId)),cp=svg.querySelector('clipPath');
 let g='<g class="pj-layer"'+(cp&&cp.id?' clip-path="url(#'+cp.id+')"':'')+'>',lab='';const kinds=new Set();
 vis.forEach(({R})=>{const z=R.z;let path='';kinds.add(KCLS(z.type||''));
  R.polys.forEach(p=>p.forEach(r=>{let last=null,n=0,seg='';r.forEach(([x,y])=>{const q=P(x,y);if(last&&Math.abs(q[0]-last[0])<.7&&Math.abs(q[1]-last[1])<.7)return;seg+=(n?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1);last=q;n++});if(n>=3)path+=seg+'Z'}));
  if(!path)return;
  g+='<path class="'+zoneCls(z,active)+'" d="'+path+'" data-zone="'+esc(z.zoneId)+'"'+(tabN.has(z.zoneId)?' tabindex="0"':'')+' role="button" aria-label="'+esc(z.name+' · '+(z.type||'')+' · '+(z.stage||'단계 정보 없음'))+'"><title>'+esc(z.name+' · '+(z.stage||'단계 정보 없음'))+'</title></path>';
  if(active===z.zoneId&&Number.isFinite(z.x)){const c=P(z.x,z.y);lab='<text class="pj-lab" x="'+c[0].toFixed(0)+'" y="'+c[1].toFixed(0)+'" text-anchor="middle">'+esc(String(z.name).slice(0,18))+'</text>'}});
 g+='</g>';
 /* 한강(첫 clip 그룹) 다음, 목적지·단지 핀 아래에 넣음. 선택 구역 이름은 맨 위 */
 const first=svg.querySelector('g[clip-path]');if(first)first.insertAdjacentHTML('afterend',g);else svg.insertAdjacentHTML('afterbegin',g);
 if(lab)svg.insertAdjacentHTML('beforeend','<g class="pj-layer-lab">'+lab+'</g>');
 return {n:vis.length,kinds:[...kinds].sort()}}
const legendHtml=(kinds,n,what)=>kinds.map(k=>'<span><i class="pj-sw pj-k-'+k+'"></i>'+KLAB[k]+'</span>').join('')+'<span><i class="pj-sw pj-done"></i>완료(준공·해산)</span>'
 +'<span class="pj-src">정비구역 '+n+'곳('+what+') · 경계: 서울시 도시계획포털(UPIS) · 단계: 정비사업 정보몽땅 · '+esc(D?D.date:'')+' 기준'+(fail?' · '+esc(fail):'')+'</span>';
function draw(){const svg=$('autoMap');if(!svg)return;svg.querySelectorAll('.pj-layer,.pj-layer-lab').forEach(n=>n.remove());
 const lg=$('pjLegend');if(!st.on){if(lg)lg.hidden=true;return}
 if(!D){load().then(draw);if(lg){lg.hidden=false;lg.textContent='정비구역 자료를 불러오는 중입니다'}return}
 const r=paint(svg,C.items(),NEAR_KM,st.active);
 if(lg){lg.hidden=false;lg.innerHTML=legendHtml(r.kinds,r.n,'선택 단지 '+NEAR_KM+'km 안')}}
/* 범용: 구역 정보 상자 HTML(닫기 버튼 포함) */
function infoHtml(id,items){const R=id&&D&&D.by.get(id);if(!R)return '';
 const z=R.z,p=z.progress||{},its=(items||C.items()).filter(it=>Number.isFinite(it.x));
 const ds=its.map(it=>({it,d:dist(it.x,it.y,R)})).sort((a,b)=>a.d-b.d).slice(0,2);
 return '<button type="button" class="pj-x" aria-label="닫기">×</button><b class="pj-nm">'+esc(z.name)+'</b>'
  +'<div class="pj-row"><span class="pj-chip pj-k-'+KCLS(z.type||'')+'">'+esc(z.typeDetail||z.type||'정비구역')+'</span><span class="pj-st'+(DONE.test(z.stage||'')?' done':'')+'">'+esc(z.stage||'단계 정보 없음')+'</span></div>'
  +'<dl><dt>면적</dt><dd>'+fmtArea(z.areaM2)+'</dd><dt>위치</dt><dd>'+esc(z.gu||'—')+(z.guEst?'(추정)':'')+(p.jibun?' · '+esc(p.jibun):'')+'</dd>'
  +(p.name?'<dt>사업장</dt><dd>'+esc(p.name)+(p.stale?' (이전 조회값)':'')+'</dd>':'')+(z.updated?'<dt>최근 고시</dt><dd>'+esc(z.updated.replace(/-/g,'.'))+'</dd>':'')
  +(ds.length?'<dt>거리</dt><dd>'+ds.map(({it,d})=>esc(it.label||it.name)+' '+(d===0?'구역 안':d<1?Math.round(d*1000)+'m':d.toFixed(1)+'km')).join(' · ')+'</dd>':'')+'</dl>'
  +'<p class="pj-note">'+(z.stage?'진행단계는 정비사업 정보몽땅 공개 목록과 '+(p.match==='code'?'구역 코드로':'구역명으로')+' 연결한 값입니다.':'정보몽땅 사업장과 연결되지 않은 구역입니다(조합 미설립·공공 시행·소규모 등).')+' 경계는 결정고시 기준입니다.</p>'
  +'<a href="https://map.naver.com/p/search/'+encodeURIComponent((z.gu||'')+' '+z.name)+'" target="_blank" rel="noopener">실제 지도 ↗</a> <a href="https://cleanup.seoul.go.kr/cleanup/bsnssttus/lscrMainIndx.do" target="_blank" rel="noopener">정비사업 정보몽땅 ↗</a>'}
function info(){const box=$('pjInfo');if(!box)return;const h=st.on?infoHtml(st.active):'';box.hidden=!h;box.innerHTML=h}
function setActive(id){st.active=st.active===id?'':id;draw();info()}
function setOn(on){on=!!on;if(st.on===on)return;st.on=on;if(!on)st.active='';draw();info();document.dispatchEvent(new CustomEvent('pj:toggle',{detail:{on}}))}
function focus(id){st.active=id;setOn(true);syncBtn();draw();info();const m=document.querySelector('#nvMap .map-panel')||$('autoMap');if(m)m.scrollIntoView({behavior:'smooth',block:'center'})}
/* ---- 연결: 지도 다시 그릴 때마다 레이어 복원, 토글 버튼, 구역 클릭 ---- */
const svg=$('autoMap');
if(svg){new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>!(n.classList&&(n.classList.contains('pj-layer')||n.classList.contains('pj-layer-lab'))))))draw();const pt=$('projectToggle');if(pt&&pt.hidden)pt.hidden=false}).observe(svg,{childList:true});
 const pick=e=>{const p=e.target.closest&&e.target.closest('.pj-zone');if(!p)return false;setActive(p.dataset.zone);return true};
 svg.addEventListener('click',pick);svg.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&pick(e))e.preventDefault()})}
const pt=$('projectToggle');
function syncBtn(){if(!pt)return;pt.classList.toggle('on',st.on);pt.setAttribute('aria-pressed',st.on);pt.textContent='정비사업 지도 '+(st.on?'닫기':'보기')}
if(pt){pt.hidden=false;syncBtn();pt.addEventListener('click',()=>{setOn(!st.on);syncBtn()})}
if(st.on){draw();document.dispatchEvent(new CustomEvent('pj:toggle',{detail:{on:true}}))}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#pjInfo .pj-x')){st.active='';draw();info()}});
window.PJ={load,near,dist,proj,focus,setOn,get on(){return st.on},get active(){return st.active},get data(){return D},kind:KCLS,KLAB,DONE,fmtArea,paint,infoHtml,legendHtml,COLOR:{rb:'#3d6fd8',rd:'#e8710a',dt:'#8b6d3f',rp:'#9b3fc2',ev:'#2e9a5b',etc:'#6b7684'},redraw:()=>{draw();info()},setActive};
if(window.PJ_DATA)load()})();

;

/* v6-5 L65-map: 네이버 지도 스크립트 공용 로더 window.NVL (#nvMap 지도·#projects 지도가 같이 씀 → maps.js는 한 번만 넣음).
   NVL.load(ms) → Promise: ms 안에 naver.maps.Map 준비 안 되면 '응답 시간 초과'. NVL.onFail(fn) = 인증 실패(navermap_authFailure) 구독(이미 실패했으면 바로 호출).
   Client ID(ncpKeyId)는 공개 값. Client Secret은 쓰지 않음. */
window.NVL=window.NVL||(()=>{const KEY='r9i0nub1q4',subs=[];let p=null,bad=false;
 const ok=()=>{const N=window.naver;return !!(N&&N.maps&&N.maps.Map)};
 const prev=window.navermap_authFailure;
 window.navermap_authFailure=function(){bad=true;if(typeof prev==='function')try{prev()}catch(e){}subs.splice(0).forEach(f=>{try{f()}catch(e){}})};
 function get(){if(!p)p=new Promise((res,rej)=>{if(ok())return res();const s=document.createElement('script');
  s.src='https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId='+KEY;s.async=true;
  s.onload=()=>ok()?res():rej(new Error('지도 스크립트 형식 이상'));s.onerror=()=>rej(new Error('지도 스크립트를 받지 못함'));
  document.head.appendChild(s)});return p}
 return {load(ms){ms=ms||10000;return new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('응답 시간 초과 '+Math.round(ms/1000)+'초')),ms);
   get().then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})})},
  onFail(f){if(bad)setTimeout(f,0);else subs.push(f)},get failed(){return bad},get started(){return !!p}}})();
/* v6 T4-3: #projects 정비구역 지도. 네이버 Dynamic Map 바탕(화면에 가까워지면 비동기 로드) + 선택 단지 핀 + 반경 1km 정비구역 경계 + 구역 클릭 정보창.
   스크립트 로드·인증 실패(등록 안 된 주소: file://, example.com 등)면 SVG 개념 지도(CMPMAP.svg + PJ.paint)로 자동 대체.
   강제: 주소에 ?pjmap=svg(개념 지도) / ?pjmap=naver(등록 안 된 주소에서도 네이버 시도 -> 인증 실패 대체 시험) */
(()=>{const C=window.CMP,V=window.CMPV,M=window.CMPMAP,PJ=window.PJ;if(!C||!V||!M||!PJ)return;
const $=id=>document.getElementById(id),esc=V.esc,KEY='r9i0nub1q4',R_KM=1,HOSTS=/^(weilkod\.github\.io|localhost|127\.0\.0\.1)$/;
const box=$('pjMapBox');if(!box)return;
const st={mode:'',why:'',pick:'',active:'',map:null,objs:[],iw:null,started:false};
box.innerHTML='<div class="pj-mhead"><b>정비구역 지도</b> <span class="small" id="pjNmode"></span></div><div class="pj-tabs" id="pjNtabs" role="group" aria-label="지도 중심 단지"></div>'
 +'<div class="pj-nmap" id="pjNmap"><p class="small pj-load">지도를 준비하는 중입니다.</p></div><div class="pj-legend" id="pjNlegend"></div><div class="pj-info" id="pjNinfo" hidden aria-live="polite"></div>';
const its=()=>C.items().filter(it=>Number.isFinite(it.x)&&Number.isFinite(it.y));
const focusIt=()=>{const a=its();return a.find(it=>it.id===st.pick)||a[0]||null};
function tabs(){const el=$('pjNtabs'),a=its(),f=focusIt();if(!el)return;
 el.innerHTML=a.length>1?a.map(it=>'<button type="button" class="pj-tab '+esc(it.cls||'')+'" data-id="'+esc(it.id)+'" aria-pressed="'+(f&&f.id===it.id)+'"><i class="cx-dot"></i>'+esc(it.label||it.name)+'</button>').join(''):''}
function modeNote(){const m=$('pjNmode');if(m)m.textContent=st.mode==='naver'?'· 바탕: 네이버 지도':st.mode==='svg'?'· 개념 지도(대략적 위치)'+(st.why?' · 네이버 지도 대신 표시: '+st.why:''):''}
function legend(n,kinds){const lg=$('pjNlegend');if(lg)lg.innerHTML=PJ.legendHtml(kinds,n,(focusIt()?esc(focusIt().label||focusIt().name)+' ':'')+'반경 '+R_KM+'km 안')}
function info(){const b=$('pjNinfo');if(!b)return;const h=PJ.infoHtml(st.active,its());b.hidden=!h;b.innerHTML=h}
/* ---- 대체: SVG 개념 지도 ---- */
function svgDraw(){const el=$('pjNmap'),it=focusIt();if(!el)return;el.classList.add('is-svg');
 if(!it){el.innerHTML='<p class="small pj-load">좌표가 있는 선택 단지가 없습니다.</p>';legend(0,[]);return}
 const r=M.svg([it],{});el.innerHTML='<svg class="map pj-svgmap" id="pjSvg" viewBox="0 0 720 510" role="group" aria-label="'+esc((it.label||it.name)+' 주변 정비구역 개념 지도')+'">'+r.html.replace(/amClip/g,'pjClip')+'</svg>';
 const p=PJ.paint($('pjSvg'),[it],R_KM+.3,st.active);legend(p.n,p.kinds)}
function fallback(why){st.mode='svg';st.why=why||'';if(st.map){try{st.objs.forEach(o=>o.setMap(null));st.map.destroy()}catch(e){}st.map=null;st.objs=[]}
 /* 네이버가 넣은 인증 실패 안내·스타일이 남지 않게 지도 칸을 새 요소로 바꿈 */
 const old=$('pjNmap');if(old){const n=document.createElement('div');n.id='pjNmap';n.className='pj-nmap';old.replaceWith(n)}
 svgDraw();modeNote();info()}
/* ---- 네이버 지도 ---- */
/* v6-5 L65-map: 공용 로더(window.NVL)로 maps.js 1회 로드 */
function loadNaver(){return window.NVL.load(10000)}
function nDraw(){const N=naver.maps,el=$('pjNmap'),it=focusIt();if(!el||!it)return fallback('좌표 없음');
 if(!st.map){el.innerHTML='';el.classList.remove('is-svg');
  st.map=new N.Map(el,{center:new N.LatLng(it.y,it.x),zoom:15,scaleControl:true,mapDataControl:false,zoomControl:true,zoomControlOptions:{position:N.Position.TOP_RIGHT}});
  st.iw=new N.InfoWindow({content:'',borderWidth:1,borderColor:'#d1d6db',backgroundColor:'#fff',anchorSize:new N.Size(10,8),pixelOffset:new N.Point(0,-4)})}
 st.objs.forEach(o=>o.setMap(null));st.objs=[];if(st.iw)st.iw.close();
 const seen=new Map();its().forEach(x=>PJ.near(x,R_KM).forEach(({R,d})=>{if(!seen.has(R.z.zoneId))seen.set(R.z.zoneId,R)}));const kinds=new Set();
 const bounds=new N.LatLngBounds(new N.LatLng(it.y,it.x),new N.LatLng(it.y,it.x));
 seen.forEach(R=>{const z=R.z,k=PJ.kind(z.type||''),col=PJ.COLOR[k],done=PJ.DONE.test(z.stage||''),act=st.active===z.zoneId;kinds.add(k);
  R.polys.forEach(poly=>{const pg=new N.Polygon({map:st.map,paths:poly.map(r=>r.map(([x,y])=>new N.LatLng(y,x))),fillColor:col,fillOpacity:act?.5:done?.08:.22,
    strokeColor:act?'#191f28':col,strokeWeight:act?3:1.5,strokeStyle:done&&!act?'shortdash':'solid',clickable:true,zIndex:act?20:10});
   N.Event.addListener(pg,'click',e=>pick(z.zoneId,e&&e.coord));st.objs.push(pg)});
  if(PJ.near(it,R_KM).some(n=>n.R===R)){bounds.extend(new N.LatLng(R.bb[1],R.bb[0]));bounds.extend(new N.LatLng(R.bb[3],R.bb[2]))}});
 its().forEach(x=>{const mk=new N.Marker({map:st.map,position:new N.LatLng(x.y,x.x),title:x.label||x.name,zIndex:50,
  icon:{content:'<div class="pj-npin '+esc(x.cls||'')+'"><i></i><span>'+esc(x.label||x.name)+'</span></div>',anchor:new N.Point(9,9)}});st.objs.push(mk)});
 if(!st.kept){st.map.fitBounds(bounds,{top:24,right:24,bottom:24,left:24});if(st.map.getZoom()>16)st.map.setZoom(16)}st.kept=false;
 legend(seen.size,[...kinds].sort());modeNote()}
function pick(id,coord){st.active=st.active===id?'':id;info();
 if(st.mode==='naver'){st.kept=true;nDraw();const R=PJ.data&&PJ.data.by.get(id);
  if(st.active&&R&&st.iw){const z=R.z;st.iw.setContent('<div class="pj-iw"><b>'+esc(z.name)+'</b><br>'+esc(z.type||'정비구역')+' · '+esc(z.stage||'단계 정보 없음')+'<br>'+PJ.fmtArea(z.areaM2)+'</div>');
   st.iw.open(st.map,coord||new naver.maps.LatLng(z.y,z.x))}}else svgDraw()}
function draw(){tabs();if(!PJ.data||!st.mode)return;if(st.mode==='naver'){try{nDraw()}catch(e){fallback('지도 그리기 오류')}}else svgDraw();info()}
function start(){if(st.started)return;st.started=true;PJ.load().then(()=>{
 const q=location.search,why=/[?&]pjmap=svg/.test(q)?'주소 설정(pjmap=svg)':location.protocol==='file:'?'파일로 연 화면':!HOSTS.test(location.hostname)&&!/[?&]pjmap=naver/.test(q)?'등록 안 된 주소('+location.hostname+')':'';
 if(why)return fallback(why);
 window.NVL.onFail(()=>fallback('네이버 지도 인증 실패'));
 loadNaver().then(()=>{if(st.mode==='svg')return;st.mode='naver';draw()}).catch(e=>fallback(e.message))})}
/* ---- 연결 ---- */
box.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.pj-tab');if(t){st.pick=t.dataset.id;st.active='';draw();return}
 if(e.target.closest&&e.target.closest('#pjNinfo .pj-x')){st.active='';if(st.iw)st.iw.close();draw();return}
 const z=e.target.closest&&e.target.closest('#pjSvg .pj-zone');if(z)pick(z.dataset.zone)});
box.addEventListener('keydown',e=>{const z=(e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('#pjSvg .pj-zone');if(z){e.preventDefault();pick(z.dataset.zone)}});
V.onAll(()=>{if(st.pick&&!its().some(it=>it.id===st.pick))st.pick='';st.active='';draw()});
if(!('IntersectionObserver' in window))start();else{const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();start()}},{rootMargin:'600px 0px'});io.observe(box)}
tabs();window.PJMAP={start,get mode(){return st.mode},get why(){return st.why},focusZone(id,cid){if(cid)st.pick=cid;st.active=id||'';st.kept=false;start();draw();box.scrollIntoView({behavior:'smooth',block:'start'})}}})();

;

/* v6 T4-3: #projects '선택 단지 반경 1km 안 정비구역' 표 (window.PJ 데이터 사용). 단지별 접힘, 행의 '지도'는 #explore 레이어에서 그 구역 강조 */
(()=>{const C=window.CMP,V=window.CMPV,PJ=window.PJ;if(!C||!V||!PJ)return;
const $=id=>document.getElementById(id),esc=V.esc,R_KM=1;
const openSet=new Set(),closed=new Set();let started=false;
function dTxt(d){return d===0?'구역 안':d<1?Math.round(d*1000/10)*10+'m':d.toFixed(1)+'km'}
function render(){const box=$('pjTable');if(!box)return;const D=PJ.data;
 if(!D){box.innerHTML='<p class="small pj-load">정비구역 자료를 불러오는 중입니다.</p>';return}
 const its=C.items();if(!D.list.length){box.innerHTML='<p class="small">정비구역 자료를 불러오지 못했습니다. <a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비사업 정보몽땅</a>에서 직접 확인하세요.</p>';return}
 let total=0;const blocks=its.map(it=>{
  if(!Number.isFinite(it.x)||!Number.isFinite(it.y))return '<details class="pj-blk"><summary><b>'+esc(it.label||it.name)+'</b> · 좌표 없음</summary></details>';
  const rows=PJ.near(it,R_KM);total+=rows.length;
  const act=rows.filter(r=>r.R.z.stage&&!PJ.DONE.test(r.R.z.stage)).length;
  const tr=rows.map(({R,d})=>{const z=R.z,k=PJ.kind(z.type||''),done=PJ.DONE.test(z.stage||'');
   return '<tr'+(done?' class="pj-done-row"':'')+'><td class="pj-nmc">'+esc(z.name)+(z.progress&&z.progress.name&&z.progress.name!==z.name?'<small>'+esc(z.progress.name)+'</small>':'')+'</td>'
    +'<td><span class="pj-chip pj-k-'+k+'">'+esc(z.type||'정비구역')+'</span></td><td>'+(z.stage?'<span class="pj-st'+(done?' done':'')+'">'+esc(z.stage)+'</span>':'<span class="pj-none">정보 없음</span>')+'</td>'
    +'<td class="num">'+(z.areaM2?Math.round(z.areaM2).toLocaleString()+'㎡':'—')+'</td><td class="num">'+dTxt(d)+'</td>'
    +'<td><button type="button" class="pj-go" data-zone="'+esc(z.zoneId)+'" aria-label="'+esc(z.name)+' 지도에서 보기">지도</button></td></tr>'}).join('');
  return '<details class="pj-blk" data-id="'+esc(it.id)+'"'+(openSet.has(it.id)||(it===its[0]&&!closed.has(it.id))?' open':'')+'><summary><b>'+esc(it.label||it.name)+'</b> <span class="pj-cnt">'+rows.length+'곳'+(act?' · 조합 등 진행 중 '+act:'')+'</span> <span class="small">'+esc((it.gu||'')+' '+(it.dong||''))+'</span></summary>'
   +(rows.length?'<div class="scroll"><table class="tbl t-gen pj-tbl"><thead><tr><th>구역명</th><th>사업종류</th><th>진행단계</th><th>면적</th><th>거리</th><th></th></tr></thead><tbody>'+tr+'</tbody></table></div>'
    :'<p class="small" style="margin:6px 0 10px">반경 1km 안에 서울시 지정 정비구역(재건축·재개발·재정비촉진·주거환경)이 없습니다. 가로주택·모아타운 등 소규모 사업은 이 목록에 없을 수 있습니다.</p>')+'</details>'});
 const m=D.meta||{},bad=(m.sources||[]).filter(s=>!s.ok);
 box.innerHTML='<h3>선택 단지 반경 1km 안 정비구역 <span class="tag b-blue">자동</span></h3>'
  +'<p class="small pj-lead">단지 좌표에서 정비구역 경계까지 직선거리 1km 이내 · 모두 '+total+'곳(중복 포함) · 거리순 · '+esc(D.date)+' 기준 매일 갱신</p>'+blocks.join('')
  +''}
function start(){if(started)return;started=true;PJ.load().then(render)}
document.addEventListener('pj:data',render);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pjTable .pj-go');if(!b)return;const blk=b.closest('.pj-blk');if(window.PJMAP&&document.getElementById('pjMapBox'))PJMAP.focusZone(b.dataset.zone,blk&&blk.dataset.id);else PJ.focus(b.dataset.zone)});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.classList&&d.classList.contains('pj-blk')&&d.dataset.id){if(d.open){openSet.add(d.dataset.id);closed.delete(d.dataset.id)}else{openSet.delete(d.dataset.id);closed.add(d.dataset.id)}}},true);
V.onAll(()=>{if(PJ.data)render()});
const sec=$('projects');
if(window.PJ_DATA||!sec||!('IntersectionObserver' in window))start();
else{const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();start()}},{rootMargin:'800px 0px'});io.observe(sec)}
render()})();

;

