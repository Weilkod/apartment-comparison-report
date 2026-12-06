(() => {
  'use strict';

  const root = document.getElementById('market-stats');
  if (!root) return;

  const DATA_URL = 'data/seoul/market.json';
  const PAGES_DATA_URL = 'https://raw.githubusercontent.com/Weilkod/apartment-comparison-report/main/data/seoul/market.json';
  const HISTORY_URL = 'data/seoul/market-history.json';
  const PAGES_HISTORY_URL = 'https://raw.githubusercontent.com/Weilkod/apartment-comparison-report/main/data/seoul/market-history.json';
  const PERIODS_URL = 'data/seoul/market-periods.json';
  const PAGES_PERIODS_URL = 'https://raw.githubusercontent.com/Weilkod/apartment-comparison-report/main/data/seoul/market-periods.json';
  // 기준일(데이터 갱신일) 기준 기간 비교: 가격은 기준일까지, 거래량은 신고 기한(30일)을 뺀 구간으로 비교한다.
  const RANGE_PERIODS = [
    ['30d', '최근 30일', true], ['90d', '최근 90일', true], ['180d', '최근 180일', true], ['1y', '최근 1년', false],
    ['2y', '최근 2년', false], ['3y', '최근 3년', false], ['4y', '최근 4년', false], ['5y', '최근 5년', false],
  ];
  const COMPARES = [['prev', '직전 같은 기간'], ['yoy', '1년 전 같은 기간']];
  const LOW_SAMPLE = 5;
  const API_URL = 'https://www.data.go.kr/data/15126468/openapi.do';
  const INDEX_URL = 'https://www.reb.or.kr/r-one/portal/stat/easyStatPage/T244183132827305.do';
  const BANDS = [['all', '전체 면적'], ['59', '59㎡형'], ['84', '84㎡형']];
  const DISTRICTS = [
    ['11110', '종로구'], ['11140', '중구'], ['11170', '용산구'], ['11200', '성동구'],
    ['11215', '광진구'], ['11230', '동대문구'], ['11260', '중랑구'], ['11290', '성북구'],
    ['11305', '강북구'], ['11320', '도봉구'], ['11350', '노원구'], ['11380', '은평구'],
    ['11410', '서대문구'], ['11440', '마포구'], ['11470', '양천구'], ['11500', '강서구'],
    ['11530', '구로구'], ['11545', '금천구'], ['11560', '영등포구'], ['11590', '동작구'],
    ['11620', '관악구'], ['11650', '서초구'], ['11680', '강남구'], ['11710', '송파구'], ['11740', '강동구'],
  ];
  const HISTORY_START = '2023-01';
  const HISTORY_LIMIT = 5;
  const HISTORY_RANGES = [['since', '23.01~최신'], ['6', '6개월'], ['12', '1년'], ['24', '2년'], ['36', '3년'], ['60', '최근 5년'], ['custom', '직접 선택']];
  const HISTORY_COLORS = [
    '#6b3cc1', '#a02b53', '#1873b4', '#10846b', '#a65012', '#485dba', '#a32e22', '#7c4e14', '#426f17', '#b64374',
    '#245585', '#806100', '#5f397e', '#006d7e', '#946024', '#8b3563', '#1f6580', '#675028', '#8165bd', '#6a4856',
    '#2f6255', '#425883', '#bd392f', '#8f720c', '#782d87',
  ];
  const HISTORY_DASHES = ['', '8 4', '2 3', '9 3 2 3', '5 2'];
  const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
  const numbers = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
  const signed = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 4, signDisplay: 'exceptZero' });
  const axisNumbers = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, text, attrs = {}) {
    const node = document.createElement(tag);
    if (text !== null && text !== undefined) node.textContent = text;
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  }

  function svgEl(tag, attrs = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function valid(value) { return Number.isFinite(value); }
  function count(value) { return valid(value) ? `${numbers.format(value)}건` : '미집계'; }
  function price(value, n) {
    if (valid(value)) return `${numbers.format(value)}만원`;
    return n === 0 ? '거래 없음' : '미집계';
  }
  function date(value) { return datePattern.test(value) ? el('time', value, { datetime: value }) : el('span', '미제공'); }
  function range(period) {
    const span = el('span', null, { class: 'ms-range' });
    if (!datePattern.test(period?.from) || !datePattern.test(period?.to)) {
      span.append('기간 미제공');
      return span;
    }
    span.append(date(period.from), ' ~ ', date(period.to));
    if (period.provisional === true) span.append(' ', el('span', '잠정', { class: 'ms-tag' }));
    return span;
  }

  function change(value, current, previous) {
    if (current == null || previous == null || !valid(value) || previous === 0) {
      return el('span', previous === 0 ? '비교 불가 (기준 0)' : '비교 불가', { class: 'ms-missing' });
    }
    const tone = value > 0 ? 'ms-up' : value < 0 ? 'ms-down' : '';
    return el('span', `${signed.format(value)}%`, { class: `ms-change ${tone}` });
  }

  function sourceLinks(data) {
    const box = el('div', null, { class: 'ms-sources' });
    if (typeof data?.source === 'string' && data.source.trim()) {
      const source = el('p', null, { class: 'ms-note' });
      source.append('데이터 출처 표기: ', el('span', data.source.trim()));
      box.append(source);
    }
    const note = el('p', null, { class: 'ms-note' });
    note.append('집계 원자료 안내: ', el('a', '국토교통부 아파트 매매 실거래가 상세 API', { href: API_URL }),
      '. 계약일 기준으로 집계합니다. 신고 지연·계약 해제로 최근 수치가 바뀔 수 있습니다.');
    if (data?.mode === 'live' || data?.mode === 'cache') note.append(' 직거래는 포함하고 해제 신고된 거래는 제외합니다.');
    const official = el('p', null, { class: 'ms-note' });
    official.append('공식 가격지수: ', el('a', '한국부동산원 R-ONE 전국주택가격동향조사 아파트 매매가격지수', { href: INDEX_URL }),
      '. 이 페이지의 평균·중위가격은 신고 실거래 표본을 집계한 값으로, 공식 매매가격지수와 다릅니다.');
    box.append(note, official);
    return box;
  }

  function info(text, kind = '') {
    return el('p', text, { class: `ms-info ${kind}` });
  }

  function tableShell(label, headings, className = '') {
    const wrap = el('div', null, { class: 'ms-scroll' });
    const table = el('table', null, { class: `ms-table ${className}` });
    table.append(el('caption', label));
    const thead = el('thead');
    const tr = el('tr');
    for (const heading of headings) {
      const th = el('th', null, { scope: 'col' });
      th.append(heading);
      tr.append(th);
    }
    thead.append(tr);
    const tbody = el('tbody');
    table.append(thead, tbody);
    wrap.append(table);
    return { wrap, tbody };
  }

  function scrollable(wrap, label) {
    // Keep scroll areas keyboard-accessible when they actually overflow.
    function sync() {
      if (wrap.scrollWidth > wrap.clientWidth + 1 || wrap.scrollHeight > wrap.clientHeight + 1) {
        wrap.setAttribute('tabindex', '0');
        wrap.setAttribute('role', 'region');
        wrap.setAttribute('aria-label', label);
      } else {
        for (const attr of ['tabindex', 'role', 'aria-label']) wrap.removeAttribute(attr);
      }
    }
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(sync);
      observer.observe(wrap);
    }
    requestAnimationFrame(sync);
    return wrap;
  }

  function bandControls(data, bands) {
    return bands.map(([key, title]) => [key, typeof data.bands?.[key] === 'string' && data.bands[key].trim()
      ? data.bands[key].trim()
      : title]);
  }

  function selectControl(id, label, items, value) {
    const group = el('div', null, { class: 'ms-control' });
    const input = el('select', null, { id });
    for (const [key, text] of items) input.append(el('option', text, { value: key }));
    input.value = value;
    group.append(el('label', label, { for: id }), input);
    return { group, input };
  }

  // ----- 기준일 기준 기간 비교(market-periods.json) -----
  function periodMeta(P, key) {
    const own = RANGE_PERIODS.find(([k]) => k === key) || RANGE_PERIODS[0];
    const fromData = Array.isArray(P?.periods) ? P.periods.find((p) => p?.key === own[0]) : null;
    return { key: own[0], label: typeof fromData?.label === 'string' ? fromData.label : own[1], yoy: typeof fromData?.yoy === 'boolean' ? fromData.yoy : own[2], ready: fromData?.ready !== false };
  }
  // 과거 실거래 백필이 덜 끝난 기간은 ready=false이고 집계값이 빠져 있다.
  function periodReady(P, key) { return !!P && periodMeta(P, key).ready && isObject(P.city?.[key]) && isObject(P.windows?.[key]); }
  function periodPending(P, key) {
    return info(`${periodMeta(P, key).label} 집계는 준비 중입니다. 과거 실거래를 모으는 중이라 다 모이면 자동으로 표시됩니다. 다른 기간을 고르면 바로 볼 수 있습니다.`, 'ms-banner');
  }
  function effectiveCompare(P, key, cmp) { return cmp === 'yoy' && periodMeta(P, key).yoy ? 'yoy' : 'prev'; }
  function compareLabel(cmp) { return COMPARES.find(([k]) => k === cmp)[1]; }
  function pct(cur, prev) { return valid(cur) && valid(prev) && prev > 0 ? Math.round((cur - prev) / prev * 1000) / 10 : null; }
  function pair(value) { return Array.isArray(value) ? { n: valid(value[0]) ? value[0] : null, avg: valid(value[1]) ? value[1] : null } : { n: null, avg: null }; }
  // 기존 표·그래프 코드가 쓰는 모양({current,previous,countPct,pricePct})으로 바꾼다. n=거래량(신고 기한 반영 구간), pn=가격 표본 수.
  function periodMetric(scope, key, cmp, band) {
    const s = scope?.[key]?.[band];
    if (!s) return null;
    const pc = pair(s.price?.cur), pp = pair(s.price?.[cmp]);
    const cc = valid(s.count?.cur) ? s.count.cur : null, cp = valid(s.count?.[cmp]) ? s.count[cmp] : null;
    return {
      current: { n: cc, avg: pc.avg, pn: pc.n },
      previous: { n: cp, avg: pp.avg, pn: pp.n },
      countPct: pct(cc, cp), pricePct: pct(pc.avg, pp.avg),
    };
  }
  function lowSample(metric) {
    return [metric?.current?.pn, metric?.previous?.pn].some((n) => valid(n) && n < LOW_SAMPLE);
  }
  function lowTag() { return el('span', '표본 적음', { class: 'ms-tag ms-tag-low', title: `가격 표본이 ${LOW_SAMPLE}건 미만이라 평균이 크게 흔들릴 수 있습니다.` }); }
  function sampleText(pn) { return valid(pn) ? `표본 ${numbers.format(pn)}건` : ''; }
  function windowLine(P, key, cmp) {
    const w = P?.windows?.[key];
    const lag = valid(P?.reportLagDays) ? P.reportLagDays : 30;
    const box = el('div', null, { class: 'ms-window' });
    const line = el('div', null, { class: 'ms-note ms-summary-ranges' });
    function add(label, windows) {
      const item = el('div', null, { class: 'ms-window-metric' });
      const dates = el('div', null, { class: 'ms-window-pair' });
      for (const [phase, phaseLabel] of [['cur', '집계기간'], [cmp, '비교기간']]) {
        const part = el('span');
        part.append(el('span', phaseLabel, { class: 'ms-window-phase' }), ' ', range(windows?.[phase]));
        dates.append(part);
      }
      item.append(el('b', label), dates);
      line.append(item);
    }
    add('거래량', w?.count);
    box.append(line);
    const why = el('details', null, { class: 'ms-why' });
    why.append(el('summary', '거래량 적용 날짜'), box,
      el('p', `신고 지연을 고려해 거래량은 기준일 ${lag}일 전까지 집계합니다. 위 선택 상자에는 평균가격의 집계기간과 비교기간이 표시됩니다.`, { class: 'ms-note' }));
    return why;
  }
  function dateOption(window, fallback) {
    return datePattern.test(window?.from) && datePattern.test(window?.to) ? `${window.from} ~ ${window.to}` : fallback;
  }
  function pendingInfo(reason) {
    return info(reason === 'incomplete'
      ? '기간별 집계 준비 중입니다. 과거 실거래를 모으는 중이라 모든 기간을 비교할 수 있을 때 표시합니다. 아래 TOP 10과 장기 가격 추이는 그대로 볼 수 있습니다.'
      : '기간별 집계 준비 중입니다. 집계 파일이 아직 없거나 불러오지 못했습니다. 아래 TOP 10과 장기 가격 추이는 그대로 볼 수 있습니다.', 'ms-banner');
  }
  function periodTable(P, scope, label, key, cmp) {
    const meta = periodMeta(P, key);
    const block = el('div', null, { class: 'ms-period' });

    const title = `${label} ${meta.label}: ${compareLabel(cmp)} 대비 거래량·평균가격`;
    const { wrap, tbody } = tableShell(title, ['전용면적', '거래량 (신고 기한 반영)', '평균가격 (기준일까지)'], 'ms-metrics');
    for (const [band, bandName] of BANDS) {
      const m = periodMetric(scope, key, cmp, band);
      const row = el('tr');
      const transactions = el('td');
      const average = el('td');
      transactions.append(el('strong', count(m?.current?.n)), el('small', `비교: ${count(m?.previous?.n)}`),
        change(m?.countPct, m?.current?.n, m?.previous?.n));
      const now = el('strong', price(m?.current?.avg, m?.current?.pn));
      const nowSample = el('small', sampleText(m?.current?.pn));
      const before = el('small', `비교: ${price(m?.previous?.avg, m?.previous?.pn)}${valid(m?.previous?.pn) ? ` (${sampleText(m.previous.pn)})` : ''}`);
      average.append(now, nowSample, before, change(m?.pricePct, m?.current?.avg, m?.previous?.avg));
      if (lowSample(m)) average.append(' ', lowTag());
      row.append(el('th', bandName, { scope: 'row' }), transactions, average);
      tbody.append(row);
    }
    block.append(scrollable(wrap, title));
    return block;
  }

  function hasRanking(district) {
    return ['59', '84'].some((band) => Array.isArray(district?.rankings?.[band]));
  }

  function plotFigure(months, complex) {
    const figure = el('figure', null, { class: 'ms-figure' });
    const caption = el('figcaption', `${complex.name} 월별 매매 중위가격 (만원)`);
    figure.append(caption);
    const points = months.map((month, i) => {
      const entry = complex.series?.[i];
      return { month, n: entry?.n, median: entry?.median, i };
    });
    const observed = points.filter((point) => point.n !== 0 && valid(point.median));
    if (!observed.length) {
      figure.append(info('이 단지의 월별 중위가격을 그릴 수 없습니다. 아래 표에서 거래건수와 미집계 여부를 확인하세요.'));
      return figure;
    }
    const W = 620; const H = 210; const left = 80; const right = 22; const top = 16; const bottom = 35;
    const width = W - left - right; const height = H - top - bottom;
    const lo = Math.min(...observed.map((p) => p.median));
    const hi = Math.max(...observed.map((p) => p.median));
    const padding = hi === lo ? Math.max(1000, Math.abs(hi) * 0.025) : (hi - lo) * 0.08;
    const min = Math.max(0, lo - padding);
    const max = hi + padding;
    const x = (i) => left + (i / Math.max(1, months.length - 1)) * width + (months.length === 1 ? width / 2 : 0);
    const y = (value) => top + (1 - (value - min) / (max - min)) * height;
    const chart = svgEl('svg', { class: 'ms-chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-labelledby': 'ms-chart-title ms-chart-desc' });
    chart.append(svgEl('title', { id: 'ms-chart-title' }, `${complex.name} 월별 중위가격`),
      svgEl('desc', { id: 'ms-chart-desc' }, `${months.length}개월 중 ${observed.length}개월 가격이 있습니다. ` +
        '거래 없음 또는 가격 미집계인 달은 선이 끊기며, 잠정 월에는 빈 점을 표시합니다. 전체 값과 거래건수는 아래 표에서 확인할 수 있습니다.'));
    for (const month of points) {
      if (!month.month?.provisional) continue;
      const cellWidth = Math.min(18, width / Math.max(1, months.length - 1) * 0.45);
      chart.append(svgEl('rect', { x: x(month.i) - cellWidth, y: top, width: cellWidth * 2, height, class: 'ms-chart-provisional' }));
    }
    for (let t = 0; t < 4; t += 1) {
      const value = min + (max - min) * t / 3;
      const py = y(value);
      chart.append(svgEl('line', { x1: left, x2: W - right, y1: py, y2: py, class: 'ms-chart-guide' }),
        svgEl('text', { x: left - 7, y: py + 4, 'text-anchor': 'end' }, axisNumbers.format(value)));
    }
    const tickEvery = Math.ceil(Math.max(1, months.length - 1) / 6);
    for (const point of points) {
      const last = months.length - 1;
      if (point.i !== last && (point.i % tickEvery || (point.i !== 0 && last - point.i < tickEvery * 0.65))) continue;
      chart.append(svgEl('text', { x: x(point.i), y: H - 10, 'text-anchor': point.i === last && last !== 0 ? 'end' : 'middle' },
        shortMonth(point.month?.month, point.month?.provisional)));
    }
    let previous;
    for (const point of points) {
      if (point.n === 0 || !valid(point.median)) {
        previous = undefined;
        continue;
      }
      if (previous) {
        chart.append(svgEl('line', { x1: x(previous.i), x2: x(point.i), y1: y(previous.median), y2: y(point.median), class: 'ms-chart-line' }));
      }
      previous = point;
    }
    for (const point of observed) {
      const dot = svgEl('circle', { cx: x(point.i), cy: y(point.median), r: 4, class: point.month?.provisional ? 'ms-chart-dot ms-chart-open' : 'ms-chart-dot' });
      dot.append(svgEl('title', {}, `${shortMonth(point.month?.month, point.month?.provisional)}: ${price(point.median, point.n)}, ${count(point.n)}${point.month?.provisional ? ', 잠정' : ''}`));
      chart.append(dot);
    }
    const chartWrap = el('div', null, { class: 'ms-scroll ms-plot-scroll' });
    chartWrap.append(chart);
    figure.append(scrollable(chartWrap, `${complex.name} 월별 중위가격 그래프`),
      el('p', '빈 점과 옅은 음영은 잠정 월입니다. 거래가 없거나 가격이 미집계된 달에는 선을 잇지 않습니다.', { class: 'ms-note' }));
    return figure;
  }

  function rankingPanel(data, district, districtName, band) {
    const panel = el('div', null, { class: 'ms-ranking-panel' });
    const minimum = Number.isInteger(data.ranking?.minTrades) && data.ranking.minTrades > 0 ? data.ranking.minTrades : 3;
    const method = el('p', null, { class: 'ms-note' });
    method.append('순위 산정 기간: ', range(data.ranking), `. 순위 산정에 사용한 6개월 동안 같은 전용면적대 매매가 ${minimum}건 이상인 단지를 중위가격이 높은 순으로 최대 10개 선정합니다. 월별 표와 그래프는 이 단지 목록을 고정하여 비교합니다.`);
    panel.append(method);
    const entries = district?.rankings?.[band];
    if (!Array.isArray(entries)) {
      panel.append(info('선택한 구·면적대의 순위 집계 자료가 없습니다. 거래가 없다는 뜻이 아닙니다.'));
      return panel;
    }
    const rows = entries.filter((entry) => entry && valid(entry.count) && entry.count >= minimum && valid(entry.median))
      .sort((a, b) => b.median - a.median).slice(0, 10);
    if (!rows.length) {
      panel.append(info(`순위 산정 기간에 해당 면적대 거래가 ${minimum}건 이상인 단지가 없습니다.`));
      return panel;
    }
    const bandName = BANDS.find(([key]) => key === band)[1];
    const title = `${districtName} ${bandName} 중위가격 TOP ${rows.length}`;
    const topTable = tableShell(title, ['순위·단지', '동', '6개월 중위가격', '6개월 거래량'], 'ms-top');
    rows.forEach((entry, i) => {
      const tr = el('tr');
      tr.append(el('th', `${i + 1}. ${entry.name}`, { scope: 'row' }), el('td', entry.neighborhood || '미제공'),
        el('td', price(entry.median, entry.count)), el('td', count(entry.count)));
      topTable.tbody.append(tr);
    });
    panel.append(scrollable(topTable.wrap, title));
    const months = Array.isArray(data.months) ? data.months : [];
    if (!months.length) {
      panel.append(info('월별 추이 자료가 없습니다.'));
      return panel;
    }
    const plotControls = selectControl('ms-complex', '그래프로 볼 단지', rows.map((entry, i) => [i, `${i + 1}. ${entry.name}${entry.neighborhood ? ` (${entry.neighborhood})` : ''}`]), '0');
    const plot = el('div', null, { class: 'ms-plot' });
    plotControls.input.addEventListener('change', () => plot.replaceChildren(plotFigure(months, rows[Number(plotControls.input.value)])));
    plot.append(plotFigure(months, rows[0]));
    panel.append(plotControls.group, plot);
    const monthTitle = `${districtName} ${bandName} 순위 단지별 월 중위가격·거래량`;
    const monthly = tableShell(monthTitle, ['단지', ...months.map((month) => {
      const label = el('span', month?.month || '월 미제공');
      if (month?.provisional) label.append(el('small', '잠정', { class: 'ms-tag' }));
      return label;
    })], 'ms-monthly');
    rows.forEach((entry, rowIndex) => {
      const tr = el('tr');
      tr.append(el('th', `${rowIndex + 1}. ${entry.name}`, { scope: 'row' }));
      for (let i = 0; i < months.length; i += 1) {
        const point = entry.series?.[i];
        const cell = el('td');
        cell.append(el('strong', price(point?.median, point?.n)), el('small', count(point?.n)));
        tr.append(cell);
      }
      monthly.tbody.append(tr);
    });
    const notes = el('p', '표의 각 칸은 월 중위가격과 거래건수입니다. 0건은 거래 없음, 미집계는 자료 없음입니다.', { class: 'ms-note' });
    panel.append(notes, scrollable(monthly.wrap, monthTitle));
    return panel;
  }

  function isPublishedPages() {
    return location.hostname === 'weilkod.github.io' && location.pathname === '/apartment-comparison-report/';
  }

  async function readHistory(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(url, { cache: 'no-cache', credentials: 'omit', signal: controller.signal });
      if (!response.ok) {
        const error = new Error('history HTTP error');
        error.status = response.status;
        throw error;
      }
      const data = await response.json();
      if (data?.version !== 1 || typeof data.asOf !== 'string' || !datePattern.test(data.asOf) ||
          !monthPattern.test(data.asOf.slice(0, 7)) || typeof data.source !== 'string' ||
          !Array.isArray(data.months) || !data.months.length ||
          !data.months.every(m => typeof m?.month === 'string' && monthPattern.test(m.month) && typeof m.provisional === 'boolean') ||
          new Set(data.months.map(m => m.month)).size !== data.months.length ||
          !data.months.some(m => m.month < data.asOf.slice(0, 7)) || !isObject(data.city) ||
          !Array.isArray(data.districts) || !isObject(data.coverage) || !Array.isArray(data.coverage.missing) ||
          !Number.isInteger(data.coverage.expected) || data.coverage.expected < 0) {
        throw new Error('unsupported history data');
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadHistory() {
    const published = isPublishedPages();
    if (published) {
      try {
        return { data: await readHistory(PAGES_HISTORY_URL), fallback: false };
      } catch {
        // Keep this usable when the public branch is ahead of Pages or temporarily unavailable.
      }
    }
    return { data: await readHistory(HISTORY_URL), fallback: published };
  }

  function monthNumber(month) { return Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1; }

  function calendarMonth(index) {
    return `${String(Math.floor(index / 12)).padStart(4, '0')}-${String(index % 12 + 1).padStart(2, '0')}`;
  }

  function shortMonth(month, provisional = false) {
    return monthPattern.test(month ?? '') ? month.slice(2).replace('-', '.') + (provisional ? '*' : '') : '';
  }
  const historyPctFormat = new Intl.NumberFormat('ko-KR', { signDisplay: 'exceptZero', maximumFractionDigits: 1 });
  const historyPriceFormat = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  function relative(now, before) { return valid(now) && valid(before) && before > 0 ? (now / before - 1) * 100 : null; }
  function historyPercent(value) { return valid(value) ? `${historyPctFormat.format(Math.round(value * 10) / 10)}%` : '비교 불가'; }
  function historyPrice(point) { return valid(point?.avg) ? `${historyPriceFormat.format(point.avg / 10000)}억` : point?.n === 0 ? '거래 없음' : '미집계'; }
  function historyCalendar(data) {
    return data.months.filter(entry => entry.month < data.asOf.slice(0, 7))
      .slice().sort((a, b) => a.month.localeCompare(b.month));
  }
  function historyPreset(available, key) {
    const end = available.at(-1).month;
    const first = key === 'since' ? HISTORY_START : calendarMonth(monthNumber(end) - Number(key) + 1);
    return { start: (available.find(entry => entry.month >= first) || available.at(-1)).month, end };
  }
  function historyWindow(data, startMonth, endMonth, band) {
    const start = monthNumber(startMonth), end = monthNumber(endMonth);
    const byMonth = new Map(data.months.map(({ month, provisional }, index) => [month, { index, provisional }]));
    const months = Array.from({ length: end - start + 1 }, (_, index) => {
      const month = calendarMonth(start + index);
      return { month, ...byMonth.get(month) };
    });
    const byDistrict = new Map(data.districts.filter(isObject).map(d => [String(d.code), d]));
    function asSeries(code, name, index, series) {
      const values = months.map(m => {
        const entry = Array.isArray(series) ? series[m.index] : null;
        const n = Number.isInteger(entry?.[0]) && entry[0] >= 0 ? entry[0] : null;
        return { n, avg: n > 0 && valid(entry?.[1]) && entry[1] > 0 ? entry[1] : null };
      });
      return { code, name, color: index < 0 ? '#626f81' : HISTORY_COLORS[index],
        dash: index < 0 ? '4 4' : HISTORY_DASHES[index % HISTORY_DASHES.length],
        marker: index < 0 ? 0 : Math.floor(index / HISTORY_DASHES.length) % 3,
        values, hasPrice: values.some(v => valid(v.avg)) };
    }
    return {
      months, latest: months.findLastIndex(m => m.index !== undefined && m.provisional === false),
      districts: DISTRICTS.map(([code, name], index) => asSeries(code, name, index, byDistrict.get(code)?.series?.[band])),
      city: asSeries('city', '서울 전체', -1, data.city[band]),
    };
  }

  function historySummary(months, latest, districts, initialSort, onSort, onChart, openDistrict, pick) {
    const block = el('section', null, {class:'ms-history-summary', 'aria-labelledby':'ms-monthly-summary-title'});
    block.append(el('h4', '서울 25개 구 월별 요약', {id:'ms-monthly-summary-title'}));
    if (latest < 0) {
      block.append(info('선택 기간에 신고기한이 지난 달의 집계가 아직 없습니다.'));
      return block;
    }
    const reference = shortMonth(months[latest].month);
    const start = shortMonth(months[0].month);
    const sorter = selectControl('ms-history-sort', '구 표 정렬', [['price','가격 낮은 순'], ['rise','기준월 대비 상승률 높은 순'], ['trades','거래량 많은 순'], ['district','기본 구 순서']], initialSort);
    const { wrap, tbody } = tableShell(`${reference} 서울 25개 구 평균 실거래가 요약`, ['자치구', '평균가', `${start} 대비 상승률`, '거래량', '단지 순위']);
    const summaryRows = districts.map(d => {
      const point = d.values[latest];
      return { ...d, point, price: point.avg, rise: relative(point.avg, d.values[0]?.avg), trades:point.n };
    });
    function repopulate() {
      const key = sorter.input.value;
      const sorted = summaryRows.slice();
      if (key !== 'district') sorted.sort((a,b) => valid(a[key]) && valid(b[key]) ? (key === 'price' ? a[key]-b[key] : b[key]-a[key]) : Number(valid(b[key])) - Number(valid(a[key])));
      const rows = sorted.map(d => {
        const row = el('tr', null, { 'data-ms-gu': d.code });
        const th = el('th', null, { scope:'row' });
        const add = el('button', d.name, { id:`ms-add-${d.code}`, class:'ms-district-button', type:'button', 'aria-label':`${d.name} 그래프 표시`, 'aria-pressed':String(pick.has(d.code)) });
        add.addEventListener('click', () => {
          onChart(d.code);
          document.getElementById(add.id)?.focus({preventScroll:true});
        });
        th.append(add);
        const avg = el('td', historyPrice(d.point));
        if (d.point.n > 0 && d.point.n < LOW_SAMPLE) avg.append(el('small', '표본 적음'));
        const go = el('button', '보기', {class:'ms-district-button', type:'button', 'aria-label':`${d.name} 단지 순위 보기`});
        go.addEventListener('click', () => openDistrict(d.code));
        const action = el('td'); action.append(go);
        row.append(th, avg, el('td', historyPercent(d.rise)), el('td', count(d.trades)), action);
        return row;
      });
      tbody.replaceChildren(...rows);
    }
    sorter.input.addEventListener('change', () => { onSort(sorter.input.value); repopulate(); });
    repopulate();
    block.append(el('p', `잠정 제외 · 비교 기준 ${start} → ${reference} · 가격·거래량 ${reference} · 구 이름을 누르면 그래프 표시를 바꿀 수 있습니다.`, {class:'ms-note'}), sorter.group, scrollable(wrap, `${reference} 서울 25개 구 요약표`));
    return block;
  }

  function historyHigh(max) {
    const rough = max / 4;
    const magnitude = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= rough) * magnitude;
    return Math.max(4, step * 4);
  }

  function historyMark(x, y, variant, size) {
    if (variant === 1) return `M${x - size},${y - size}h${2 * size}v${2 * size}h${-2 * size}Z`;
    if (variant === 2) return `M${x},${y - size * 1.3}l${size},${size * 1.3}l${-size},${size * 1.3}l${-size},${-size * 1.3}Z`;
    return `M${x - size},${y}a${size},${size} 0 1,0 ${2 * size},0a${size},${size} 0 1,0 ${-2 * size},0Z`;
  }

  function historySwatch(district) {
    const mark = svgEl('svg', { width: 28, height: 14, viewBox: '0 0 28 14', 'aria-hidden': 'true', class: 'ms-history-swatch' });
    mark.append(svgEl('path', { d: 'M0,7H28', fill: 'none', stroke: district.color, 'stroke-width': 2, 'stroke-dasharray': district.dash }),
      svgEl('path', { d: historyMark(14, 7, district.marker, 2.2), fill: district.color }));
    return mark;
  }

  function historyFigure(width, months, districts, focused, mode, volume, selected) {
    const compact = width < 510;
    const priceTop = 22, priceBase = compact ? 172 : 224;
    const dealsTop = priceBase + 36, dealsBase = dealsTop + (compact ? 48 : 62);
    const height = dealsBase + 29;
    const left = 52, right = width - 30, span = right - left;
    const pitch = span / Math.max(1, months.length - 1);
    const x = i => months.length === 1 ? (left + right) / 2 : left + pitch * i;
    const isRelative = mode === 'relative';
    const amount = (district, index) => {
      const value = district.values[index]?.avg;
      return isRelative ? relative(value, district.values[0]?.avg) : valid(value) ? value / 10000 : null;
    };
    const amounts = districts.flatMap(d => months.map((_, i) => amount(d, i))).filter(valid);
    const max = Math.max(0, ...amounts), min = Math.min(0, ...amounts);
    const top = max > 0 ? historyHigh(max) : isRelative ? 0 : 4;
    const floor = min < 0 ? -historyHigh(-min) : isRelative && !top ? -4 : 0;
    const y = value => priceBase - (priceBase - priceTop) * (value - floor) / (top - floor);
    const volumeMax = Math.max(1, ...volume.values.map(point => point.n ?? 0));
    const volumeTop = historyHigh(volumeMax);
    const dy = n => dealsBase - (dealsBase - dealsTop) * n / volumeTop;
    const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'ms-history-svg', 'aria-hidden': 'true', focusable: 'false' });
    for (const [i, month] of months.entries()) {
      if (!month.provisional) continue;
      const from = Math.max(left - 4, x(i) - pitch / 2), to = Math.min(right + 4, x(i) + pitch / 2);
      svg.append(svgEl('rect', { x: from, y: priceTop, width: to - from, height: dealsBase - priceTop, class: 'ms-history-pending' }));
    }
    svg.append(svgEl('text', { x: 2, y: 12 }, isRelative ? '상승률(%)' : '평균가(억)'),
      svgEl('text', { x: 2, y: dealsTop - 11 }, '거래량(건)'));
    const ticks = Array.from({length: 5}, (_, i) => floor + (top - floor) * i / 4);
    for (const tick of ticks) {
      const yy = y(tick);
      svg.append(svgEl('line', { x1: left, y1: yy, x2: right, y2: yy, class: tick === 0 ? 'ms-history-base' : 'ms-history-grid' }),
        svgEl('text', { x: left - 6, y: yy + 3, 'text-anchor': 'end' }, axisNumbers.format(tick)));
    }
    if (floor < 0 && top > 0 && !ticks.includes(0)) svg.append(svgEl('line', {x1:left, y1:y(0), x2:right, y2:y(0), class:'ms-history-base'}));
    svg.append(svgEl('line', {x1:left, y1:dealsBase, x2:right, y2:dealsBase, class:'ms-history-base'}),
      svgEl('text', {x:left - 6, y:dealsBase + 3, 'text-anchor':'end'}, '0'),
      svgEl('line', {x1:left, y1:dealsTop, x2:right, y2:dealsTop, class:'ms-history-grid'}),
      svgEl('text', {x:left - 6, y:dealsTop + 3, 'text-anchor':'end'}, numbers.format(volumeTop)));
    const tickCount = Math.max(1, Math.min(months.length, 11, Math.floor(span / 55) + 1));
    for (let tick = 0; tick < tickCount; tick++) {
      const i = Math.round((months.length - 1) * tick / Math.max(1, tickCount - 1));
      const {month, provisional} = months[i];
      svg.append(svgEl('text', { x: x(i), y: dealsBase + 18, 'text-anchor': 'middle', class: provisional ? 'ms-history-pending-label' : '' }, shortMonth(month, provisional)));
    }
    for (const [i, point] of volume.values.entries()) {
      if (!valid(point.n)) continue;
      const w = Math.max(1, Math.min(18, pitch * .72)), h = dealsBase - dy(point.n);
      svg.append(svgEl('rect', {x:x(i) - w / 2, y:dealsBase - Math.max(1, h), width:w, height:Math.max(1, h),
        fill:volume.color, class: months[i].provisional ? 'ms-history-deal ms-history-deal-pending' : 'ms-history-deal'}));
    }
    const drawOrder = focused ? [...districts.filter(d => d.code !== focused), ...districts.filter(d => d.code === focused)] : districts;
    for (const district of drawOrder) {
      const active = focused === district.code;
      const group = svgEl('g', { class: focused && !active && district.code !== 'city' ? 'ms-history-dim' : 'ms-history-series' });
      let path = '', markers = '', started = false;
      for (const [i, month] of months.entries()) {
        const value = amount(district, i);
        if (!valid(value)) { started = false; continue; }
        const xx = +x(i).toFixed(1), yy = +y(value).toFixed(1);
        path += `${started ? 'L' : 'M'}${xx},${yy}`;
        const isolated = !started && !valid(amount(district, i + 1));
        if (isolated || months.length <= 12 || month.provisional) markers += historyMark(xx, yy, district.marker, active ? 3 : 2.2);
        started = true;
      }
      if (!path) continue;
      group.append(svgEl('path', { d: path, stroke: district.color, fill: 'none', 'stroke-width': active ? 3 : 1.8, 'stroke-dasharray': district.dash, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      if (markers) group.append(svgEl('path', { d: markers, fill: district.color }));
      svg.append(group);
    }
    const cursor = svgEl('line', { x1:x(selected), x2:x(selected), y1:priceTop, y2:dealsBase, class:'ms-history-cursor' });
    svg.append(cursor);
    return {svg, cursor, x, pitch};
  }

  function historyMonthlyTable(months, district, bandLabel) {
    const heading = `${district.name} ${bandLabel} 월별 평균 거래가격 및 거래량`;
    const { wrap, tbody } = tableShell(heading, ['계약월', '평균가격', '거래량', `${shortMonth(months[0].month)} 대비 상승률`], 'ms-history-table');
    months.forEach((month, i) => {
      const { n, avg } = district.values[i];
      const row = el('tr');
      const cell = el('th', null, { scope: 'row' });
      cell.append(el('time', shortMonth(month.month), { datetime: month.month }));
      if (month.provisional) cell.append(' ', el('span', '잠정', { class: 'ms-tag' }));
      const avgText = valid(avg) ? `${numbers.format(avg / 10000)}억` : n === 0 ? '거래 없음' : '미집계';
      const avgCell = el('td', avgText);
      if (valid(avg)) avgCell.append(el('small', price(avg)));
      row.append(cell, avgCell, el('td', count(n)), el('td', historyPercent(relative(avg, district.values[0]?.avg))));
      tbody.append(row);
    });
    // Scroll only the table, and keep its reachable name independent of the visual chart.
    wrap.classList.add('ms-history-table-wrap');
    wrap.setAttribute('tabindex', '0');
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', heading);
    return wrap;
  }

  function districtChart(filters, openDistrict, sizeControl) {
    const chartMetrics = [
      ['price', '평균 매매가'], ['pricePct', '평균 매매가 증감률'],
      ['deals', '거래량'], ['countPct', '거래량 증감률'],
    ];
    const monthlyPick = new Set(['11170', '11200', '11680']);
    const periodPick = new Set(monthlyPick);
    let pick = monthlyPick;
    const box = el('section', null, { class: 'ms-gu-chart', 'aria-labelledby': 'ms-gu-chart-title' });
    const head = el('div', null, { class: 'ms-gu-head' });
    const title = el('h4', '월별 실거래 추이', { id: 'ms-gu-chart-title' });
    head.append(title);
    const indicator = selectControl('ms-gu-metric', '그래프 지표', chartMetrics, 'price');
    const duration = selectControl('ms-history-range', '빠른 기간 선택', HISTORY_RANGES, 'since');
    const startMonth = selectControl('ms-history-start', '시작월', [], '');
    const endMonth = selectControl('ms-history-end', '종료월', [], '');
    const monthRange = el('div', null, { class: 'ms-history-month-range', role: 'group', 'aria-label': '월별 조회 기간' });
    monthRange.append(startMonth.group, el('span', '~', { 'aria-hidden': 'true' }), endMonth.group);
    duration.input.disabled = startMonth.input.disabled = endMonth.input.disabled = true;
    const historyMode = selectControl('ms-history-mode', '가격 그래프', [['relative', '기준월 대비 상승률(%)'], ['price', '평균 가격(억)']], 'relative');
    indicator.group.hidden = true;
    const chartControls = el('div', null, { class: 'ms-history-controls' });
    chartControls.append(duration.group, monthRange, sizeControl, historyMode.group, indicator.group);

    const chooser = el('details', null, { class: 'ms-gu-choose' });
    const selection = el('span', '', { class: 'ms-gu-count' });
    const disclosure = el('summary', '비교할 구 선택');
    disclosure.append(selection);
    const choices = el('fieldset', null, { class: 'ms-gu-fieldset' });
    choices.append(el('legend', '그래프에 표시할 자치구', { class: 'ms-sr-only' }));
    const optionGrid = el('div', null, { class: 'ms-gu-options' });
    const optionInputs = new Map();
    const pickAll = el('button', '전체 선택', { type: 'button', class: 'ms-gu-pick' });
    const clear = el('button', '선택 해제', { type: 'button', class: 'ms-gu-pick' });
    const actions = el('div', null, { class: 'ms-gu-actions' });
    actions.append(pickAll, clear);
    for (const [code, name] of DISTRICTS) {
      const label = el('label', null, { class: 'ms-gu-option' });
      const check = el('input', null, { type: 'checkbox', value: code });
      check.checked = pick.has(code);
      optionInputs.set(code, check);
      check.addEventListener('change', () => {
        toggleDistrict(code, check.checked);
      });
      label.append(check, el('span', name));
      optionGrid.append(label);
    }
    choices.append(actions, optionGrid);
    chooser.append(disclosure, choices);
    const status = el('p', '', { class: 'ms-sr-only', role: 'status' });
    const result = el('div', null, { class: 'ms-gu-result', id: 'ms-gu-result' });
    const historyAnnouncement = el('p', '', { class: 'ms-sr-only', role: 'status' });
    box.append(head, chartControls, chooser, status, historyAnnouncement, result);
    let view = 'history';
    let summarySort = 'price';
    let volumeCode = 'city';
    let history = null;
    let availableMonths = [];
    let historyError = null;
    let historyPending = false;
    let historyKey = '';
    let focusedCode = '';
    let tableCode = '';
    let tableOpen = false;
    let redraw = null;
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => requestAnimationFrame(() => redraw?.()));
      observer.observe(result);
    } else {
      window.addEventListener('resize', () => redraw?.());
    }

    const metricText = (key) => chartMetrics.find(([id]) => id === key)?.[1] ?? '';
    function format(value, key) {
      if (key === 'price') return `${numbers.format(value / 10000)}억`;
      return key === 'deals' ? count(value) : `${signed.format(value)}%`;
    }
    function niceLimit(max, min) {
      if (!valid(max) || max <= 0) return min;
      const multiple = 10 ** Math.floor(Math.log10(max));
      for (const digit of [1, 2, 2.5, 5, 10]) if (max <= digit * multiple) return Math.max(min, digit * multiple);
      return max;
    }
    function getRow(metric, key) {
      const field = key === 'price' || key === 'pricePct' ? 'avg' : 'n';
      const current = metric?.current?.[field], previous = metric?.previous?.[field];
      if (key === 'price' || key === 'deals') return { values: [current, previous], notes: [metric?.current, metric?.previous].map(p => field === 'avg' && p?.pn === 0 ? '거래 없음' : '미집계') };
      const pct = metric?.[key];
      return { values: [valid(current) && valid(previous) && previous > 0 && valid(pct) ? pct : null], notes: [previous === 0 ? '비교 불가 (기준 0)' : '비교 불가'] };
    }
    function rowBar(value, missing, key, limit, changeMode, seriesIndex) {
      const row = el('div', null, { class: 'ms-gu-bar-row' });
      const track = el('span', null, { class: `ms-gu-track${changeMode ? ' ms-gu-track-change' : ''}`, 'aria-hidden': 'true' });
      const val = el('span', valid(value) ? format(value, key) : missing, { class: `ms-gu-val${valid(value) ? '' : ' ms-missing'}` });
      if (!changeMode) val.prepend(el('span', seriesIndex === 0 ? '집계 기간 ' : '비교 기간 ', { class: 'ms-sr-only' }));
      if (valid(value)) {
        if (key === 'price') val.title = price(value);
        const kind = changeMode ? value >= 0 ? 'ms-gu-positive' : 'ms-gu-negative' : seriesIndex === 0 ? 'ms-gu-current' : 'ms-gu-prior';
        const bar = el('span', null, { class: `ms-gu-bar ${kind}` });
        const width = Math.min(100, Math.abs(value) / limit * (changeMode ? 50 : 100));
        bar.style.width = `${width}%`;
        bar.style.left = `${changeMode ? 50 - (value < 0 ? width : 0) : 0}%`;
        track.append(bar);
        if (value === 0) track.classList.add('ms-gu-track-zero');
      }
      row.append(track, val);
      return row;
    }
    function paintComparison() {
      const { P, period, cmp, band, reason } = filters();
      const key = indicator.input.value;
      if (!P) {
        result.replaceChildren(pendingInfo(reason));
        return;
      }
      if (!periodReady(P, period)) {
        result.replaceChildren(periodPending(P, period));
        return;
      }
      if (!pick.size) {
        result.replaceChildren(info('그래프로 비교할 구를 하나 이상 선택하세요. 아래 표에서는 전체 25개 구를 볼 수 있습니다.'));
        return;
      }
      const districts = DISTRICTS.filter(([code]) => pick.has(code)).map(([code, name]) => {
        const metric = periodMetric(P.districts?.[name], period, cmp, band);
        return { name, low: (key === 'price' || key === 'pricePct') && lowSample(metric), ...getRow(metric, key) };
      });
      const changeMode = key.endsWith('Pct');
      const min = key === 'price' ? 10000 : key === 'deals' ? 1 : 0.1;
      const max = Math.max(0, ...districts.flatMap(row => row.values.filter(valid).map(Math.abs)));
      const limit = niceLimit(max, min);
      const metricName = metricText(key);
      const caption = el('p', `${BANDS.find(([id]) => id === band)[1]} · ${metricName}`, { class: 'ms-gu-caption' });
      const legend = el('div', null, { class: 'ms-gu-legend' });
      for (const [cls, text] of changeMode ? [['ms-gu-negative', '감소 (−)'], ['ms-gu-positive', '증가 (+)']] : [['ms-gu-current', '집계 기간'], ['ms-gu-prior', '비교 기간']]) {
        const item = el('span');
        item.append(el('i', null, { class: cls, 'aria-hidden': 'true' }), text);
        legend.append(item);
      }
      const axis = el('div', null, { class: 'ms-gu-axis', 'aria-hidden': 'true' });
      const zero = key === 'price' ? '0억' : key === 'deals' ? '0건' : '0%';
      const labels = el('div', null, { class: 'ms-gu-axis-labels' });
      for (const tick of changeMode ? [format(-limit, key), zero, format(limit, key)] : [zero, format(limit, key)]) labels.append(el('span', tick));
      axis.append(el('span', ''), labels, el('span', ''));
      const list = el('ul', null, { class: 'ms-gu-bars', 'aria-label': `${metricName} 구별 비교 값` });
      for (const d of districts) {
        const li = el('li', null, { class: 'ms-gu-row' });
        const scores = el('div', null, { class: 'ms-gu-scores' });
        d.values.forEach((value, i) => scores.append(rowBar(value, d.notes[i], key, limit, changeMode, i)));
        const name = el('strong', d.name, { class: 'ms-gu-name' });
        if (d.low) name.append(' ', lowTag());
        li.append(name, scores);
        list.append(li);
      }
      const childNodes = [caption, legend];
      if (districts.some(d => d.values.some(valid))) childNodes.push(axis);
      else childNodes.push(el('p', '선택한 구에 이 지표의 비교 가능한 수치가 없습니다.', { class: 'ms-note' }));
      childNodes.push(list);
      result.replaceChildren(...childNodes);
    }
    function applyHistoryPreset() {
      if (!availableMonths.length || duration.input.value === 'custom') return;
      const { start, end } = historyPreset(availableMonths, duration.input.value);
      startMonth.input.value = start;
      endMonth.input.value = end;
    }
    function changeHistoryMonth(changed) {
      if (!availableMonths.length) return;
      const start = startMonth.input, end = endMonth.input;
      if (start.value > end.value) {
        if (changed === start) end.value = start.value;
        else start.value = end.value;
      }
      duration.input.value = 'custom';
      paint();
    }
    function paintHistory() {
      const start = startMonth.input.value, end = endMonth.input.value, mode = historyMode.input.value;
      const { band } = filters();
      const nextKey = `${history ? 'ready' : historyPending ? 'loading' : historyError ? 'error' : 'idle'}:${start}:${end}:${band}:${mode}:${Array.from(pick).join(',')}`;
      if (nextKey === historyKey) return;
      historyKey = nextKey;
      redraw = null;
      result.setAttribute('aria-busy', String(historyPending));
      if (!history) {
        if (!historyError) {
          if (!historyPending) { requestHistory(); return; }
          result.replaceChildren(info('월별 실거래 데이터를 불러오는 중입니다.'));
          return;
        }
        const retry = el('button', '월별 데이터 다시 불러오기', { type: 'button', class: 'ms-retry' });
        retry.addEventListener('click', () => { historyMode.input.focus({preventScroll:true}); requestHistory(); });
        result.replaceChildren(info('월별 집계를 불러오지 못했습니다. 다시 시도해 주세요.'), retry);
        return;
      }
      const { data, fallback } = history;
      const { months, districts, city, latest } = historyWindow(data, start, end, band);
      const shown = [city, ...districts.filter(d => pick.has(d.code))];
      const bandLabel = BANDS.find(([id]) => id === band)[1];
      const first = shortMonth(months[0].month), last = shortMonth(months.at(-1).month, months.at(-1).provisional);
      if (!shown.some(d => d.code === focusedCode)) focusedCode = '';
      if (!shown.some(d => d.code === tableCode)) tableCode = focusedCode || 'city';
      if (!shown.some(d => d.code === volumeCode)) volumeCode = 'city';
      const caption = el('p', `${first}~${last} · ${bandLabel} · 계약월 기준`, { class: 'ms-gu-caption' });
      const meta = el('p', null, { class: 'ms-note ms-history-meta' });
      meta.append('월별 데이터 기준일 ', date(data.asOf));
      const notes = [];
      if (fallback) notes.push(info('최신 파일에 연결하지 못해 이 페이지에 포함된 장기 집계를 표시합니다.', 'ms-banner'));
      if (data.coverage.missing.length || data.coverage.stale?.length) notes.push(el('p', `전체 파일: 미집계 ${data.coverage.missing.length}개 구·월 · 이전 수집값 사용 ${data.coverage.stale?.length || 0}개 구·월`, {class:'ms-note'}));
      const pending = months.filter(m => m.provisional);
      if (pending.length) notes.push(el('p', `${pending.map(m => shortMonth(m.month, true)).join(', ')} 잠정 · 신고 지연이나 계약 해제로 수정될 수 있습니다. 당월은 제외합니다.`, { class: 'ms-note ms-history-pending-note' }));
      const legend = el('ul', null, { class: 'ms-history-legend', 'aria-label': '그래프의 지역과 신고기한 경과월 기준 가격 변화율' });
      const legendButtons = new Map();
      const chart = el('div', null, { class: 'ms-history-plot', tabindex: '0', role: 'group', 'aria-label': `${first} 기준 ${mode === 'relative' ? '상승률' : '평균 가격'}과 거래량 그래프. 방향키로 월을 이동합니다.` });
      const chartStatus = el('div', null, { class: 'ms-month-readout', id:'ms-month-readout' });
      chart.setAttribute('aria-describedby','ms-month-readout');
      const keyboardStatus = el('span', '', { class: 'ms-sr-only', 'aria-live':'polite' });
      const volumeSelect = selectControl('ms-history-volume-gu', '거래량 지역', shown.map(d => [d.code, d.name]), volumeCode);
      volumeSelect.group.classList.add('ms-history-volume');
      let pickedMonth = latest < 0 ? months.length - 1 : latest;
      let figure = null, lastWidth = null, lastFocus = null, lastVolume = null;
      function setMonth(i, announce = false) {
        if (!Number.isInteger(i) || i < 0 || i >= months.length) return;
        pickedMonth = i;
        if (figure) for (const attr of ['x1','x2']) figure.cursor.setAttribute(attr, figure.x(i));
        const month = months[i];
        const label = `${shortMonth(month.month)}${month.provisional ? ' · 잠정' : ''} · 상승률 기준 ${first}`;
        const list = el('ul');
        for (const d of shown) {
          const point = d.values[i];
          const change = historyPercent(relative(point.avg, d.values[0]?.avg));
          const sample = point.n > 0 && point.n < LOW_SAMPLE ? ' · 표본 적음' : '';
          const li = el('li', null);
          li.append(el('b', d.name), el('span', `${historyPrice(point)} · ${change} · ${count(point.n)}${sample}`));
          list.append(li);
        }
        chartStatus.replaceChildren(el('strong', label), list);
        if (announce) keyboardStatus.textContent = chartStatus.textContent;
      }
      redraw = () => {
        const width = chart.clientWidth;
        if (width < 160 || (width === lastWidth && lastFocus === focusedCode && lastVolume === volumeCode)) return;
        lastWidth = width;
        lastFocus = focusedCode;
        lastVolume = volumeCode;
        figure = historyFigure(width, months, shown, focusedCode, mode, shown.find(d => d.code === volumeCode), pickedMonth);
        chart.replaceChildren(figure.svg);
      };
      function pointerMonth(event, fromTap = false) {
        if (!figure || (!fromTap && event.pointerType === 'touch')) return;
        const rect = figure.svg.getBoundingClientRect();
        const units = (event.clientX - rect.left) * lastWidth / rect.width;
        const i = Math.max(0, Math.min(months.length - 1, Math.round((units - figure.x(0)) / figure.pitch)));
        if (i !== pickedMonth) setMonth(i);
      }
      chart.addEventListener('pointermove', pointerMonth);
      chart.addEventListener('click', event => pointerMonth(event, true));
      chart.addEventListener('keydown', event => {
        let target;
        if (event.key === 'ArrowLeft') target = Math.max(0, pickedMonth - 1);
        if (event.key === 'ArrowRight') target = Math.min(months.length - 1, pickedMonth + 1);
        if (event.key === 'Home') target = 0;
        if (event.key === 'End') target = months.length - 1;
        if (target === undefined) return;
        event.preventDefault();
        setMonth(target, true);
      });
      volumeSelect.input.addEventListener('change', () => { volumeCode = volumeSelect.input.value; redraw?.(); });
      const detail = el('details', null, { class: 'ms-history-detail' });
      detail.open = tableOpen;
      const tableSelect = selectControl('ms-history-table-gu', '표로 볼 지역', shown.map(d => [d.code, d.name]), tableCode);
      const tableHost = el('div');
      function paintTable() { if (detail.open) tableHost.replaceChildren(historyMonthlyTable(months, shown.find(d => d.code === tableCode), bandLabel)); }
      detail.addEventListener('toggle', () => { tableOpen = detail.open; if (!tableHost.firstChild) paintTable(); });
      tableSelect.input.addEventListener('change', () => { tableCode = tableSelect.input.value; paintTable(); });
      detail.append(el('summary', '월별 상세표: 가격·거래량·기준월 대비 상승률'), tableSelect.group, tableHost);
      for (const district of shown) {
        const hasLine = district.hasPrice && (mode !== 'relative' || valid(district.values[0]?.avg));
        const item = el('li');
        const button = el(hasLine ? 'button' : 'span', null, hasLine ? {type:'button', 'aria-pressed':String(focusedCode === district.code)} : {class:'ms-history-absent'});
        const delta = relative(district.values[latest]?.avg, district.values[0]?.avg);
        const changeLabel = !hasLine && mode === 'relative' && !valid(district.values[0]?.avg)
          ? '기준월 가격 없음 · 비교 불가'
          : !hasLine ? '비교 자료 없음' : valid(delta) ? historyPercent(delta) : '기간 비교 불가';
        button.append(historySwatch(district), district.name, el('small', changeLabel));
        if (hasLine) {
          legendButtons.set(district.code, button);
          button.addEventListener('click', () => {
            focusedCode = focusedCode === district.code ? '' : district.code;
            for (const [code, b] of legendButtons) b.setAttribute('aria-pressed', String(focusedCode === code));
            if (focusedCode) {
              volumeCode = tableCode = focusedCode;
              volumeSelect.input.value = tableSelect.input.value = focusedCode;
              if (detail.open) paintTable(); else tableHost.replaceChildren();
            }
            redraw?.();
          });
        }
        item.append(button); legend.append(item);
      }
      const summary = historySummary(months, latest, districts, summarySort,
        sort => { summarySort = sort; }, code => toggleDistrict(code, !pick.has(code)), openDistrict, pick);
      const method = el('details', null, { class:'ms-history-detail' });
      method.append(el('summary', '집계 기준과 날짜 읽는 법'), el('p', `국토교통부 아파트 매매 실거래 상세 API 자체 집계. 전체, 59㎡급(55㎡ 이상~63㎡ 미만), 84㎡급(80㎡ 이상~90㎡ 이하) 중 선택합니다. 평균가격은 거래 단지·층·면적 구성에 따라 달라지며 가격지수가 아닙니다. 거래 없음(0건)과 미집계에서는 가격선을 끊습니다. 상승률 = (선택 월 평균가격 ÷ 조회 시작월 평균가격 − 1) × 100. 시작월은 0%이며 모든 지역이 같은 월을 기준으로 합니다. 시작월 또는 선택 월에 가격이 없으면 비교하지 않습니다.`, {class:'ms-note'}));
      const baseLabel = latest >= 0 ? `${shortMonth(months[latest].month)}까지` : '신고기한 경과월 없음';
      const chartHelp = el('p', `기준월 ${first} = 0% · 지역명 옆은 기준월 대비 상승률(${baseLabel}). 그래프에서 월을 가리키거나 탭하면 상세값을 볼 수 있습니다.`, {class:'ms-note ms-help-inline'});
      result.replaceChildren(caption, meta, ...notes, legend, chartHelp, volumeSelect.group, chart, chartStatus, keyboardStatus, summary, detail, method);
      setMonth(pickedMonth);
      redraw?.();
      paintTable();
      historyAnnouncement.textContent = `${first}부터 ${last}까지, 서울 전체와 선택한 자치구 ${shown.length - 1}곳의 월별 실거래입니다.`;
    }

    async function requestHistory() {
      if (history || historyPending) return;
      historyPending = true;
      historyError = null;
      paint();
      try {
        history = await loadHistory();
        availableMonths = historyCalendar(history.data);
        for (const {input} of [startMonth, endMonth]) {
          input.replaceChildren(...availableMonths.map(({month, provisional}) =>
            el('option', `${month.slice(0, 4)}년 ${Number(month.slice(5))}월${provisional ? ' (잠정)' : ''}`, {value:month})));
          input.disabled = false;
        }
        duration.input.disabled = false;
        applyHistoryPreset();
      } catch (error) {
        historyError = error;
      } finally {
        historyPending = false;
        if (view === 'history') paint();
      }
    }
    function paint() {
      selection.textContent = ` ${pick.size}/${view === 'history' ? HISTORY_LIMIT : DISTRICTS.length}개`;
      pickAll.setAttribute('aria-disabled', String(pick.size === DISTRICTS.length));
      clear.setAttribute('aria-disabled', String(pick.size === 0));
      if (view === 'history') paintHistory();
      else {
        historyKey = '';
        redraw = null;
        result.removeAttribute('aria-busy');
        historyAnnouncement.textContent = '';
        paintComparison();
      }
    }
    function setView(value) {
      if (view === value) return;
      view = value;
      const isHistory = view === 'history';
      pick = isHistory ? monthlyPick : periodPick;
      title.textContent = isHistory ? '월별 실거래 추이' : '구별 기간 비교 그래프';
      indicator.group.hidden = isHistory;
      duration.group.hidden = monthRange.hidden = !isHistory;
      historyMode.group.hidden = !isHistory;
      pickAll.hidden = isHistory;
      for (const [code, input] of optionInputs) input.checked = pick.has(code);
      paint();
    }
    function reportSelection() {
      if (focusedCode !== 'city' && !monthlyPick.has(focusedCode)) focusedCode = '';
      paint();
      status.textContent = '';
    }
    function toggleDistrict(code, checked) {
      if (checked && view === 'history' && !pick.has(code) && pick.size >= HISTORY_LIMIT) {
        optionInputs.get(code).checked = false;
        status.textContent = '';
        status.textContent = `최대 ${HISTORY_LIMIT}개까지 비교할 수 있어요. 선택한 구를 먼저 해제해 주세요.`;
        return;
      }
      if (checked) pick.add(code); else pick.delete(code);
      optionInputs.get(code).checked = checked;
      reportSelection();
    }
    function setAll(on) {
      pick.clear();
      for (const [code, input] of optionInputs) {
        if (on) pick.add(code);
        input.checked = on;
      }
      reportSelection();
    }
    pickAll.hidden = true;
    status.className = 'ms-gu-selection-status';
    pickAll.addEventListener('click', () => { if (view === 'compare' && pick.size < DISTRICTS.length) setAll(true); });
    clear.addEventListener('click', () => { if (pick.size) setAll(false); });
    indicator.input.addEventListener('change', paint);
    duration.input.addEventListener('change', () => { applyHistoryPreset(); paint(); });
    startMonth.input.addEventListener('change', () => changeHistoryMonth(startMonth.input));
    endMonth.input.addEventListener('change', () => changeHistoryMonth(endMonth.input));
    historyMode.input.addEventListener('change', paint);
    return { box, paint, setView };
  }

  function render(data, localFallback = false, periodsState = { P: null, reason: 'missing' }) {
    const P = periodsState.P;
    const rangeBar = el('div', null, { class: 'ms-controls ms-range-bar' });
    const firstReady = RANGE_PERIODS.find(([key]) => periodReady(P, key))?.[0] ?? '30d';
    const dateRanges = RANGE_PERIODS.filter(([key]) => periodReady(P, key));
    const rangeSelect = selectControl('ms-range', '집계기간', (dateRanges.length ? dateRanges : [['30d', '집계 기간 준비 중']]).map(([key, label]) => [key, dateOption(P?.windows?.[key]?.price?.cur, label)]), firstReady);
    const compareSelect = selectControl('ms-compare', '비교기간', [], 'prev');
    const tradeDates = el('div');
    rangeSelect.input.disabled = compareSelect.input.disabled = !dateRanges.length;
    rangeBar.append(rangeSelect.group, compareSelect.group);
    function currentRange() {
      const key = rangeSelect.input.value;
      return { key, cmp: effectiveCompare(P, key, compareSelect.input.value) };
    }
    function syncCompare() {
      const key = rangeSelect.input.value;
      const requested = compareSelect.input.value;
      const candidates = COMPARES.filter(([phase]) => phase !== 'yoy' || periodMeta(P, key).yoy);
      compareSelect.input.replaceChildren(...candidates.map(([phase]) => el('option', dateOption(P?.windows?.[key]?.price?.[phase], '비교기간 준비 중'), { value: phase })));
      compareSelect.input.value = candidates.some(([phase]) => phase === requested) ? requested : 'prev';
      tradeDates.replaceChildren(...(periodReady(P, key) ? [windowLine(P, key, compareSelect.input.value)] : []));
    }
    const city = el('div', null, { class: 'ms-block' });
    const cityBody = el('div');
    city.append(el('h3', '서울 전체'), cityBody);
    function paintCity() {
      if (!P) { cityBody.replaceChildren(pendingInfo(periodsState.reason)); return; }
      const { key, cmp } = currentRange();
      cityBody.replaceChildren(periodReady(P, key) ? periodTable(P, P.city, '서울 전체', key, cmp) : periodPending(P, key));
    }
    const districtData = new Map((Array.isArray(data.districts) ? data.districts : []).filter(Boolean).map((d) => [String(d.code), d]));
    const hasData = DISTRICTS.some(([code]) => hasRanking(districtData.get(code)));
    const first = DISTRICTS.find(([code, name]) => P?.districts?.[name] || hasRanking(districtData.get(code))) ?? DISTRICTS[0];
    const comparison = el('div', null, { class: 'ms-block' });
    comparison.append(el('h3', '서울 25개 구 비교'));
    const summaryControls = el('div', null, { class: 'ms-controls' });
    const sizeSelect = selectControl('ms-size', '전용면적', [['59', '59㎡급'], ['84', '84㎡급'], ['all', '전체 면적']], '59');
    summaryControls.append(sizeSelect.group);
    const summary = el('div');
    const districtPlot = districtChart(() => ({ P, reason: periodsState.reason, period: currentRange().key, cmp: currentRange().cmp, band: sizeSelect.input.value }), code => chooseDistrict(code, true), sizeSelect.group);
    comparison.append(summary);
    const detail = el('div', null, { class: 'ms-block', id: 'ms-detail' });
    const detailTitle = el('h3', '구별 상세', { id: 'ms-detail-title', tabindex: '-1' });
    const detailControls = el('div', null, { class: 'ms-controls' });
    const districtSelect = selectControl('ms-district', '구 선택', DISTRICTS, first[0]);
    detailControls.append(districtSelect.group);
    const metrics = el('div');
    const ranking = el('div', null, { class: 'ms-ranking' });
    const rankingTitle = el('h4', '시세 TOP 10 및 월별 추이');
    const rankingSelect = selectControl('ms-rank-size', '순위 전용면적', bandControls(data, BANDS.slice(1)), '59');
    const rankingContent = el('div');
    ranking.append(rankingTitle, rankingSelect.group, rankingContent);
    detail.append(detailTitle, detailControls, ranking, metrics);
    let districtCode = first[0];
    let districtButtons = new Map();

    function paintSummary() {
      const { key: period, cmp } = currentRange();
      const band = sizeSelect.input.value;
      if (!P || !periodReady(P, period)) {
        summary.replaceChildren();
        districtButtons = new Map();
        districtPlot.paint();
        return;
      }
      const label = `서울 25개 구 ${periodMeta(P, period).label} ${compareLabel(cmp)} 대비 ${BANDS.find(([key]) => key === band)[1]}`;
      const { wrap, tbody } = tableShell(label, ['자치구', '거래량 (신고 기한 반영)', '거래량 변화', '평균가격', '평균가격 변화'], 'ms-summary');
      wrap.classList.add('ms-summary-scroll');
      districtButtons = new Map();
      for (const [code, name] of DISTRICTS) {
        const m = periodMetric(P.districts?.[name], period, cmp, band);
        const row = el('tr');
        const cell = el('th', null, { scope: 'row' });
        const button = el('button', name, { type: 'button', 'aria-pressed': String(code === districtCode), 'aria-label': `${name} 상세 통계`, 'aria-controls': 'ms-detail', class: 'ms-district-button' });
        button.addEventListener('click', () => {
          periodDistrictSelect.input.value = code;
          periodDistrict.replaceChildren(detailMetrics(name));
          periodDetails.open = true;
          periodDistrictSelect.input.focus();
        });
        districtButtons.set(code, button);
        cell.append(button);
        const deals = el('td');
        deals.append(el('strong', count(m?.current?.n)), el('small', `비교: ${count(m?.previous?.n)}`));
        const avg = el('td');
        avg.append(el('strong', price(m?.current?.avg, m?.current?.pn)), el('small', sampleText(m?.current?.pn)),
          el('small', `비교: ${price(m?.previous?.avg, m?.previous?.pn)}${valid(m?.previous?.pn) ? ` (${sampleText(m.previous.pn)})` : ''}`));
        const dealsChange = el('td');
        dealsChange.append(change(m?.countPct, m?.current?.n, m?.previous?.n));
        const avgChange = el('td');
        avgChange.append(change(m?.pricePct, m?.current?.avg, m?.previous?.avg));
        if (lowSample(m)) avgChange.append(' ', lowTag());
        row.append(cell, deals, dealsChange, avg, avgChange);
        tbody.append(row);
      }
      summary.replaceChildren(scrollable(wrap, label));
      districtPlot.paint();
    }

    function selectedName() { return DISTRICTS.find(([code]) => code === districtCode)[1]; }
    function detailMetrics(name) {
      if (!P) return pendingInfo(periodsState.reason);
      const { key, cmp } = currentRange();
      return periodReady(P, key) ? periodTable(P, P.districts?.[name], name, key, cmp) : periodPending(P, key);
    }
    function paintRanking() { rankingContent.replaceChildren(rankingPanel(data, districtData.get(districtCode), selectedName(), rankingSelect.input.value)); }
    function paintDetail() {
      const name = selectedName();
      detailTitle.textContent = `${name} 단지 순위`;
      rankingTitle.textContent = `${name} 아파트 TOP 10 및 월별 추이`;
      metrics.replaceChildren();
      paintRanking();
    }
    function chooseDistrict(code, moveFocus = false) {
      if (districtCode !== code) {
        districtButtons.get(districtCode)?.setAttribute('aria-pressed', 'false');
        districtCode = code;
        districtSelect.input.value = code;
        districtButtons.get(code)?.setAttribute('aria-pressed', 'true');
        paintDetail();
      }
      if (moveFocus) {
        setTab('ranking');
        detailTitle.focus({ preventScroll: true });
        detailTitle.scrollIntoView({ block: 'nearest' });
      }
    }

    const lagDays = valid(P?.reportLagDays) ? P.reportLagDays : 30;
    const method = el('p', `기준일(데이터 갱신일) 기준으로 비교합니다. 평균가격은 기준일까지 들어온 신고를 반영합니다. 거래량은 신고 지연을 고려해 기준일 ${lagDays}일 전까지 집계합니다. 비교 대상은 직전 같은 길이 기간 또는 1년 전 같은 기간(180일 이하)입니다. 가격 표본이 ${LOW_SAMPLE}건 미만이면 표본 적음으로 표시합니다.`, { class: 'ms-note' });
    const averageNote = el('p', '평균가격은 기간 내 신고 매매가격의 평균으로, 거래 면적·단지·층 구성에 따라 달라질 수 있습니다. 자료가 없으면 미집계, 비교 자료가 없거나 기준값이 0이면 비교 불가로 표시합니다.', { class: 'ms-note' });
    const bandNote = el('p', null, { class: 'ms-note' });
    bandNote.append('전용면적 기준: ', bandControls(data, BANDS).map(([key, label]) => {
      const short = BANDS.find(([k]) => k === key)[1];
      return label === short ? short : `${short} = ${label}`;
    }).join(' / '));
    const meta = el('p', null, { class: 'ms-meta' });
    meta.append('아파트 매매 · 계약일 기준');

    root.append(meta);
    if (periodsState.fallback) root.append(info('공개 저장소의 최신 기간별 집계 대신 이 페이지에 포함된 파일을 표시합니다. 데이터 기준일을 확인하세요.', 'ms-banner'));
    if (data.mode === 'fixture') root.append(info('테스트용 예시 데이터입니다. 실제 서울 시장 수치가 아니며 투자 판단에 사용하지 마세요.', 'ms-banner'));
    if (data.mode === 'cache') root.append(info('저장된 데이터를 표시 중입니다. 기준일 이후의 신고나 정정은 반영되지 않을 수 있습니다.', 'ms-banner'));
    if (localFallback) root.append(info('공개 저장소의 최신 파일을 불러오지 못해 이 페이지에 포함된 파일을 표시합니다. 데이터 기준일을 확인하세요.', 'ms-banner'));
    if (!P && !hasData) root.append(info('표시할 서울 아파트 실거래 통계가 아직 없습니다. 미집계는 0건을 뜻하지 않습니다.'));
    const tabs = el('div', null, { class: 'ms-history-views ms-market-tabs', role: 'tablist', 'aria-label': '서울 시장 통계 보기' });
    const plotArea = el('div');
    const periodTop = el('div', null, { class: 'ms-period-top' });
    const periodBottom = el('div');
    const periodDetails = el('details', null, { class: 'ms-history-detail' });
    const periodDistrictSelect = selectControl('ms-period-district', '구 선택', DISTRICTS, first[0]);
    const periodDistrict = el('div');
    periodDetails.append(el('summary', '구별 기간 상세 통계'), periodDistrictSelect.group, periodDistrict);
    const periodDate = el('p', null, {class:'ms-note'});
    periodDate.append('기간 비교 데이터 기준일 ', date(P?.asOf || data.asOf), ' · 표 가격 단위: 만원');
    periodTop.append(periodDate, rangeBar, tradeDates, city);
    periodBottom.append(comparison, periodDetails, method, averageNote);
    const plotPanel = el('section', null, { role: 'tabpanel', tabindex: '0' });
    const rankingPanelHost = el('section', null, { role: 'tabpanel', tabindex: '0' });
    plotArea.append(districtPlot.box);
    plotPanel.append(periodTop, plotArea, periodBottom, bandNote);
    rankingPanelHost.append(detail);
    const tabList = [ ['history', '월별 추이'], ['compare', '기간 비교'], ['ranking', '구별 단지 TOP 10'] ];
    const tabButtons = new Map();
    for (const [mode, label] of tabList) {
      const tab = el('button', label, { id: `ms-tab-${mode}`, type: 'button', role: 'tab' });
      tab.addEventListener('click', () => setTab(mode));
      tab.addEventListener('keydown', event => {
        const current = tabList.findIndex(([key]) => key === mode);
        const next = event.key === 'ArrowRight' ? (current + 1) % tabList.length : event.key === 'ArrowLeft' ? (current + tabList.length - 1) % tabList.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabList.length - 1 : -1;
        if (next < 0) return;
        event.preventDefault();
        const key = tabList[next][0];
        setTab(key);
        tabButtons.get(key).focus();
      });
      tabButtons.set(mode, tab);
      tabs.append(tab);
    }
    function setTab(mode) {
      const isRanking = mode === 'ranking';
      for (const [key, button] of tabButtons) {
        button.setAttribute('aria-selected', String(mode === key));
        button.tabIndex = mode === key ? 0 : -1;
        button.setAttribute('aria-controls', key === 'ranking' ? 'ms-panel-ranking' : 'ms-panel-chart');
      }
      plotPanel.id = 'ms-panel-chart';
      plotPanel.setAttribute('aria-labelledby', `ms-tab-${mode === 'compare' ? 'compare' : 'history'}`);
      rankingPanelHost.id = 'ms-panel-ranking';
      rankingPanelHost.setAttribute('aria-labelledby', 'ms-tab-ranking');
      plotPanel.hidden = isRanking;
      rankingPanelHost.hidden = !isRanking;
      periodTop.hidden = periodBottom.hidden = mode !== 'compare';
      if (!isRanking) districtPlot.setView(mode);
    }
    periodDistrictSelect.input.addEventListener('change', () => periodDistrict.replaceChildren(detailMetrics(periodDistrictSelect.input.selectedOptions[0].textContent)));
    root.append(tabs, plotPanel, rankingPanelHost, sourceLinks(data));
    setTab('history');
    function paintRange() {
      syncCompare();
      paintCity();
      paintSummary();
      periodDistrict.replaceChildren(detailMetrics(periodDistrictSelect.input.selectedOptions[0].textContent));
    }
    rangeSelect.input.addEventListener('change', paintRange);
    compareSelect.input.addEventListener('change', paintRange);
    sizeSelect.input.addEventListener('change', paintSummary);
    syncCompare();
    paintCity();
    districtSelect.input.addEventListener('change', () => chooseDistrict(districtSelect.input.value));
    rankingSelect.input.addEventListener('change', paintRanking);
    paintSummary();
    paintDetail();
    paintRange();
  }

  const heading = el('h2', '서울 시장 통계', { id: 'market-stats-title' });
  const intro = el('p', '서울 전체와 25개 자치구의 아파트 매매 실거래를 비교합니다. 리포트의 개인 조건 필터는 이 통계에 적용되지 않습니다.', { class: 'ms-intro' });
  const feedback = el('div', null, { role: 'status' });
  const loadStatus = info('서울 시장 통계를 불러오는 중입니다.');
  feedback.append(loadStatus);
  root.replaceChildren(heading, intro, feedback);

  function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }

  async function readData(url, signal) {
    const response = await fetch(url, { cache: 'no-cache', signal });
    if (!response.ok) throw new Error('market data HTTP error');
    const data = await response.json();
    if (!data || data.version !== 1 || !datePattern.test(data.asOf) || !['fixture', 'live', 'cache'].includes(data.mode) ||
        typeof data.source !== 'string' || ![data.city?.metrics, data.periods, data.bands, data.ranking].every(isObject) ||
        !Array.isArray(data.districts) || !Array.isArray(data.months)) {
      throw new Error('unsupported market data');
    }
    return data;
  }

  async function readPeriods(url, signal) {
    const response = await fetch(url, { cache: 'no-cache', signal });
    if (!response.ok) throw new Error('periods HTTP error');
    const data = await response.json();
    if (!data || data.version !== 1 || !datePattern.test(data.asOf) || ![data.windows, data.city, data.districts].every(isObject)) {
      throw new Error('unsupported periods data');
    }
    return data;
  }

  // 기간별 집계는 없어도 나머지 통계는 보여야 하므로 실패를 상태로 돌려준다.
  async function loadPeriods() {
    let P = null, fallback = false;
    if (isPublishedPages()) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try { P = await readPeriods(PAGES_PERIODS_URL, controller.signal); } catch { /* 로컬 파일로 */ } finally { clearTimeout(timeout); }
      fallback = !P;
    }
    if (!P) {
      try { P = await readPeriods(PERIODS_URL); } catch { return { P: null, reason: 'missing' }; }
    }
    // 전체 백필이 덜 끝나도 준비된 기간은 보여주고, 준비된 기간이 하나도 없을 때만 전체를 준비 중으로 둔다.
    if (!RANGE_PERIODS.some(([key]) => periodReady(P, key))) return { P: null, reason: 'incomplete' };
    return { P, reason: '', fallback };
  }

  async function load() {
    const active = document.activeElement === feedback.querySelector('button');
    const periodsPromise = loadPeriods().catch(() => ({ P: null, reason: 'missing' }));
    feedback.replaceChildren(loadStatus);
    root.setAttribute('aria-busy', 'true');
    try {
      const published = isPublishedPages();
      let data;
      if (published) {
        // Commits made by a workflow can update the public branch without rebuilding Pages.
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        try {
          data = await readData(PAGES_DATA_URL, controller.signal);
        } catch {
          // The local published file may be older; keep its actual as-of date and say so.
        } finally {
          clearTimeout(timeout);
        }
      }
      const localFallback = published && !data;
      if (!data) data = await readData(DATA_URL);
      render(data, localFallback, await periodsPromise);
      feedback.replaceChildren(el('span', '서울 시장 통계를 불러왔습니다.', { class: 'ms-sr-only' }));
      if (active) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
    } catch {
      root.replaceChildren(heading, intro, feedback);
      const retry = el('button', '다시 불러오기', { type: 'button', class: 'ms-retry' });
      retry.addEventListener('click', load);
      feedback.replaceChildren(info('서울 시장 통계를 불러오지 못했습니다. 통계 파일이 아직 없거나 연결에 문제가 있을 수 있습니다.'), retry);
      root.append(sourceLinks());
      if (active) retry.focus();
    } finally {
      root.removeAttribute('aria-busy');
    }
  }
  load();
})();
