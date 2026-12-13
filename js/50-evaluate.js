/* v5-B: #evaluate 선택 단지 순위 (자동 점수 = #seoul sdScore 5개 항목 × 매수 평가 가중치). 기존 4개 단지는 수동 평가를 함께 표시 */
(()=>{const C=window.CMP,box=document.getElementById('judgeCards');if(!C||!box)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const F=['미래가치','육아·학군','가격·대출','교통·통근','생활·주차'];const fmt=n=>(Math.round(n*100)/100).toFixed(2)+'억';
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
const fmt=n=>(Math.round(n*100)/100).toFixed(2)+'억';const $=id=>document.getElementById(id);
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

