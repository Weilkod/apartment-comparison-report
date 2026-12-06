// v6-5 R4: 건축물대장 값 + 브라우저 조사값(data/seoul/manual_bld.json) 병합. update_data.mjs가 후보 단지마다 부른다.
// 규칙
//  - 대장 값이 있으면 대장 우선. 용적률 빈칸, 주차 빈칸·이상값(PK_MIN 0.2대/세대 미만)만 조사값으로 채운다.
//  - 근거 필드 vlRatRef·pkRef = {src, url, at, note?}. 대장 값이면 {src:'건축물대장'}, 값이 없으면 null.
//  - 주차가 이상값인데 조사값도 없으면 pkPerHh = null(화면에서 숨김).
//  - landPerHh(대지지분)는 대장 값만 쓴다(여기서 다루지 않음).
//  - 세대수(hhld)는 예외적으로 조사값이 대장보다 우선한다. 대장 구성 오류가 확인된 단지만 넣는다
//    (예: 한 지번 총괄표제부에 두 단지가 합쳐짐, 표제부에서 동 하나가 빠짐). 근거 hhldRef = {src,url,at,note}, 대장 값이면 hhldRef 없음.
//    주차 대/세대는 대장 주차대수와 같은 기준인 대장 세대수로 계속 나눈다(공동 주차장 단지 왜곡 방지).
// manual_bld.json 형식(V65_PLAN '데이터 계약'):
//  { updatedAt, items: { <id>: { nm, vlRat:{v,src,url,at}, parking:{total,perHh,perHhBase?,src,url,at,alt?}, hhld:{v,src,url,at,note?}, note? } }, notFound:[...] }
export const PK_MIN = 0.2;
export const VL_MIN = 50; // 기존 update_data.mjs와 같은 하한(50% 이하는 잘못된 값으로 보고 빈칸 처리)
export const VL_MAX = 2000; // 상한: 대장 입력 오류(예: 장안힐스테이트 249,024.6%)는 빈칸으로 보고 조사값으로 채운다
export const LEDGER_SRC = '건축물대장';

const num = v => (v == null || v === '' || !Number.isFinite(+v)) ? null : +v;

// 대장 원값(기존 update_data.mjs 식 그대로). pkRaw는 반올림 전 값(이상값 판정용)
export function ledgerVals(bl) {
  const vlRat = bl && bl.vlRat && bl.vlRat > VL_MIN && bl.vlRat <= VL_MAX ? +(+bl.vlRat).toFixed(1) : null;
  const pkRaw = bl && bl.pk && bl.hhld ? bl.pk / bl.hhld : null;
  return { vlRat, pkRaw };
}

// 조사 메모를 괄호 밖의 ' / '로 나눠 배분: '주차'가 들어간 문장 → 주차, '용적률'이 들어간 문장 → 용적률, 둘 다 아니면(세대수 차이 등) 양쪽 모두
export function splitNote(note) {
  const s = String(note || ''), parts = [];
  let depth = 0, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '（') depth++;
    else if ((c === ')' || c === '）') && depth > 0) depth--;
    if (depth === 0 && s.startsWith(' / ', i)) { parts.push(cur); cur = ''; i += 2; continue; }
    cur += c;
  }
  parts.push(cur);
  const vl = [], pk = [];
  for (const p0 of parts) {
    const p = p0.trim(); if (!p) continue;
    if (/주차/.test(p)) pk.push(p); else if (/용적률/.test(p)) vl.push(p); else { vl.push(p); pk.push(p); }
  }
  return { vl: vl.join(' / ') || null, pk: pk.join(' / ') || null };
}

// 조사값 근거 {src, url, at, note?}
export function refOf(f, note) {
  const r = { src: String(f.src || '조사') };
  if (f.url) r.url = String(f.url);
  if (f.at) r.at = String(f.at);
  const n = [f.note, note].filter(Boolean).join(' / ');
  if (n) r.note = n;
  return r;
}

// 조사값 주차 대/세대: perHh 우선, 없으면 total ÷ (perHhBase 또는 대장 세대수)
export function manualPk(p, hhld) {
  if (!p) return null;
  let v = num(p.perHh);
  if (v == null && num(p.total) != null) { const base = num(p.perHhBase) || num(hhld); if (base) v = +p.total / base; }
  return v != null && v > 0 ? v : null;
}

// bl: cache_bld.json 항목, man: manual_bld.items[id](없으면 undefined), st: 집계(선택)
// 조사 세대수: 양의 정수만 인정
export function manualHhld(h) {
  const v = num(h && h.v);
  return v != null && v > 0 && Number.isInteger(v) ? v : null;
}

// 반환 { vlRat, vlRatRef, pkPerHh, pkRef, hhld, hhldRef? }
export function mergeBld(bl, man, st) {
  const { vlRat: lv, pkRaw } = ledgerVals(bl);
  const notes = splitNote(man && man.note);
  let vlRat = lv, vlRatRef = lv != null ? { src: LEDGER_SRC } : null;
  if (lv == null && man && man.vlRat) {
    const v = num(man.vlRat.v);
    if (v != null && v > VL_MIN && v <= VL_MAX) { vlRat = +v.toFixed(1); vlRatRef = refOf(man.vlRat, notes.vl); if (st) st.vlRat++; }
  }
  let pkPerHh = null, pkRef = null;
  const anomaly = pkRaw != null && pkRaw < PK_MIN;
  if (pkRaw != null && !anomaly) { pkPerHh = +pkRaw.toFixed(2); pkRef = { src: LEDGER_SRC }; }
  else {
    const v = manualPk(man && man.parking, bl && bl.hhld);
    if (v != null) { pkPerHh = +v.toFixed(2); pkRef = refOf(man.parking, notes.pk); if (st) anomaly ? st.pkReplace++ : st.pkFill++; }
    else if (anomaly && st) st.pkHidden++;
  }
  const mh = manualHhld(man && man.hhld);
  const hhld = mh != null ? mh : (bl && bl.hhld) || null;
  const hhldRef = mh != null ? refOf(man.hhld) : undefined;
  if (mh != null && st) st.hhld = (st.hhld || 0) + 1;
  return { vlRat, vlRatRef, pkPerHh, pkRef, hhld, hhldRef };
}
