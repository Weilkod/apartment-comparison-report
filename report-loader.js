(() => {
  'use strict';
  const status = document.querySelector('#report-load');
  const slots = [...document.querySelectorAll('[data-report-fragment]')];
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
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
  // M-24: 예전 report.js를 js/ 아래 영역별 파일로 나눴다. 이 목록 순서대로 이어 붙이면 예전 report.js와 글자까지 같다.
  // 목록이 로드 순서의 단일 원본이다(scripts/report-modules.mjs가 읽어 검사·코드맵·점수 진단에 쓴다).
  const REPORT_MODULES = [
    'js/10-prefs.js',
    'js/15-legacy.js',
    'js/20-nav.js',
    'js/25-shared.js',
    'js/30-cmp.js',
    'js/35-recommend.js',
    'js/38-childcare.js',
    'js/40-seoul.js',
    'js/50-evaluate.js',
    'js/55-cmpv.js',
    'js/60-cmpmap.js',
    'js/65-sections.js',
    'js/70-prefs-ui.js',
    'js/75-matrix.js',
    'js/80-trust.js',
    'js/85-trend.js',
    'js/88-projects.js',
    'js/90-pobar.js',
    'js/95-nvmap.js',
  ];
  // 한 파일이던 때와 같게 실행한다: 전부 받은 뒤 같은 작업 안에서 순서대로 실행해 파일 사이에 Promise 콜백·타이머가 끼지 않게 하고,
  // 한 파일에서 잡히지 않은 오류가 나면 뒤 파일은 실행하지 않는다(예전 report.js에서 오류 뒤 코드가 멈추던 것과 같음).
  async function modules(list) {
    const texts = await Promise.all(list.map(async src => {
      const res = await fetch('./' + src + '?v=1');
      if (!res.ok) throw new Error(src + ' 로드 실패');
      return res.text();
    }));
    let failed = false;
    const stop = () => { failed = true; };
    window.addEventListener('error', stop);
    try {
      texts.forEach((text, i) => {
        if (failed) return;
        const tag = document.createElement('script');
        tag.textContent = text + '\n//# sourceURL=' + new URL(list[i], document.baseURI).href;
        document.head.append(tag);
      });
    } finally {
      window.removeEventListener('error', stop);
    }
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
      await modules(REPORT_MODULES);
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
