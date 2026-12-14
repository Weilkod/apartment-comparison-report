(() => {
  'use strict';
  const status = document.querySelector('#report-load');
  const slots = [...document.querySelectorAll('[data-report-fragment]')];
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  // M-07: data.json의 projects.boundaries는 전송량을 줄이려 압축 형식(encoding 'polyline5')으로 온다. 화면에는 예전과 같은 GeoJSON으로 풀어 넘긴다.
  // 형식 설명과 압축기: scripts/projects_lite.mjs. 이 함수와 그 파일의 decodeBoundaries는 같은 결과여야 한다(scripts/projects_lite.test.mjs).
  // decodeBoundaries:start
  function decodeBoundaries(b) {
    if (!b || b.encoding !== 'polyline5' || !Array.isArray(b.features)) return b;
    const features = b.features.map(([zoneId, polys]) => {
      let x = 0, y = 0;
      const P = polys.map(rings => rings.map(s => {
        const r = [];
        let i = 0;
        const next = () => { let res = 0, sh = 0, c; do { c = s.charCodeAt(i++) - 63; res |= (c & 0x1f) << sh; sh += 5; } while (c >= 0x20); return res & 1 ? ~(res >> 1) : res >> 1; };
        while (i < s.length) { x += next(); y += next(); r.push([x / 1e5, y / 1e5]); }
        if (r.length) r.push([r[0][0], r[0][1]]);
        return r;
      }));
      return {type: 'Feature', properties: {zoneId}, geometry: P.length === 1 ? {type: 'Polygon', coordinates: P[0]} : {type: 'MultiPolygon', coordinates: P}};
    });
    const res = {type: 'FeatureCollection'};
    if (b.generatedAt !== undefined) res.generatedAt = b.generatedAt;
    if (b.crs !== undefined) res.crs = b.crs;
    res.features = features;
    return res;
  }
  // decodeBoundaries:end
  function validate(data) {
    const {legacy, seoul, projects} = data || {};
    if (data?.version !== 1 || !object(legacy?.fragments) ||
        !slots.every(el => typeof legacy.fragments[el.dataset.reportFragment] === 'string') ||
        !['salesRows','assessment','complexes','riverCoordinates','destinations'].every(key => Array.isArray(legacy[key])) ||
        !['complexAliases','mapNotes','matrixNotes','volumeNotes'].every(key => object(legacy[key])) ||
        !Array.isArray(seoul?.candidates?.items) || !object(seoul.meta) || !object(seoul.naver?.items) ||
        !object(seoul.trend?.items) || !object(seoul.childcare) || !Array.isArray(projects?.zones?.items) ||
        !Array.isArray(projects.boundaries?.features) || !object(projects.meta)) {
      throw new Error('지원하지 않는 data.json 형식입니다.');
    }
  }
  function fragment(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    // Preserve historical table/chart markup but do not activate embedded content.
    template.content.querySelectorAll('script,iframe,object,embed,form,base,link,meta,style,template,foreignObject,animate,set,animateTransform').forEach(el => el.remove());
    for (const el of template.content.querySelectorAll('*')) {
      for (const attr of [...el.attributes]) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'srcdoc' || name === 'srcset' ||
            (['href','src','xlink:href','action','formaction'].includes(name) &&
             !['https:','http:'].includes(new URL(attr.value, document.baseURI).protocol))) el.removeAttribute(attr.name);
      }
      if (el.localName === 'a' && el.getAttribute('target') === '_blank') el.setAttribute('rel', 'noopener noreferrer');
    }
    return template.content;
  }
  function script(src) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = src;
      tag.onload = resolve;
      tag.onerror = () => reject(new Error(src + ' 로드 실패'));
      document.head.append(tag);
    });
  }
  async function load() {
    status.textContent = '리포트 데이터를 불러오는 중입니다.';
    const initialHash = location.hash;
    let hydrated = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      // no-store bypasses the browser cache; a unique URL also avoids a cached CDN response.
      const res = await fetch('./data.json?v=' + Date.now(), {cache: 'no-store', signal: controller.signal});
      if (!res.ok) throw new Error('data.json HTTP ' + res.status);
      const data = await res.json();
      if (data?.projects?.boundaries) data.projects.boundaries = decodeBoundaries(data.projects.boundaries);
      clearTimeout(timeout);
      validate(data);
      const fragments = slots.map(el => fragment(data.legacy.fragments[el.dataset.reportFragment]));
      slots.forEach((el, index) => el.replaceChildren(fragments[index]));
      document.querySelector('#report-default-complexes').textContent = data.legacy.complexes.map(item => item.name).join(' · ');
      const date = document.querySelector('#report-data-date');
      date.textContent = data.seoul.meta.generatedAtKST || data.seoul.meta.generatedAt || '확인 중';
      if (data.seoul.meta.generatedAt) date.dateTime = data.seoul.meta.generatedAt;
      hydrated = true;
      window.REPORT_DATA = data;
      window.SEOUL_DATA = data.seoul;
      window.PJ_DATA = data.projects;
      await script('./report.js?v=1');
      await script('./market-stats.js?v=bundle-1');
      status.hidden = true;
      if (initialHash && initialHash === location.hash) requestAnimationFrame(() => {
        try { document.getElementById(decodeURIComponent(initialHash.slice(1)))?.scrollIntoView(); } catch {}
      });
    } catch (err) {
      console.error('리포트 로드 실패', err);
      status.textContent = '리포트 데이터를 불러오지 못했습니다. ';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'chip';
      retry.textContent = '다시 불러오기';
      retry.addEventListener('click', () => hydrated ? location.reload() : load(), {once: true});
      status.append(retry);
    } finally {
      clearTimeout(timeout);
    }
  }
  load();
})();
