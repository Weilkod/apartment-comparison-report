
/* v6 L-prefs: 내 조건 공통 상태 window.PREFS (CONTRACTS.md 1절)
   저장 house-prefs-v1 · 주소 ?p=<base64url JSON> 읽기 전용 · 이벤트 document 'prefs:change'
   house-cmp-v1 · house-my-listings-v1 은 건드리지 않음, house-seoul-gu-v1 은 초기값 읽기만 */
(()=>{
const LS='house-prefs-v1',GU_LS='house-seoul-gu-v1';
/* #recommend PRESETS(base/commute/invest)와 같은 값. 'default' = 기존 'base' */
const PRESET_W={default:[30,25,20,15,10],commute:[10,25,15,40,10],invest:[50,15,15,15,5]};
const PRESET_NAME={default:'기본(맞벌이 육아)',commute:'실거주 통근 중시',invest:'투자·미래가치 중시'};
/* 스트레스 DSR 3단계(수도권·규제지역 3.0%p) 금리 유형별 가산, 현행 기준 2026-12-31까지 */
const STRESS={var:3.0,mix5:2.4,cycle5:1.2,fixed:0};
const RATE_NAME={var:'변동형',mix5:'5년 혼합형',cycle5:'5년 주기형',fixed:'전 기간 고정'};
const DEF={cash:6,reserve:0.3,ltv:40,rate:4.3,rateType:'cycle5',tol:0.5,firstHome:false,income:null,basis:'med',
 gu:[],minArea:59,minHh:300,schoolMax:800,stationMax:1000,commuteMax:70,vlMax:0,low:true,w:[30,25,20,15,10],preset:'default',pMin:1,pMax:100};
const KEYS=Object.keys(DEF);
const OPT={minArea:[59,70,84],minHh:[300,500,1000],schoolMax:[500,800,1000,0],stationMax:[500,1000,1500,0],commuteMax:[60,70,80],vlMax:[200,250,300,0]};
const numIn=(v,d,lo,hi)=>{v=typeof v==='string'&&v.trim()===''?NaN:Number(v);if(!isFinite(v))return d;if(lo!=null&&v<lo)v=lo;if(hi!=null&&v>hi)v=hi;return v};
function clean(o,base){const p={...base};if(!o||typeof o!=='object')return p;
 if('cash' in o)p.cash=numIn(o.cash,base.cash,0,200);if('reserve' in o)p.reserve=numIn(o.reserve,base.reserve,0,200);
 if('ltv' in o)p.ltv=numIn(o.ltv,base.ltv,0,90);if('rate' in o)p.rate=numIn(o.rate,base.rate,0,30);
 if('tol' in o)p.tol=numIn(o.tol,base.tol,0,50);
 if('rateType' in o&&STRESS[o.rateType]!=null)p.rateType=o.rateType;
 if('firstHome' in o)p.firstHome=!!o.firstHome;
 if('income' in o)p.income=o.income==null||o.income===''?null:(numIn(o.income,null,0,1e6)||null);
 if('basis' in o&&(o.basis==='med'||o.basis==='recent'))p.basis=o.basis;
 if('gu' in o&&Array.isArray(o.gu))p.gu=o.gu.filter(x=>typeof x==='string'&&/구$/.test(x)).slice(0,25);
 for(const k in OPT)if(k in o){const v=Number(o[k]);if(OPT[k].includes(v))p[k]=v}
 if('low' in o)p.low=!!o.low;
 if('w' in o&&Array.isArray(o.w)&&o.w.length===5)p.w=o.w.map(x=>numIn(x,0,0,100));
 if('preset' in o&&(PRESET_W[o.preset]||o.preset==='custom'))p.preset=o.preset;
  /* v7: #seoul 가격 범위(억). 0~100, 최소>최대면 서로 바꿈 */
  if('pMin' in o)p.pMin=numIn(o.pMin,base.pMin,0,100);if('pMax' in o)p.pMax=numIn(o.pMax,base.pMax,0,100);
  if(!(p.pMin>=0))p.pMin=1;if(!(p.pMax>=0))p.pMax=100;if(p.pMin>p.pMax){const t=p.pMin;p.pMin=p.pMax;p.pMax=t}
  return p}
function b64d(s){s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new TextDecoder().decode(u)}
function b64e(s){const u=new TextEncoder().encode(s);let bin='';u.forEach(c=>{bin+=String.fromCharCode(c)});return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
let st={...DEF,gu:[],w:DEF.w.slice()},fromLink=false,saved=false;
try{const raw=localStorage.getItem(LS);if(raw){st=clean(JSON.parse(raw),st);saved=true}}catch{}
if(!saved){try{const g=JSON.parse(localStorage.getItem(GU_LS)||'[]');if(Array.isArray(g))st.gu=clean({gu:g},st).gu}catch{}}
try{const q=new URLSearchParams(location.search).get('p');if(q){st=clean(JSON.parse(b64d(q)),st);fromLink=true}}catch{}
const subs=[];
function copy(){return {...st,gu:st.gu.slice(),w:st.w.slice()}}
function save(){try{localStorage.setItem(LS,JSON.stringify(st));return true}catch{return false}}
function emit(changed,src){const p=copy();subs.forEach(f=>{try{f(p,changed,src)}catch(e){console.error(e)}});
 try{document.dispatchEvent(new CustomEvent('prefs:change',{detail:{prefs:p,changed,src}}))}catch{}}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function set(patch,src){if(!patch)return copy();let n=clean(patch,st);
 if('w' in patch&&!('preset' in patch)){const k=Object.keys(PRESET_W).find(k=>same(PRESET_W[k],n.w));n.preset=k||'custom'}
 if('preset' in patch&&PRESET_W[patch.preset]&&!('w' in patch))n.w=PRESET_W[patch.preset].slice();
 const changed=KEYS.filter(k=>!same(n[k],st[k]));st=n;if(!changed.length)return copy();save();emit(changed,src||'set');return copy()}
/* 30년(360개월) 원리금균등 월 상환액(만원). loan 억, rate %/년 */
function pmtOf(loan,rate){const i=Math.max(0,rate)/1200,L=loan*1e4;return i?L*i/(1-Math.pow(1+i,-360)):L/360}
function loanFor(P,p){p=p||st;if(p.firstHome)return Math.min(P*0.7,6);
 const cap=P<=15?6:P<=25?4:2;return Math.min(P*p.ltv/100,cap)}
function money(P,o){const p=o?clean(o,st):st;P=Number(P)||0;const loan=loanFor(P,p),need=P-loan+P*0.04,margin=p.cash+p.reserve-need;
 const grp=margin>=-1e-9?1:(-margin<=p.tol+1e-9?2:3);const pmt=pmtOf(loan,p.rate);
 const stressRate=p.rate+STRESS[p.rateType];const annualPay=pmtOf(loan,stressRate)*12;
 let dsr=null,dsrWarn=false,dsrMaxLoan=null;
 if(p.income){dsr=annualPay/p.income;dsrWarn=dsr>0.4+1e-9;const i=stressRate/1200,m=p.income*0.4/12;dsrMaxLoan=(i?m*(1-Math.pow(1+i,-360))/i:m*360)/1e4}
 return {P,loan,need,margin,grp,pmt,stressRate,annualPay,dsr,dsrWarn,dsrMaxLoan}}
/* 바로 살 수 있는 최대 매매가(억): margin ≥ 0 인 최대 P (need는 P에 대해 단조 증가) */
function budget(o){let lo=0,hi=200;if(money(lo,o).margin<0)return 0;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(money(m,o).margin>=-1e-12)lo=m;else hi=m}return lo}
function share(){const d={};KEYS.forEach(k=>{if(!same(st[k],DEF[k]))d[k]=st[k]});const u=new URL(location.href);u.search='';/* ?c=(비교 단지)는 담지 않음 */
 if(Object.keys(d).length)u.searchParams.set('p',b64e(JSON.stringify(d)));u.hash='prefs';return u.toString()}
function summary(p){p=p||st;const f=n=>Math.round(n*100)/100;
 return '내 조건: '+f(p.cash+p.reserve)+'억 · '+(p.firstHome?'생애최초 LTV 70%':'LTV '+p.ltv+'%')+' · '+p.w.join('/')}
window.PREFS={get:copy,set,reset(){const changed=KEYS.filter(k=>!same(st[k],DEF[k]));st={...DEF,gu:[],w:DEF.w.slice()};save();emit(changed,'reset');return copy()},
 onChange(fn){if(typeof fn==='function')subs.push(fn);return ()=>{const i=subs.indexOf(fn);if(i>=0)subs.splice(i,1)}},
 money:(P,o)=>money(P,o),budget:o=>budget(o),pmt:pmtOf,shareUrl:share,summary,
 DEFAULTS:DEF,PRESET_W,PRESET_NAME,STRESS,RATE_NAME,OPT,fromLink:()=>fromLink,
 STRESS_NOTE:'스트레스 DSR 3단계(수도권·규제지역 3.0%p, 금리 유형별 반영) 현행 기준 2026-12-31까지',ready:true};
})();

;

const rows=window.REPORT_DATA.legacy.salesRows;const fmt=n=>n.toFixed(2)+'억';const CXK={'중화한신':'hanshin','묵동아이파크':'ipark','이문현대':'hyundai','이문동대우(1차)':'daewoo','이문대우 1차':'daewoo'};document.getElementById('priceRows').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}평</td><td>${r[2]}</td><td><b>${fmt(r[3])}</b></td><td>${r[4]} / ${r[5]}</td><td>${Math.round(r[3]*10000/r[6]).toLocaleString()}만원</td></tr>`).join('');const med84=[['이문동대우(1차)',9.70,'3건 · 2·3·7층'],['이문현대',9.90,'1건 · 25층'],['중화한신',9.95,'10건 · 고층7·저층2·중층1'],['묵동아이파크',10.35,'3건 · 12·14·19층']];document.getElementById('bars').innerHTML=med84.map(r=>`<div class="barrow cx-${CXK[r[0]]}"><span><i class="cx-dot"></i><b>${r[0]}</b><br><small>${r[2]}</small></span><div class="track"><div class="fill" style="width:${r[1]/12*100}%"></div></div><b>${fmt(r[1])}</b></div>`).join('');function update(){let c=+cash.value,l=Math.max(0,Math.min(.9,+ltv.value/100)),i=Math.max(0,+rate.value/1200),s=+reserve.value;let budget=window.PREFS?PREFS.budget():(c+s)/(1-l+.04);document.getElementById('budget').innerHTML=`현재 가정 기준 추천 상한: <b>${fmt(Math.max(0,budget))}</b> ${window.PREFS&&PREFS.get().firstHome?'(생애최초 LTV 70%·대출 최대 6억 기준)':'(대출비율·주택가격별 대출 상한 반영)'}`;if(!(window.CMP_MONEY&&window.CMP_MONEY()))document.getElementById('financeRows').innerHTML=rows.map(r=>{let p=r[3],M=window.PREFS?PREFS.money(p):null,loan=M?M.loan:Math.min(p*l,6),need=M?M.need:p-loan+p*.04,d=M?M.margin:c+s-need,pmt=M?M.pmt:(i?loan*10000*i/(1-Math.pow(1+i,-360)):loan*10000/360);return `<tr><td>${r[0]} ${r[1]}평</td><td>${fmt(p)}</td><td>${fmt(loan)}</td><td>${fmt(need)}</td><td class="${d<0?'val-minus':'val-plus'}"><span class="sign">${d<0?'부족':'잔여'}</span> ${fmt(Math.abs(d))}</td><td>${Math.round(pmt).toLocaleString()}만원</td></tr>`}).join('')};['cash','ltv','rate','reserve'].forEach(x=>document.getElementById(x).addEventListener('input',update));update();
/* v5-C: #explore 지도·목록은 맨 아래 v5-C 스크립트가 선택 단지(window.CMP) 기준으로 그림 */

(()=>{const $=id=>document.getElementById(id),num=id=>Number($(id).value)||0,fmt=x=>(Number.isFinite(x)?x.toFixed(2):'—')+'억';const factors=['미래가치','육아·학군','가격·대출','교통·통근','생활·주차'];const assess=window.REPORT_DATA.legacy.assessment;window.REPORT_ASSESS=assess;function judge(){if(window.CMP_EVAL)return window.CMP_EVAL();let w=[...document.querySelectorAll('[data-weight]')].map(x=>Math.max(0,+x.value||0));let sum=w.reduce((a,b)=>a+b,0);let list=assess.map(x=>({...x,score:sum?x.s.reduce((a,b,i)=>a+b*w[i]/10,0)*100/sum:0})).sort((a,b)=>b.score-a.score);$('judgeCards').innerHTML=list.map((x,i)=>'<article class="judge-card cx-'+CXK[x.name]+'"><div class="judge-head"><h3><i class="cx-dot"></i>'+x.name+'</h3><span class="judge-rank">'+(i+1)+'위</span></div><div class="judge-score">'+x.score.toFixed(1)+'<small> / 100점</small></div>'+x.s.map((v,j)=>'<div class="judge-line"><span>'+factors[j]+'</span><div class="track"><div class="fill" style="width:'+v*10+'%"></div></div><b>'+v.toFixed(1)+'</b></div>').join('')+'<div class="procon"><div><b>장점</b><ul>'+x.plus.map(y=>'<li>'+y+'</li>').join('')+'</ul></div><div><b>단점</b><ul>'+x.minus.map(y=>'<li>'+y+'</li>').join('')+'</ul></div></div></article>').join('')};document.querySelectorAll('[data-weight]').forEach(e=>e.addEventListener('input',judge));judge();function contribution(){let n=num('memberPrice')-num('oldValue')*num('ratioValue')/100; $('contributionOut').innerHTML='가정 권리가액 <b>'+fmt(num('oldValue')*num('ratioValue')/100)+'</b> · '+(n>=0?'추가분담금 ':'환급 가정 ')+'<b>'+fmt(Math.abs(n))+'</b> · 기타 이주비 포함 순부담 '+fmt(n+num('moveValue'))};['memberPrice','oldValue','ratioValue','moveValue'].forEach(x=>$(x).addEventListener('input',contribution));contribution();const series=[[[8.016,8.25,8.4125,8.95,9.0125,10.35],'#ed6700'],[[7.55,8.13,7.7,8.1,8.99,10.05],'#a234c7'],[[7.35,7.8,8.215,8.2,9.65,null],'#109595']];const X=i=>70+i*106,Y=v=>265-(v-7)*65;let chart='';for(let v=7;v<=11;v++){chart+='<path d="M65 '+Y(v)+'H610" stroke="#e5e8eb"/><text x="56" y="'+(Y(v)+4)+'" text-anchor="end" font-size="12" fill="#6b7684">'+v+'억</text>'}['24상','24하','25상','25하','26상','26하'].forEach((v,i)=>chart+='<text x="'+X(i)+'" y="291" text-anchor="middle" font-size="12" fill="#6b7684">'+v+'</text>');series.forEach(([a,c])=>{let pts=a.map((v,i)=>v===null?null:X(i)+','+Y(v)).filter(Boolean);chart+='<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="3" fill="none"/>';a.forEach((v,i)=>{if(v!==null)chart+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="4" fill="'+c+'"><title>'+v+'억</title></circle>'})});$('historyChart').innerHTML=chart;const choices=rows.filter(r=>r[2]>=59);$('upChoice').innerHTML=choices.map((r,i)=>'<option value="'+i+'">'+r[0]+' '+r[1]+'평 · '+r[3].toFixed(2)+'억</option>').join('');$('upChoice').value=String(choices.findIndex(r=>r[0]==='이문현대'&&r[2]<60));function loanStats(loan,rate,years){let i=rate/1200,n=360,m=years*12;let pm=i?loan*i/(1-Math.pow(1+i,-n)):loan/n;let b=i?loan*Math.pow(1+i,m)-pm*(Math.pow(1+i,m)-1)/i:loan-pm*m;return {pm,b:Math.max(0,b),paid:pm*m,interest:pm*m-(loan-Math.max(0,b))}}function maxLoan(p){return Math.min(p*.4,p<=15?6:p<=25?4:2)}function upgrade(){let p=window.TSUP&&TSUP.ok()?TSUP.P():choices[+$('upChoice').value][3],cash=num('upCash'),loan=Math.max(0,num('upLoan')),rate=Math.max(0,num('upRate')),repair=num('upRepair')/10000,annual=num('upAnnual')/10000,save=num('upSave')/10000,waitSave=num('upWaitSave')/10000,res=num('upReserve'),available=cash-(p-loan)-p*.04-repair;let warn=[];if(loan>(window.TSUP&&TSUP.ok()?TSUP.maxLoan(p):maxLoan(p))+.00001)warn.push('대출 가정이 현행 LTV·가격별 한도를 초과합니다.');if(available<0)warn.push('최초 매수 자금 '+fmt(-available)+' 부족. 아래는 추가 자금 조달을 가정한 비교입니다.');if(available<res)warn.push('초기 예비자금이 부족합니다.');$('upWarning').innerHTML='<b>최초 매수 후 잔여 현금 '+fmt(available)+'</b> · 월 원리금 약 '+Math.round(loanStats(loan,rate,1).pm*10000)+'만원<br>'+(warn.length?'<span class="warn-text">'+warn.join(' ')+'</span>':'DSR·은행 담보평가 등은 별도 확인 필요.');$('upgradeRows').innerHTML=[4,9].map(y=>{let st=loanStats(loan,rate,y),sale=p*Math.pow(Math.max(0,1+num('upGrowth')/100),y),target=num('upTarget')*Math.pow(Math.max(0,1+num('upTargetGrowth')/100),y),fund=available+save*y*12+sale*.99-st.b,wait=cash+waitSave*y*12,need=target*1.04+res-maxLoan(target),gap=need-fund,wgap=need-wait;return '<tr><td><b>'+(2026+y)+'년</b></td><td>'+fmt(sale)+'<br><small>잔액 '+fmt(st.b)+'</small></td><td>'+fmt(fund)+'</td><td>'+fmt(wait)+'</td><td>'+fmt(target)+'</td><td>'+fmt(need)+'</td><td class="'+(gap>0?'val-minus':'val-plus')+'"><span class="sign">'+(gap>0?'부족':'여유')+'</span> '+fmt(Math.abs(gap))+'</td><td class="'+(wgap>0?'val-minus':'val-plus')+'"><span class="sign">'+(wgap>0?'부족':'여유')+'</span> '+fmt(Math.abs(wgap))+'</td></tr>'}).join('');$('holdingRows').innerHTML=[5,10].map(y=>{let st=loanStats(loan,rate,y),other=repair+annual*y,acq=p*.04;return '<tr><td>'+y+'년</td><td>'+fmt(st.paid)+'</td><td>'+fmt(st.interest)+'</td><td>'+fmt(other)+'</td><td>'+fmt(acq)+'</td><td><b>'+fmt(st.interest+other+acq)+'</b></td></tr>'}).join('')};document.querySelectorAll('#upgrade input,#upgrade select').forEach(e=>e.addEventListener('input',upgrade));$('upChoice').addEventListener('change',()=>{$('upLoan').value=window.TSUP&&TSUP.ok()?TSUP.loan():(choices[+$('upChoice').value][3]*.4).toFixed(2);upgrade()});upgrade();const checks=['출근시간에 현관→역 직접 걷기(유모차 동행) · 뚝섬·봉은사 환승 시간 확인','어린이집 0~2세반 및 형제 동시입소 문의','유치원 모집 및 방과후·차량 확인','초등학교 정문까지 횡단보도·보행로 확인','평면도: 방3·화2, 확장 여부·수납공간','밤 9시 실제 주차 및 지하 연결 확인','엘리베이터·배관·누수·결로·층간소음 · 동별 일조·철도/대로 소음 확인','인테리어 견적 및 장기수선충당금 확인','등기부 대지권, 용도지역, 정비사업 공고(정보몽땅 자체 정비구역) · 실거래 취소 여부 확인','희망 동·층 최근 거래·매물 가격 확인','은행 DSR 사전 상담 및 잔금일 현금화 계획'];$('checkRows').innerHTML=checks.map((c,i)=>'<label><input type="checkbox" data-check="'+i+'">'+c+'</label>').join('');function progress(){let vals=[...document.querySelectorAll('[data-check]')].map(e=>e.checked);$('checkProgress').textContent=vals.filter(Boolean).length+' / '+vals.length+' 항목 확인';try{localStorage.setItem('house-inspection-v1',JSON.stringify(vals))}catch{}}try{let saved=JSON.parse(localStorage.getItem('house-inspection-v1')||'[]');document.querySelectorAll('[data-check]').forEach((e,i)=>e.checked=!!saved[i])}catch{}document.querySelectorAll('[data-check]').forEach(e=>e.addEventListener('change',progress));progress();})();

;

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

/* v6 L-trust 공용(일찍 로드: #recommend·#seoul 스크립트보다 앞). window.TS · window.COMMUTE
   - TS.P(s): 내 조건 기준가(PREFS.basis) - 'recent'면 최근 실거래(1~3층 제외인데 최근이 저층이면 6개월 중위), 아니면 6개월 중위. #recommend·비교표(MX.priceOf)와 같은 규칙
   - TS.nb(n)/TS.nt(n): 가격 옆 '거래 n건' 배지(html/글자), 3건 미만 ⚠
   - COMMUTE.get(it) → {min, src:'naver'|'est', date, qdate, at, ttuk, bong, far, tr} : 네이버 평일 07:30 출발 기준 → 직선거리 추정. 표시 글자 long/shortTxt/label/full (v6-5 L65-clean) */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pf=()=>{try{return window.PREFS&&PREFS.get?PREFS.get():{}}catch(e){return {}}};
const TS=window.TS=window.TS||{};
TS.esc=esc;
TS.basis=()=>pf().basis==='recent'?'recent':'med';
TS.bl=()=>TS.basis()==='recent'?'최근 실거래':'6개월 중위가';
TS.src=s=>{if(!s)return 'med';const rc=s.recent||{};if(TS.basis()==='recent'&&rc.a){if(pf().low===false&&rc.f!=null&&rc.f<=3)return 'medLow';return 'recent'}return 'med'};
TS.P=s=>s?(TS.src(s)==='recent'?s.recent.a/1e4:s.med/1e4):null;
TS.nb=n=>n==null?'':' <span class="tag ts-n'+(n<3?' warn':' b-grey')+'" title="'+(n<3?'6개월 거래 3건 미만 · 가격 표본이 적음':'6개월 실거래 건수')+'">'+(n<3?'⚠ ':'')+'거래 '+n+'건</span>';
TS.nt=n=>n==null?'':' (거래 '+n+'건'+(n<3?' ⚠':'')+')';
/* ---------- 통근 (v6-5 L65-clean R1·R3) ----------
   순서: 네이버 지도 대중교통 평일 07:30 출발 기준(commute_naver.json) → 없으면 직선거리 추정(estMin, 회색). 시간대 제한 경로(N○○ 심야, 8○○○ 새벽·맞춤)는 데이터에서 제외됨
   표시 글자(모든 섹션 공통, 여기서만 만듦):
     long(c)     네이버 평일 07:30 출발 기준 45분 | 직선거리 추정 약 52분   (긴 문구)
     shortTxt(c) 07:30 출발 45분 | 직선거리 추정 약 52분                     (짧은 칸)
     label(c)    07:30 출발 | 직선거리 추정                                  (값 옆 작은 글자·배지)
     full(c)     툴팁: long + 뚝섬역·봉은사역 분 + 출발일 + 조회일(2026-12-06 조회). 조회일은 툴팁·출처에만 */
const LIMITED=/(^|[:\s(>])(N\d{1,3}|8\d{3})(?=[(\s>]|$)/;
let NV=null,tried=false;const subs=[];
function kst(iso){try{const d=new Date(new Date(iso).getTime()+9*3600e3);return d.toISOString().slice(0,10)}catch(e){return ''}}
function load(){if(tried)return;tried=true;const SD=window.SEOUL_DATA;
 NV=SD.naver||null;}
function nvLeg(l){return l&&l.min!=null&&!l.limited&&!l.excluded?l:null}
const cache=new Map();let ver=0;
function get(it){if(!it)return null;load();const key=it.id+'|'+ver+'|'+it.estMin;if(cache.has(key))return cache.get(key);let r=null;
 const n=NV&&NV.items&&NV.items[it.id];
 if(n){const a=nvLeg(n.ttuk),b=nvLeg(n.bong);if(a&&b){const far=a.min>=b.min?'ttuk':'bong',f=far==='ttuk'?a:b;
  r={min:Math.max(a.min,b.min),src:'naver',far,tr:f.tr,at:f.at||'07:30',date:f.date||'',qdate:NV.generatedAt?kst(NV.generatedAt):'',ttuk:a.min,bong:b.min}}}
 if(!r&&it.estMin!=null)r={min:it.estMin,src:'est'};
 cache.set(key,r);return r}
const AT=c=>(c&&c.at)||'07:30';
const WD='일월화수목금토';
function day(d){if(!d)return '';const t=new Date(d+'T00:00:00+09:00');return isNaN(t)?String(d):d+'('+WD[new Date(t.getTime()+9*3600e3).getUTCDay()]+')'}
function label(c){if(!c)return '';return c.src==='naver'?AT(c)+' 출발':'직선거리 추정'}
function short(c){return label(c)}/* 예전 호출부 호환 */
function minTxt(c){return c?(c.src==='est'?'약 ':'')+c.min+'분':'—'}
function long(c){if(!c)return '';return c.src==='naver'?'네이버 평일 '+AT(c)+' 출발 기준 '+c.min+'분':'직선거리 추정 약 '+c.min+'분'}
function shortTxt(c){if(!c)return '';return c.src==='naver'?AT(c)+' 출발 '+c.min+'분':'직선거리 추정 약 '+c.min+'분'}
function full(c){if(!c)return '';
 if(c.src!=='naver')return '직선거리 추정 약 '+c.min+'분 · 단지와 뚝섬역·봉은사역 사이 직선거리로 만든 대략값(네이버 조회 전, 실제와 다를 수 있음)';
 return long(c)+' · 뚝섬역 '+c.ttuk+'분 · 봉은사역 '+c.bong+'분(먼 곳 기준)'+(c.date?' · 출발일 '+day(c.date):'')+(c.qdate?' · '+c.qdate+' 조회':'')}
function qdate(){load();return NV&&NV.generatedAt?kst(NV.generatedAt):''}
function fullNote(){const q=qdate();return q?'('+q+' 조회)':''}
function txt(it){const c=get(it);return c?long(c):'—'}
function tag(it){const c=get(it);if(!c||c.src==='est')return '';return '<span class="tag b-green" title="'+esc(full(c))+'">'+esc(shortTxt(c))+'</span>'}
function html(it,o){const c=get(it);if(!c)return '—';o=o||{};
 return '<small class="ts-cm-src" title="'+esc(full(c))+'">'+esc(label(c))+'</small> <span class="ts-cm ts-cm-'+c.src+'" title="'+esc(full(c))+'">'+minTxt(c)+'</span>'+
  (o.legs&&c.ttuk!=null?'<small class="ts-cm-legs">뚝섬 '+c.ttuk+' · 봉은사 '+c.bong+'분</small>':'')}
/* #seoul 목록 칸(기존 cm() 대체): 위 작은 글자 '07:30 출발' / '직선거리 추정', 아래 분 */
function cell(it){const c=get(it);if(!c)return '<div data-l="통근(먼 곳)" class="sd-cm">—</div>';
 return '<div data-l="통근(먼 곳)" class="sd-cm'+(c.src==='est'?'':' ok')+' ts-cm-'+c.src+'" title="'+esc(full(c))+'"><small class="cl-cm-l">'+esc(label(c))+'</small>'+minTxt(c)+'</div>'}
function onLoad(f){subs.push(f)}
/* 네이버 자료가 늦게 오면 기존 렌더를 다시 돌림 */
onLoad(()=>{ver++;cache.clear();try{window.CMP_REC&&CMP_REC();window.CMP_EVAL&&CMP_EVAL();window.CMPV&&CMPV.later&&CMPV.later();window.MX&&MX.later&&MX.later()}catch(e){console.error(e)}});
window.COMMUTE={get,label,full,fullNote,qdate,short,shortTxt,long,minTxt,txt,tag,html,cell,onLoad,naver:()=>(load(),NV),LIMITED,reset:()=>{ver++;cache.clear()}};
})();
/* v6-5 L65-clean R4·C3 공용 */
/* v6-5 L65-clean R4·C2: 용적률·주차 근거 표시 공용 헬퍼 window.BLDREF (어느 섹션이든 이것만 씀)
   데이터: candidates 항목의 vlRat·vlRatRef, pkPerHh·pkRef = {src, url?, at?} (update_data.mjs가 채움. 건축물대장 값이면 {src:'건축물대장'})
   BLDREF.html(it,'vlRat'|'pk',o?) → 값 + 작은 회색 "(네이버부동산 26.12.06)" 링크. 건축물대장 값은 표기 없음. 값 없으면 회색 "대장 미기재"
     o.fmt: v=>표시 글자(기본 용적률 '247%', 주차 '0.72대'), o.na: 값 없을 때 글자(기본 '대장 미기재'), o.noRef: 근거 표기 생략
   BLDREF.txt(it,k,o)  → 같은 내용 글자만(버튼 안 등 링크를 못 넣는 곳): '0.72대 (K-apt 26.12.06)'
   BLDREF.ref(it,k)    → {v, src, url, at, reg(대장 값 여부), short:'네이버부동산 26.12.06'} | null(값 없음)
   BLDREF.miss(a,part) → 점수 결과 a.miss 중 part('fut' 미래가치 | 'life' 생활·주차 | 'all') 해당 이름 배열 ['용적률','세대당 대지']
   BLDREF.missTxt(a,part) → '용적률 미확인 · 점수 제외' (없으면 '')
   BLDREF.futNA(a) → 미래가치 자체가 미확인(C2-v2: 용적률·대지지분 둘 다 없음, a.s5[0]==null)인지. 표시 글자 BLDREF.FUT_NA = '미확인(용적률·대지지분 없음)' */
(()=>{const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY={vlRat:['vlRat','vlRatRef'],pk:['pkPerHh','pkRef'],pkPerHh:['pkPerHh','pkRef']};
const FMT={vlRat:v=>Math.round(v)+'%',pk:v=>v+'대',pkPerHh:v=>v+'대'};
const REG='건축물대장';
const dd=d=>d?String(d).slice(2,10).replace(/-/g,'.'):'';
function ref(it,k){const K=KEY[k];if(!it||!K)return null;const v=it[K[0]];if(v==null||Number.isNaN(+v))return null;
 const r=it[K[1]]||{src:REG};const src=String(r.src||REG),reg=src===REG;
 return {v:+v,src,url:r.url||'',at:r.at||'',reg,estimated:k==='vlRat'&&r.estimated===true,note:r.note||'',short:reg?'':src+(r.at?' '+dd(r.at):'')}}
function tip(r,k){return (k==='vlRat'?'용적률':'주차')+': 건축물대장에 값이 없어 '+r.src+' 조사값을 씀'+(r.at?' · '+r.at+' 확인':'')+(r.note?' · '+r.note:'')}
function naHtml(k,o){return '<span class="cl-na" title="'+(k==='vlRat'?'용적률':'주차대수')+'이 건축물대장에 없고 조사값도 없음">'+esc(o&&o.na||'대장 미기재')+'</span>'}
function html(it,k,o){o=o||{};const r=ref(it,k);if(!r)return naHtml(k,it&&it.inDb===false?{na:'미확인'}:o);/* DB 밖 기존 단지 = 자료 없음 */const f=o.fmt||FMT[k],val=esc(r.estimated?r.v+'%':f(r.v));
 if(r.estimated)return val+' <small class="cl-ref" title="'+esc(r.src+(r.note?' · '+r.note:''))+'">(추정값)</small>';
 if(r.reg||o.noRef)return val;
 const lab='('+esc(r.short)+')';
 return val+' '+(r.url?'<a class="cl-ref" href="'+esc(r.url)+'" target="_blank" rel="noopener" title="'+esc(tip(r,k))+'">'+lab+'</a>':'<small class="cl-ref" title="'+esc(tip(r,k))+'">'+lab+'</small>')}
function txt(it,k,o){o=o||{};const r=ref(it,k);if(!r)return it&&it.inDb===false?'미확인':o.na||'대장 미기재';const f=o.fmt||FMT[k];return r.estimated?r.v+'% (추정값)':f(r.v)+(r.reg||o.noRef?'':' ('+r.short+')')}
const MN={vlRat:'용적률',landPerHh:'세대당 대지',pkPerHh:'주차'};
const PART={fut:['vlRat','landPerHh'],life:['pkPerHh'],all:['vlRat','landPerHh','pkPerHh']};
function miss(a,part){const m=a&&a.miss||[];return (PART[part||'all']||PART.all).filter(k=>m.includes(k)).map(k=>MN[k])}
const FUT_NA='미확인(용적률·대지지분 없음)';
const futNA=a=>!!(a&&a.s5&&a.s5[0]==null);
function missTxt(a,part){let m=miss(a,part);if(!m.length)return '';
 if(futNA(a)&&part!=='life'){m=m.filter(x=>x!=='용적률'&&x!=='세대당 대지');return '미래가치 '+FUT_NA+(m.length?' · '+m.join('·')+' 미확인':'')+' · 점수 제외'}
 return m.join('·')+' 미확인 · 점수 제외'}
window.BLDREF={ref,html,txt,miss,missTxt,futNA,FUT_NA,REG};
})();
/* v6-5 L65-clean 화면 도우미 window.CLX (일찍 로드, BLDREF 다음)
   - CLX.yAxis(vals): 산점도 세로축 범위(C3). 최소-0.5 ~ 최대+0.5를 0.5 단위로 내림/올림, 0~10 안, 최소 폭 2점. zoom = 0~10 전체가 아님('축 일부 확대' 표시용)
   - CLX.detail(it): #nvMap 상세 카드 한 줄(통근 긴 문구 · 용적률 · 주차, 근거 링크). DB 밖 단지는 ''
   - [data-cl-nvq]: 네이버 통근 조회일(commute_naver.json generatedAt, KST)로 채움(출처·데이터 절) */
(()=>{
function yAxis(vals){const v=(vals||[]).filter(Number.isFinite);if(!v.length)return {lo:0,hi:10,step:2,zoom:false};
 let lo=Math.max(0,Math.floor((Math.min(...v)-0.5)*2)/2),hi=Math.min(10,Math.ceil((Math.max(...v)+0.5)*2)/2);
 while(hi-lo<2-1e-9&&(lo>0||hi<10)){if(hi<10)hi+=0.5;if(hi-lo<2-1e-9&&lo>0)lo-=0.5}
 const span=hi-lo,step=span<=3?0.5:span<=6?1:2;
 return {lo,hi,step,zoom:lo>0||hi<10}}
function detail(it){if(!it||it.inDb===false)return '';const B=window.BLDREF,CM=window.COMMUTE;const c=CM&&CM.get(it);const p=[];
 if(c)p.push('통근 <span class="'+(c.src==='est'?'ts-cm-est':'')+'" title="'+B_esc(CM.full(c))+'">'+B_esc(CM.long(c))+'</span>');
 if(B){p.push('용적률 '+B.html(it,'vlRat'));p.push('주차 '+B.html(it,'pk',{fmt:v=>v+'대/세대'}))}
 return p.length?'<p class="small cl-det">'+p.join(' · ')+'</p>':''}
function B_esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fillDates(){const q=window.COMMUTE&&COMMUTE.qdate?COMMUTE.qdate():'';if(!q)return;document.querySelectorAll('[data-cl-nvq]').forEach(e=>{if(e.textContent!==q)e.textContent=q})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fillDates);else fillDates();
if(window.COMMUTE&&COMMUTE.onLoad)COMMUTE.onLoad(fillDates);
window.CLX={yAxis,detail,fillDates};
})();

;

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
 manualScore(it){if(!it||!it.origKey)return null;const A=(window.REPORT_ASSESS||[]).find(a=>a.name===(it.origKey==='daewoo'?'이문대우 1차':it.name));if(!A)return null;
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
 box.innerHTML=its.map(it=>'<span class="cmp-chip '+it.cls+'"><i class="cx-dot"></i><span class="nm">'+esc(it.name)+'</span><small>'+esc(it.gu)+(it.curated?' · 기존':'')+'</small><button type="button" data-cmp-del="'+esc(it.id)+'" aria-label="'+esc(it.name)+' 비교에서 빼기" title="빼기">×</button></span>').join('');
 const n=$('cmpPickCount');if(n)n.textContent=its.length+' / '+C.MAX;const r=$('cmpReset');if(r)r.disabled=C.isDefault()}
function bars(){const its=C.items();const html='<span>비교 중 '+its.length+'개</span>'+its.map(it=>'<span class="pill '+it.cls+'"><i class="cx-dot"></i>'+esc(it.name)+'</span>').join('')+'<a href="#cmpPick">단지 바꾸기</a>';
 document.querySelectorAll('.cmp-bar').forEach(b=>{b.innerHTML=html})}
function guOpts(){const s=$('cmpGu');if(!s||!C.data)return;const cnt={};C.data.candidates.items.forEach(it=>{cnt[it.gu]=(cnt[it.gu]||0)+1});
 s.innerHTML='<option value="">서울 전체 ('+C.data.candidates.items.length+')</option>'+Object.keys(cnt).sort((a,b)=>a.localeCompare(b,'ko')).map(g=>'<option value="'+esc(g)+'">'+esc(g)+' ('+cnt[g]+')</option>').join('')}
function results(){const box=$('cmpResults');if(!box)return;
 if(!C.data){box.innerHTML='<div class="rc-empty">'+(C.loaded?'후보 데이터를 불러오지 못해 기존 4개 단지만 비교합니다. GitHub Pages 주소에서 열어 주세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const q=norm($('cmpQ').value),gu=$('cmpGu').value;let list;
 if(!q&&!gu){list=C.items();box.innerHTML='<div class="cmp-r"><div class="t2">단지명·구·동을 검색하거나 구를 고르면 서울 후보 '+C.data.candidates.items.length+'개 단지 중에서 찾습니다. 아래는 지금 비교 중인 단지입니다.</div></div>'+list.map(row).join('');paintToggles();return}
 const all=C.data.candidates.items.filter(it=>(!gu||it.gu===gu)&&(!q||norm([it.nm,...(it.alt||[]),it.gu,it.dong,it.gu+it.dong,it.road||''].join('|')).includes(q)||C.ORIG.some(o=>norm(o.name).includes(q)&&o.gu===it.gu&&o.dong===it.dong&&o.jibun===String(it.jibun))));
 all.sort((a,b)=>(C.has(b.id)-C.has(a.id))||(b.hhld||0)-(a.hhld||0));
 list=all.slice(0,30).map(it=>C.items().find(x=>x.id===String(it.id))||{...it,name:C.labelOf(it.id),curated:C.ORIG.some(o=>o.id===String(it.id)),inDb:true,cls:''});
 box.innerHTML=(all.length?list.map(row).join(''):'<div class="rc-empty">검색 결과가 없습니다. 서울 후보 DB는 최근 6개월 거래가 있는 300세대 이상 단지만 담고 있습니다.</div>')+(all.length>30?'<div class="cmp-r"><div class="t2">'+all.length+'개 중 세대수 많은 30개만 보여줍니다. 검색어를 더 입력하세요.</div></div>':'');paintToggles()}
function row(it){const on=C.has(it.id);return '<div class="cmp-r'+(on?' on':'')+'"><div><div class="t1">'+(it.cls?'<i class="cx-dot '+it.cls+'"></i>':'')+esc(it.name||it.nm)+(it.curated?'<span class="tag b-blue">기존 4개</span>':'')+(window.COMMUTE?COMMUTE.tag(it):'')+'</div><div class="t2">'+esc(meta(it))+' · '+esc(sizesTxt(it))+'</div></div><button type="button" class="cmp-btn" data-cmp-toggle="'+esc(it.id)+'" data-on="빼기" data-off="담기" aria-pressed="'+on+'">'+(on?'빼기':'담기')+'</button></div>'}
function all(){chips();bars();results();paintToggles()}
let qt=0;const later=()=>{clearTimeout(qt);qt=setTimeout(results,120)};
if($('cmpQ')){$('cmpQ').addEventListener('input',later);$('cmpGu').addEventListener('change',results);
 $('cmpChips').addEventListener('click',e=>{const b=e.target.closest('[data-cmp-del]');if(b){if(!C.remove(b.dataset.cmpDel))msg('비교 단지는 최소 1개가 있어야 합니다.');else msg('')}});
 $('cmpReset').addEventListener('click',()=>{C.reset();msg('기존 4개 단지로 되돌렸습니다.')})}
C.onChange(all);C.ready.then(()=>{guOpts();all()});all()})();

;

/* v5-B: 선택 단지 집중 비교 (#recommend). 선택은 window.CMP, 가격은 서울 후보 DB의 면적대(수집 범위 안)별 최근 실거래·6개월 중위가.
   자금 계산은 #money update()·#seoul sdMoney()와 같은 식, 점수는 #seoul sdScore() 자동 점수 */
(()=>{const $=id=>document.getElementById(id);if(!$('recommend'))return;const C=window.CMP;if(!C)return;
const fmt=n=>n.toFixed(2)+'억';
const fmtP=x=>(Math.round(Math.round(x*10000)/100)/100).toFixed(2)+'억';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PRESETS={base:[30,25,20,15,10],commute:[10,25,15,40,10],invest:[50,15,15,15,5]};
const BL={'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'};
const st={area:'all',low:!(window.PREFS&&PREFS.get().low===false),basis:(window.PREFS&&PREFS.get().basis==='recent')?'recent':'median'};const LS='house-my-listings-v1';
let mine=[];try{mine=JSON.parse(localStorage.getItem(LS)||'[]');if(!Array.isArray(mine))mine=[]}catch{mine=[]}
function saveMine(){try{localStorage.setItem(LS,JSON.stringify(mine));return true}catch{return false}}
/* 내 매물 key: 기존 단지는 origKey(hanshin 등, v4와 호환), 그 밖은 후보 id */
const keyOf=it=>it.origKey||it.id;
function nameOfKey(k){const o=C.ORIG.find(o=>o.key===k);if(o)return o.name;const it=C.byId(k);return it?it.nm:String(k)}
/* #money update()와 같은 식 + 15억 초과 대출 상한(#seoul sdMoney와 같음) */
function fin(p){if(window.PREFS){const m=PREFS.money(p);return{loan:m.loan,need:m.need,d:m.margin,pmt:m.pmt,dsrWarn:m.dsrWarn}}/* v6: PREFS.money */const c=+$('cash').value||0,l=Math.max(0,Math.min(.9,(+$('ltv').value||0)/100)),i=Math.max(0,(+$('rate').value||0)/1200),s=+$('reserve').value||0;
 const cap=p<=15?6:p<=25?4:2;const loan=Math.min(p*l,cap),need=p-loan+p*.04,d=c+s-need,pmt=i?loan*10000*i/(1-Math.pow(1+i,-360)):loan*10000/360;return{loan,need,d,pmt}}
/* 자동 점수(#seoul sdScore). SD가 아직 없거나 DB에 없는 단지는 null */
function auto(it){try{return C.autoScore(it)}catch(e){return null}}
function scores(its){const o={};its.map(it=>({it,r:auto(it)})).sort((a,b)=>(b.r?b.r.score:-1)-(a.r?a.r.score:-1)).forEach((x,i)=>{o[x.it.id]={score:x.r?x.r.score:null,rank:i+1,r:x.r,man:C.manualScore(x.it)}});return o}
const pf=s=>{s=String(s).trim();if(/평$/.test(s))return esc(s);if(/평/.test(s))return esc(s.replace(/^([\d~.]+)\s*/,'$1평 '));return esc(s)+'평'};
const d8=d=>d?String(d).slice(2).replace(/-/g,'.'):'';
const areaOk=(b,ar)=>st.area==='all'||(st.area==='59'?(b?b==='59':ar<63):(b?(b==='84'||b==='90+'):ar>=80));
/* 선택 단지 × 범위 안 면적대 → 후보 행 */
function candidates(its){const out=[];
 its.forEach(it=>{(it.sizes||[]).filter(s=>s.inRange!==false).forEach(s=>{if(!areaOk(s.b))return;const rc=s.recent||{};
  let src='median',price=s.med/1e4,lowFb=false;
  if(st.basis==='recent'&&rc.a){if(!st.low&&rc.f!=null&&rc.f<=3)lowFb=true;else{src='recent';price=rc.a/1e4}}
  out.push({src,it,b:s.b,price,n:s.n,low:s.low,med:s.med/1e4,rc,lowFb})})});
 mine.forEach(m=>{const it=its.find(x=>keyOf(x)===m.key);if(!it)return;const ar=+m.area,fl=m.floor===''||m.floor==null?null:+m.floor;
  if(!areaOk(null,ar))return;if(!st.low&&fl!=null&&fl<=3)return;
  out.push({src:'mine',it,py:m.py,area:ar,price:+m.price,floor:fl,date:m.date,memo:m.memo,id:m.id})});
 return out}
function classify(){const its=C.items(),sc=scores(its),tol=Math.max(0,+$('rcTol').value||0);
 const list=candidates(its).map(x=>{const f=fin(x.price);const s=sc[x.it.id]||{score:null,rank:9};const g=f.d>=-1e-9?1:(-f.d<=tol+1e-9?2:3);return{...x,...f,score:s.score,rank:s.rank,g}});
 list.sort((a,b)=>a.g-b.g||(b.score||0)-(a.score||0)||a.price-b.price);return{its,list,sc,tol}}
function signed(d){return '<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>'}
function badges(x){const b=[];if(x.src==='mine')b.push('<span class="tag b-blue">내 매물</span>');
 if(x.src==='median')b.push('<span class="tag b-grey">6개월 중위</span>');if(x.src==='recent')b.push('<span class="tag b-grey">최근 실거래</span>');
 if(x.src!=='mine'&&x.n<3)b.push('<span class="tag warn">표본 '+x.n+'건</span>');
 if(x.src==='recent'&&x.rc.f!=null&&x.rc.f<=3)b.push('<span class="tag b-grey">저층</span>');
 if(x.src==='median'&&x.low>=.5)b.push('<span class="tag b-grey">저층 거래 많음</span>');
 if(x.lowFb)b.push('<span class="tag warn">최근 거래 저층 → 중위가</span>');
 if(x.price>15)b.push('<span class="tag b-red">15억 초과</span>');return b.join('')}
function reason(x){const r=[];if(x.g===1)r.push('바로 매수 가능');else if(x.g===2)r.push(fmt(-x.d)+' 추가 저축·협상 필요');else r.push('예산 '+fmt(-x.d)+' 초과');
 if(x.src==='median')r.push('6개월 중위 '+x.n+'건(전 층)'+(x.rc.a?' · 최근 '+fmtP(x.rc.a/1e4):''));
 else if(x.src==='recent')r.push('6개월 중위 '+fmtP(x.med)+'('+x.n+'건)');
 else if(x.src==='mine')r.push('직접 확인 호가'+(x.date?' '+esc(x.date):''));
 if(x.price>15)r.push('15억 초과 주택은 실제 대출 상한이 더 낮음');return r.filter(Boolean).join(' · ')}
function sizeTxt(x){if(x.src==='mine')return (x.py?pf(x.py)+' · ':'')+'전용 '+esc(x.area)+'㎡ · '+(x.floor==null?'층 미입력':x.floor+'층');
 const rc=x.rc;return BL[x.b]+(rc.ar?' · 최근 전용 '+(Math.round(rc.ar*100)/100)+'㎡':'')+(x.src==='recent'?' · '+rc.f+'층 · '+d8(rc.d):'')}
function item(x){const sc=x.score==null?'-':x.score.toFixed(1);return '<div class="rc-item '+x.it.cls+'" data-g="'+x.g+'"><div class="rc-main"><div class="t1"><i class="cx-dot"></i><b>'+esc(x.it.name)+'</b>'+badges(x)+'</div><div class="t2">'+esc(x.it.gu+' '+x.it.dong)+' · '+sizeTxt(x)+'</div><div class="t3">'+reason(x)+(x.memo?' · '+esc(x.memo):'')+'</div></div><div data-l="기준가">'+fmtP(x.price)+(window.TS&&x.src!=='mine'?TS.nb(x.n):'')+'</div><div data-l="필요 자기자금">'+fmt(x.need)+'</div><div data-l="잔여/부족">'+signed(x.d)+'</div><div data-l="월 원리금">'+Math.round(x.pmt).toLocaleString()+'만원</div><div data-l="자동 점수" class="v-score">'+sc+'</div></div>'}
const TH='<div class="rc-item rc-th" aria-hidden="true"><div class="rc-main">단지 · 면적대</div><div>기준가</div><div>필요 자기자금</div><div>잔여/부족</div><div>월 원리금</div><div>자동 점수</div></div>';
const LAB=['① 바로 매수 가능','② 조금 부족','③ 예산 초과'];
/* v6-6 rc-lt: ①②③ 그룹을 PC(761px 이상)에서는 가로 표(상자 안 가로 스크롤, 단지 열 왼쪽 고정), 모바일은 기존 카드(item/TH). #sdList .lt와 같은 방식.
   데이터·분류·정렬·자금 계산은 그대로, 보여 주는 모양만 다름 */
const RLQ=window.matchMedia?matchMedia('(min-width:761px)'):null;const rltPC=()=>!RLQ||RLQ.matches;
const RLT_COLS=[['nm','단지',200],['p','기준가',152,1],['need','필요 자기자금',100,1],['d','잔여/부족',112,1],['pmt','월 원리금',90,1],['sc','자동 점수',72,1],['b','면적대',78],['ar','최근 전용㎡',86,1],['gu','구 · 동',104],['why','기준 근거',184],['rc','최근 실거래가',150,1]];
const RLT_W=RLT_COLS.reduce((a,c)=>a+c[2],0);
const r2=v=>Math.round(v*100)/100;
function rltRow(x){const it=x.it,rc=x.rc||{},mine=x.src==='mine',na='<span class="rc-lt-na">—</span>';
 const td=(c,h,t)=>'<td'+(c?' class="'+c+'"':'')+(t?' title="'+esc(t)+'"':'')+'>'+h+'</td>';
 const bd=badges(x).replace('class="tag b-red">15억 초과','class="tag b-red" title="15억 초과 주택은 실제 대출 상한이 더 낮음">15억 초과');
 const nm='<th scope="row" class="rc-lt-nm" title="'+esc(it.name+(x.memo?' · 메모 '+x.memo:''))+'"><div class="rc-lt-n1"><i class="cx-dot"></i><b>'+esc(it.name)+'</b></div>'+(bd?'<div class="rc-lt-n2">'+bd+'</div>':'')+(x.memo?'<div class="rc-lt-memo">메모 '+esc(x.memo)+'</div>':'')+'</th>';
 const fl=mine?(x.floor==null?'층 미입력':x.floor+'층'):'';
 const ar=mine?(isFinite(x.area)?r2(x.area)+'㎡':na):(rc.ar?r2(rc.ar)+'㎡':na);
 const bk=mine?(x.py?pf(x.py):'<span class="rc-lt-na">평형 미입력</span>'):esc(BL[x.b]||x.b);
 let why,whyT;
 if(x.src==='median'){why='6개월 중위 '+x.n+'건(전 층)'+(x.lowFb?' <small>최근 거래 저층 → 중위가</small>':'');whyT='6개월 중위 '+x.n+'건(전 층)'}
 else if(x.src==='recent'){whyT='최근 실거래 '+(rc.f!=null?rc.f+'층 · ':'')+d8(rc.d)+' · 6개월 중위 '+fmtP(x.med)+'('+x.n+'건)';why='최근 실거래 '+(rc.f!=null?rc.f+'층 · ':'')+esc(d8(rc.d))+' <small>중위 '+fmtP(x.med)+'('+x.n+'건)</small>'}
 else{whyT='직접 확인 호가'+(x.date?' '+x.date:'')+' · '+fl;why='직접 확인 호가'+(x.date?' '+esc(x.date):'')+' <small>'+fl+'</small>'}
 const rcp=!mine&&rc.a?fmtP(rc.a/1e4)+' <small>'+(rc.f!=null?rc.f+'층 ':'')+esc(d8(rc.d))+'</small>':na;
 const cell={nm,gu:td('',esc(it.gu+' '+it.dong),it.gu+' '+it.dong),b:td('',bk),ar:td('n',ar),
  p:td('n rc-lt-p','<b>'+fmtP(x.price)+'</b>'+(window.TS&&!mine?TS.nb(x.n):'')),why:td('',why,whyT),rc:td('n',rcp),
  need:td('n',fmt(x.need)),d:td('n',signed(x.d)),pmt:td('n',Math.round(x.pmt).toLocaleString()+'만원'),sc:td('n v-score',x.score==null?'-':x.score.toFixed(1))};
 return '<tr class="rc-lt-row '+it.cls+'" data-g="'+x.g+'" data-src="'+x.src+'">'+RLT_COLS.map(c=>cell[c[0]]).join('')+'</tr>'}
function rltTable(g,i){return '<div class="rc-lt-tw" tabindex="0" role="region" data-rlt="'+(i+1)+'" aria-label="'+LAB[i]+' 후보 '+g.length+'개 표 (좌우로 스크롤)"><table class="rc-lt" style="width:'+RLT_W+'px"><colgroup>'+RLT_COLS.map(c=>'<col style="width:'+c[2]+'px">').join('')+'</colgroup><thead><tr>'+
 RLT_COLS.map((c,j)=>'<th scope="col" class="'+(c[3]?'n':'')+(j===0?' rc-lt-nm':'')+'">'+c[1]+'</th>').join('')+'</tr></thead><tbody>'+g.map(rltRow).join('')+'</tbody></table></div>'}
/* 다시 그릴 때 표 가로 위치 유지 + 스크롤되면 단지 열 그림자 */
const RLT_SX={};
function rltAfter(){document.querySelectorAll('#rcGroups .rc-lt-tw').forEach(w=>{const k=w.dataset.rlt,mark=()=>w.classList.toggle('rc-lt-sx',w.scrollLeft>2);
 if(RLT_SX[k])w.scrollLeft=RLT_SX[k];mark();w.addEventListener('scroll',()=>{RLT_SX[k]=w.scrollLeft;mark()},{passive:true})})}
if(RLQ){const f=()=>render();RLQ.addEventListener?RLQ.addEventListener('change',f):RLQ.addListener&&RLQ.addListener(f)}
function render(){const {its,list,sc,tol}=classify();const G=[1,2,3].map(g=>list.filter(x=>x.g===g));
 const c=+$('cash').value||0,l=Math.max(0,Math.min(.9,(+$('ltv').value||0)/100)),s=+$('reserve').value||0,budget=window.PREFS?PREFS.budget():Math.max(0,(c+s)/(1-l+.04));
 const cnt=$('rcCount');if(cnt)cnt.textContent=its.length+'개';
 const top=G[0][0]||G[1][0];let topHtml;
 if(top)topHtml='<span class="tag b-blue">지금 조건 1순위</span><span class="big">'+fmtP(top.price)+'</span><span class="kpi-name '+top.it.cls+'"><i class="cx-dot"></i>'+esc(top.it.name)+' '+(top.src==='mine'?pf(top.py||''):BL[top.b])+'</span><small>'+(top.g===1?'바로 매수 가능 · ':'바로 살 후보 없음 · ② 조금 부족 최고점 · ')+signed(top.d)+'</small>';
 else{const near=G[2].slice().sort((a,b)=>b.d-a.d)[0];topHtml='<span class="tag">지금 조건 1순위</span><span class="big">후보 없음</span><small>'+(near?'①·② 후보가 없습니다. 가장 적게 부족한 후보: '+esc(near.it.name)+' '+(near.b?BL[near.b]:'')+' '+signed(near.d):'조건에 맞는 후보가 없습니다. 필터를 넓히거나 단지를 더 담아 보세요.')+'</small>'}
 topHtml+='<small>추천 상한 약 '+fmt(budget)+' (자금계획과 같은 식)</small>';
 $('rcSummary').innerHTML='<div class="card rc-top">'+topHtml+'</div>'+G.map((g,i)=>'<div class="card rc-cnt"><span class="tag'+(i===0?' b-blue':'')+'">'+LAB[i]+'</span><span class="big">'+g.length+'<small> 개</small></span></div>').join('');
 const ranked=its.map(it=>({it,...(sc[it.id]||{score:null,rank:9})})).sort((a,b)=>a.rank-b.rank);
 $('rcComplex').innerHTML=ranked.map(r=>{const rows=list.filter(x=>x.it.id===r.it.id&&x.src!=='mine');const ok=rows.filter(x=>x.g===1).sort((a,b)=>C.order(b.b)-C.order(a.b)||a.price-b.price)[0];let ds;
  if(!r.it.inDb)ds='서울 후보 DB에서 찾지 못해 면적대 가격이 없습니다';
  else if(!rows.length)ds='지금 면적 조건에 맞는 '+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 면적대 없음';
  else if(ok)ds='살 수 있는 가장 넓은 면적대 <b>'+BL[ok.b]+'</b> ('+fmtP(ok.price)+')'+(window.TS?TS.nb(ok.n):'')+' '+signed(ok.d);
  else{const n=rows.slice().sort((a,b)=>b.d-a.d)[0];ds='바로 살 면적대 없음 · 가장 가까운 '+BL[n.b]+' '+fmtP(n.price)+(window.TS?TS.nb(n.n):'')+' '+signed(n.d)}
  const man=r.man?'<small class="rc-man">수동 평가 '+r.man.score.toFixed(1)+'</small>':'';
  return '<div class="rc-cx '+r.it.cls+'"><span class="rc-rank">'+r.rank+'위</span><div><div class="nm"><i class="cx-dot"></i>'+esc(r.it.name)+(r.it.curated?' <span class="tag b-blue">기존</span>':'')+(window.TSR?TSR.badge(r.it):'')+'</div><div class="ds">'+esc(r.it.gu+' '+r.it.dong)+(r.it.year?' · '+r.it.year+'년':'')+(r.it.hhld?' · '+r.it.hhld.toLocaleString()+'세대':'')+' · '+ds+'</div></div><div class="sc">'+(r.score==null?'-':r.score.toFixed(1))+'<small> 자동</small>'+man+'</div></div>'}).join('');
 const desc=['필요 자기자금 ≤ 보유자금+예비자금 (잔여 0 이상)','부족액 '+fmt(tol)+' 이하 · 추가 저축·협상 필요','부족액 '+fmt(tol)+' 초과'];
 const pc=rltPC();
 $('rcGroups').innerHTML=G.map((g,i)=>'<div class="rc-group" id="rcG'+(i+1)+'"><div class="rc-ghead"><h3>'+LAB[i]+'</h3><span class="tag'+(i===0?' b-blue':'')+'">'+g.length+'개</span></div><p class="small rc-gdesc">'+desc[i]+' · 자동 점수 높은 순, 같으면 가격 낮은 순'+(pc&&g.length?' · 표는 좌우로 밀어서 보세요':'')+'</p>'+(g.length?(pc?rltTable(g,i):'<div class="rc-list">'+TH+g.map(item).join('')+'</div>'):'<div class="rc-empty">지금 조건에서는 '+LAB[i].slice(2)+' 후보가 없습니다.</div>')+'</div>').join('');if(pc)rltAfter();
 const w=[...document.querySelectorAll('[data-weight]')].map(x=>x.value);const sum=w.reduce((a,b)=>a+(Math.max(0,+b||0)),0);
 const pk=Object.keys(PRESETS).find(k=>PRESETS[k].every((v,i)=>+w[i]===v));document.querySelectorAll('[data-rc-preset]').forEach(b=>{const on=b.dataset.rcPreset===pk;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $('rcPresetNote').textContent=pk?'':'직접 설정 '+w.join('/');$('rcWeightSum').textContent='현재 '+w.join(' / ')+' (합계 '+sum+')';
 mineOpts(its);renderMine()}
function mineOpts(its){const sel=$('rcMCx');if(!sel)return;const v=sel.value;const html=its.map(it=>'<option value="'+esc(keyOf(it))+'">'+esc(it.name)+'</option>').join('');if(sel.innerHTML!==html){sel.innerHTML=html;if([...sel.options].some(o=>o.value===v))sel.value=v}}
function renderMine(){const its=C.items();$('rcMineList').innerHTML=mine.length?mine.map(m=>{const it=its.find(x=>keyOf(x)===m.key);const nm=it?it.name:nameOfKey(m.key);
 return '<div class="rc-mrow '+(it?it.cls:'')+'"><div><div class="t1"><i class="cx-dot"></i><b>'+esc(nm)+'</b><span class="tag b-blue">내 매물</span>'+(it?'':'<span class="tag b-grey">비교에서 빠진 단지</span>')+' '+(m.py?pf(m.py)+' · ':'')+'전용 '+esc(m.area)+'㎡ · '+(m.floor===''||m.floor==null?'층 미입력':esc(m.floor)+'층')+' · 호가 <b>'+fmtP(+m.price)+'</b></div><div class="small">확인일 '+(m.date?esc(m.date):'미입력')+(m.memo?' · '+esc(m.memo):'')+'</div></div><button type="button" class="filter" data-rc-del="'+esc(m.id)+'" aria-label="'+esc(nm)+' 호가 '+esc(m.price)+'억 삭제">삭제</button></div>'}).join(''):'<div class="rc-empty">아직 추가한 매물이 없습니다. 네이버 부동산 등에서 직접 본 호가를 넣으면 같은 식으로 분류합니다.</div>'}
$('rcMineList').addEventListener('click',e=>{const b=e.target.closest('[data-rc-del]');if(!b)return;mine=mine.filter(m=>m.id!==b.dataset.rcDel);saveMine();$('rcMsg').textContent='삭제했습니다.';render()});
/* 자금 입력 양방향 동기화 */
[['rcCash','cash'],['rcLtv','ltv'],['rcRate','rate'],['rcReserve','reserve']].forEach(([a,b])=>{$(a).value=$(b).value;$(a).addEventListener('input',()=>{$(b).value=$(a).value;$(b).dispatchEvent(new Event('input',{bubbles:true}))});$(b).addEventListener('input',()=>{if($(a).value!==$(b).value)$(a).value=$(b).value;render()})});
/* 가중치 양방향 동기화 */
const wIn=[...document.querySelectorAll('[data-weight]')],rIn=[...document.querySelectorAll('[data-rcw]')];
rIn.forEach((e,i)=>{e.value=wIn[i].value;e.addEventListener('input',()=>{wIn[i].value=e.value;wIn[i].dispatchEvent(new Event('input',{bubbles:true}))})});
wIn.forEach((e,i)=>e.addEventListener('input',()=>{if(rIn[i].value!==e.value)rIn[i].value=e.value;render()}));
document.querySelectorAll('[data-rc-preset]').forEach(b=>b.addEventListener('click',()=>{PRESETS[b.dataset.rcPreset].forEach((v,i)=>{wIn[i].value=v;wIn[i].dispatchEvent(new Event('input',{bubbles:true}))})}));
function seg(attr,key,parse){document.querySelectorAll('['+attr+']').forEach(b=>b.addEventListener('click',()=>{st[key]=parse(b.getAttribute(attr));document.querySelectorAll('['+attr+']').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});render()}))}
seg('data-rc-area','area',v=>v);seg('data-rc-low','low',v=>v==='1');seg('data-rc-basis','basis',v=>v);
$('rcTol').addEventListener('input',render);
const today=new Date();$('rcMDate').value=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
$('rcForm').addEventListener('submit',e=>{e.preventDefault();const area=+$('rcMArea').value,price=+$('rcMPrice').value,fl=$('rcMFloor').value.trim(),py=$('rcMPy').value.trim();
 if(!$('rcMCx').value){$('rcMsg').textContent='먼저 위에서 비교할 단지를 담으세요.';return}
 if(!(area>0)||!(price>0)){$('rcMsg').textContent='전용(㎡)과 호가(억)를 0보다 큰 숫자로 입력하세요.';return}
 mine.push({id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),key:$('rcMCx').value,py:py,area:area,floor:fl===''?'':Math.round(+fl),price:price,date:$('rcMDate').value,memo:$('rcMMemo').value.trim().slice(0,60)});
 const ok=saveMine();$('rcMsg').textContent=ok?'추가했습니다. 아래 분류에 \'내 매물\'로 표시됩니다.':'추가했지만 이 브라우저에서 저장(localStorage)이 막혀 새로고침하면 사라집니다.';['rcMPy','rcMArea','rcMFloor','rcMPrice','rcMMemo'].forEach(id=>$(id).value='');render()});
C.onChange(render);C.ready.then(render);window.CMP_REC=render;render()})();

;

/* 어린이집 공시 window.CHILDCARE: data/seoul/childcare.json (서울시 어린이집 정보, 서울 열린데이터광장 · 별도 워크플로가 매일 생성).
   한 번만 읽음(cache:no-cache). 파일이 없거나(첫 실행 전 404) 읽기 실패면 빈 자료 → 기존 화면은 그대로, 새 칸만 '준비 중'.
   get(후보 id) → {n500,pub500,pub1k,near,pubNear,pubList} | null · ready: Promise(항상 resolve) · ok: 자료 있음 · done: 읽기 끝남 · meta: dataDate 등 */
(()=>{if(window.CHILDCARE)return;let items={},meta=null,ok=false,done=false;
const num=v=>v==null||v===''||!isFinite(+v)?null:+v;
const CC={get ok(){return ok},get done(){return done},get meta(){return meta},
 get:id=>ok&&id!=null&&Object.prototype.hasOwnProperty.call(items,String(id))?(items[String(id)]||null):null,
 num,dist:m=>num(m)==null?'':Math.round(+m).toLocaleString()+'m',
 capCur:o=>{if(!o||(num(o.cap)==null&&num(o.cur)==null))return '';const f=v=>num(v)==null?'—':String(num(v));return '정원 '+f(o.cap)+'/현원 '+f(o.cur)},
 note:()=>'출처: 서울시 어린이집 정보(서울 열린데이터광장)'+(meta&&meta.dataDate?' · 기준일 '+meta.dataDate:'')+' · 정원·현원은 공시 기준이며 실제 입소 대기와 다를 수 있음'};
const SD=window.SEOUL_DATA;
CC.ready=Promise.resolve(SD.childcare)
 .then(d=>{if(d&&d.items&&typeof d.items==='object'&&!Array.isArray(d.items)){items=d.items;meta={version:d.version,generatedAt:d.generatedAt||null,generatedAtKST:d.generatedAtKST||null,dataDate:d.dataDate||null,source:d.source||'',radius:d.radius||null,stats:d.stats||null};ok=true}})
 .catch(e=>{console.info('CHILDCARE: 어린이집 공시 데이터 준비 중(없음)',e&&e.message||e)})
 .then(()=>{done=true;return CC});
window.CHILDCARE=CC})();

;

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
const fmt=n=>n.toFixed(2)+'억';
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
 return '<div class="lt-wrap"><p class="lt-hint">머리글을 누르면 정렬됩니다(다시 누르면 반대 순서, 빈 값은 맨 아래) · 표는 좌우로 밀어서 보세요(Shift+휠) · 자금 계산과 위쪽 가격 정렬은 내 조건의 '+esc(ltBL())+' 기준</p>'+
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

/* v5-B: #evaluate 선택 단지 순위 (자동 점수 = #seoul sdScore 5개 항목 × 매수 평가 가중치). 기존 4개 단지는 수동 평가를 함께 표시 */
(()=>{const C=window.CMP,box=document.getElementById('judgeCards');if(!C||!box)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=['미래가치','육아·학군','가격·대출','교통·통근','생활·주차'];const fmt=n=>n.toFixed(2)+'억';
function autoPros(it,r){const p=[],m=[];
 if(it.station&&it.station.m<=500)p.push(esc(it.station.n)+' '+it.station.m+'m');else if(it.station)m.push(esc(it.station.n)+' '+it.station.m+'m로 먼 편');
 if(it.school&&it.school.m<=400)p.push('초등 '+esc(it.school.n.replace(/^서울/,''))+' '+it.school.m+'m');else if(it.school)m.push('초등 '+esc(it.school.n.replace(/^서울/,''))+' '+it.school.m+'m');
 if(it.hhld>=1000)p.push(it.hhld.toLocaleString()+'세대 대단지');
 if(it.pkPerHh!=null)(it.pkPerHh>=1.1?p:m).push('세대당 주차 '+it.pkPerHh+'대');
 if(it.vlRat==null)m.push('용적률 미확인 · 점수 제외');else if(it.vlRat<=220)p.push('용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%'));else if(it.vlRat>=300)m.push('용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%'));
 if(r&&r.size.n<3)m.push(C.sizeLabel(r.size.b)+' 거래 '+r.size.n+'건(표본 적음)');
 if(r&&!r.verified)m.push('통근 직선거리 추정 약 '+r.commute+'분');else if(r)p.push('통근 '+(window.COMMUTE?COMMUTE.shortTxt(COMMUTE.get(it)):r.commute+'분'));
 return {p:p.slice(0,4),m:window.TSR?TSR.minus(it,r):m.slice(0,4)}}
function sig(d){return '<span class="'+(d<0?'val-minus':'val-plus')+'">'+(d<0?'부족 ':'잔여 ')+fmt(Math.abs(d))+'</span>'}
function render(){const its=C.items();const list=its.map(it=>({it,r:C.autoScore(it),man:C.manualScore(it)}));
 list.sort((a,b)=>(b.r?b.r.score:-1)-(a.r?a.r.score:-1));
 const h=document.querySelector('#evaluate .judge-head h2');if(h)h.textContent='매수 판단 · 선택 단지 '+its.length+'개 순위';
 box.innerHTML=list.map((x,i)=>{const it=x.it,r=x.r;const s5=r?r.s5:(x.man?x.man.s5:[0,0,0,0,0]);
  const pc=x.man?{p:x.man.plus.map(esc),m:x.man.minus.map(esc)}:autoPros(it,r);
  const sub=r?'점수 기준: '+C.sizeLabel(r.size.b)+' '+(window.TS?TS.bl():'6개월 중위')+' '+fmt(r.size.P)+(window.TS?TS.nb(r.size.n):' ('+r.size.n+'건)')+' · '+sig(r.size.margin)+' · 통근 '+(window.COMMUTE?COMMUTE.txt(it):(r.verified?'':'직선거리 추정 약 ')+r.commute+'분'):(it.inDb?(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대가 없어 자동 점수를 못 냈습니다':'서울 후보 DB에 없어 자동 점수를 못 냈습니다');
  return '<article class="judge-card '+it.cls+'"><div class="judge-head"><h3><i class="cx-dot"></i>'+esc(it.name)+(window.TSR?TSR.badge(it):'')+'</h3><span class="judge-rank">'+(i+1)+'위</span></div>'+
  '<div class="judge-score judge-auto">'+(r?r.score.toFixed(1):'-')+'<small> / 100점 · 자동 점수</small>'+(x.man?'<span class="man">수동 평가 '+x.man.score.toFixed(1)+'점</span>':'')+'</div>'+
  '<p class="judge-sub">'+esc(it.gu+' '+it.dong)+(it.year?' · '+it.year+'년':'')+(it.hhld?' · '+it.hhld.toLocaleString()+'세대':'')+'<br>'+sub+'</p>'+
  s5.map((v,j)=>'<div class="judge-line"><span>'+F[j]+'</span><div class="track"><div class="fill" style="width:'+(v==null?0:Math.max(0,Math.min(100,v*10)))+'%"></div></div><b'+(v==null?' class="cl-na" title="용적률·대지지분 없음 · 종합 점수에서 제외"':'')+'>'+(v==null?'미확인':v.toFixed(1))+'</b></div>').join('')+
  (x.man?'<p class="judge-sub">수동 평가 항목(2026-12-04 조사): '+x.man.s5.map((v,j)=>F[j]+' '+v).join(' · ')+'</p>':'')+
  '<div class="procon"><div><b>장점'+(x.man?'':' (자동)')+'</b><ul>'+(pc.p.length?pc.p.map(y=>'<li>'+y+'</li>').join(''):'<li>자동으로 뽑은 장점 없음</li>')+'</ul></div><div><b>단점'+(x.man?'':' (자동)')+'</b><ul>'+(pc.m.length?pc.m.map(y=>'<li>'+y+'</li>').join(''):'<li>자동으로 뽑은 단점 없음</li>')+'</ul></div></div></article>'}).join('')}
window.CMP_EVAL=render;
let q=0;const later=()=>{if(q)return;q=setTimeout(()=>{q=0;render()},30)};
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight],[data-rcw]')||['cash','ltv','reserve','rcCash','rcLtv','rcReserve','rcTol','sdCash','sdReserve','sdLtv','sdTol'].includes(t.id)))later()});
C.onChange(render);C.ready.then(render);render();
/* #recommend 스크립트는 #seoul(window.SD)보다 먼저 실행되므로 여기서 한 번 더 그린다 */
if(window.CMP_REC)window.CMP_REC()})();

;

/* v5-B: #summary 선택 단지 자동 결론. 기존 4개 단지 메모는 기존 단지가 선택돼 있을 때만 보임 */
(()=>{const C=window.CMP,box=document.getElementById('cmpSummary');if(!C||!box)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toFixed(2)+'억';const $=id=>document.getElementById(id);
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'">'+(d<0?'부족 ':'잔여 ')+fmt(Math.abs(d))+'</span>';
function card(tag,cls,big,it,small){return '<div class="card"><span class="tag'+(cls?' '+cls:'')+'">'+tag+'</span><span class="big">'+big+'</span>'+(it?'<span class="kpi-name '+it.cls+'"><i class="cx-dot"></i>'+esc(it.name)+'</span>':'')+'<small>'+small+'</small></div>'}
function render(){const its=C.items(),S=window.SD;const o=S?S.money():null;
 const h=document.querySelector('#summary > h2');if(h)h.textContent='핵심 결론 · 선택 단지 '+its.length+'개';
 if(!S||!o){box.innerHTML='<div class="rc-empty">후보 데이터를 불러오는 중입니다.</div>';return}
 const rs=its.map(it=>({it,r:C.autoScore(it)}));
 /* 범위 안 면적대 전부(6개월 중위가 기준) */
 const bands=[];its.forEach(it=>(it.sizes||[]).filter(s=>s.inRange!==false).forEach(s=>{const P=s.med/1e4;bands.push({it,s,P,m:S.sdMoney(P,o)})}));
 const best=rs.filter(x=>x.r).sort((a,b)=>b.r.score-a.r.score)[0];
 const buy=bands.filter(b=>b.m.grp===1).sort((a,b)=>a.P-b.P)[0];const near=bands.slice().sort((a,b)=>b.m.margin-a.m.margin)[0];
 const cm=rs.filter(x=>x.r).sort((a,b)=>a.r.commute-b.r.commute)[0];
 const wide=bands.filter(b=>b.m.grp===1).sort((a,b)=>C.order(b.s.b)-C.order(a.s.b)||a.P-b.P)[0];
 let html='<div class="grid kpi cmp-sum">';
 html+=best?card('자동 점수 1위','b-blue',best.r.score.toFixed(1)+'<small> 점</small>',best.it,C.sizeLabel(best.r.size.b)+' '+fmt(best.r.size.P)+' · '+sig(best.r.size.margin)):card('자동 점수 1위','','-',null,(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대가 있는 단지가 없습니다');
 html+=buy?card('바로 살 수 있는 최저가','',fmt(buy.P),buy.it,C.sizeLabel(buy.s.b)+' 6개월 중위 ('+buy.s.n+'건) · '+sig(buy.m.margin)):card('바로 살 수 있는 최저가','b-red','없음',near?near.it:null,near?'가장 가까운 '+C.sizeLabel(near.s.b)+' '+fmt(near.P)+' · '+sig(near.m.margin):'면적대 가격 없음');
 html+=cm?card('통근 가장 짧음','',(cm.r.verified?'':'약 ')+cm.r.commute+'<small> 분</small>',cm.it,(cm.r.verified?'네이버 평일 07:30 출발 기준 · ':'직선거리 추정 · ')+'뚝섬역·봉은사역 중 먼 곳 기준'):card('통근 가장 짧음','','-',null,'통근 정보 없음');
 html+='</div>';
 const lines=[];
 if(wide)lines.push('<b>바로 살 수 있는 가장 넓은 면적대</b>는 '+esc(wide.it.name)+' '+C.sizeLabel(wide.s.b)+' '+fmt(wide.P)+'('+sig(wide.m.margin)+')입니다.');
 else lines.push('<b>지금 자금(보유 '+o.cash+'억 + 예비 '+o.reserve+'억, 대출 '+o.ltv+'%)으로 바로 살 수 있는 면적대가 선택 단지에 없습니다.</b>'+(near?' 가장 가까운 건 '+esc(near.it.name)+' '+C.sizeLabel(near.s.b)+' '+fmt(near.P)+'('+sig(near.m.margin)+')입니다.':''));
 const warn=[];
 bands.filter(b=>b.s.n<3).forEach(b=>warn.push(esc(b.it.name)+' '+C.sizeLabel(b.s.b)+' 거래 '+b.s.n+'건 · 표본이 적어 가격이 흔들릴 수 있음'));
 its.filter(it=>it.inDb&&it.vlRat==null).forEach(it=>warn.push(esc(it.name)+' 용적률 미확인 · 점수 제외'));
 its.filter(it=>it.inDb&&!(it.sizes||[]).some(s=>s.inRange!==false)).forEach(it=>warn.push(esc(it.name)+' '+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대 없음'));
 its.filter(it=>!it.inDb).forEach(it=>warn.push(esc(it.name)+' 서울 후보 DB에 없음 · 자동 계산 제외'));
 const unv=rs.filter(x=>x.r&&!x.r.verified).length;if(unv)warn.push('통근은 '+unv+'개 단지가 직선거리 추정치(네이버 조회 전)');
 html+='<div class="note">'+lines.join(' ')+' 점수·가격은 서울 후보 DB(6개월 실거래 중위가)와 지금 자금·가중치로 자동 계산한 값입니다.'+(warn.length?'<ul class="cmp-warn">'+warn.map(w=>'<li>'+w+'</li>').join('')+'</ul>':'')+'</div>';
 box.innerHTML=html;
 const memo=$('cmpMemo');if(memo)memo.hidden=!its.some(it=>it.curated)}
let q=0;const later=()=>{if(q)return;q=setTimeout(()=>{q=0;render()},30)};
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight],[data-rcw]')||['cash','ltv','reserve','rcCash','rcLtv','rcReserve','rcTol','sdCash','sdReserve','sdLtv','sdTol'].includes(t.id)))later()});
C.onChange(render);C.ready.then(render);render()})();

;

/* v5-C: 나머지 메뉴 공용 도우미 window.CMPV
   - 선택 단지(window.CMP) 기준 자동 표, 기존 4개 단지 조사(.cmp-cur)는 기존 단지가 선택돼 있을 때만 보이고
     표의 행·카드는 선택된 기존 단지만 남긴다(첫 칸 이름 또는 .cx-<key> 표시로 판별) */
(()=>{const C=window.CMP;if(!C)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eok=man=>(Math.round(man/100)/100).toFixed(2)+'억';
const fmt=n=>Number.isFinite(n)?n.toFixed(2)+'억':'—';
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
function nameCell(it){return '<span class="'+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.label||it.name)+'</span>'+(it.curated?' <span class="tag b-blue">기존</span>':'')}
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
const priceTxt=it=>{const p=price(it);return p?'매매 '+p.P.toFixed(2)+'억<small class="am-psz">'+C.sizeLabel(p.b)+' · 6개월 중위</small>':esc(filter!=='all'?'이 면적대 없음('+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안)':it.inDb?'범위 안 가격 없음':'DB 밖 · 가격 미연동')};
function tags(it){const t=[];if(it.origKey)t.push(...CUR[it.origKey].tags);else{if(it.school)t.push(String(it.school.n).replace(/^서울/,'').replace(/등학교$/,'')+' '+it.school.m+'m');if(it.pkPerHh)t.push('주차 '+(window.BLDREF?BLDREF.txt(it,'pk'):it.pkPerHh+'대'))}
 {const _c=window.COMMUTE&&COMMUTE.get(it);if(_c&&_c.src!=='est')t.push('통근 '+COMMUTE.shortTxt(_c))}return t}
function list(){const its=C.items();let cs=its.slice();const sort=$('sortSelect').value;
 if(sort==='price')cs.sort((a,b)=>((price(a)||{P:99}).P)-((price(b)||{P:99}).P));else if(sort==='distance')cs.sort((a,b)=>((a.station||{}).m||9e9)-((b.station||{}).m||9e9));
 const shown=cs.filter(it=>filter==='all'||bands(it).length);
 $('resultCount').textContent='아파트 '+shown.length+'개'+(shown.length<its.length?' / '+its.length:'');
 $('propertyList').innerHTML=cs.map(it=>{const has=filter==='all'||bands(it).length;const st=it.station||{};
  return '<button type="button" class="property '+esc(it.cls)+(picked===it.id?' selected':'')+(has?'':' am-dim')+'" data-card="'+esc(it.id)+'"><div class="price">'+priceTxt(it)+'</div><div class="name">'+esc(it.label)+'</div><div class="meta">'+esc([it.gu+' '+it.dong,it.hhld?it.hhld.toLocaleString()+'세대':'',it.year?it.year+'년':''].filter(Boolean).join(' · '))+'<br>'+esc(V.stName(it))+' '+(it.origKey?CUR[it.origKey].walk:'도보 약 '+V.walk(st.m))+' ('+(st.m??'—')+'m)</div><div style="margin-top:7px">'+tags(it).map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'</div><div class="action">면적대별 시세 보기</div></button>'}).join('')}
function map(){const its=C.items(),svg=$('autoMap');if(!svg)return;if(!C.loaded){svg.innerHTML='<rect width="720" height="510" fill="#f9fafb"/><text x="360" y="255" text-anchor="middle" fill="#6b7684" font-size="16">단지 좌표를 불러오는 중입니다</text>';return}
 const r=M.svg(its,{price:it=>{const p=price(it);return p?p.P.toFixed(2)+'억':''},dim:it=>filter!=='all'&&!bands(it).length});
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

/* v5-C: #price #map #life #childcare 선택 단지 자동 표 (서울 후보 DB, 매일 갱신분) */
(()=>{const C=window.CMP,V=window.CMPV;if(!C||!V)return;const $=id=>document.getElementById(id),esc=V.esc;
const tbl=(cls,head,rows)=>'<div class="scroll"><table class="tbl t-gen '+cls+'"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const pct=v=>v==null?'—':Math.round(v*100)+'%';
const dd=d=>d?String(d).replace(/-/g,'.'):'—';
function asOf(){const c=C.data&&C.data.candidates;return c&&c.window?'계약 '+dd(c.window.from)+' ~ '+dd(c.window.to):'최근 6개월'}
/* 01 실거래가 */
function price(its){const box=$('cmpPrice');if(!box)return;const rows=[];
 its.forEach(it=>{const b=V.inRange(it).sort((a,b)=>C.order(a.b)-C.order(b.b));const out=(it.sizes||[]).filter(s=>s.inRange===false);const p=V.pick(it);
  if(!b.length){rows.push('<tr><td>'+V.nameCell(it)+'</td><td colspan="5">'+(it.inDb?(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대 없음':'서울 후보 DB에 없음 · 아래 기존 조사 참고')+'</td></tr>');return}
  b.forEach((s,i)=>{const r=s.recent||{};rows.push('<tr><td>'+(i?'<span class="am-sub">'+esc(it.label)+'</span>':V.nameCell(it))+'</td><td>'+C.sizeLabel(s.b)+(p&&p.b===s.b?' <span class="tag b-blue">대표</span>':'')+'</td><td class="num"><b>'+V.eok(s.med)+'</b></td><td class="num">'+s.n+'건'+(s.n<3?' <span class="tag warn">⚠ 표본 적음</span>':'')+'</td><td class="num">'+pct(s.low)+'</td><td>'+(r.d?dd(r.d)+' · '+r.f+'층 · '+V.eok(r.a)+' · '+(+r.ar).toFixed(1)+'㎡':'—')+'</td></tr>')});
  if(out.length)rows.push('<tr class="am-outrow"><td><span class="am-sub">'+esc(it.label)+'</span></td><td colspan="5">범위 밖: '+out.map(s=>C.sizeLabel(s.b)+' '+V.eok(s.med)+'('+s.n+'건)').join(', ')+'</td></tr>')});
 box.innerHTML='<h3 style="margin-top:18px">선택 단지 면적대별 실거래 <span class="tag b-blue">자동</span></h3><p class="small">서울 후보 DB(국토부 매매 실거래, '+esc(asOf())+', 해제·직거래 제외) · 6개월 중위가가 '+esc(C.rangeText())+'인 면적대만 · 저층 비중 = 1~3층 거래 비율 · 대표 = #seoul과 같은 식으로 고른 면적대</p>'
  +tbl('t-gp',['단지','면적대','6개월 중위가','거래 수','저층 비중','최근 거래(계약일 · 층 · 금액 · 전용)'],rows)+V.noDb(its)}
/* 02 역세권·통근 */
function station(its){const box=$('cmpStation');if(!box)return;
 const r1=its.map(it=>{const st=it.station||{};return '<tr><td>'+V.nameCell(it)+'</td><td>'+esc(V.stName(it))+'</td><td class="num">'+(st.m!=null?'약 '+st.m+'m':'—')+'</td><td class="num">'+V.walk(st.m)+'</td><td><a href="'+V.naver(it)+'" target="_blank" rel="noopener">지도 열기 ↗</a></td></tr>'});
 const r2=its.map(it=>{const d=it.dist||[];return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+V.km(d[0])+'</td><td class="num">'+V.km(d[1])+'</td><td class="num">'+(it.estMin!=null?'약 '+it.estMin+'분':'—')+'</td><td>'+V.cmTxt(it)+'</td></tr>'});
 box.innerHTML='<p><a href="#explore">맨 위 개념 위치도에서 선택 단지 위치 보기</a></p><h3 style="margin-top:12px">선택 단지 가까운 역 <span class="tag b-blue">자동</span></h3>'+tbl('t-gst',['단지','가까운 역','직선 거리','도보 추정','실제 지도'],r1)
  +'<p class="small">직선 거리는 단지 대표 좌표(카카오)와 역 좌표 사이. 도보 추정 = 직선 거리 ÷ 80m/분(실제 도로·출입구에 따라 더 걸림).</p>'
  +'<h3 style="margin-top:18px">선택 단지 통근 <span class="tag warn">추정</span></h3>'+tbl('t-gcm',['단지','뚝섬역 직선','봉은사역 직선','통근 추정(먼 곳)','네이버 평일 07:30 출발 기준(뚝섬 · 봉은사)'],r2)
  +'<p class="small">통근 추정은 직선 거리로 만든 대략값이라 실제와 크게 다를 수 있습니다. 네이버 지도 대중교통 평일 07:30 출발 기준으로 조회한 단지는 그 값을 씁니다.</p>'+V.noDb(its)}
/* 03 상권·학군 */
function life(its){const box=$('cmpLife');if(!box)return;
 const r=its.map(it=>'<tr><td>'+V.nameCell(it)+'</td><td>'+(it.school?esc(it.school.n)+' <small>'+it.school.m+'m</small>':'—')+'</td><td class="num">'+(it.ps3!=null?it.ps3+'곳':'—')+'</td><td>'+(it.mart?esc(it.mart.n)+' <small>'+it.mart.m+'m</small>':'—')+'</td><td class="num">'+(window.BLDREF?BLDREF.html(it,'pk'):it.pkPerHh!=null?it.pkPerHh+'대':'<span class="tag b-grey">미확인</span>')+'</td><td class="num">'+(it.hhld?it.hhld.toLocaleString():'—')+'</td></tr>');
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 생활권 <span class="tag b-blue">자동</span></h3>'+tbl('t-glf',['단지','가까운 초등학교','500m 안 어린이집·유치원','가까운 대형마트·슈퍼','세대당 주차','세대수'],r)
  +'<p class="small">거리는 단지 대표 좌표 기준 직선 거리(카카오 장소 검색). 가까운 초등학교가 배정 학교라는 보장은 없습니다. 주차는 건축물대장 주차대수 ÷ 세대수(대장에 없으면 K-apt 등 조사값, 옆에 출처·확인일).</p>'+V.noDb(its)}
/* 어린이집·유치원·초등학교 */
/* 국공립 어린이집 블록(window.CHILDCARE). 자료 없으면 '준비 중' 한 줄 */
function ccPub(its){const CC=window.CHILDCARE;if(!CC)return '';const h='<h3 style="margin-top:18px">선택 단지 국공립 어린이집 <span class="tag b-blue">자동</span></h3>';
 if(!CC.done)return h+'<p class="small">어린이집 공시 데이터를 불러오는 중입니다.</p>';
 if(!CC.ok)return h+'<p class="small">어린이집 공시 데이터 준비 중</p>';
 const db=its.filter(it=>it.inDb);if(!db.length)return '';const R=CC.meta&&CC.meta.radius,mx=R&&R.max?R.max:2000,n=v=>v==null?'—':v+'곳';
 const cards=db.map(it=>{const c=CC.get(it.id);if(!c)return '<div class="ccp-c"><div class="ccp-h">'+V.nameCell(it)+'</div><p class="small">이 단지는 공시 자료 없음</p></div>';
  const L=(Array.isArray(c.pubList)&&c.pubList.length?c.pubList:c.pubNear?[c.pubNear]:[]).slice(0,3);
  return '<div class="ccp-c"><div class="ccp-h">'+V.nameCell(it)+'</div><div class="ccp-n">국공립 어린이집 500m <b>'+n(c.pub500)+'</b> · 1km <b>'+n(c.pub1k)+'</b></div>'+
   (L.length?'<ul class="ccp-l">'+L.map(p=>{const cc=CC.capCur(p);return '<li><span class="ccp-nm">'+esc(p.nm||'')+'</span> <small>'+[CC.dist(p.m),cc].filter(Boolean).join(' · ')+'</small>'+(p.ext?' <span class="tag b-green">연장·야간</span>':'')+(p.spec?' <small class="ccp-sp">'+esc(String(p.spec).replace(/,\s*/g,', '))+'</small>':'')+'</li>'}).join('')+'</ul>':'<p class="small">'+(mx/1000)+'km 안 국공립 어린이집 없음</p>')+'</div>'});
 return h+'<div class="ccp-g">'+cards.join('')+'</div><p class="small">'+esc(CC.note())+'</p>'}
function child(its){const box=$('cmpChild');if(!box)return;
 const lv=m=>m==null?'—':m<=500?'<span class="tag b-green">가까움</span>':m<=1000?'<span class="tag">보통</span>':'<span class="tag warn">멂</span>';
 const r=its.map(it=>{const m=it.school&&it.school.m;return '<tr><td>'+V.nameCell(it)+'</td><td>'+(it.school?esc(it.school.n):'—')+'</td><td class="num">'+(m!=null?m+'m':'—')+'</td><td class="num">'+V.walk(m)+'</td><td>'+lv(m)+'</td><td class="num">'+(it.ps3!=null?it.ps3+'곳':'—')+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 통학·보육 <span class="tag b-blue">자동</span></h3>'+tbl('t-gch',['단지','가까운 초등학교','직선 거리','도보 추정','통학','500m 안 어린이집·유치원'],r)
  +'<p class="small">초등학교 500m 이하 가까움 · 1km 이하 보통 · 그 이상 멂(직선 거리 기준). 어린이집·유치원 수는 카카오 장소 검색 집계라 정원·현원·대기는 <a href="https://info.childcare.go.kr/">어린이집 정보공개포털</a>, <a href="https://e-childschoolinfo.moe.go.kr/main.do">유치원알리미</a>에서 확인.</p>'+ccPub(its)+V.noDb(its)}
V.onAll(its=>{price(its);station(its);life(its);child(its)});
if(window.CHILDCARE&&CHILDCARE.ready)CHILDCARE.ready.then(()=>{if(C.loaded)try{child(C.items())}catch(e){console.error(e)}})})();

;

/* v5-C: #projects #rebuild #history #future #money #inspection #decision 선택 단지 자동 내용 */
(()=>{const C=window.CMP,V=window.CMPV;if(!C||!V)return;const $=id=>document.getElementById(id),esc=V.esc,fmt=V.fmt;
const tbl=(cls,head,rows)=>'<div class="scroll"><table class="tbl t-gen '+cls+'"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const Y=new Date().getFullYear();
const land=v=>v==null?'<span class="tag b-grey">미확인</span>':v+'㎡ <small>('+(v/3.3058).toFixed(1)+'평)</small>';
const vl=(v,it)=>window.BLDREF&&it?BLDREF.html(it,'vlRat',{fmt:x=>x+'%'}):v==null?'<span class="tag b-grey">미확인</span>':v+'%';
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
/* 미래가치 */
function future(its){const box=$('cmpFuture');if(!box)return;
 const r=its.map(it=>{const a=C.autoScore(it);const f=a?a.s5[0]:null;return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+(it.year?it.year+' <small>('+(Y-it.year)+'년차)</small>':'—')+'</td><td class="num">'+(it.hhld?it.hhld.toLocaleString():'—')+'</td><td class="num">'+vl(it.vlRat,it)+'</td><td class="num">'+land(it.landPerHh)+'</td><td class="num">'+(f!=null?'<b>'+f.toFixed(1)+'</b> / 10'+(window.BLDREF&&BLDREF.missTxt(a,'fut')?'<small class="cl-miss">'+BLDREF.missTxt(a,'fut')+'</small>':''):a?'<span class="cl-na" title="용적률·대지지분이 모두 없어 미래가치를 매기지 않고 종합 점수에서 뺀">미확인(용적률·대지지분 없음)</span>':'—')+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 미래가치 자동 점수 <span class="tag b-blue">자동</span></h3>'+tbl('t-gfu',['단지','준공(연식)','세대수','용적률','세대당 대지(추정)','미래가치 점수'],r)
  +'<p class="small">미래가치 점수 = 용적률 35% · 연식 25% · 세대당 대지 25% · 세대수 15%(<a href="#sdMethod">서울 후보 단지</a>와 같은 식, 미확인 항목은 점수에서 빼고 나머지 가중치로 환산 · 용적률·대지지분이 둘 다 없으면 미래가치 미확인, 종합은 나머지 4개 항목으로). 세대당 대지 = 건축물대장 대지면적 ÷ 세대수(상가 등 포함, 실제 대지권과 다름). 주변 개발 호재·정비구역 지정 여부는 반영하지 않습니다.</p>'+V.noDb(its)}
/* 재건축 */
function rebuild(its){const box=$('cmpRebuild');if(!box)return;
 const r=its.map(it=>{const v=it.vlRat;const j=v==null?'용적률 확인 필요':v>=300?'기존 용적률 높음 · 사업성 부담':v>=250?'중간 · 대지지분·용도지역 확인':'기존 용적률 낮은 편';
  return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+(it.year?(it.year+30)+'년':'—')+'</td><td class="num">'+vl(v,it)+'</td><td class="num">'+land(it.landPerHh)+'</td><td>'+j+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 재건축 기초 자료 <span class="tag b-blue">자동</span></h3>'+tbl('t-grb',['단지','30년 경과(참고)','기존 용적률','세대당 대지(추정)','간단 판단'],r)+'<p class="small">건축물대장 기준 자동 값. 30년은 준공년도 단순 합산이며 정비사업 자격·착공을 보장하지 않습니다. 동·호수별 대지권은 등기부로 확인.</p>'}
/* 정비사업: 조사 범위 안내 */
function projects(its){const box=$('cmpProjects');if(!box)return;const o=its.filter(it=>it.origKey),n=its.filter(it=>!it.origKey);
 box.innerHTML='<div class="note">'+(o.length?'아래 사업지는 <b>기존 4개 단지 주변</b>(중랑구 상봉·중화·묵동, 동대문구 이문동)을 2026-12-04에 조사한 내용입니다. 선택된 기존 단지: '+o.map(it=>esc(it.label)).join(', ')+'.':'선택한 단지 주변의 정비사업은 아직 조사하지 않았습니다.')
  +(n.length?'<ul class="cmp-warn">'+n.map(it=>'<li>'+esc(it.label)+' ('+esc(it.gu+' '+it.dong)+') · 주변 정비사업 미조사 · <a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비사업 정보몽땅</a>에서 \''+esc(it.dong)+'\' 검색, <a href="https://map.naver.com/p/search/'+encodeURIComponent(it.gu+' '+it.dong+' 재개발')+'" target="_blank" rel="noopener">지도 검색 ↗</a></li>').join('')+'</ul>':'')+'</div>'}
/* 시세 추세 */
function history(its){const box=$('cmpHistory');if(!box)return;
 const r=its.map(it=>{const s=(it.sizes||[]).slice().sort((a,b)=>String((b.recent||{}).d).localeCompare(String((a.recent||{}).d)));const n=s.reduce((a,x)=>a+x.n,0);const rc=s[0]&&s[0].recent;
  return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+(it.inDb?n+'건':'—')+'</td><td>'+(s.length?s.map(x=>C.sizeLabel(x.b)+' '+V.eok(x.med)+(window.TS?TS.nt(x.n):'')).join(' · '):'—')+'</td><td>'+(rc?String(rc.d).replace(/-/g,'.')+' · '+C.sizeLabel(s[0].b)+' '+V.eok(rc.a):'—')+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 최근 6개월 거래 <span class="tag b-blue">자동</span></h3>'+tbl('t-ghi',['단지','6개월 거래','면적대별 중위가(범위 밖 포함)','가장 최근 거래'],r)+'<p class="small">반기별 추세 그래프는 기존 4개 단지만 조사돼 있습니다. 다른 단지의 장기 추세는 <a href="https://rt.molit.go.kr/">국토부 실거래가 공개시스템</a>에서 확인.</p>'}
/* 자금계획: #money 표를 선택 단지로 */
function money(){const tb=$('financeRows');if(!tb)return false;const o=V.money(),S=window.SD;if(!o||!S||!C.data)return false;
 const i=Math.max(0,(+($('rate')||{}).value||0)/1200);const its=C.items();const rows=[];
 its.forEach(it=>{const p=V.pick(it,o);const b=V.inRange(it).sort((a,b)=>C.order(a.b)-C.order(b.b));
  if(!b.length){rows.push('<tr><td>'+esc(it.label)+'</td><td colspan="5">'+(it.inDb?(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대 없음':'서울 후보 DB에 없음')+'</td></tr>');return}
  b.forEach(s=>{const P=window.TS?TS.P(s):s.med/1e4,m=S.sdMoney(P,o),pmt=i?m.loan*1e4*i/(1-Math.pow(1+i,-360)):m.loan*1e4/360;
   rows.push('<tr class="'+(p&&p.b===s.b?'am-rep':'am-subrow')+'"><td><span class="'+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.label)+'</span> '+C.sizeLabel(s.b)+(p&&p.b===s.b?' <span class="tag b-blue">대표</span>':'')+'</td><td>'+fmt(P)+(window.TS?TS.nb(s.n):'')+'</td><td>'+fmt(m.loan)+'</td><td>'+fmt(m.need)+'</td><td class="'+(m.margin<0?'val-minus':'val-plus')+'"><span class="sign">'+(m.margin<0?'부족':'잔여')+'</span> '+fmt(Math.abs(m.margin))+'</td><td>'+Math.round(pmt).toLocaleString()+'만원</td></tr>')})});
 tb.innerHTML=rows.join('');const h=$('cmpMoneyNote');if(h)h.innerHTML='선택 단지 '+its.length+'개의 '+(window.CMP&&CMP.rangeText?CMP.rangeText():'수집')+' 범위 안 면적대('+(window.TS?TS.bl():'6개월 중위가')+') 기준 · 대표 = 바로 살 수 있는 가장 넓은 면적대(없으면 필요 자기자금이 가장 적은 면적대, 1번 \'가격 범위\'를 좁혔으면 그 안 면적대 우선). 대출 = min(매매가×대출비율, 15억 이하 6억 상한).';return true}
window.CMP_MONEY=money;
/* 임장: 단지별 약점 */
function inspect(its){const box=$('cmpInspect');if(!box)return;
 const li=its.map(it=>{if(window.TSR)return TSR.inspLi(it);const w=[];if(!it.inDb)w.push('서울 후보 DB 밖');if(it.inDb&&it.vlRat==null)w.push('용적률 미확인');
  V.inRange(it).filter(s=>s.n<3).forEach(s=>w.push(C.sizeLabel(s.b)+' 표본 적음('+s.n+'건)'));
  if(it.station&&it.station.m>800)w.push('역 800m 초과('+it.station.m+'m)');if(it.school&&it.school.m>500)w.push('초등학교 500m 초과('+it.school.m+'m)');
  const c=window.COMMUTE&&COMMUTE.get(it);if(c?c.min>60:it.estMin>60)w.push(c?'통근 '+COMMUTE.shortTxt(c)+'(60분 초과)':'통근 직선거리 추정 약 '+it.estMin+'분(60분 초과)');
  return '<li><span class="'+esc(it.cls)+'"><i class="cx-dot"></i><b>'+esc(it.label)+'</b></span> · '+(w.length?w.map(esc).join(' · '):'자동 점검 약점 없음')+'</li>'});
 box.innerHTML='<h3 style="margin-top:4px">선택 단지별 먼저 볼 것 <span class="tag b-blue">자동</span></h3><ul class="cmp-warn am-insp">'+li.join('')+'</ul>'+(window.TSR?TSR.inspNote():'<p class="small">자동 점검: 용적률 미확인, 면적대 거래 3건 미만, 역 800m 초과, 초등학교 500m 초과, 통근 60분 초과(네이버 07:30 출발 기준 우선, 없으면 직선거리 추정).</p>')}
/* 최종 추천: 자동 점수 순 */
function decision(its){const box=$('cmpDecision');if(!box)return;const N=['미래가치','육아·학군','가격·대출','교통·통근','생활·주차'];
 const rs=its.map(it=>({it,r:C.autoScore(it)}));const ok=rs.filter(x=>x.r).sort((a,b)=>b.r.score-a.r.score),no=rs.filter(x=>!x.r);
 const why=r=>{const s=r.s5.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);const sz=r.size;return C.sizeLabel(sz.b)+' '+fmt(sz.P)+' '+sig(sz.margin)+' · 강점 '+N[s[0][1]]+'('+s[0][0].toFixed(1)+')·'+N[s[1][1]]+'('+s[1][0].toFixed(1)+') · 약점 '+N[s[4][1]]+'('+s[4][0].toFixed(1)+')'+(r.verified?'':' · 통근 추정')};
 box.innerHTML='<h3 style="margin-top:4px">선택 단지 자동 순위 <span class="tag b-blue">자동</span></h3><ol class="am-rank">'+ok.map((x,i)=>'<li><span class="'+esc(x.it.cls)+'"><i class="cx-dot"></i><b>'+esc(x.it.label)+'</b></span> <b class="am-sc">'+x.r.score.toFixed(1)+'점</b><br><small>'+why(x.r)+'</small></li>').join('')+no.map(x=>'<li><span class="'+esc(x.it.cls)+'"><i class="cx-dot"></i><b>'+esc(x.it.label)+'</b></span> <small>자동 점수 없음 · '+(x.it.inDb?'거래 2건 이상인 범위 안 면적대 없음':'서울 후보 DB 밖')+'</small></li>').join('')+'</ol><p class="small">자동 점수 = <a href="#evaluate">매수 평가</a>와 같은 5개 항목 × 가중치(지금 자금·가중치 입력 반영). 공식 감정평가나 가격 상승 확률이 아니며, 임장 순서는 1위부터 위 체크리스트 약점을 확인하는 순서로 정하면 됩니다.</p>'}
V.onAll(its=>{future(its);rebuild(its);projects(its);history(its);money();inspect(its);decision(its)})})();

;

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
function dsrLine(p,m){if(!p.income)return '연소득을 넣으면 스트레스 DSR(40%)을 확인합니다.';
 const t='스트레스 금리 '+r2(m.stressRate)+'%('+P.RATE_NAME[p.rateType]+' +'+P.STRESS[p.rateType]+'%p) 기준 연 상환 '+Math.round(m.annualPay).toLocaleString()+'만원 · DSR '+(m.dsr*100).toFixed(1)+'%';
 return m.dsrWarn?'<span class="pf-warn">⚠ '+t+' → 40% 초과. 소득 기준 대출 가능액 약 '+f2(m.dsrMaxLoan)+'(대출액은 자동으로 줄이지 않음)</span>':t+' (40% 이내)'}
function out(p){const B=P.budget(),m=P.money(B);const alt=P.budget({firstHome:!p.firstHome});
 $('pfMoneyOut').innerHTML='쓸 수 있는 돈 <b>'+f2(p.cash+p.reserve)+'</b>(보유 '+r2(p.cash)+' + 예비 '+r2(p.reserve)+') · 바로 살 수 있는 상한 <b>약 '+f2(B)+'</b>'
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

/* v6 L-matrix: 비교표·결론 카드 공용 도우미 + ⚠ 규칙 한 곳(window.MX)
   - 자금: PREFS.money(P)만 사용(없으면 SD.sdMoney와 같은 식) → #money·#recommend와 부족액이 같음
   - 기준가: PREFS.basis('med' 기본 / 'recent'), 대표 면적대 = #money와 같은 CMPV.pick(it)
   - 통근: 네이버 평일 07:30 출발 기준(data.json의 seoul.naver) > 직선거리 추정
   - MX.risks(it) → [{level:'warn'|'info', key, text}] (warn만 ⚠ 개수에 셈). 다음 웨이브(T3-2)에서 다른 섹션도 이 함수를 씀 */
(()=>{const MX=window.MX=window.MX||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isFinite(n)?(Math.round(n*100)/100).toFixed(2)+'억':'—';
const Y=new Date().getFullYear();
const SIZE={'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'};
const ORDER={'59':59,'70':70,'84':84,'90+':95};
const DEF={cash:6,reserve:0.3,ltv:40,rate:4.3,tol:0.5,basis:'med',low:true,schoolMax:800,stationMax:1000,commuteMax:70,minHh:300,vlMax:0,firstHome:false};
/* 내 조건(없으면 기존 입력칸 → 기본값) */
function prefs(){const P=window.PREFS;if(P&&P.get)return {...DEF,...P.get()};
 const n=(id,d)=>{const e=document.getElementById(id);const v=e?parseFloat(e.value):NaN;return isFinite(v)?v:d};
 return {...DEF,cash:n('cash',DEF.cash),reserve:n('reserve',DEF.reserve),ltv:n('ltv',DEF.ltv),rate:n('rate',DEF.rate),tol:n('rcTol',DEF.tol)}}
function pmtOf(loan,rate){const i=Math.max(0,rate)/1200,L=loan*1e4;return i?L*i/(1-Math.pow(1+i,-360)):L/360}
/* 공통 자금 계산: {P,loan,need,margin,grp,pmt,dsrWarn?} */
function money(P){const PF=window.PREFS;if(PF&&PF.money)return PF.money(P);
 const S=window.SD,p=prefs();if(S&&S.sdMoney){const o=S.money();return {P,...S.sdMoney(P,o),pmt:pmtOf(S.sdMoney(P,o).loan,p.rate)}}
 const cap=P<=15?6:P<=25?4:2,loan=Math.min(P*p.ltv/100,cap),need=P-loan+P*.04,margin=p.cash+p.reserve-need;
 return {P,loan,need,margin,grp:margin>=-1e-9?1:(-margin<=p.tol+1e-9?2:3),pmt:pmtOf(loan,p.rate)}}
const inRange=it=>(it.sizes||[]).filter(s=>s.inRange!==false);
/* 대표 면적대(#money·#evaluate와 같은 식) */
function rep(it){const V=window.CMPV;if(V&&V.pick)return V.pick(it)||null;
 const S=window.SD;let s=S?S.sdPickSize(it,{...S.money(),minArea:59}):null;
 if(!s){const r=inRange(it).slice().sort((a,b)=>a.med-b.med)[0];if(r)s={...r,P:r.med/1e4}}return s||null}
/* 기준가: #recommend와 같은 규칙(최근 실거래 기준 + 1~3층 제외인데 최근 거래가 저층이면 중위가) */
function priceOf(s,p){p=p||prefs();if(!s)return null;const rc=s.recent||{};
 if(p.basis==='recent'&&rc.a){if(p.low===false&&rc.f!=null&&rc.f<=3)return {P:s.med/1e4,src:'med',lowFb:true};return {P:rc.a/1e4,src:'recent'}}
 return {P:s.med/1e4,src:'med'}}
/* 네이버 실측 */
let NV=null,nvTried=false;const subs=[];
function loadNaver(){if(nvTried)return;nvTried=true;const SD=window.SEOUL_DATA;
 NV=SD.naver||null;}
function commute(it){loadNaver();const n=NV&&NV.items&&NV.items[it.id];
 if(n&&n.ttuk&&n.bong&&n.ttuk.min!=null&&n.bong.min!=null){const far=n.ttuk.min>=n.bong.min?'ttuk':'bong';
  return {min:Math.max(n.ttuk.min,n.bong.min),src:'naver',far,tr:n[far].tr,date:n[far].date||'',at:n[far].at||'',ttuk:n.ttuk.min,bong:n.bong.min}}
 if(it.estMin!=null)return {min:it.estMin,src:'est'};return null}
const CM_LABEL={naver:'07:30 출발',est:'직선거리 추정'};/* v6-5: 값 옆 짧은 표기. 긴 문구는 COMMUTE.long */
/* ⚠ 규칙 (기존 #summary 주의 · #inspection 자동 점검 · #evaluate 단점 · #seoul 배지 조건을 한 곳에) */
const RULES={lowShare:.5,parkLow:1.0,vlHigh:300,age30Warn:5};
function risks(it,o){o=o||{};const p=o.prefs||prefs(),out=[];const add=(level,key,text)=>out.push({level,key,text});
 if(!it)return out;
 if(!it.inDb){add('warn','noDb','서울 후보 DB에 없음 · 자동 계산 제외');return out}
 const R=inRange(it);if(!R.length)add('warn','noRange','범위 안 면적대 없음(가격 비교 불가)');
 R.filter(s=>s.n<3).forEach(s=>add('warn','fewTrades:'+s.b,(SIZE[s.b]||s.b)+' 거래 '+s.n+'건 · 표본이 적어 가격이 흔들릴 수 있음'));
 const s=o.size!==undefined?o.size:rep(it);
 if(s&&s.low>=RULES.lowShare)add('warn','lowShare',(SIZE[s.b]||s.b)+' 1~3층 거래 비중 '+Math.round(s.low*100)+'% · 가격이 낮게 잡혔을 수 있음');
 if(s){const pr=priceOf(s,p),m=money(pr.P);if(pr.P>15)add('warn','over15','기준가 15억 초과 · 대출 상한이 더 낮음');
  if(m&&m.dsrWarn)add('warn','dsr','스트레스 DSR 40% 초과(연소득 기준)')}
 const c=o.commute!==undefined?o.commute:commute(it);
 if(c&&p.commuteMax&&c.min>p.commuteMax)add('warn','commute','통근 '+(c.src==='est'?'직선거리 추정 약 '+c.min+'분':(c.at||'07:30')+' 출발 '+c.min+'분')+' · 상한 '+p.commuteMax+'분 초과');
 else if(c&&c.src==='est')add('info','commuteEst','통근 직선거리 추정 약 '+c.min+'분(네이버 조회 전)');
 if(p.stationMax&&(!it.station||it.station.m>p.stationMax))add('warn','station',it.station?'역 '+it.station.m+'m · 상한 '+p.stationMax+'m 초과':'가까운 역 정보 없음');
 if(p.schoolMax&&(!it.school||it.school.m>p.schoolMax))add('warn','school',it.school?'초등학교 '+it.school.m+'m · 상한 '+p.schoolMax+'m 초과':'초등학교 정보 없음');
 if(p.minHh&&it.hhld&&it.hhld<p.minHh)add('warn','hhld',it.hhld+'세대 · 최소 '+p.minHh+'세대 미만');
 if(it.year){const y30=it.year+30;if(y30>Y+RULES.age30Warn)add('warn','age30','30년 도래 '+y30+'년(앞으로 '+(y30-Y)+'년) · 재건축은 먼 이야기');
  else if(y30>Y)add('info','age30','30년 도래 '+y30+'년(앞으로 '+(y30-Y)+'년)')}
 if(it.vlRat==null)add('info',it.landPerHh==null?'futNull':'vlNull',it.landPerHh==null?'미래가치 미확인(용적률·대지지분 없음)':'용적률 미확인 · 점수 제외');
 else if(it.vlRat>=RULES.vlHigh)add('warn','vlHigh','용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%')+' · 재건축 사업성 부담');
 else if(p.vlMax&&it.vlRat>p.vlMax)add('warn','vlMax','용적률 '+(window.BLDREF?BLDREF.txt(it,'vlRat'):Math.round(it.vlRat)+'%')+' · 상한 '+p.vlMax+'% 초과');
 if(it.pkPerHh!=null&&it.pkPerHh<RULES.parkLow)add('info','parking','세대당 주차 '+it.pkPerHh+'대');
 if(/주공|시영/.test(it.nm||'')&&it.year<=1990)add('info','rebuildStage','재건축 추진 단계 확인 필요');
 return out.sort((a,b)=>(a.level==='warn'?0:1)-(b.level==='warn'?0:1))}
const warnCount=it=>risks(it).filter(r=>r.level==='warn').length;
/* 다시 그리기: cmp:change · prefs:change · 기존 입력칸(input) · 네이버 데이터 도착 */
let q=0;function later(){if(q)return;q=setTimeout(()=>{q=0;subs.forEach(f=>{try{f()}catch(e){console.error(e)}})},40)}
function onRender(fn){subs.push(fn)}
const IDS=['cash','ltv','rate','reserve','rcTol'];
document.addEventListener('cmp:change',later);document.addEventListener('prefs:change',later);
document.addEventListener('input',e=>{const t=e.target;if(t&&(t.matches('[data-weight]')||IDS.includes(t.id)))later()});
if(window.CMP&&window.CMP.ready)window.CMP.ready.then(later);
Object.assign(MX,{esc,fmt,SIZE,ORDER,Y,prefs,money,pmtOf,inRange,rep,priceOf,commute,CM_LABEL,risks,warnCount,RULES,onRender,later,
 naver:()=>NV,basisLabel:b=>b==='recent'?'최근 실거래':'6개월 중위가'});
})();

;

/* v6 L-matrix T2-2: 비교표(매트릭스) #matrix. 열 = 비교 단지(window.CMP.items(), 최대 6)
   기본 5줄 + 펼침 그룹 4개(가격 위치/생활/미래/리스크). 줄마다 최고값 굵게(.mx-best) · 최저값 연한 빨강(.mx-worst) · 추정값 회색(.mx-est)
   '최고/최저'는 그 줄에서 좋은 쪽/나쁜 쪽(가격·통근·거리는 낮을수록 좋음) */
(()=>{const MX=window.MX,C=window.CMP,box=document.getElementById('matrix');
if(!MX||!C||!box)return;
const {esc,fmt,SIZE}=MX;
const GL={1:['① 바로 가능','b-blue'],2:['② 조금 부족','b-grey'],3:['③ 예산 초과','b-red']};
/* 기존 4개 단지 수동 조사(2026-12-04, #price 표·KB 표). 있는 단지만 표시 */
const MANUAL=window.REPORT_DATA.legacy.matrixNotes;
const open=new Set();
const won=n=>Math.round(n).toLocaleString()+'만원';
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
const dd=d=>d?String(d).slice(2).replace(/-/g,'.'):'';
/* 단지별 계산 묶음 */
function ctx(its){const p=MX.prefs();
 const list=its.map(it=>{const a=(()=>{try{return C.autoScore(it)}catch(e){return null}})();
  const s=MX.rep(it),pr=MX.priceOf(s,p),m=pr?MX.money(pr.P):null,cm=MX.commute(it),rk=MX.risks(it,{prefs:p,size:s,commute:cm});
  return {it,a,s,pr,m,cm,rk,man:C.manualScore?C.manualScore(it):null}});
 list.filter(x=>x.a).sort((x,y)=>y.a.score-x.a.score).forEach((x,i)=>{x.rank=i+1});
 return {p,list}}
/* 줄 정의: v(숫자, 비교용) · h(html) · est(추정) · dir(+1 높을수록 좋음, -1 낮을수록 좋음, 0 비교 안 함) */
const BASIC=[
 {k:'score',l:'종합 점수·순위',dir:1,f:x=>{if(!x.a)return {h:'<span class="mx-na">자동 점수 없음</span>'+man(x)};
  const g=x.m?GL[x.m.grp]:null;return {v:x.a.score,h:'<span class="mx-v">'+x.a.score.toFixed(1)+'</span> <span class="mx-rank">'+x.rank+'위</span>'+(g?' <span class="tag '+g[1]+'">'+g[0]+'</span>':'')+man(x)}}},
 {k:'price',l:'기준가 (대표 면적)',dir:-1,f:x=>{if(!x.s)return {h:'<span class="mx-na">범위 안 면적대 없음</span>'};const n=x.s.n;
  return {v:x.pr.P,h:'<span class="mx-v">'+fmt(x.pr.P)+'</span><small class="mx-sub">'+(SIZE[x.s.b]||x.s.b)+' · '+(x.pr.src==='recent'?'최근 실거래':'6개월 중위')+(x.pr.lowFb?'(최근 저층→중위)':'')+'</small><span class="tag '+(n<3?'warn':'b-grey')+' mx-n">'+(n<3?'⚠ ':'')+'거래 '+n+'건</span>'}}},
 {k:'money',l:'부족/잔여 · 월 원리금',dir:1,f:x=>x.m?{v:x.m.margin,h:sig(x.m.margin)+'<small class="mx-sub">필요 '+fmt(x.m.need)+' · 대출 '+fmt(x.m.loan)+' · 월 '+won(x.m.pmt)+'</small>'+(x.m.dsrWarn?'<span class="tag warn">DSR 40% 초과</span>':'')}:{h:'—'}},
 {k:'commute',l:'통근 (먼 목적지)',dir:-1,f:x=>{const c=x.cm;if(!c)return {h:'—'};const over=x.p.commuteMax&&c.min>x.p.commuteMax;
  return {v:c.min,est:c.src==='est',h:'<span class="tag cl-cm '+(c.src==='naver'?'b-green':'b-grey')+'"'+(window.COMMUTE?' title="'+esc(COMMUTE.full(c))+'"':'')+'>'+MX.CM_LABEL[c.src]+'</span> <span class="mx-v">'+(c.src==='est'?'약 ':'')+c.min+'분</span>'+(over?' <span class="tag warn">상한 '+x.p.commuteMax+'분 초과</span>':'')+
  '<small class="mx-sub"'+(c.src==='naver'&&window.COMMUTE&&COMMUTE.full?' title="'+esc(COMMUTE.full(c))+'"':'')+'>'+(c.ttuk!=null?'뚝섬 '+c.ttuk+' · 봉은사 '+c.bong+'분':'직선거리로 만든 대략값')+'</small>'}}},
 {k:'future',l:'미래가치 점수',dir:1,f:x=>{if(!x.a)return {h:'—'};if(x.a.s5[0]==null)return {est:true,h:'<span class="mx-na" title="용적률·대지지분이 모두 없어 미래가치를 매기지 않고 종합 점수에서 뺀">미확인(용적률·대지지분 없음)</span>'};const mt=window.BLDREF?BLDREF.missTxt(x.a,'fut'):(x.it.vlRat==null?'용적률 미확인 · 점수 제외':'');return {v:x.a.s5[0],est:!!mt,h:'<span class="mx-v">'+x.a.s5[0].toFixed(1)+'</span><small> / 10</small>'+(mt?'<small class="mx-sub">'+mt+'</small>':'')}}}];
/* 어린이집 한 곳: 이름 · 거리 / 유형 · 정원·현원 / 보육 유형 태그(일반 제외, 연장·야간·시간제·휴일 등) */
function mxCc(CC,q,type){const e=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));const sp=String(q.spec||'').split(',').map(s=>s.trim()).filter(s=>s&&s!=='일반');const cap=CC.num(q.cap),cur=CC.num(q.cur);
 return '<div class="mx-cc"><span class="mx-cc-nm">'+e(q.nm||'')+'</span> <small>'+CC.dist(q.m)+'</small><small class="mx-sub">'+[type?e(type):'',cap!=null?'정원 '+cap:'',cur!=null?'현원 '+cur:''].filter(Boolean).join(' · ')+'</small>'+(sp.length?'<span class="mx-cc-tg">'+sp.map(s=>'<i'+(/연장|야간|24시간/.test(s)?' class="ext"':'')+'>'+e(s)+'</i>').join('')+'</span>':'')+'</div>'}
function man(x){return x.man?'<small class="mx-sub mx-est">수동 평가 '+x.man.score.toFixed(1)+' · 2026-12-04</small>':''}
const GROUPS=[
 {g:'price',l:'가격 위치',rows:[
  {l:'최근 거래와 차이',dir:0,f:x=>{const rc=x.s&&x.s.recent;if(!rc||!rc.a)return {h:'—'};const d=(rc.a-x.s.med)/x.s.med*100;
   return {h:fmt(rc.a/1e4)+' <small>('+(d>=0?'+':'')+d.toFixed(1)+'% vs 중위)</small><small class="mx-sub">'+dd(rc.d)+' · '+rc.f+'층</small>'}}},
  {l:'저층(1~3층) 비중',dir:-1,f:x=>x.s&&x.s.low!=null?{v:x.s.low,h:Math.round(x.s.low*100)+'%'}:{h:'—'}},
  {l:'범위 밖 면적대',dir:0,f:x=>{const o=(x.it.sizes||[]).filter(s=>s.inRange===false);return {h:o.length?o.map(s=>(SIZE[s.b]||s.b)+' '+fmt(s.med/1e4)+'('+s.n+'건)').join('<br>'):'—'}}},
  {l:'전세가율',dir:0,f:x=>{const M=x.it.origKey&&MANUAL[x.it.origKey],b=x.s&&x.s.b,v=M&&b&&M.jr[b];return v?{est:true,h:esc(v)+'<small class="mx-sub">'+esc(SIZE[b])+' · 2026-12-04 조사</small>'}:{h:'<span class="mx-na">자료 없음</span>'}}},
  {l:'KB 시세',dir:0,f:x=>{const M=x.it.origKey&&MANUAL[x.it.origKey],b=x.s&&x.s.b,v=M&&M.kb&&b&&M.kb[b];return v?{est:true,h:esc(v)}:{h:'<span class="mx-na">자료 없음</span>'}}}]},
 {g:'life',l:'생활',rows:[
  {l:'역 · 도보',dir:-1,f:x=>{const s=x.it.station;return s&&s.m!=null?{v:s.m,h:esc(s.n)+'<small class="mx-sub">'+s.m+'m · 도보 약 '+Math.max(1,Math.round(s.m/80))+'분</small>'}:{h:'—'}}},
  {l:'초등학교',dir:-1,f:x=>{const s=x.it.school;return s&&s.m!=null?{v:s.m,h:s.m+'m<small class="mx-sub">'+esc(String(s.n).replace(/^서울/,''))+'</small>'}:{h:'—'}}},
  {l:'어린이집·유치원(500m)',dir:1,f:x=>x.it.ps3!=null?{v:x.it.ps3,h:x.it.ps3+'곳'}:{h:'—'}},
   {l:'국공립 어린이집(500m)',dir:1,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c||c.pub500==null)return {h:CC&&CC.done&&!CC.ok?'<span class="mx-na">공시 데이터 준비 중</span>':'—'};const p=c.pubNear;return {v:+c.pub500,h:c.pub500+'곳'+(p&&CC.num(p.m)!=null?'<small class="mx-sub">가장 가까운 곳 '+CC.dist(p.m)+(c.pub1k!=null?' · 1km 안 '+c.pub1k+'곳':'')+'</small>':'')}}},
  {l:'국공립 가까운 3곳',dir:0,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c)return {h:CC&&CC.done&&!CC.ok?'<span class="mx-na">공시 데이터 준비 중</span>':'—'};const L=(Array.isArray(c.pubList)&&c.pubList.length?c.pubList:c.pubNear?[c.pubNear]:[]).slice(0,3);if(!L.length)return {h:'<span class="mx-na">2km 안 없음</span>'};return {h:L.map(q=>mxCc(CC,q)).join('')}}},
  {l:'가장 가까운 어린이집',dir:0,f:x=>{const CC=window.CHILDCARE,c=CC&&CC.get(x.it.id);if(!c||!c.near)return {h:'—'};return {h:mxCc(CC,c.near,c.near.type)}}},
  {l:'세대당 주차',dir:1,f:x=>{const h=window.BLDREF?BLDREF.html(x.it,'pk'):null;return x.it.pkPerHh!=null?{v:x.it.pkPerHh,h:h||x.it.pkPerHh+'대'}:{h:h||'<span class="mx-na">미확인</span>'}}},
  {l:'세대수',dir:1,f:x=>x.it.hhld?{v:x.it.hhld,h:x.it.hhld.toLocaleString()+'세대'}:{h:'—'}}]},
 {g:'future',l:'미래',rows:[
  {l:'연식 · 30년 도래',dir:0,f:x=>x.it.year?{h:x.it.year+'년 <small>('+(MX.Y-x.it.year)+'년차)</small><small class="mx-sub">30년 도래 '+(x.it.year+30)+'년</small>'}:{h:'—'}},
  {l:'용적률',dir:-1,f:x=>{const h=window.BLDREF?BLDREF.html(x.it,'vlRat'):null;return x.it.vlRat!=null?{v:x.it.vlRat,h:h||Math.round(x.it.vlRat)+'%'}:{h:h||'<span class="mx-na">미확인</span>'}}},
  {l:'세대당 대지(추정)',dir:1,f:x=>x.it.landPerHh!=null?{v:x.it.landPerHh,est:true,h:x.it.landPerHh+'㎡ <small>('+(x.it.landPerHh/3.3058).toFixed(1)+'평)</small>'}:{h:'<span class="mx-na">미확인</span>'}}]},
 {g:'risk',l:'리스크',rows:[
  {l:'⚠ 상세',dir:0,f:x=>({h:x.rk.length?'<ul class="mx-risk">'+x.rk.map(r=>'<li class="mx-r-'+r.level+'">'+(r.level==='warn'?'⚠ ':'· ')+esc(r.text)+'</li>').join('')+'</ul>':'<span class="mx-na">자동 점검 약점 없음</span>'})}]}];
/* 한 줄 그리기: 최고·최저 표시 */
function row(def,c,cls,hidden){const cells=c.list.map(x=>{try{return def.f({...x,p:c.p})}catch(e){console.error(e);return {h:'—'}}});
 let hi=null,lo=null;if(def.dir){const vs=cells.map(z=>z.v).filter(v=>Number.isFinite(v));
  if(vs.length>=2&&Math.max(...vs)!==Math.min(...vs)){hi=def.dir>0?Math.max(...vs):Math.min(...vs);lo=def.dir>0?Math.min(...vs):Math.max(...vs)}}
 return '<tr class="'+(cls||'')+'"'+(hidden?' hidden':'')+'><th scope="row" class="mx-k">'+def.l+'</th>'+cells.map(z=>'<td class="mx-c'+(hi!=null&&z.v===hi?' mx-best':'')+(lo!=null&&z.v===lo?' mx-worst':'')+(z.est?' mx-est':'')+'">'+z.h+'</td>').join('')+'</tr>'}
function head(c){return '<thead><tr><th class="mx-k mx-corner" scope="col">단지</th>'+c.list.map(x=>{const it=x.it,w=x.rk.filter(r=>r.level==='warn').length;
 return '<th scope="col" class="mx-c mx-h '+esc(it.cls)+'"><span class="mx-nm"><i class="cx-dot"></i>'+esc(it.name)+'</span><small class="mx-sub">'+esc([it.gu,it.dong].filter(Boolean).join(' '))+'</small>'+
 (w?'<button type="button" class="mx-warn" data-mx-open="risk" title="⚠ 상세 펼치기">⚠ '+w+'</button>':'<span class="mx-ok">⚠ 0</span>')+'</th>'}).join('')+'</tr></thead>'}
function render(){const its=(C.items()||[]).slice(0,C.MAX||6);
 const p=MX.prefs(),link=document.getElementById('pfMust')?'#pfMust':'#prefs';
 const top='<div class="mx-top"><h3 class="mx-title">비교표 <span class="tag b-blue">'+its.length+'개 단지</span></h3><span class="mx-basis">기준: <b>'+MX.basisLabel(p.basis)+'</b> <a href="'+link+'">[바꾸기]</a></span></div>';
 if(!its.length){box.innerHTML=top+'<div class="rc-empty">'+(C.loaded?'비교할 단지가 없습니다. 맨 위 <a href="#cmpPick">비교할 단지 고르기</a>나 <a href="#seoul">서울 후보 단지</a>의 \'비교 담기\'로 단지를 넣으세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const c=ctx(its);let body='<tbody>'+BASIC.map(d=>row(d,c,'mx-basic')).join('')+'</tbody>';
 GROUPS.forEach(G=>{const on=open.has(G.g);
  body+='<tbody class="mx-grp" data-g="'+G.g+'"><tr class="mx-gh"><th colspan="'+(its.length+1)+'" scope="rowgroup"><button type="button" class="mx-tog" data-mx-tog="'+G.g+'" aria-expanded="'+on+'">'+(on?'▾ ':'▸ ')+G.l+' <small>('+G.rows.length+'줄)</small></button></th></tr>'+G.rows.map(d=>row(d,c,'mx-sub-row',!on)).join('')+'</tbody>'});
 box.innerHTML=top+'<div class="mx-wrap" style="--mx-n:'+Math.min(2,its.length)+'"><table class="mx-tbl" data-n="'+its.length+'" style="--mx-cols:'+its.length+'">'+head(c)+body+'</table></div>'}
box.addEventListener('click',e=>{const t=e.target.closest('[data-mx-tog],[data-mx-open]');if(!t)return;
 const g=t.dataset.mxTog||t.dataset.mxOpen;if(t.dataset.mxTog&&open.has(g))open.delete(g);else open.add(g);render();
 if(t.dataset.mxOpen){const r=box.querySelector('[data-g="'+g+'"]');if(r&&r.scrollIntoView)r.scrollIntoView({block:'nearest'})}});
MX.renderMatrix=render;MX.ctx=ctx;
MX.onRender(render);render();
if(window.CHILDCARE&&CHILDCARE.ready)CHILDCARE.ready.then(()=>{try{render()}catch(e){console.error(e)}})})();

;

/* v6 L-matrix T2-3: 핵심 결론 카드 3장(#summary). 종합 1위 / 바로 살 수 있는 최저가 / 통근 최단 + ⚠ 요약
   기존 #summary 자동 블록(#cmpSummary)을 대체. '기존 4개 단지 메모'(#cmpMemo) 접힘 블록은 그대로 두고 표시 조건만 이어받음
   계산은 비교표와 같은 MX 도우미(자금 PREFS.money, 기준가 PREFS.basis, 통근 실측 우선) */
(()=>{const MX=window.MX,C=window.CMP,box=document.getElementById('ccBox');
if(!MX||!C||!box)return;
const {esc,fmt,SIZE}=MX;
const sig=d=>'<span class="'+(d<0?'val-minus':'val-plus')+'"><span class="sign">'+(d<0?'부족':'잔여')+'</span> '+fmt(Math.abs(d))+'</span>';
function card(tag,cls,big,it,small,extra){return '<div class="card cc-card"><span class="tag'+(cls?' '+cls:'')+'">'+tag+'</span><span class="big">'+big+'</span>'+
 (it?'<span class="kpi-name '+esc(it.cls)+'"><i class="cx-dot"></i>'+esc(it.name)+'</span>':'')+'<small>'+small+'</small>'+(extra||'')+'</div>'}
function render(){const its=C.items()||[];
 const h=document.querySelector('#summary > h2');if(h)h.textContent='핵심 결론 · 선택 단지 '+its.length+'개';
 const memo=document.getElementById('cmpMemo');if(memo)memo.hidden=!its.some(it=>it.curated);
 if(!its.length){box.innerHTML='<div class="rc-empty">'+(C.loaded?'비교할 단지가 없습니다. <a href="#cmpPick">비교할 단지 고르기</a>에서 담으세요.':'후보 데이터를 불러오는 중입니다.')+'</div>';return}
 const p=MX.prefs(),c=MX.ctx(its),L=c.list;
 /* 1) 종합 1위 */
 const best=L.filter(x=>x.a).sort((a,b)=>b.a.score-a.a.score)[0];
 /* 2) 바로 살 수 있는 최저가: 범위 안 모든 면적대 × 내 조건 기준가 */
 const bands=[];L.forEach(x=>MX.inRange(x.it).forEach(s=>{const pr=MX.priceOf(s,p);bands.push({it:x.it,s,pr,m:MX.money(pr.P)})}));
 const buy=bands.filter(b=>b.m.grp===1).sort((a,b)=>a.pr.P-b.pr.P)[0];
 const near=bands.slice().sort((a,b)=>b.m.margin-a.m.margin)[0];
 /* 3) 통근 최단(네이버 07:30 출발 기준 > 직선거리 추정) */
 const cm=L.filter(x=>x.cm).sort((a,b)=>a.cm.min-b.cm.min||((a.cm.src==='est')-(b.cm.src==='est')))[0];
 const bl=p.basis==='recent'?'최근 실거래':'6개월 중위';
 let html='<div class="cc-grid">';
 html+=best?card('종합 1위','b-blue',best.a.score.toFixed(1)+'<small> 점</small>',best.it,(best.s?(SIZE[best.s.b]||best.s.b)+' '+fmt(best.pr.P)+' · '+sig(best.m.margin):'')+(best.man?' · <span class="cc-man">수동 평가 '+best.man.score.toFixed(1)+'(2026-12-04)</span>':''))
  :card('종합 1위','','-',null,'자동 점수를 낼 수 있는 단지가 없습니다');
 html+=buy?card('바로 살 수 있는 최저가','',fmt(buy.pr.P),buy.it,(SIZE[buy.s.b]||buy.s.b)+' '+bl+' · 거래 '+buy.s.n+'건'+(buy.s.n<3?' ⚠':'')+' · '+sig(buy.m.margin)+' · 월 '+Math.round(buy.m.pmt).toLocaleString()+'만원')
  :card('바로 살 수 있는 최저가','b-red','없음',near?near.it:null,near?'가장 가까운 '+(SIZE[near.s.b]||near.s.b)+' '+fmt(near.pr.P)+' · '+sig(near.m.margin):'범위 안 면적대 가격 없음');
 html+=cm?card('통근 최단','',(cm.cm.src==='est'?'약 ':'')+cm.cm.min+'<small> 분</small>',cm.it,(cm.cm.src==='est'?'직선거리 추정(네이버 조회 전 대략값)':'네이버 평일 '+(cm.cm.at||'07:30')+' 출발 기준')+' · 뚝섬역·봉은사역 중 먼 곳')
  :card('통근 최단','','-',null,'통근 정보 없음');
 html+='</div>';
 /* ⚠ 요약: 단지별 ⚠ 개수 + 앞의 2개 */
 const ws=L.map(x=>({x,w:x.rk.filter(r=>r.level==='warn')})).filter(o=>o.w.length).sort((a,b)=>b.w.length-a.w.length);
 html+='<div class="note cc-warn"><b>⚠ 요약</b> · '+(ws.length?'단지별 확인할 점 (전체는 <a href="#matrix" data-cc-risk>비교표 리스크</a>)':'자동 점검에서 걸린 단지가 없습니다.')+
  (ws.length?'<ul class="cmp-warn">'+ws.map(o=>'<li><span class="'+esc(o.x.it.cls)+'"><i class="cx-dot"></i><b>'+esc(o.x.it.name)+'</b></span> ⚠ '+o.w.length+' · '+o.w.slice(0,2).map(r=>esc(r.text)).join(' / ')+(o.w.length>2?' 외 '+(o.w.length-2)+'개':'')+'</li>').join('')+'</ul>':'')+
  '<p class="small">순위·점수 상세는 <a href="#matrix">비교표</a>와 <a href="#evaluate">점수 상세</a>에서. 기준: '+bl+' · 내 조건 자금(모든 섹션과 같은 식).</p></div>';
 box.innerHTML=html}
box.addEventListener('click',e=>{if(e.target.closest('[data-cc-risk]')){const b=document.querySelector('#matrix [data-mx-tog="risk"][aria-expanded="false"]');if(b)b.click()}});
MX.renderCards=render;MX.onRender(render);render()})();

;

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
function inspNote(){return '<p class="small ts-rule">⚠ 자동 점검(비교표·핵심 결론·점수 상세·서울 후보와 같은 규칙, <a href="#prefs">내 조건</a> 기준): '+rule()+'. ⚠ 없이 적힌 항목(통근 추정, 용적률 미확인 등)은 참고. 통근은 네이버 평일 07:30 출발 기준 → 없으면 직선거리 추정.</p>'}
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
  '<br><small>매수 후보 = 지금 비교 단지 '+(C.items()||[]).length+'개의 면적대 · 대출·부족액은 <a href="#prefs">내 조건</a>(보유+예비자금) 기준으로 <a href="#money">자금계획</a>·비교표와 같은 값. 아래 \'최초 매수 후 잔여 현금\'은 예비자금을 빼고 수리비를 더 뺀 갈아타기 전용 계산입니다.</small>'}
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
 const p=wrap.nextElementSibling;if(p&&p.matches('p.small'))p.innerHTML='표시 규칙(비교표·점수·지도·서울 후보 공통): <b>네이버 지도 대중교통 평일 07:30 출발 기준</b>'+(window.COMMUTE&&COMMUTE.fullNote?COMMUTE.fullNote():'')+' → 없으면 직선거리 추정(회색, 실제와 크게 다를 수 있음). 심야·새벽 전용·맞춤 버스(N○○, 8○○○ 등)처럼 출근 시간에 탈 수 없는 경로는 뺐습니다.'}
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
  const m=x.it.origKey&&MAN[x.it.origKey]&&b&&MAN[x.it.origKey][b];
  if(m)return '<td class="mx-c mx-est">12개월 '+m[0]+'건 · 최근 3개월 '+m[1]+'건<small class="mx-sub">'+esc(MX.SIZE[b]||b)+' · 2026-12-04 조사</small></td>';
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
  '<div class="'+lv(!w.length,w.length>=3)+'"><dt>손해 안 보나</dt><dd>'+keep+'</dd></div></dl>'+
  '<div class="ts-dc-ck"><b>현장 확인</b><ol>'+ck.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol></div></article>'}
function TSR_badge(it,rk){return window.TSR?TSR.badge(it,{rk}):'⚠ '+rk.filter(r=>r.level==='warn').length}
function render(){const its=(C.items()||[]).slice(0,C.MAX||6);
 if(!its.length){box.innerHTML='';box.hidden=true;return}box.hidden=false;
 const c=MX.ctx(its),L=c.list.map(x=>Object.assign(x,{p:c.p})).sort((a,b)=>(a.rank||99)-(b.rank||99));
 box.innerHTML='<div class="ts-dc-head"><h3>결정 카드 <span class="tag b-blue">'+its.length+'개 단지</span></h3><small>3줄 요약 · 기준 '+esc(TS.bl())+' · 부족액·통근·⚠는 비교표와 같은 값'+(its.length>1?' · 옆으로 넘겨 보기':'')+'</small></div>'+
  '<div class="ts-dc-row">'+L.map(card).join('')+'</div>'}
MX.onRender(render);render();window.TSCARD={render};
})();

;

/* v6 T4-1: 시세 추세 차트(#trendChart) · window.TREND
   - 자료: data.json의 seoul.trend
   - 비교 단지(window.CMP.items())별 면적대 분기 중위가 선 + 분기 거래 수 막대(SVG, 외부 라이브러리 없음)
   - 기본 면적대 = 대표 면적대(CMPV.pick → SD.sdPickSize, #money·비교표와 같은 식). 단지별 선택은 이 화면 안에서만 유지
   - 거래 3건 미만 분기 = 속 빈 점 + '거래 적음'. 표 대안은 차트 아래 접힌 표 */
(()=>{const TR=window.TREND=window.TREND||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eok=m=>m==null?'—':(m/1e4).toFixed(2)+'억';
const LOW=3, ORDER={'59':1,'70':2,'84':3,'90+':4};
const LBL={'59':'59㎡급','70':'70㎡급','84':'84㎡급','90+':'90㎡ 초과'};
let data=null,loading=null,failed=false,lastW=0,tblOpen=false;const sel={};
const box=()=>document.getElementById('trendChart');

function load(){data=window.SEOUL_DATA.trend;return Promise.resolve(data)}

/* 대표 면적대(비교표·#money와 같은 식) */
function rep(it){try{const V=window.CMPV;let s=V&&V.pick?V.pick(it):null;
 const S=window.SD;if(!s&&S){s=S.sdPickSize(it,{...S.money(),minArea:59});
  if(!s){const r=(it.sizes||[]).filter(x=>x.inRange!==false).sort((a,b)=>a.med-b.med)[0];if(r)s=r}}
 return s&&s.b?String(s.b):null}catch(e){return null}}
function buckets(id){const o=data&&data.items&&data.items[id];return o?Object.keys(o).filter(b=>(o[b]||[]).some(x=>x&&x.med!=null)).sort((a,b)=>(ORDER[a]||9)-(ORDER[b]||9)):[]}
function pickB(it){const bs=buckets(it.id);if(!bs.length)return null;const r=rep(it);
 if(sel[it.id]&&bs.includes(sel[it.id]))return sel[it.id];if(r&&bs.includes(r))return r;
 const o=data.items[it.id];return bs.slice().sort((a,b)=>o[b].reduce((s,x)=>s+(x.n||0),0)-o[a].reduce((s,x)=>s+(x.n||0),0))[0]}
/* 한 단지·면적대의 분기별 값: periods 순서 배열 [{p,med,n}|null] */
function series(id,b){const P=(data&&data.periods)||[];const arr=(data&&data.items&&data.items[id]&&data.items[id][b])||[];
 const m=new Map(arr.filter(x=>x&&x.med!=null).map(x=>[x.p,x]));return P.map(p=>m.get(p)||null)}
const short=p=>String(p).replace(/^20(\d\d)Q(\d)$/,"$1'Q$2");
function niceStep(r){const raw=r/4;const pow=Math.pow(10,Math.floor(Math.log10(raw)));for(const k of [1,2,2.5,5,10])if(raw<=k*pow)return k*pow;return 10*pow}

function svg(rows,W){const P=data.periods,n=P.length,narrow=W<560;
 const H=narrow?300:340,L=narrow?40:52,R=12,T=26,BH=narrow?44:54,G=36,plotB=H-BH-G-18;
 const pw=W-L-R,slot=pw/n,x=i=>L+slot*(i+.5);
 const vals=[];rows.forEach(r=>r.s.forEach(v=>v&&vals.push(v.med/1e4)));
 let lo=Math.min(...vals),hi=Math.max(...vals);if(hi-lo<.5){lo-=.25;hi+=.25}
 const st=niceStep(hi-lo);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;
 const y=v=>T+(hi-v)/(hi-lo)*(plotB-T);
 const nMax=Math.max(1,...rows.flatMap(r=>r.s.map(v=>v?v.n:0)));const b0=H-18,bTop=b0-BH,by=c=>b0-c/nMax*BH;
 let g='';
 /* 최근 분기: 신고 기한 때문에 덜 찬 값 → 옅은 띠 */
 g+=`<rect class="tr-pend" x="${(L+slot*(n-1)).toFixed(1)}" y="${T-14}" width="${slot.toFixed(1)}" height="${(b0-T+14).toFixed(1)}"/>`;
 g+=`<text class="tr-note" x="${(L+slot*(n-.5)).toFixed(1)}" y="${T-4}" text-anchor="middle">${narrow?'집계중':'신고 집계 중'}</text>`;
 g+=`<text class="tr-note" x="${x(0).toFixed(1)}" y="${T-4}" text-anchor="middle">12월만</text>`;
 for(let v=lo;v<=hi+1e-9;v+=st){const yy=y(v).toFixed(1);g+=`<line class="tr-grid" x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}"/><text class="tr-ax" x="${L-6}" y="${(+yy+4).toFixed(1)}" text-anchor="end">${+v.toFixed(2)}억</text>`}
 const every=slot<30?2:1;
 P.forEach((p,i)=>{if(i%every&&i!==n-1)return;g+=`<text class="tr-ax" x="${x(i).toFixed(1)}" y="${(plotB+16).toFixed(1)}" text-anchor="middle">${esc(short(p))}${i===0?'*':''}</text>`});
 /* 거래 수 막대(작게) */
 g+=`<line class="tr-base" x1="${L}" x2="${W-R}" y1="${b0}" y2="${b0}"/><text class="tr-ax" x="${L-6}" y="${bTop+4}" text-anchor="end">${nMax}건</text><text class="tr-ax" x="${L-6}" y="${b0}" text-anchor="end">0</text>`;
 const k=rows.length,bw=Math.max(1.5,slot*.72/Math.max(1,k));
 rows.forEach((r,j)=>{let bars='';r.s.forEach((v,i)=>{if(!v||!v.n)return;const bx=x(i)-slot*.36+j*bw;
  bars+=`<rect x="${bx.toFixed(1)}" y="${by(v.n).toFixed(1)}" width="${(bw-.6).toFixed(1)}" height="${(b0-by(v.n)).toFixed(1)}"><title>${esc(r.it.label)} ${esc(LBL[r.b]||r.b)} ${esc(P[i])} 거래 ${v.n}건</title></rect>`});
  g+=`<g class="tr-bar ${esc(r.it.cls)}">${bars}</g>`});
 /* 선 + 점 */
 rows.forEach(r=>{const pts=r.s.map((v,i)=>v?[x(i),y(v.med/1e4),v,i]:null).filter(Boolean);
  const d=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join('');
  let dots='';pts.forEach(([px,py,v,i])=>{const low=v.n<LOW;
   const tip=`${r.it.label} · ${LBL[r.b]||r.b} · ${P[i]} · 중위 ${eok(v.med)} · ${v.n}건${low?' · 거래 적음':''}${i===0?' · 12월만':''}${i===n-1?' · 신고 집계 중':''}`;
   dots+=`<circle class="${low?'tr-low':''}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${narrow?3.5:4.2}" tabindex="0" data-tip="${esc(tip)}"><title>${esc(tip)}</title></circle>`});
  g+=`<g class="tr-line ${esc(r.it.cls)}" data-id="${esc(r.it.id)}"><path d="${d}"/>${dots}</g>`});
 g+=`<text class="tr-ax" x="${W-R}" y="${(bTop-6).toFixed(1)}" text-anchor="end">막대 = 분기 거래 수</text>`;
 return `<svg class="tr-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="비교 단지 면적대별 분기 중위 거래가 추세와 거래 수(자세한 값은 아래 표)">${g}</svg>`}

function table(rows){const P=data.periods,n=P.length;
 const head=rows.map(r=>`<th><i class="tr-sw ${esc(r.it.cls)}"></i>${esc(r.it.label)} ${esc(LBL[r.b]||r.b)}</th>`).join('');
 const body=P.slice().reverse().map((p,ri)=>{const i=n-1-ri;
  const c=rows.map(r=>{const v=r.s[i];if(!v)return '<td class="tr-na">거래 없음</td>';
   return `<td><b>${eok(v.med)}</b> (${v.n}건)${v.n<LOW?' <span class="tag warn">거래 적음</span>':''}</td>`}).join('');
  const note=i===0?' <small>12월만</small>':i===n-1?' <small>신고 집계 중</small>':'';
  return `<tr><th scope="row">${esc(p)}${note}</th>${c}</tr>`}).join('');
 return `<details class="tr-tbl"${tblOpen?' open':''}><summary>표로 보기 · 분기별 중위가(거래 수)</summary><div class="tr-scroll"><table class="tbl"><thead><tr><th>분기</th>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`}

function render(){const el=box();if(!el)return;
 const C=window.CMP;const items=C&&C.items?C.items():[];
 if(!data){el.innerHTML=`<h3 class="tr-h">시세 추세 · 분기 중위가</h3><p class="small tr-msg">${failed?'추세 자료(data/seoul/trend.json)를 불러오지 못했습니다.':'추세 자료를 불러오는 중…'}</p>`;if(!failed&&!loading)load().then(render);return}
 const det=el.querySelector('details.tr-tbl');if(det)tblOpen=det.open;
 const rows=[],none=[];
 items.forEach(it=>{const b=pickB(it);if(!b){none.push(it);return}const s=series(it.id,b);if(s.some(Boolean))rows.push({it,b,s,bs:buckets(it.id),rep:rep(it)});else none.push(it)});
 const W=Math.max(300,Math.min(960,Math.floor((el.clientWidth||640))));lastW=W;
 const legend=rows.map(r=>`<label class="tr-lg ${esc(r.it.cls)}"><i class="tr-sw"></i><span>${esc(r.it.label)}</span><select data-tr-id="${esc(r.it.id)}" aria-label="${esc(r.it.label)} 면적대">${r.bs.map(b=>`<option value="${esc(b)}"${b===r.b?' selected':''}>${esc(LBL[b]||b)}${b===r.rep?' (대표)':''}</option>`).join('')}</select></label>`).join('');
 const nb=data.buckets||{};const bNote=Object.keys(nb).map(b=>LBL[b]===nb[b]?nb[b]:`${LBL[b]||b} ${nb[b]}`).join(', ');
 const last=data.periods[data.periods.length-1];
 el.innerHTML=`<h3 class="tr-h">시세 추세 · 분기 중위가 <small>${esc(data.from)}~${esc(data.to)} · 기준 ${esc(data.generatedAtKST||String(data.generatedAt||'').slice(0,10))}</small></h3>`+
  (rows.length?`<div class="tr-legend">${legend}</div><div class="tr-wrap">${svg(rows,W)}<div class="tr-tip" hidden></div></div>`:`<p class="small tr-msg">${items.length?'비교 단지의 분기 거래 자료가 없습니다.':'비교 단지를 담으면 추세가 나옵니다.'}</p>`)+
  `<p class="small tr-key"><span><i class="tr-dot"></i>거래 3건 이상</span><span><i class="tr-dot tr-o"></i>거래 적음(3건 미만)</span><span><i class="tr-bk"></i>분기 거래 수</span></p>`+
  (none.length?`<p class="small">추세 자료 없음: ${none.map(it=>esc(it.label)).join(', ')} (서울 후보 DB 밖이거나 3년간 거래 없음)</p>`:'')+
  (rows.length?table(rows):'')+
  `<p class="small">국토교통부 아파트 매매 실거래(해제·직거래 제외) 면적대별 분기 중위가(전용 ${esc(bNote)}). 거래 없는 분기는 건너뛰고 이음. <b>*${esc(data.periods[0])}는 ${esc(data.from)} 한 달만</b>, <b>${esc(last)}는 신고 기한(계약 후 30일) 때문에 아직 덜 찬 값</b>이라 건수가 늘고 중위가가 바뀔 수 있음. 거래 3건 미만 분기는 속 빈 점(대표성 낮음). 기본 면적대는 비교표·자금 계산과 같은 대표 면적대(내 조건에 따라 바뀜). 자료 기준 ${esc(data.generatedAtKST||'')} KST.</p>`}

let q=0;function later(){if(q)return;q=setTimeout(()=>{q=0;try{render()}catch(e){console.error(e)}},60)}
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('#trendChart select[data-tr-id]');if(!s)return;sel[s.dataset.trId]=s.value;later()});
function tipAt(c){const el=box();const tip=el&&el.querySelector('.tr-tip');if(!tip)return;if(!c){tip.hidden=true;return}
 const w=el.querySelector('.tr-wrap').getBoundingClientRect(),r=c.getBoundingClientRect();tip.textContent=c.dataset.tip;tip.hidden=false;
 const tw=tip.offsetWidth;let lx=r.left-w.left+r.width/2-tw/2;lx=Math.max(0,Math.min(w.width-tw,lx));tip.style.left=lx+'px';tip.style.top=(r.top-w.top-tip.offsetHeight-6)+'px'}
['mouseover','focusin'].forEach(t=>document.addEventListener(t,e=>{const c=e.target.closest&&e.target.closest('#trendChart circle[data-tip]');if(c)tipAt(c)}));
['mouseout','focusout'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('#trendChart circle[data-tip]'))tipAt(null)}));
document.addEventListener('cmp:change',later);document.addEventListener('prefs:change',later);
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const el=box();if(el&&Math.abs((el.clientWidth||0)-lastW)>8)later()},120)});
Object.assign(TR,{load,render,series,rep,pickB,buckets,select(id,b){sel[id]=String(b);later()},get data(){return data},LOW});
function start(){load().then(later);const el=box();
 if(el&&window.ResizeObserver)new ResizeObserver(()=>{const w=el.clientWidth||0;if(w&&Math.abs(Math.max(300,Math.min(960,w))-lastW)>8)later()}).observe(el)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

;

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
  +'<p class="small pj-foot">출처: 경계 = 서울시 도시계획포털(UPIS) 의제처리구역(정비구역·재정비촉진지구), 단계 = <a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비사업 정보몽땅</a> 사업장 목록(구역 코드·이름으로 연결, 연결 안 된 구역은 \'정보 없음\'), 결정고시 = 서울 열린데이터 OA-20281. 거리는 직선거리이며 사업 일정·규모는 바뀔 수 있습니다.'
  +(bad.length?' <b class="pj-warn">오늘 갱신 실패: '+bad.map(s=>esc(s.name.split('(')[0])).join(', ')+'(이전 자료 표시)</b>':'')+'</p>'}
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
