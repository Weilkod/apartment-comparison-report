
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

