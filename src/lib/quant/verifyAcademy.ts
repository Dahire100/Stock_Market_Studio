/**
 * Automated Regression & Quality Verification Suite for Stock Market Studio Seekho Academy
 * Run via: npm run test:academy
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultWorkspace } from '../../../server/authStore.ts';
import { SeekhoVisualStage } from '../../components/modules/SeekhoVisualStage.tsx';
import {
  ACADEMY_TRACKS,
  ALL_LESSONS,
  getChapterTrackCode,
  getLessonEnrichment,
  type LessonVisualType,
  SEEKHO_CHAPTERS,
} from '../../data/seekhoCurriculum.ts';
import {
  analyzeOptionChainOi,
  computeFibonacciLevels,
  computeFinancialRatioSuite,
  computeTwoStageDcf,
  computeWalkForwardRobustness,
  estimateIndianMarketTax,
  estimateSpanAndPinRisk,
  simulateCorporateAction,
  simulateDailyKillSwitch,
  simulateFuturesMtm,
  simulateIvCrushEvent,
  simulateStopLossExecution,
} from './academySimMath.ts';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error('       ', err instanceof Error ? err.message : err);
    failed++;
  }
}

console.log('\n=== Stock Market Studio — Seekho Academy Regression & Math Test Suite ===\n');

// ----------------------------------------------------------------------------
// 1. REACT RULES OF HOOKS & SAFE VISUALIZER FALLBACK
// ----------------------------------------------------------------------------
test('SeekhoVisualStage has ZERO hooks after first conditional return (Rules of Hooks)', () => {
  const src = fs.readFileSync(path.resolve('src/components/modules/SeekhoVisualStage.tsx'), 'utf8');
  const fnStart = src.indexOf('export function SeekhoVisualStage');
  assert.ok(fnStart > 0, 'SeekhoVisualStage export not found');
  const body = src.slice(fnStart);
  const firstConditionalReturn = body.indexOf('if (visualType ===');
  assert.ok(firstConditionalReturn > 0, 'No visualType conditional branch found');
  const afterBranch = body.slice(firstConditionalReturn);
  const forbiddenHookMatch = afterBranch.match(/\buse(State|Memo|Effect|Callback|Ref|Reducer|Context)\s*\(/);
  assert.equal(
    forbiddenHookMatch,
    null,
    `Found conditional React hook after branch: ${forbiddenHookMatch?.[0]}`
  );
});

const ALL_VISUAL_TYPES: LessonVisualType[] = [
  'exchange_flow',
  'order_book',
  'compounding',
  'financial_ratios',
  'candlestick_patterns',
  'chart_patterns',
  'supertrend_steps',
  'intraday_vwap',
  'option_payoff',
  'greeks_lab',
  'quant_distribution',
  'portfolio_rebalance',
  'rsi_macd_lab',
  'pipeline_architecture',
  'slm_vs_sll',
  'corporate_actions_sim',
  'charges_calculator',
  'ratio_interest_coverage',
  'dcf_sensitivity',
  'drhp_checklist',
  'portfolio_monitoring',
  'sma_ema_crossover',
  'false_breakout_retest',
  'gap_simulator',
  'daily_loss_killswitch',
  'option_chain_oi_pcr',
  'iv_crush_sim',
  'credit_spreads_lab',
  'span_margin_pin_risk',
  'fibonacci_lab',
  'bollinger_lab',
  'adx_stochastic_lab',
  'volume_profile_lab',
  'walk_forward_overfit',
  'indian_tax_estimator',
  'futures_mtm_sim',
];

test(`All ${ALL_VISUAL_TYPES.length} registered LessonVisualType visualizers render cleanly via SSR`, () => {
  for (const vt of ALL_VISUAL_TYPES) {
    const html = renderToStaticMarkup(
      React.createElement(SeekhoVisualStage, {
        visualType: vt,
        stage: 1,
        frame: 55,
        mode: 'guided',
      })
    );
    assert.ok(html.length > 60, `Visualizer ${vt} rendered unexpectedly short markup`);
    assert.ok(
      !html.includes('data-testid="seekho-visual-fallback"'),
      `Registered visualType "${vt}" accidentally fell through to fallback`
    );
  }
});

test('Unknown visualType renders safe explicit fallback (never silently shows portfolio_rebalance)', () => {
  const html = renderToStaticMarkup(
    React.createElement(SeekhoVisualStage, {
      visualType: 'unregistered_future_lab',
      stage: 0,
      frame: 50,
      mode: 'guided',
    })
  );
  assert.ok(html.includes('data-testid="seekho-visual-fallback"'), 'Fallback testid missing');
  assert.ok(html.includes('Interactive Visualizer Unavailable'), 'Fallback heading missing');
  assert.ok(html.includes('unregistered_future_lab'), 'Fallback must identify unknown type');
  assert.ok(
    !html.includes('Portfolio Rebalancing Animator'),
    'Unknown visualType silently fell back to portfolio_rebalance'
  );
});

test('Explicit portfolio_rebalance visualType still renders Portfolio Rebalancing Animator', () => {
  const html = renderToStaticMarkup(
    React.createElement(SeekhoVisualStage, {
      visualType: 'portfolio_rebalance',
      stage: 0,
      frame: 50,
      mode: 'guided',
    })
  );
  assert.ok(html.includes('Portfolio Rebalancing Animator'), 'portfolio_rebalance failed to render');
});

// ----------------------------------------------------------------------------
// 2. MULTI-LESSON CHAPTERS, LEGACY ID PRESERVATION & NO ch.lessons[0] ASSUMPTION
// ----------------------------------------------------------------------------
test('SeekhoAcademyView removes all single-lesson ch.lessons[0] assumptions and ephemeral unlockedOverrides', () => {
  const src = fs.readFileSync(path.resolve('src/components/modules/SeekhoAcademyView.tsx'), 'utf8');
  assert.equal(src.includes('ch.lessons[0]'), false, 'Found ch.lessons[0] in SeekhoAcademyView.tsx');
  assert.equal(src.includes('firstCh?.lessons[0]'), false, 'Found firstCh?.lessons[0] in SeekhoAcademyView.tsx');
  assert.equal(src.includes('setUnlockedOverrides'), false, 'Found ephemeral setUnlockedOverrides state');
  assert.ok(src.includes('workspace.unlockedLessons'), 'Must consume persisted workspace.unlockedLessons');
  assert.ok(src.includes('unlockLesson('), 'Must call persistent unlockLesson()');
});

test('All 23 legacy lesson IDs remain intact & multi-lesson chapters are properly structured', () => {
  const legacyIds = [
    'ch01-how-market-works',
    'ch02-orderbook-marketcap',
    'ch03-compounding-sip',
    'ch04-financial-statements-ratios',
    'ch05-price-action-structure',
    'ch06-candlestick-mastery',
    'ch07-chart-patterns',
    'ch08-how-supertrend-works',
    'ch09-intraday-vwap-risk',
    'ch10-derivatives-core',
    'ch11-options-strategies',
    'ch12-option-greeks-math',
    'ch13-quant-statistics',
    'ch14-algo-biases',
    'ch15-portfolio-construction',
    'ch16-quant-finance-systems',
    'ch17-fintech-system-architecture',
    'ch18-indices-corporate-actions',
    'ch19-dcf-valuation-styles',
    'ch20-intraday-oscillators-scalping',
    'ch21-options-hedging-margin',
    'ch22-swing-indicators-volume-profile',
    'ch23-psychology-indian-taxation',
  ];

  const allIds = new Set(ALL_LESSONS.map((l) => l.id));
  assert.equal(allIds.size, ALL_LESSONS.length, 'Duplicate lesson IDs detected');
  for (const id of legacyIds) {
    assert.ok(allIds.has(id), `Legacy lesson ID missing: ${id}`);
  }

  assert.equal(SEEKHO_CHAPTERS.length, 27, `Expected 27 chapters, got ${SEEKHO_CHAPTERS.length}`);
  assert.equal(ALL_LESSONS.length, 45, `Expected 45 granular lessons, got ${ALL_LESSONS.length}`);

  const multiLessonChapters = SEEKHO_CHAPTERS.filter((c) => c.lessons.length > 1);
  assert.ok(
    multiLessonChapters.length >= 10,
    `Expected >=10 multi-lesson chapters, got ${multiLessonChapters.length}`
  );
});

// ----------------------------------------------------------------------------
// 3. FIVE INDEPENDENT TRACKS, INTRA-TRACK PREREQS & 4-LEVEL COVERAGE
// ----------------------------------------------------------------------------
test('All 5 tracks start independently (prerequisites: []), have zero cross-track prereqs, and span Beginner→Professional', () => {
  const lessonById = new Map(ALL_LESSONS.map((l) => [l.id, l]));
  const chapterByNum = new Map(SEEKHO_CHAPTERS.map((c) => [c.number, c]));

  assert.equal(ACADEMY_TRACKS.length, 5);
  const assignedChapters = new Set<number>();

  for (const track of ACADEMY_TRACKS) {
    const trackChapters = track.chapters.map((num) => {
      const ch = chapterByNum.get(num);
      assert.ok(ch, `Track ${track.id} references missing chapter ${num}`);
      assignedChapters.add(num);
      return ch;
    });

    // Track-scoped chapter codes T1.1..T5.9
    trackChapters.forEach((ch, idx) => {
      const expectedCode = `${track.codePrefix}.${idx + 1}`;
      assert.equal(ch.trackCode, expectedCode, `Chapter ${ch.number} code mismatch`);
      assert.equal(getChapterTrackCode(ch.number), expectedCode);
    });

    const trackLessons = trackChapters.flatMap((c) => c.lessons);
    assert.ok(trackLessons.length >= 5, `Track ${track.id} has too few lessons`);

    // First lesson in every track must be independently startable
    const firstMeta = getLessonEnrichment(trackLessons[0].id);
    assert.deepEqual(
      firstMeta.prerequisites,
      [],
      `Track ${track.id} entry lesson ${trackLessons[0].id} must have no prerequisites`
    );

    const difficulties = new Set<string>();
    for (const l of trackLessons) {
      const meta = getLessonEnrichment(l.id);
      assert.equal(meta.trackId, track.id, `Lesson ${l.id} has mismatched trackId ${meta.trackId} vs ${track.id}`);
      difficulties.add(meta.difficulty);

      for (const pid of meta.prerequisites) {
        assert.ok(lessonById.has(pid), `Lesson ${l.id} references unknown prerequisite ${pid}`);
        const preMeta = getLessonEnrichment(pid);
        assert.equal(
          preMeta.trackId,
          track.id,
          `Cross-track prerequisite violation: ${l.id} (${track.id}) depends on ${pid} (${preMeta.trackId})`
        );
      }

      if (meta.recommendedNextId) {
        assert.ok(lessonById.has(meta.recommendedNextId), `Invalid recommendedNextId on ${l.id}`);
        assert.equal(
          getLessonEnrichment(meta.recommendedNextId).trackId,
          track.id,
          `recommendedNextId on ${l.id} crosses tracks`
        );
      }

      if (meta.relatedCrossLinks) {
        for (const cid of meta.relatedCrossLinks) {
          assert.ok(lessonById.has(cid), `Invalid relatedCrossLinks ${cid} on ${l.id}`);
        }
      }
    }

    for (const reqDiff of ['Beginner', 'Intermediate', 'Advanced', 'Professional']) {
      assert.ok(difficulties.has(reqDiff), `Track ${track.id} missing difficulty level: ${reqDiff}`);
    }
  }

  assert.equal(assignedChapters.size, SEEKHO_CHAPTERS.length, 'Unassigned chapters detected');
});

// ----------------------------------------------------------------------------
// 4. PERSISTENT UNLOCK STATE CHECK
// ----------------------------------------------------------------------------
test('Server default workspace and StudioContext persist unlockedLessons cleanly', () => {
  const defaultWs = createDefaultWorkspace();
  assert.deepEqual(defaultWs.unlockedLessons, {});
  const studioSrc = fs.readFileSync(path.resolve('src/context/StudioContext.tsx'), 'utf8');
  assert.ok(studioSrc.includes('unlockedLessons: Record<string, boolean>'), 'WorkspaceState missing unlockedLessons');
  assert.ok(studioSrc.includes('unlockLesson: (lessonId: string) => void'), 'Context missing unlockLesson');
  const serverSrc = fs.readFileSync(path.resolve('server.ts'), 'utf8');
  assert.ok(serverSrc.includes('unlockedLessons'), 'Server workspace patch schema missing unlockedLessons');
});

// ----------------------------------------------------------------------------
// 5. LESSON 12-SECTION COMPLETENESS & HONEST DATA PROVENANCE
// ----------------------------------------------------------------------------
test('All 45 lessons satisfy structured quality & data provenance standards', () => {
  const validStatuses = new Set(['LIVE', 'DELAYED', 'HISTORICAL', 'SIMULATED']);
  for (const lesson of ALL_LESSONS) {
    const meta = getLessonEnrichment(lesson.id);
    assert.ok(lesson.steps.length >= 2, `${lesson.id} needs >=2 steps`);
    assert.ok(lesson.quiz.length >= 2, `${lesson.id} needs >=2 quiz questions`);
    assert.ok(lesson.advantages.length >= 1, `${lesson.id} missing advantages`);
    assert.ok(lesson.disadvantages.length >= 1, `${lesson.id} missing disadvantages`);
    assert.ok(lesson.commonMistakes.length >= 1, `${lesson.id} missing commonMistakes`);
    assert.ok(meta.learningObjectives.length >= 2, `${lesson.id} missing learningObjectives`);
    assert.ok(meta.formulaExplanation.trim().length > 10, `${lesson.id} missing formulaExplanation`);
    assert.ok(meta.numericalExample.length >= 2, `${lesson.id} missing numericalExample`);
    assert.ok(meta.historicalProof.instrument.trim().length > 3, `${lesson.id} missing historicalProof.instrument`);
    assert.ok(meta.historicalProof.dataSource.trim().length > 3, `${lesson.id} missing historicalProof.dataSource`);
    assert.ok(validStatuses.has(meta.historicalProof.dataStatus), `${lesson.id} invalid dataStatus`);
    assert.ok(meta.assignment.trim().length > 15, `${lesson.id} missing assignment`);
    assert.ok(meta.summary.trim().length > 15, `${lesson.id} missing summary`);

    for (const q of lesson.quiz) {
      assert.ok(q.options.length >= 4, `${lesson.id} quiz needs 4 options`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `${lesson.id} invalid correctIndex`);
      assert.ok(q.explanation.trim().length > 10, `${lesson.id} quiz missing explanation`);
    }
  }
});

// ----------------------------------------------------------------------------
// 6. QUANTITATIVE FORMULA UNIT TESTS (academySimMath.ts)
// ----------------------------------------------------------------------------
test('SL-M vs SL-L simulator: gap-down skips tight SL-L while SL-M fills with slippage', () => {
  const res = simulateStopLossExecution({
    entryPrice: 1000,
    triggerPrice: 980,
    limitPrice: 976,
    gapOpenPrice: 960,
    qty: 100,
  });
  assert.equal(res.triggered, true);
  assert.equal(res.sllStatus, 'UNFILLED_SKIPPED');
  assert.equal(res.sllFillPrice, null);
  assert.equal(res.slmFillPrice, 960);
  assert.equal(res.slmSlippagePerShare, 20);
  assert.equal(res.slmLossRupees, -4000);
});

test('Corporate action simulator preserves total portfolio wealth on Bonus, Split & Dividend', () => {
  const bonus = simulateCorporateAction({
    kind: 'BONUS',
    shares: 100,
    cumPrice: 1000,
    faceValue: 10,
    bonusNumerator: 1,
    bonusDenominator: 1,
  });
  assert.equal(bonus.newShares, 200);
  assert.equal(bonus.exPrice, 500);
  assert.equal(bonus.postTotalValue, bonus.preTotalValue);

  const split = simulateCorporateAction({
    kind: 'SPLIT',
    shares: 100,
    cumPrice: 1000,
    faceValue: 10,
    splitRatio: 5,
  });
  assert.equal(split.newShares, 500);
  assert.equal(split.exPrice, 200);
  assert.equal(split.newFaceValue, 2);
  assert.equal(split.postTotalValue, split.preTotalValue);

  const div = simulateCorporateAction({
    kind: 'DIVIDEND',
    shares: 100,
    cumPrice: 1000,
    faceValue: 10,
    dividendPerShare: 20,
  });
  assert.equal(div.cashReceived, 2000);
  assert.equal(div.exPrice, 980);
  assert.equal(div.postTotalValue, div.preTotalValue);
});

test('Financial ratio suite accurately computes Interest Coverage, ROE, ROCE & Solvency', () => {
  const healthy = computeFinancialRatioSuite({
    ebitCr: 360,
    interestCr: 20,
    netProfitCr: 255,
    equityCr: 1200,
    debtCr: 300,
    sharesCr: 10,
    sharePrice: 510,
    epsGrowthPct: 18,
  });
  assert.equal(healthy.interestCoverage, 18);
  assert.equal(healthy.pe, 20);
  assert.equal(healthy.debtToEquity, 0.25);
  assert.equal(healthy.solvencyGrade, 'FORTRESS');

  const stressed = computeFinancialRatioSuite({
    ebitCr: 45,
    interestCr: 30,
    netProfitCr: 10,
    equityCr: 200,
    debtCr: 500,
    sharesCr: 10,
    sharePrice: 100,
    epsGrowthPct: 5,
  });
  assert.equal(stressed.solvencyGrade, 'STRESSED');
});

test('2-Stage DCF intrinsic value increases strictly when WACC decreases', () => {
  const highWacc = computeTwoStageDcf({
    baseFcfCr: 100,
    growthPct: 12,
    waccPct: 13,
    terminalGrowthPct: 4,
    sharesCr: 10,
    netDebtCr: 0,
    marketPrice: 160,
  });
  const lowWacc = computeTwoStageDcf({
    baseFcfCr: 100,
    growthPct: 12,
    waccPct: 10,
    terminalGrowthPct: 4,
    sharesCr: 10,
    netDebtCr: 0,
    marketPrice: 160,
  });
  assert.ok(lowWacc.intrinsicPerShare > highWacc.intrinsicPerShare);
  assert.ok(highWacc.pvTerminalValue > highWacc.pvCashFlows);
});

test('Daily Loss Kill-Switch stops bleeding at cap and quantifies capital saved', () => {
  const sim = simulateDailyKillSwitch(100000, 2, [-1000, -1000, -1500, -1500, 500]);
  assert.equal(sim.triggeredAtTrade, 2);
  assert.equal(sim.lockedPnl, -2000);
  assert.equal(sim.unconstrainedPnl, -4500);
  assert.equal(sim.capitalSaved, 2500);
  assert.equal(sim.tradesBlocked, 3);
});

test('Option Chain OI/PCR & Max Pain analyzer returns valid PCR, walls & Max Pain', () => {
  const rows = [
    { strike: 24800, callOi: 1200000, putOi: 5500000, callChgOi: -100000, putChgOi: 800000 },
    { strike: 25000, callOi: 4200000, putOi: 4800000, callChgOi: 500000, putChgOi: 600000 },
    { strike: 25200, callOi: 6800000, putOi: 1100000, callChgOi: 1200000, putChgOi: -200000 },
  ];
  const res = analyzeOptionChainOi(rows);
  assert.equal(res.maxCallWall, 25200);
  assert.equal(res.maxPutWall, 24800);
  assert.equal(res.maxPainStrike, 25000);
  assert.ok(res.pcr > 0.8 && res.pcr < 1.1);
});

test('IV Crush simulator proves buyer can lose despite right direction when IV collapses', () => {
  const res = simulateIvCrushEvent({
    spotPre: 25000,
    strike: 25000,
    dtePre: 10,
    ivPrePct: 30,
    ivPostPct: 14,
    spotMovePts: 80,
    optionType: 'CE',
    lotSize: 75,
  });
  assert.ok(res.postPrice < res.prePrice, 'Massive IV crush should overwhelm small +80pt spot move');
  assert.ok(res.netPnlPerLot < 0);
  assert.ok(res.vegaShockContribution < 0);
});

test('SPAN Margin & Pin Risk simulator verifies hedged savings and E-day physical escalation', () => {
  const hedged = estimateSpanAndPinRisk({
    spot: 25020,
    shortStrike: 25000,
    hedgeWingWidth: 200,
    lotSize: 75,
    ivPct: 18,
    isSingleStock: true,
    daysToExpiry: 1,
  });
  assert.ok(hedged.marginSavedPct > 40);
  assert.equal(hedged.pinRiskLevel, 'HIGH_PIN_RISK');
  assert.equal(hedged.isItmAtExpiry, true);
  assert.equal(hedged.physicalMarginAtExpiry, hedged.contractNotional);

  const farOtmIndex = estimateSpanAndPinRisk({
    spot: 25000,
    shortStrike: 25600,
    hedgeWingWidth: 0,
    lotSize: 75,
    ivPct: 15,
    isSingleStock: false,
    daysToExpiry: 10,
  });
  assert.equal(farOtmIndex.pinRiskLevel, 'LOW');
  assert.equal(farOtmIndex.physicalMarginAtExpiry, 0);
});

test('Indian Capital Gains Tax Estimator implements Finance Act 2024 exact rates (20% STCG, 12.5% LTCG > 1.25L, 4% Cess)', () => {
  const tax = estimateIndianMarketTax({
    stcgGain: 50000,
    ltcgGain: 225000,
    intradayProfit: 0,
    fnoProfit: 0,
    stcgRatePct: 20,
    ltcgRatePct: 12.5,
    ltcgExemption: 125000,
    slabRatePct: 30,
    cessRatePct: 4,
  });
  assert.equal(tax.stcgTax, 10000);
  assert.equal(tax.taxableLtcg, 100000);
  assert.equal(tax.ltcgTax, 12500);
  assert.equal(tax.baseTax, 22500);
  assert.equal(tax.cess, 900);
  assert.equal(tax.totalTax, 23400);
});

test('Futures MTM & Cost-of-Carry simulator computes fair value, cumulative P&L and margin call', () => {
  const fut = simulateFuturesMtm({
    spotPrice: 25000,
    riskFreePct: 7,
    daysToExpiry: 30,
    lotSize: 75,
    marginPct: 12,
    dailyCloses: [25140, 25100, 24400, 24000],
    nextMonthSpreadPts: 110,
  });
  assert.ok(fut.fairFuturePrice > 25000);
  assert.equal(fut.dailyMtms.length, 4);
  assert.equal(fut.dailyMtms[3].cumPnl, (24000 - 25140) * 75);
  assert.equal(fut.dailyMtms[3].marginCall, true);
});

test('Walk-Forward & Fibonacci helpers compute monotonic expected outputs', () => {
  const wfClean = computeWalkForwardRobustness({ paramCount: 2, lookbackYears: 8, txCostBps: 10 });
  const wfOverfit = computeWalkForwardRobustness({ paramCount: 12, lookbackYears: 2, txCostBps: 25 });
  assert.ok(wfClean.wfeRatio > wfOverfit.wfeRatio);
  assert.equal(wfClean.overfitRisk, 'ROBUST');
  assert.equal(wfOverfit.overfitRisk, 'SEVERE_OVERFIT');

  const fib = computeFibonacciLevels(1000, 1200, 'UPTREND');
  const lvl50 = fib.find((r) => r.label === '50.0%');
  const lvl618 = fib.find((r) => r.label === '61.8%');
  assert.equal(lvl50?.price, 1100);
  assert.equal(lvl618?.price, 1076.4);
});

console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
