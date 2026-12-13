/* v5-B: 선택 단지 집중 비교 (#recommend). 선택은 window.CMP, 가격은 서울 후보 DB의 면적대(수집 범위 안)별 최근 실거래·6개월 중위가.
   자금 계산은 #money update()·#seoul sdMoney()와 같은 식, 점수는 #seoul sdScore() 자동 점수 */
(()=>{const $=id=>document.getElementById(id);if(!$('recommend'))return;const C=window.CMP;if(!C)return;
const fmt=n=>(Math.round(n*100)/100).toFixed(2)+'억';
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
  return '<div class="rc-cx '+r.it.cls+'"><span class="rc-rank">'+r.rank+'위</span><div><div class="nm"><i class="cx-dot"></i>'+esc(r.it.name)+(window.TSR?TSR.badge(r.it):'')+'</div><div class="ds">'+esc(r.it.gu+' '+r.it.dong)+(r.it.year?' · '+r.it.year+'년':'')+(r.it.hhld?' · '+r.it.hhld.toLocaleString()+'세대':'')+' · '+ds+'</div></div><div class="sc">'+(r.score==null?'-':r.score.toFixed(1))+'<small> 자동</small>'+man+'</div></div>'}).join('');
 const desc=['필요 자기자금 ≤ 보유자금+예비자금 (잔여 0 이상)','부족액 '+fmt(tol)+' 이하 · 추가 저축·협상 필요','부족액 '+fmt(tol)+' 초과'];
 const pc=rltPC();
 $('rcGroups').innerHTML=G.map((g,i)=>'<div class="rc-group" id="rcG'+(i+1)+'"><div class="rc-ghead"><h3>'+LAB[i]+'</h3><span class="tag'+(i===0?' b-blue':'')+'">'+g.length+'개</span></div>'+(g.length?(pc?rltTable(g,i):'<div class="rc-list">'+TH+g.map(item).join('')+'</div>'):'<div class="rc-empty">지금 조건에서는 '+LAB[i].slice(2)+' 후보가 없습니다.</div>')+'</div>').join('');if(pc)rltAfter();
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

