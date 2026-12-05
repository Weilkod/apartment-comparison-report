// 서울 후보 단지 점수·필터 (update_data.mjs와 index.html #seoul 섹션이 같은 코드를 씀)
// index.html에는 이 파일 내용이 'export '만 뺀 채로 들어가 있다. 한쪽을 고치면 다른 쪽도 같이 고칠 것.
export const SD_ORDER = { '59': 59, '70': 70, '84': 84, '90+': 95 };
export const SD_SIZE_LABEL = { '59': '59㎡급', '70': '70㎡급', '84': '84㎡급', '90+': '90㎡ 초과' };
export const SD_CURVES = {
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
export function sdLin(v, pts) {
  if (v == null || Number.isNaN(+v)) return null;
  v = +v;
  if (v <= pts[0][0]) return pts[0][1];
  if (v >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (v - x0) / (x1 - x0); }
  return null;
}
// 대출: min(가격×대출비율, 주택가격별 상한 6/4/2억), 필요 자기자금 = 가격 − 대출 + 가격×4%
// 잔여/부족 = 보유자금 + 예비자금 − 필요 자기자금 (v4.1: 예비자금을 쓸 수 있는 돈에 더함. #money와 같은 식, 15억 초과 상한만 추가)
export function sdMoney(P, o) {
  const cap = P <= 15 ? 6 : P <= 25 ? 4 : 2;
  const loan = Math.min(P * o.ltv / 100, cap);
  const need = P - loan + P * 0.04;
  const margin = o.cash + o.reserve - need;
  return { loan, need, margin, grp: margin >= -1e-9 ? 1 : (-margin <= o.tol + 1e-9 ? 2 : 3) };
}
// 평형 선택: 바로 살 수 있는 평형 중 가장 넓은 것, 없으면 필요 자기자금이 가장 적은 평형
// v5: 가격 범위(9~12억) 밖 면적대(inRange === false)는 고르지 않음. inRange가 없는 예전 데이터는 전부 대상.
export function sdPickSize(it, o) {
  const sizes = (it.sizes || []).filter(s => s.inRange !== false && s.n >= (o.minTrades || 2) && SD_ORDER[s.b] >= (o.minArea || 59));
  if (!sizes.length) return null;
  const ev = sizes.map(s => { const P = s.med / 10000; return { ...s, P, ...sdMoney(P, o) }; });
  const g1 = ev.filter(s => s.grp === 1).sort((a, b) => SD_ORDER[b.b] - SD_ORDER[a.b]);
  if (g1.length) return g1[0];
  return ev.sort((a, b) => a.need - b.need)[0];
}
export function sdTmapMax(it) {
  const t = it.tmap;
  return t && t.ttuk && t.bong && t.ttuk.min != null && t.bong.min != null ? Math.max(t.ttuk.min, t.bong.min) : null;
}
// 5개 항목(미래가치/육아·학군/가격·대출/교통·통근/생활·주차) 0~10점, 종합 = Σ(점수×가중치)×10/Σ가중치 (#evaluate judge()와 같은 환산)
export function sdScore(it, o) {
  const s = sdPickSize(it, o);
  if (!s) return null;
  const C = SD_CURVES;
  const age = (o.year || new Date().getFullYear()) - it.year;
  const sFut = 0.35 * (sdLin(it.vlRat, C.vlRat) ?? 5) + 0.25 * sdLin(age, C.age) + 0.25 * (sdLin(it.landPerHh, C.land) ?? 5) + 0.15 * sdLin(it.hhld, C.hhld);
  const sKid = 0.6 * sdLin(it.school ? it.school.m : 2000, C.school) + 0.4 * sdLin(it.ps3 ?? 0, C.ps3);
  const sPrice = Math.max(0, Math.min(10, 5 + s.margin * 10));
  const tm = sdTmapMax(it);
  const commute = tm ?? it.estMin;
  const sTr = 0.7 * sdLin(commute, C.commute) + 0.3 * sdLin(it.station ? it.station.m : 1500, C.station);
  const sLife = 0.6 * (sdLin(it.pkPerHh, C.parking) ?? 5) + 0.4 * sdLin(it.mart ? it.mart.m : 2000, C.mart);
  const s5 = [sFut, sKid, sPrice, sTr, sLife];
  const w = o.w || [30, 25, 20, 15, 10];
  const wsum = w.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  const score = s5.reduce((a, v, i) => a + v * Math.max(0, w[i]), 0) * 10 / wsum;
  return { size: s, s5, score, commute, verified: tm != null };
}
// 필터. f: { minHh, schoolMax, stationMax, commuteMax, estSlack, verifiedOnly, groups:[1,2] }
export function sdPass(it, r, f) {
  if (!r) return false;
  if ((it.hhld || 0) < f.minHh) return false;
  if (f.schoolMax && (!it.school || it.school.m > f.schoolMax)) return false;
  if (f.stationMax && (!it.station || it.station.m > f.stationMax)) return false;
  if (r.verified) { if (r.commute > f.commuteMax) return false; }
  else { if (f.verifiedOnly) return false; if (it.estMin > f.commuteMax + (f.estSlack ?? 15)) return false; }
  return f.groups.includes(r.size.grp);
}
export const SD_DEFAULTS = {
  money: { cash: 6, ltv: 40, reserve: 0.3, tol: 0.5, w: [30, 25, 20, 15, 10], minArea: 59, minTrades: 2 },
  filter: { minHh: 300, schoolMax: 800, stationMax: 1000, commuteMax: 70, estSlack: 15, verifiedOnly: false, groups: [1, 2] }
};
