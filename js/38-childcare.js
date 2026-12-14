/* 어린이집 공시 window.CHILDCARE: data/seoul/childcare.json (서울시 어린이집 정보, 서울 열린데이터광장 · 별도 워크플로가 매일 생성).
   한 번만 읽음(cache:no-cache). 파일이 없거나(첫 실행 전 404) 읽기 실패면 빈 자료 → 기존 화면은 그대로, 새 칸만 '준비 중'.
   get(후보 id) → {n500,pub500,pub1k,near,pubNear,pubList} | null · ready: Promise(항상 resolve) · ok: 자료 있음 · done: 읽기 끝남 · meta: dataDate 등 */
(()=>{if(window.CHILDCARE)return;let items={},meta=null,ok=false,done=false;
const num=v=>v==null||v===''||!isFinite(+v)?null:+v;
const CC={get ok(){return ok},get done(){return done},get meta(){return meta},
 get:id=>ok&&id!=null&&Object.prototype.hasOwnProperty.call(items,String(id))?(items[String(id)]||null):null,
 num,dist:m=>num(m)==null?'':Math.round(+m).toLocaleString()+'m',
 capCur:o=>{if(!o||(num(o.cap)==null&&num(o.cur)==null))return '';const f=v=>num(v)==null?'—':String(num(v));return '정원 '+f(o.cap)+'/현원 '+f(o.cur)},
 note:()=>'',_noteOld:()=>'출처: 서울시 어린이집 정보(서울 열린데이터광장)'+(meta&&meta.dataDate?' · 기준일 '+meta.dataDate:'')+' · 정원·현원은 공시 기준이며 실제 입소 대기와 다를 수 있음'};
const SD=window.SEOUL_DATA;
CC.ready=Promise.resolve(SD.childcare)
 .then(d=>{if(d&&d.items&&typeof d.items==='object'&&!Array.isArray(d.items)){items=d.items;meta={version:d.version,generatedAt:d.generatedAt||null,generatedAtKST:d.generatedAtKST||null,dataDate:d.dataDate||null,source:d.source||'',radius:d.radius||null,stats:d.stats||null};ok=true}})
 .catch(e=>{console.info('CHILDCARE: 어린이집 공시 데이터 준비 중(없음)',e&&e.message||e)})
 .then(()=>{done=true;return CC});
window.CHILDCARE=CC})();

;

