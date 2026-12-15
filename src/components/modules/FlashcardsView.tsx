import { Check, ChevronLeft, ChevronRight, RotateCcw, Shuffle, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { FLASHCARDS, FlashcardItem } from '../../data/revisionData.ts';
import { cn } from '../../lib/utils.ts';

type DifficultyFilter = 'All' | FlashcardItem['difficulty'];

export function FlashcardsView() {
  const { workspace, recordFlashcardReview } = useStudio();
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [weakOnly, setWeakOnly] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const weakCount = useMemo(
    () => FLASHCARDS.filter((c) => (workspace.flashcardSrs[c.id]?.box ?? 1) <= 1).length,
    [workspace.flashcardSrs]
  );

  const deck = useMemo(() => {
    let base =
      difficulty === 'All'
        ? FLASHCARDS
        : FLASHCARDS.filter((c) => c.difficulty === difficulty);
    if (weakOnly) {
      base = base.filter((c) => (workspace.flashcardSrs[c.id]?.box ?? 1) <= 1);
    }
    if (!shuffledOrder) return base;
    const orderMap = new Map(shuffledOrder.map((id, i) => [id, i]));
    return [...base].sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
  }, [difficulty, weakOnly, shuffledOrder, workspace.flashcardSrs]);

  const safeIdx = deck.length > 0 ? Math.min(currentIdx, deck.length - 1) : 0;
  const activeCard = deck[safeIdx] ?? null;
  const activeSrs = activeCard ? workspace.flashcardSrs[activeCard.id] : undefined;

  const masteredCount = FLASHCARDS.filter((c) => (workspace.flashcardSrs[c.id]?.box ?? 0) >= 3).length;
  const reviewedCount = Object.keys(workspace.flashcardSrs).length;

  const handleShuffle = () => {
    const ids = FLASHCARDS.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCurrentIdx(0);
    setFlipped(false);
  };

  const handleRate = (known: boolean) => {
    if (!activeCard) return;
    recordFlashcardReview(activeCard.id, known);
    setFlipped(false);
    setCurrentIdx((prev) => (prev + 1 < deck.length ? prev + 1 : 0));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Flashcards — Spaced Repetition
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Active recall deck using 5-box Leitner intervals (1d → 3d → 7d → 14d → 30d) to lock in core NSE concepts.
          </p>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Reviewed</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
              {reviewedCount}/{FLASHCARDS.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Mastered (Box 3+)</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-emerald-600 dark:text-emerald-400">
              {masteredCount}/{FLASHCARDS.length}
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1.5">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as DifficultyFilter[]).map((diff) => (
            <button
              key={diff}
              onClick={() => {
                setDifficulty(diff);
                setCurrentIdx(0);
                setFlipped(false);
              }}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                difficulty === diff
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              )}
            >
              {diff}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setWeakOnly((w) => !w);
              setCurrentIdx(0);
              setFlipped(false);
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors',
              weakOnly
                ? 'bg-amber-500 text-white border-amber-500'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            )}
          >
            Needs Review ({weakCount})
          </button>
          <button
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
          {shuffledOrder && (
            <button
              onClick={() => {
                setShuffledOrder(null);
                setCurrentIdx(0);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Order
            </button>
          )}
        </div>
      </div>

      {/* Active Flashcard Stage */}
      {activeCard && (
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="min-h-[300px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none hover:border-blue-500/60 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                {activeCard.category} · {activeCard.difficulty} · Leitner Box {activeSrs?.box ?? 1}/5
              </span>
              <span className="font-mono tabular-nums">
                Card {safeIdx + 1} of {deck.length}
              </span>
            </div>

            <div className="my-6 space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {flipped ? 'Answer & Indian Market Example' : 'Question — Click card to reveal answer'}
              </div>

              {!flipped ? (
                <h2 className="text-xl sm:text-2xl font-semibold leading-snug text-slate-900 dark:text-slate-100">
                  {activeCard.question}
                </h2>
              ) : (
                <div className="space-y-4">
                  <p className="text-base sm:text-lg leading-relaxed text-slate-900 dark:text-slate-100">
                    {activeCard.answer}
                  </p>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Example: </span>
                    {activeCard.example}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{flipped ? 'Rate your recall below to schedule next review' : 'Press Space or click anywhere on card to flip'}</span>
              {activeSrs && (
                <span className="font-mono tabular-nums">
                  {activeSrs.correctCount} right · {activeSrs.incorrectCount} missed
                </span>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setFlipped(false);
                  setCurrentIdx((prev) => (prev - 1 + deck.length) % deck.length);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                onClick={() => {
                  setFlipped(false);
                  setCurrentIdx((prev) => (prev + 1) % deck.length);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleRate(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-medium transition-colors"
              >
                <X className="w-4 h-4" />
                Needs Review (Box 1)
              </button>
              <button
                onClick={() => handleRate(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors"
              >
                <Check className="w-4 h-4" />
                Got It (Advance Box)
              </button>
            </div>
          </div>

          {/* Deck Progress Strip */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
              Deck Overview — Click any card to jump directly
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {deck.map((card, idx) => {
                const srs = workspace.flashcardSrs[card.id];
                const box = srs?.box ?? 1;
                return (
                  <button
                    key={card.id}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setFlipped(false);
                    }}
                    className={cn(
                      'p-2.5 rounded-lg border text-left transition-colors',
                      idx === safeIdx
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span>#{idx + 1}</span>
                      <span className={box >= 3 ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                        Box {box}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {card.category}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
