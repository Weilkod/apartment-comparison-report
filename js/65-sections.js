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
 box.innerHTML='<h3 style="margin-top:18px">선택 단지 면적대별 실거래 <span class="tag b-blue">자동</span></h3>'
  +tbl('t-gp',['단지','면적대','6개월 중위가','거래 수','저층 비중','최근 거래(계약일 · 층 · 금액 · 전용)'],rows)+V.noDb(its)}
/* 02 역세권·통근 */
function station(its){const box=$('cmpStation');if(!box)return;
 const r1=its.map(it=>{const st=it.station||{};return '<tr><td>'+V.nameCell(it)+'</td><td>'+esc(V.stName(it))+'</td><td class="num">'+(st.m!=null?'약 '+st.m+'m':'—')+'</td><td class="num">'+V.walk(st.m)+'</td><td><a href="'+V.naver(it)+'" target="_blank" rel="noopener">지도 열기 ↗</a></td></tr>'});
 const r2=its.map(it=>{const d=it.dist||[];return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+V.km(d[0])+'</td><td class="num">'+V.km(d[1])+'</td><td class="num">'+(it.estMin!=null?'약 '+it.estMin+'분':'—')+'</td><td>'+V.cmTxt(it)+'</td></tr>'});
 box.innerHTML='<p><a href="#explore">맨 위 개념 위치도에서 선택 단지 위치 보기</a></p><h3 style="margin-top:12px">선택 단지 가까운 역 <span class="tag b-blue">자동</span></h3>'+tbl('t-gst',['단지','가까운 역','직선 거리','도보 추정','실제 지도'],r1)
  +''
  +'<h3 style="margin-top:18px">선택 단지 통근 <span class="tag warn">추정</span></h3>'+tbl('t-gcm',['단지','뚝섬역 직선','봉은사역 직선','통근 추정(먼 곳)','네이버 평일 07:30 출발 기준(뚝섬 · 봉은사)'],r2)
  +'<p class="small">통근 추정은 직선 거리로 만든 대략값이라 실제와 크게 다를 수 있습니다. 네이버 지도 대중교통 평일 07:30 출발 기준으로 조회한 단지는 그 값을 씁니다.</p>'+V.noDb(its)}
/* 03 상권·학군 */
function life(its){const box=$('cmpLife');if(!box)return;
 const r=its.map(it=>'<tr><td>'+V.nameCell(it)+'</td><td>'+(it.school?esc(it.school.n)+' <small>'+it.school.m+'m</small>':'—')+'</td><td class="num">'+(it.ps3!=null?it.ps3+'곳':'—')+'</td><td>'+(it.mart?esc(it.mart.n)+' <small>'+it.mart.m+'m</small>':'—')+'</td><td class="num">'+(window.BLDREF?BLDREF.html(it,'pk'):it.pkPerHh!=null?it.pkPerHh+'대':'<span class="tag b-grey">미확인</span>')+'</td><td class="num">'+(it.hhld?it.hhld.toLocaleString():'—')+'</td></tr>');
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 생활권 <span class="tag b-blue">자동</span></h3>'+tbl('t-glf',['단지','가까운 초등학교','500m 안 어린이집·유치원','가까운 대형마트·슈퍼','세대당 주차','세대수'],r)
  +''+V.noDb(its)}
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
  +''+ccPub(its)+V.noDb(its)}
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
  +''+V.noDb(its)}
/* 재건축 */
function rebuild(its){const box=$('cmpRebuild');if(!box)return;
 const r=its.map(it=>{const v=it.vlRat;const j=v==null?'용적률 확인 필요':v>=300?'기존 용적률 높음 · 사업성 부담':v>=250?'중간 · 대지지분·용도지역 확인':'기존 용적률 낮은 편';
  return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+(it.year?(it.year+30)+'년':'—')+'</td><td class="num">'+vl(v,it)+'</td><td class="num">'+land(it.landPerHh)+'</td><td>'+j+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 재건축 기초 자료 <span class="tag b-blue">자동</span></h3>'+tbl('t-grb',['단지','30년 경과(참고)','기존 용적률','세대당 대지(추정)','간단 판단'],r)+''}
/* 정비사업: 조사 범위 안내 */
function projects(its){const box=$('cmpProjects');if(!box)return;const o=[],n=its;
 box.innerHTML='<div class="note">'+(o.length?'아래 사업지는 <b>기존 4개 단지 주변</b>(중랑구 상봉·중화·묵동, 동대문구 이문동)을 2026-12-04에 조사한 내용입니다. 선택된 기존 단지: '+o.map(it=>esc(it.label)).join(', ')+'.':'자동 정비구역 목록 외에 선택한 단지 주변 정비사업의 상세 진행 내용은 직접 조사하지 않았습니다.')
  +(n.length?'<ul class="cmp-warn">'+n.map(it=>'<li>'+esc(it.label)+' ('+esc(it.gu+' '+it.dong)+') · 상세 진행 미조사 · <a href="https://cleanup.seoul.go.kr/" target="_blank" rel="noopener">정비사업 정보몽땅</a>에서 \''+esc(it.dong)+'\' 검색, <a href="https://map.naver.com/p/search/'+encodeURIComponent(it.gu+' '+it.dong+' 재개발')+'" target="_blank" rel="noopener">지도 검색 ↗</a></li>').join('')+'</ul>':'')+'</div>'}
/* 시세 추세 */
function history(its){const box=$('cmpHistory');if(!box)return;
 const r=its.map(it=>{const s=(it.sizes||[]).slice().sort((a,b)=>String((b.recent||{}).d).localeCompare(String((a.recent||{}).d)));const n=s.reduce((a,x)=>a+x.n,0);const rc=s[0]&&s[0].recent;
  return '<tr><td>'+V.nameCell(it)+'</td><td class="num">'+(it.inDb?n+'건':'—')+'</td><td>'+(s.length?s.map(x=>C.sizeLabel(x.b)+' '+V.eok(x.med)+(window.TS?TS.nt(x.n):'')).join(' · '):'—')+'</td><td>'+(rc?String(rc.d).replace(/-/g,'.')+' · '+C.sizeLabel(s[0].b)+' '+V.eok(rc.a):'—')+'</td></tr>'});
 box.innerHTML='<h3 style="margin-top:12px">선택 단지 최근 6개월 거래 <span class="tag b-blue">자동</span></h3>'+tbl('t-ghi',['단지','6개월 거래','면적대별 중위가(범위 밖 포함)','가장 최근 거래'],r)+'<p class="small">더 긴 기간의 거래는 <a href="https://rt.molit.go.kr/">국토부 실거래가 공개시스템</a>에서 확인하세요.</p>'}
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

