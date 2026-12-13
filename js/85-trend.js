/* v6 T4-1: 시세 추세 차트(#trendChart) · window.TREND
   - 자료: data.json의 seoul.trend
   - 비교 단지(window.CMP.items())별 면적대 분기 중위가 선 + 분기 거래 수 막대(SVG, 외부 라이브러리 없음)
   - 기본 면적대 = 대표 면적대(CMPV.pick → SD.sdPickSize, #money·비교표와 같은 식). 단지별 선택은 이 화면 안에서만 유지
   - 거래 3건 미만 분기 = 속 빈 점 + '거래 적음'. 표 대안은 차트 아래 접힌 표 */
(()=>{const TR=window.TREND=window.TREND||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eok=m=>m==null?'—':(Math.round(m/100)/100).toFixed(2)+'억';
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
  ``}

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

