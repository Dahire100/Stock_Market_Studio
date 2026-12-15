import { Award, CheckCircle2, ChevronRight, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { CONTESTS, ContestItem } from '../../data/revisionData.ts';
import { cn } from '../../lib/utils.ts';

const CATEGORIES: Array<'All' | ContestItem['category']> = [
  'All',
  'Weekly Challenge',
  'Chart Prediction',
  'Fundamental Analysis',
  'Options Knowledge',
];

export function ContestsView() {
  const { workspace, saveContestScore } = useStudio();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ContestItem['category']>('All');
  const [activeContestId, setActiveContestId] = useState<string | null>(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<{ chosen: number; correct: number }>>([]);
  const [finished, setFinished] = useState(false);

  const filteredContests = useMemo(
    () =>
      selectedCategory === 'All'
        ? CONTESTS
        : CONTESTS.filter((c) => c.category === selectedCategory),
    [selectedCategory]
  );

  const activeContest = useMemo(
    () => CONTESTS.find((c) => c.id === activeContestId) ?? null,
    [activeContestId]
  );

  const completedCount = Object.keys(workspace.contestScores).length;
  const totalScoreSum = Object.values(workspace.contestScores).reduce((acc, s) => acc + s.score, 0);
  const totalQuestionSum = Object.values(workspace.contestScores).reduce((acc, s) => acc + s.total, 0);
  const overallAccuracy =
    totalQuestionSum > 0 ? Math.round((totalScoreSum / totalQuestionSum) * 100) : 0;

  const startContest = (contestId: string) => {
    setActiveContestId(contestId);
    setQuestionIdx(0);
    setSelectedOption(null);
    setAnswers([]);
    setFinished(false);
  };

  const handleChooseOption = (optionIndex: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIndex);
  };

  const handleNext = () => {
    if (!activeContest || selectedOption === null) return;
    const currentQ = activeContest.questions[questionIdx];
    const nextAnswers = [...answers, { chosen: selectedOption, correct: currentQ.correctIndex }];
    setAnswers(nextAnswers);

    if (questionIdx + 1 < activeContest.questions.length) {
      setQuestionIdx((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      const finalScore = nextAnswers.filter((a) => a.chosen === a.correct).length;
      saveContestScore(activeContest.id, finalScore, activeContest.questions.length);
      setFinished(true);
    }
  };

  if (activeContest) {
    const q = activeContest.questions[questionIdx];
    const finalScore = answers.filter((a) => a.chosen === a.correct).length;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeContest.category} · {activeContest.difficulty} · {activeContest.durationLabel}
            </div>
            <h1 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
              {activeContest.title}
            </h1>
          </div>
          <button
            onClick={() => setActiveContestId(null)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            All Contests
          </button>
        </div>

        {!finished ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                Question {questionIdx + 1} of {activeContest.questions.length}
              </span>
              <span className="font-mono tabular-nums">
                {Math.round(((questionIdx + (selectedOption !== null ? 1 : 0)) / activeContest.questions.length) * 100)}% complete
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{
                  width: `${((questionIdx + (selectedOption !== null ? 1 : 0)) / activeContest.questions.length) * 100}%`,
                }}
              />
            </div>

            {q.chartContext && (
              <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300">
                {q.chartContext}
              </div>
            )}

            <h2 className="text-base sm:text-lg font-medium leading-relaxed text-slate-900 dark:text-slate-100">
              {q.prompt}
            </h2>

            <div className="space-y-2.5">
              {q.options.map((opt, idx) => {
                const isChosen = selectedOption === idx;
                const isCorrect = idx === q.correctIndex;
                const showResult = selectedOption !== null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleChooseOption(idx)}
                    disabled={showResult}
                    className={cn(
                      'w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start justify-between gap-3',
                      !showResult &&
                        'border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-800 dark:text-slate-200',
                      showResult &&
                        isCorrect &&
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
                      showResult &&
                        isChosen &&
                        !isCorrect &&
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200',
                      showResult &&
                        !isCorrect &&
                        !isChosen &&
                        'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-75'
                    )}
                  >
                    <span className="leading-snug">{opt}</span>
                    {showResult && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    {showResult && isChosen && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">Explanation: </span>
                  {q.explanation}
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                  >
                    <span>
                      {questionIdx + 1 < activeContest.questions.length ? 'Next Question' : 'Finish Contest'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Challenge Completed</div>
                  <div className="text-2xl font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {finalScore} / {activeContest.questions.length} ({Math.round((finalScore / activeContest.questions.length) * 100)}%)
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startContest(activeContest.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
                <button
                  onClick={() => setActiveContestId(null)}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                >
                  Back to Contests
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {activeContest.questions.map((item, idx) => {
                const ans = answers[idx];
                const ok = ans && ans.chosen === ans.correct;
                return (
                  <div key={idx} className="py-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {idx + 1}. {item.prompt}
                      </p>
                      <span
                        className={cn(
                          'text-xs font-mono shrink-0',
                          ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {ok ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Correct Answer: <span className="text-slate-900 dark:text-slate-200 font-medium">{item.options[item.correctIndex]}</span>
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Contests & Market Challenges
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Test your NSE market intuition across weekly sprints, historical chart setups, forensic fundamentals, and options payoffs.
          </p>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Completed</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
              {completedCount}/{CONTESTS.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Accuracy</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-blue-600 dark:text-blue-400">
              {overallAccuracy}%
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              selectedCategory === cat
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Contest Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredContests.map((contest) => {
          const prev = workspace.contestScores[contest.id];
          const pct = prev ? Math.round((prev.score / prev.total) * 100) : null;
          return (
            <div
              key={contest.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {contest.category} · {contest.difficulty}
                  </span>
                  <span className="font-mono">{contest.durationLabel}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {contest.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {contest.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  {prev ? (
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      Best: {prev.score}/{prev.total} ({pct}%)
                    </span>
                  ) : (
                    <span>Not attempted yet</span>
                  )}
                </div>
                <button
                  onClick={() => startContest(contest.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
                >
                  <span>{prev ? 'Retake Challenge' : 'Start Challenge'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
