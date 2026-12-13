/* analytics.js (M-02 준비, A4 레인). GA4 + Clarity 로더와 이벤트 전송.
 * - 측정 ID가 비어 있으면 아무것도 하지 않는다(스크립트 로드·쿠키·전송 0).
 * - page_location·page_referrer에서 ?c= ?p= 를 지운다(조건·비교 단지 노출 방지).
 * - 금액은 원값을 보내지 않고 구간값(예: '10-12억')만 보낸다.
 * - 허용 이벤트(12개 이하) 밖의 이름은 버린다. 매개변수도 허용 목록만 통과.
 * 설정: index.html에서 이 파일보다 먼저 window.UJ_ANALYTICS = { ga4: 'G-XXXX', clarity: 'xxxx' } 를 둔다(공개 가능 값만).
 * index.html 연결은 G1 승인·측정 ID 전달 뒤 별도 PR에서 한다.
 */
(function () {
  'use strict';
  var CFG = window.UJ_ANALYTICS || {};
  var GA4 = String(CFG.ga4 || '').trim();
  var CLARITY = String(CFG.clarity || '').trim();
  var EVENTS = ['cond_done', 'list_view', 'cmp_add', 'cmp_full6', 'link_copy', 'section_view', 'map_open', 'map_fallback', 'empty_result', 'load_error'];
  var PARAMS = ['section', 'count', 'money_band', 'gu_count', 'preset', 'reason', 'viewport'];
  var STRIP = ['c', 'p'];

  function cleanUrl(href) {
    try {
      var u = new URL(href, location.href);
      STRIP.forEach(function (k) { u.searchParams.delete(k); });
      u.hash = '';
      return u.toString();
    } catch (e) { return location.origin + location.pathname; }
  }

  // 억 단위 금액 → 구간 문자열. 원값은 밖으로 나가지 않는다.
  function moneyBand(eok) {
    var v = Number(eok);
    if (!isFinite(v) || v <= 0) return 'unknown';
    var edges = [3, 6, 9, 12, 15, 20, 30];
    var lo = 0;
    for (var i = 0; i < edges.length; i++) { if (v < edges[i]) return lo + '-' + edges[i] + '억'; lo = edges[i]; }
    return '30억+';
  }

  function pick(params) {
    var out = {};
    if (!params) return out;
    PARAMS.forEach(function (k) {
      if (params[k] == null) return;
      var v = params[k];
      if (typeof v === 'number') v = Math.round(v);
      out[k] = String(v).slice(0, 40);
    });
    return out;
  }

  var enabled = !!(GA4 || CLARITY);
  var api = { enabled: enabled, moneyBand: moneyBand, cleanUrl: cleanUrl, events: EVENTS.slice(), track: function () {} };
  window.UJA = api;
  if (!enabled) return;

  if (GA4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4, {
      page_location: cleanUrl(location.href),
      page_referrer: document.referrer ? cleanUrl(document.referrer) : '',
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4);
    document.head.appendChild(s);
  }

  if (CLARITY) {
    // 금액·조건 영역은 Clarity에서 가린다(프로젝트 설정은 Strict 마스킹이 기본 전제).
    var MASK = ['#prefs', '#seoul', '#matrixSec', '#price', '#money', '[aria-label="비교 중인 단지"]'];
    var mask = function () { MASK.forEach(function (sel) { var el = document.querySelector(sel); if (el) el.setAttribute('data-clarity-mask', 'true'); }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mask); else mask();
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(i);
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY);
  }

  api.track = function (name, params) {
    if (EVENTS.indexOf(name) < 0) return false;
    var p = pick(params);
    p.page_location = cleanUrl(location.href);
    if (GA4 && window.gtag) window.gtag('event', name, p);
    if (CLARITY && window.clarity) window.clarity('event', name);
    return true;
  };
})();
