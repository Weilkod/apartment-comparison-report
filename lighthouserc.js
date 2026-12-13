// M-04 Lighthouse CI 설정(보고 전용). 3회 측정 중앙값. 1차 임계값: PC 성능 70·모바일 83·접근성 85, TBT 250ms, CLS 0.35.
// LHCI_FORM=desktop 이면 PC 프리셋, 그 밖에는 모바일(기본). 모든 assert는 warn(실패해도 PR을 막지 않음). G1 승인 뒤 error로 올린다.
const desktop = process.env.LHCI_FORM === 'desktop';
module.exports = {
  ci: {
    collect: {
      staticDistDir: '.',
      url: ['http://localhost/index.html'],
      numberOfRuns: 3,
      settings: desktop ? { preset: 'desktop' } : {},
    },
    assert: {
      aggregationMethod: 'median',
      assertions: {
        'categories:performance': ['warn', { minScore: desktop ? 0.70 : 0.83 }],
        'categories:accessibility': ['warn', { minScore: 0.85 }],
        'total-blocking-time': ['warn', { maxNumericValue: 250 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.35 }],
      },
    },
    upload: { target: 'filesystem', outputDir: `.lhci/${desktop ? 'desktop' : 'mobile'}` },
  },
};
