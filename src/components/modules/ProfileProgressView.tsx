import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Flame,
  KeyRound,
  Layers,
  LogIn,
  LogOut,
  Printer,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { CONTESTS, FLASHCARDS } from '../../data/revisionData.ts';
import { LEARNING_PATHS, SEEKHO_CHAPTERS } from '../../data/seekhoCurriculum.ts';
import { cn, formatINR, formatIST, formatSignedPct } from '../../lib/utils.ts';

export function ProfileProgressView() {
  const {
    user,
    logout,
    setAuthModalOpen,
    workspace,
    stocks,
    setActiveSection,
    setActiveLessonId,
    resetVirtualPortfolio,
    changePassword,
  } = useStudio();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const academyStats = useMemo(() => {
    let totalSteps = 0;
    let completedSteps = 0;
    let totalLessons = 0;
    let passedQuizzes = 0;
    let completedChapters = 0;

    const chapterRows = SEEKHO_CHAPTERS.map((ch) => {
      let chTotal = 0;
      let chDone = 0;
      ch.lessons.forEach((lesson) => {
        totalLessons += 1;
        if (workspace.quizScores[lesson.id]?.passed) passedQuizzes += 1;
        lesson.steps.forEach((_, idx) => {
          chTotal += 1;
          totalSteps += 1;
          if (workspace.completedSteps[`${lesson.id}:${idx}`]) {
            chDone += 1;
            completedSteps += 1;
          }
        });
      });
      const pct = chTotal > 0 ? Math.round((chDone / chTotal) * 100) : 0;
      if (pct === 100 && chTotal > 0) completedChapters += 1;
      return {
        chapter: ch,
        total: chTotal,
        done: chDone,
        pct,
      };
    });

    return {
      totalSteps,
      completedSteps,
      totalLessons,
      passedQuizzes,
      completedChapters,
      overallPct: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0,
      chapterRows,
    };
  }, [workspace.completedSteps, workspace.quizScores]);

  const portfolioStats = useMemo(() => {
    const priceMap = new Map(stocks.map((s) => [s.symbol, s.price]));
    const invested = workspace.holdings.reduce((acc, h) => acc + h.avgPrice * h.quantity, 0);
    const currentHoldingsVal = workspace.holdings.reduce(
      (acc, h) => acc + (priceMap.get(h.symbol) ?? h.avgPrice) * h.quantity,
      0
    );
    const totalEquity = workspace.virtualBalance + currentHoldingsVal;
    const totalPnl = totalEquity - workspace.startingBalance;
    const totalPnlPct = (totalPnl / Math.max(1, workspace.startingBalance)) * 100;
    return { invested, currentHoldingsVal, totalEquity, totalPnl, totalPnlPct };
  }, [stocks, workspace.holdings, workspace.startingBalance, workspace.virtualBalance]);

  const masteredCards = FLASHCARDS.filter((c) => (workspace.flashcardSrs[c.id]?.box ?? 0) >= 3).length;
  const completedContests = Object.keys(workspace.contestScores).length;

  const certificateCode = useMemo(() => {
    const seed = `${user?.email ?? 'guest'}-${academyStats.completedSteps}-${academyStats.passedQuizzes}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return `SMS-${new Date().getFullYear()}-${hash.toString(16).toUpperCase().padStart(8, '0')}`;
  }, [user?.email, academyStats.completedSteps, academyStats.passedQuizzes]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPassword.length < 6) {
      setPwMessage({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMessage({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwBusy(true);
    const res = await changePassword(currentPassword, newPassword);
    setPwBusy(false);
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMessage({ type: 'ok', text: 'Password updated securely.' });
    } else {
      setPwMessage({ type: 'err', text: res.error || 'Could not update password.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Account Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {user ? user.name : 'Guest Learner'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user
                ? `${user.email} · Synced with server workspace`
                : 'Local browser session · Sign in to sync learning progress, alerts, and virtual portfolio across sessions'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Register
            </button>
          )}
        </div>
      </div>

      {/* Key Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Seekho Academy</span>
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {academyStats.overallPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {academyStats.completedSteps}/{academyStats.totalSteps} steps · {academyStats.passedQuizzes}/{academyStats.totalLessons} quizzes
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {workspace.streakDays} {workspace.streakDays === 1 ? 'Day' : 'Days'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
            {workspace.lastStudyDate ? `Last studied: ${workspace.lastStudyDate}` : 'Complete a step to start streak'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Virtual Net Worth</span>
            <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatINR(portfolioStats.totalEquity)}
          </div>
          <div
            className={cn(
              'mt-1 text-xs font-mono tabular-nums',
              portfolioStats.totalPnl >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            )}
          >
            {formatINR(portfolioStats.totalPnl)} ({formatSignedPct(portfolioStats.totalPnlPct)})
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Contests Completed</span>
            <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {completedContests}/{CONTESTS.length}
          </div>
          <button
            onClick={() => setActiveSection('contests')}
            className="mt-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            Open Contests →
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Flashcard Mastery</span>
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {masteredCards}/{FLASHCARDS.length}
          </div>
          <button
            onClick={() => setActiveSection('flashcards')}
            className="mt-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
          >
            Review Flashcards →
          </button>
        </div>
      </div>

      {/* Certificate of Completion + Account Password Security */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Printable Completion Certificate */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Stock Market Studio — Learning Progress Certificate
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Printable academic record reflecting verified Seekho Academy milestones.
                </p>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>

          <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] p-5 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span>CERTIFICATE OF ACHIEVEMENT</span>
              <span>ID: {certificateCode}</span>
            </div>
            <div>
              <div className="text-xs text-slate-500">Awarded to</div>
              <div className="text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {user ? user.name : 'Guest Learner'}
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              For active completion of <span className="font-mono font-semibold">{academyStats.overallPct}%</span> of the{' '}
              <span className="font-semibold">Stock Market Studio Indian Equity, Derivatives, Quant &amp; FinTech Curriculum</span>{' '}
              ({academyStats.completedChapters}/{SEEKHO_CHAPTERS.length} chapters mastered · {academyStats.passedQuizzes}/
              {academyStats.totalLessons} quizzes passed · {workspace.streakDays}-day study streak).
            </p>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
              <span>Issued: {formatIST(new Date().toISOString())}</span>
              <span>Status: {academyStats.overallPct >= 80 ? 'HONORS COMPLETE' : 'IN PROGRESS'}</span>
            </div>
          </div>
        </div>

        {/* Account Security: Password Change */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Account Security</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Passwords are hashed server-side using salted scrypt and protected with signed HMAC-SHA256 Bearer tokens held strictly in memory (never localStorage).
          </p>

          {user ? (
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                />
              </div>

              {pwMessage && (
                <div
                  className={cn(
                    'p-2.5 rounded-lg text-xs border',
                    pwMessage.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  )}
                >
                  {pwMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={pwBusy}
                className="w-full h-9 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium"
              >
                {pwBusy ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          ) : (
            <div className="mt-4 p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 space-y-3">
              <p>Sign in or register an account to enable password management and cross-device workspace sync.</p>
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
              >
                Sign In / Create Account
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 17-Chapter Seekho Progress Matrix */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Seekho Academy Syllabus Progress (4 Levels · {SEEKHO_CHAPTERS.length} Chapters · {LEARNING_PATHS.length} Career Tracks)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any chapter to jump straight into its interactive lesson.
            </p>
          </div>
          <button
            onClick={() => setActiveSection('seekho')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Open Academy
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {academyStats.chapterRows.map(({ chapter, total, done, pct }) => (
            <button
              key={chapter.number}
              onClick={() => {
                if (chapter.lessons[0]) {
                  setActiveLessonId(chapter.lessons[0].id);
                }
                setActiveSection('seekho');
              }}
              className="w-full px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {chapter.levelLabel} · Chapter {String(chapter.number).padStart(2, '0')}
                </div>
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {chapter.title}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 sm:w-56">
                <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={cn('h-full transition-all', pct === 100 ? 'bg-emerald-500' : 'bg-blue-600')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="w-16 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 flex items-center justify-end gap-1">
                  {pct === 100 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  <span>
                    {done}/{total}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Virtual Trading Quick Admin */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Virtual Paper Trading Account
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Available Cash: <span className="font-mono">{formatINR(workspace.virtualBalance)}</span> · Realized P&amp;L:{' '}
            <span className="font-mono">{formatINR(workspace.realizedPnl)}</span> · Open Positions:{' '}
            <span className="font-mono">{workspace.holdings.length}</span> · Alerts:{' '}
            <span className="font-mono">{workspace.priceAlerts.length}</span> · Journal Notes:{' '}
            <span className="font-mono">{workspace.journal.length}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSection('practice')}
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            Go to Practice Trading
          </button>
          <button
            onClick={() => resetVirtualPortfolio()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ₹1,00,000
          </button>
        </div>
      </div>
    </div>
  );
}
