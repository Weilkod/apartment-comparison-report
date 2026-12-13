// M-04 Lighthouse CI 설정(보고 전용). 3회 측정 중앙값.
// 1차 임계값(2026-12-13 재보정, 근거 docs/reports/lhci-calibration-2026-12-13.md): LHCI 자체 실행 6회(실행당 3회 중앙값)의 중앙값 기준.
//   성능: 모바일 63(중앙값 67.5에서 -4.5), PC 67(중앙값 72에서 -5). 접근성 85(모바일 93·PC 86, 변동 없음).
//   TBT: 모바일 1100ms(중앙값 909 x1.2, 50ms 단위 올림), PC 300ms(중앙값 210 x1.2). CLS 0.35(모바일 0.158·PC 0.297).
//   LHCI(localhost 정적 서버, 시뮬레이션 제한, GitHub 러너)는 PSI(모바일 87/PC 72)와 환경이 달라 숫자를 섞지 않는다. 이 값은 회귀 감지용이다.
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
        'categories:performance': ['warn', { minScore: desktop ? 0.67 : 0.63 }],
        'categories:accessibility': ['warn', { minScore: 0.85 }],
        'total-blocking-time': ['warn', { maxNumericValue: desktop ? 300 : 1100 }],
        'cumulative-layout-shift': ['warn', { maxNumericValue: 0.35 }],
      },
    },
    upload: { target: 'filesystem', outputDir: `.lhci/${desktop ? 'desktop' : 'mobile'}` },
  },
};
