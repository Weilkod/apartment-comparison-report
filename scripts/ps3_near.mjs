// v6-5 R6: 가장 가까운 어린이집·유치원(카카오 로컬 카테고리 PS3, 거리순 1개) → ps3Near {n: 이름, m: 거리(m)}
// 기존 ps3(500m 안 개수)는 그대로 둔다. 결과는 cache_geo.json 각 항목에 저장하고, ps3Near 키가 있으면 다시 조회하지 않는다.
// 반경(config ps3NearRadius, 기본 2000m) 안에 없으면 ps3Near = null(조회는 끝났다는 표시 겸).
// 조회 실패(네트워크·응답 이상)는 저장하지 않아 다음 실행에서 다시 시도. 인증 실패(kget이 throw)는 즉시 중단.
export const PS3_NEAR_DEFAULTS = { maxPerRun: 400, radius: 2000 };

// kget(url) → 카카오 응답 JSON(실패 시 null). 반환: {n,m} | null(반경 안에 없음) | undefined(조회 실패)
export async function ps3NearLookup(kget, x, y, radius = PS3_NEAR_DEFAULTS.radius) {
  const j = await kget(`https://dapi.kakao.com/v2/local/search/category.json?category_group_code=PS3&x=${x}&y=${y}&radius=${radius}&sort=distance&size=1`);
  if (!j || !Array.isArray(j.documents)) return undefined;
  const d = j.documents[0];
  if (!d) return null;
  const m = Math.round(+d.distance);
  return Number.isFinite(m) ? { n: String(d.place_name || '').trim(), m } : undefined;
}

const pending = (GEO, k) => GEO[k] && !GEO[k].nogeo && GEO[k].x != null && !('ps3Near' in GEO[k]);

// 보강 단계: keys(후보가 될 단지 id) 중 cache_geo에 ps3Near가 없는 곳만 1회씩, 한 실행에 max개까지.
// 반환 { tried, filled, none, failed, left, stopped? }  (left = 이번 실행 뒤에도 남은 단지 수)
export async function backfillPs3Near({ keys, GEO, kget, max = PS3_NEAR_DEFAULTS.maxPerRun, radius = PS3_NEAR_DEFAULTS.radius, sleep, gapMs = 60, errors = [], safe = s => s }) {
  const st = { tried: 0, filled: 0, none: 0, failed: 0, left: 0 };
  for (const k of [...new Set(keys)]) {
    if (!pending(GEO, k)) continue;
    if (st.tried >= max) break;
    st.tried++;
    let v;
    try { v = await ps3NearLookup(kget, GEO[k].x, GEO[k].y, radius); }
    catch (e) { errors.push(safe('ps3Near: ' + e.message)); st.failed++; st.stopped = true; break; }
    if (v === undefined) st.failed++;
    else { GEO[k].ps3Near = v; if (v) st.filled++; else st.none++; }
    if (sleep && gapMs) await sleep(gapMs);
  }
  st.left = [...new Set(keys)].filter(k => pending(GEO, k)).length;
  return st;
}
