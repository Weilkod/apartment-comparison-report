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

