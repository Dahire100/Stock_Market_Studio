import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Compass,
  ExternalLink,
  Lock,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import {
  ACADEMY_TRACKS,
  ALL_LESSONS,
  type DifficultyLevel,
  getLessonEnrichment,
  SEEKHO_CHAPTERS,
  type TrackId,
} from '../../data/seekhoCurriculum.ts';
import { InteractiveCanvas, type InteractiveConcept } from '../ui/InteractiveCanvas.tsx';
import { SeekhoVisualStage } from './SeekhoVisualStage.tsx';

const SPEEDS = [0.5, 1, 2, 3] as const;
const DIFFICULTIES: Array<'All' | DifficultyLevel> = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Professional'];

function getLessonCanvasConcept(visualType: string): InteractiveConcept | null {
  if (visualType === 'candlestick_patterns') return 'candlestick';
  if (visualType === 'order_book') return 'bid-ask';
  if (visualType === 'compounding') return 'compounding';
  return null;
}

type LessonProgressStatus = 'completed' | 'in_progress' | 'locked' | 'available';

export function SeekhoAcademyView() {
  const {
    activeLessonId,
    setActiveLessonId,
    workspace,
    markStepComplete,
    saveQuizScore,
    saveLessonNote,
    toggleBookmarkLesson,
    toggleAssignmentComplete,
    unlockLesson,
    setActiveSection,
  } = useStudio();

  const lesson = useMemo(
    () => ALL_LESSONS.find((l) => l.id === activeLessonId) ?? ALL_LESSONS[0],
    [activeLessonId]
  );
  const currentChapter = useMemo(
    () => SEEKHO_CHAPTERS.find((c) => c.number === lesson.chapterNumber) ?? SEEKHO_CHAPTERS[0],
    [lesson.chapterNumber]
  );
  const enrichment = useMemo(() => getLessonEnrichment(lesson.id), [lesson.id]);
  const unlockedLessons = workspace.unlockedLessons ?? {};

  // Dashboard Filter & Navigation State
  const [activeTrack, setActiveTrack] = useState<'all' | TrackId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed' | 'bookmarked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [revisionMode, setRevisionMode] = useState(false);
  const [collapsedTracks, setCollapsedTracks] = useState<Record<string, boolean>>({});
  const [collapsedChapters, setCollapsedChapters] = useState<Record<number, boolean>>({});

  // Interactive Lesson Stage State
  const [stepIdx, setStepIdx] = useState(0);
  const [mode, setMode] = useState<'guided' | 'explore'>('guided');
  const [isPlaying, setIsPlaying] = useState(true);
  const [loopAnimation, setLoopAnimation] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [frame, setFrame] = useState(35);
  const [deepDiveOpen, setDeepDiveOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [stageView, setStageView] = useState<'canvas' | 'lab'>(() =>
    getLessonCanvasConcept(lesson.visualType) ? 'canvas' : 'lab'
  );
  const [canvasConcept, setCanvasConcept] = useState<InteractiveConcept>(
    () => getLessonCanvasConcept(lesson.visualType) ?? 'candlestick'
  );

  // Compute completion & prerequisite lock state for every lesson
  const lessonStatusMap = useMemo(() => {
    const map: Record<string, { status: LessonProgressStatus; stepsDone: number; totalSteps: number; unmetPrereqs: string[] }> = {};
    // First pass: calculate step counts
    const completionById: Record<string, { done: number; total: number; isDone: boolean }> = {};
    ALL_LESSONS.forEach((l) => {
      const done = l.steps.filter((_, idx) => !!workspace.completedSteps[`${l.id}:${idx}`]).length;
      const isDone = done >= l.steps.length && l.steps.length > 0;
      completionById[l.id] = { done, total: l.steps.length, isDone };
    });

    // Second pass: determine Completed, In Progress, Locked, or Available
    ALL_LESSONS.forEach((l) => {
      const stats = completionById[l.id];
      const meta = getLessonEnrichment(l.id);
      const unmetPrereqs = meta.prerequisites.filter((pid) => {
        const pStats = completionById[pid];
        return pStats && pStats.done === 0;
      });
      let status: LessonProgressStatus = 'available';
      if (stats.isDone) status = 'completed';
      else if (stats.done > 0) status = 'in_progress';
      else if (unmetPrereqs.length > 0 && !unlockedLessons[l.id]) status = 'locked';

      map[l.id] = {
        status,
        stepsDone: stats.done,
        totalSteps: stats.total,
        unmetPrereqs,
      };
    });
    return map;
  }, [workspace.completedSteps, unlockedLessons]);

  // Helper: ordered chapters for a given track following track.chapters progression
  const chaptersByTrackId = useMemo(() => {
    const byNum = new Map(SEEKHO_CHAPTERS.map((ch) => [ch.number, ch]));
    const out: Record<TrackId, typeof SEEKHO_CHAPTERS> = {
      general: [],
      investing: [],
      intraday: [],
      options: [],
      other: [],
    };
    for (const track of ACADEMY_TRACKS) {
      out[track.id] = track.chapters
        .map((num) => byNum.get(num))
        .filter((c): c is (typeof SEEKHO_CHAPTERS)[number] => Boolean(c));
    }
    return out;
  }, []);

  // Overall & Track-wise Progress Analytics
  const academyProgress = useMemo(() => {
    let totalSteps = 0;
    let doneSteps = 0;
    let completedLessons = 0;
    let passedQuizzes = 0;

    ALL_LESSONS.forEach((l) => {
      const st = lessonStatusMap[l.id];
      totalSteps += st.totalSteps;
      doneSteps += st.stepsDone;
      if (st.status === 'completed') completedLessons += 1;
      if (workspace.quizScores[l.id]?.passed) passedQuizzes += 1;
    });

    const trackStats = ACADEMY_TRACKS.map((track) => {
      const chapters = chaptersByTrackId[track.id];
      const lessons = chapters.flatMap((ch) => ch.lessons);
      let tTotal = 0;
      let tDone = 0;
      let tCompleted = 0;
      lessons.forEach((l) => {
        const st = lessonStatusMap[l.id];
        tTotal += st.totalSteps;
        tDone += st.stepsDone;
        if (st.status === 'completed') tCompleted += 1;
      });
      const entryLesson =
        lessons.find((l) => lessonStatusMap[l.id]?.status === 'in_progress') ??
        lessons.find((l) => lessonStatusMap[l.id]?.status === 'available') ??
        lessons.at(0) ??
        null;
      return {
        track,
        chapterCount: chapters.length,
        lessonCount: lessons.length,
        completedLessons: tCompleted,
        entryLessonId: entryLesson?.id ?? null,
        pct: tTotal > 0 ? Math.round((tDone / tTotal) * 100) : 0,
      };
    });

    // Continue Learning lesson: last opened or first in-progress
    const inProgressLesson = ALL_LESSONS.find((l) => lessonStatusMap[l.id]?.status === 'in_progress');
    const continueLesson =
      (workspace.lastOpenedLessonId && ALL_LESSONS.find((l) => l.id === workspace.lastOpenedLessonId)) ||
      inProgressLesson ||
      ALL_LESSONS[0];

    // Recommended Next Lesson: first non-completed lesson whose prerequisites are met
    const recommendedNext =
      ALL_LESSONS.find((l) => {
        const st = lessonStatusMap[l.id];
        return st && st.status !== 'completed' && st.status !== 'locked';
      }) ?? ALL_LESSONS[0];

    return {
      totalSteps,
      doneSteps,
      completedLessons,
      totalLessons: ALL_LESSONS.length,
      passedQuizzes,
      overallPct: totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0,
      trackStats,
      continueLesson,
      recommendedNext,
    };
  }, [lessonStatusMap, chaptersByTrackId, workspace.quizScores, workspace.lastOpenedLessonId]);

  // Multi-lesson aware Filtered Chapters & Lessons for Sidebar & Track View
  const filteredChaptersByTrack = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const bookmarkedSet = new Set(workspace.bookmarkedLessons ?? []);

    return ACADEMY_TRACKS.filter((t) => activeTrack === 'all' || t.id === activeTrack)
      .map((track) => {
        const chapters = chaptersByTrackId[track.id]
          .map((ch) => {
            const visibleLessons = ch.lessons.filter((chLesson) => {
              const meta = getLessonEnrichment(chLesson.id);
              const st = lessonStatusMap[chLesson.id];

              if (difficultyFilter !== 'All' && meta.difficulty !== difficultyFilter) return false;
              if (statusFilter === 'completed' && st?.status !== 'completed') return false;
              if (statusFilter === 'in_progress' && st?.status !== 'in_progress') return false;
              if (statusFilter === 'bookmarked' && !bookmarkedSet.has(chLesson.id)) return false;
              if (
                revisionMode &&
                !bookmarkedSet.has(chLesson.id) &&
                st?.status !== 'completed' &&
                st?.status !== 'in_progress'
              ) {
                return false;
              }

              if (q) {
                const haystack = [
                  ch.trackCode ?? '',
                  chLesson.trackCode ?? '',
                  ch.title,
                  ch.summary,
                  chLesson.title,
                  ...chLesson.topics,
                  ...meta.learningObjectives,
                  meta.summary,
                ]
                  .join(' ')
                  .toLowerCase();
                if (!haystack.includes(q)) return false;
              }
              return true;
            });

            return { chapter: ch, visibleLessons };
          })
          .filter((entry) => entry.visibleLessons.length > 0);

        return { track, chapters };
      })
      .filter((group) => group.chapters.length > 0);
  }, [
    activeTrack,
    chaptersByTrackId,
    difficultyFilter,
    statusFilter,
    searchQuery,
    revisionMode,
    workspace.bookmarkedLessons,
    lessonStatusMap,
  ]);

  const totalVisibleLessons = useMemo(
    () =>
      filteredChaptersByTrack.reduce(
        (acc, g) => acc + g.chapters.reduce((cAcc, c) => cAcc + c.visibleLessons.length, 0),
        0
      ),
    [filteredChaptersByTrack]
  );

  // Sync stage view & reset step when switching lessons
  useEffect(() => {
    const mappedConcept = getLessonCanvasConcept(lesson.visualType);
    if (mappedConcept) {
      setCanvasConcept(mappedConcept);
      setStageView('canvas');
    } else {
      setStageView('lab');
    }
    setStepIdx(0);
    setFrame(35);
    setDeepDiveOpen(false);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [lesson.id, lesson.visualType]);

  // Animation playback timer (Play / Pause / Loop / 0.5x–3x)
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(40, Math.round(130 / speed));
    const id = window.setInterval(() => {
      setFrame((prev) => {
        if (prev >= 100) {
          return loopAnimation ? 0 : 100;
        }
        return Math.min(100, prev + 2);
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, loopAnimation]);

  const currentStep = lesson.steps[stepIdx] ?? lesson.steps[0];
  const currentLessonStatus = lessonStatusMap[lesson.id];
  const isStepCompleted = !!workspace.completedSteps[`${lesson.id}:${stepIdx}`];
  const isBookmarked = (workspace.bookmarkedLessons ?? []).includes(lesson.id);
  const isAssignmentDone = !!(workspace.completedAssignments ?? {})[lesson.id];
  const noteValue = workspace.lessonNotes[lesson.id] ?? '';
  const activeTrackMeta = ACADEMY_TRACKS.find((t) => t.id === enrichment.trackId);

  const recommendedNextLesson = useMemo(() => {
    if (enrichment.recommendedNextId) {
      return ALL_LESSONS.find((l) => l.id === enrichment.recommendedNextId) ?? null;
    }
    const idx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
    return idx >= 0 && idx + 1 < ALL_LESSONS.length ? ALL_LESSONS[idx + 1] : null;
  }, [enrichment.recommendedNextId, lesson.id]);

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const text = `${currentStep.title}. ${currentStep.concept}. Indian Analogy: ${currentStep.indianAnalogy}. ${currentStep.realWorldApplication}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.0;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setIsSpeaking(true);
  };

  const handleNextStep = () => {
    markStepComplete(lesson.id, stepIdx);
    if (stepIdx < lesson.steps.length - 1) {
      setStepIdx((s) => s + 1);
      setFrame(20);
      setIsPlaying(true);
    }
  };

  const handlePrevStep = () => {
    if (stepIdx > 0) {
      setStepIdx((s) => s - 1);
      setFrame(35);
    }
  };

  const handleQuizSubmit = () => {
    let score = 0;
    lesson.quiz.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) score++;
    });
    saveQuizScore(lesson.id, score, lesson.quiz.length);
    lesson.steps.forEach((_, idx) => markStepComplete(lesson.id, idx));
    setQuizSubmitted(true);
  };

  const isLockedView = currentLessonStatus?.status === 'locked';

  return (
    <div className="space-y-6">
      {/* ==================== ACADEMY OVERVIEW & 5-TRACK DASHBOARD ==================== */}
      <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-5">
        {/* Top Row: Overall Progress + Continue Learning + Recommended Next */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Seekho Learning Academy</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">5 Tracks</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{SEEKHO_CHAPTERS.length} Chapters</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{academyProgress.completedLessons}/{academyProgress.totalLessons} Completed</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Structured Indian Stock Market Curriculum
            </h1>
            <div className="flex items-center gap-3 pt-1 max-w-md">
              <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${academyProgress.overallPct}%` }}
                />
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200">
                {academyProgress.overallPct}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTrack('all');
                setActiveLessonId(academyProgress.continueLesson.id);
              }}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Continue Learning</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTrack('all');
                setActiveLessonId(academyProgress.recommendedNext.id);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] hover:border-blue-400 text-slate-800 dark:text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-500" />
              <span className="truncate max-w-[200px]">
                Recommended: {academyProgress.recommendedNext.trackCode ?? `Ch ${String(academyProgress.recommendedNext.chapterNumber).padStart(2, '0')}`}
              </span>
            </button>
          </div>
        </div>

        {/* 5 Separated Category Track Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {academyProgress.trackStats.map(({ track, chapterCount, lessonCount, completedLessons, entryLessonId, pct }) => {
            const selected = activeTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  const nextTrack = selected ? 'all' : track.id;
                  setActiveTrack(nextTrack);
                  if (nextTrack !== 'all' && entryLessonId) {
                    setActiveLessonId(entryLessonId);
                  }
                }}
                className={`text-left p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2.5 ${
                  selected
                    ? 'border-blue-600 bg-blue-600/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] hover:border-blue-400'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {track.label}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {chapterCount} Chapters · {lessonCount} Lessons
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{track.difficultySpan}</div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">
                      {completedLessons}/{lessonCount} done
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search Bar + Difficulty Filter + Status / Bookmarks / Revision Mode Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lessons by keyword (e.g., Hammer, VWAP, DCF, Tax, Option Greeks)..."
              aria-label="Search Seekho Academy lessons"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Difficulty Filter */}
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 overflow-x-auto">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                    difficultyFilter === diff
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>

            {/* Status & Bookmark Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label="Filter lessons by progress status"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="bookmarked">Bookmarked ({(workspace.bookmarkedLessons ?? []).length})</option>
            </select>

            {/* Revision Mode Toggle */}
            <button
              type="button"
              onClick={() => setRevisionMode((r) => !r)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                revisionMode
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{revisionMode ? 'Exit Revision Mode' : 'Revision Mode'}</span>
            </button>

            {(activeTrack !== 'all' || difficultyFilter !== 'All' || statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setActiveTrack('all');
                  setDifficultyFilter('All');
                  setStatusFilter('all');
                  setSearchQuery('');
                  setRevisionMode(false);
                }}
                className="h-8 px-2.5 rounded-lg text-xs text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ==================== MAIN TWO-COLUMN ACADEMY WORKSPACE ==================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Collapsible 5-Track Curriculum Sidebar */}
        <aside className="xl:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Curriculum Explorer</h2>
              <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Showing {totalVisibleLessons} of {ALL_LESSONS.length} lessons · {SEEKHO_CHAPTERS.length} chapters
              </p>
            </div>
            {activeTrack !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTrack('all')}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline"
              >
                All Tracks
              </button>
            )}
          </div>

          <div className="overflow-y-auto p-3 space-y-3">
            {filteredChaptersByTrack.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <p>No lessons match your current search or filter criteria.</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTrack('all');
                    setDifficultyFilter('All');
                    setStatusFilter('all');
                    setSearchQuery('');
                    setRevisionMode(false);
                  }}
                  className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredChaptersByTrack.map(({ track, chapters }) => {
                const collapsed = !!collapsedTracks[track.id];
                return (
                  <div key={track.id}>
                    <button
                      type="button"
                      onClick={() => setCollapsedTracks((prev) => ({ ...prev, [track.id]: !prev[track.id] }))}
                      className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span className="truncate">
                        {track.codePrefix} · {track.label}
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${collapsed ? '-rotate-90' : ''}`} />
                    </button>

                    {!collapsed && (
                      <div className="mt-1 space-y-1.5">
                        {chapters.map(({ chapter: ch, visibleLessons }) => {
                          const isMulti = ch.lessons.length > 1;
                          const chapterCollapsed = !!collapsedChapters[ch.number];
                          const chapterDoneCount = ch.lessons.filter(
                            (l) => lessonStatusMap[l.id]?.status === 'completed'
                          ).length;

                          if (!isMulti) {
                            const chLesson = visibleLessons[0];
                            if (!chLesson) return null;
                            const active = chLesson.id === lesson.id;
                            const st = lessonStatusMap[chLesson.id];
                            const meta = getLessonEnrichment(chLesson.id);
                            const bookmarked = (workspace.bookmarkedLessons ?? []).includes(chLesson.id);

                            return (
                              <div
                                key={chLesson.id}
                                className={`rounded-lg transition-colors flex items-start gap-1.5 px-2 py-2 ${
                                  active
                                    ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setActiveLessonId(chLesson.id)}
                                  className="flex-1 min-w-0 text-left flex items-start gap-2"
                                >
                                  {st?.status === 'completed' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                  ) : st?.status === 'locked' ? (
                                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                  ) : st?.status === 'in_progress' ? (
                                    <Circle className="w-3.5 h-3.5 text-blue-500 fill-blue-500/25 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className={`text-xs truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                                      {ch.trackCode} · {ch.title}
                                    </div>
                                    <div className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5 flex items-center gap-1.5">
                                      <span>{meta.difficulty}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {st?.status === 'completed'
                                          ? 'Completed'
                                          : st?.status === 'in_progress'
                                          ? `In Progress (${st.stepsDone}/${st.totalSteps})`
                                          : st?.status === 'locked'
                                          ? 'Locked'
                                          : `${chLesson.durationMin}m`}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleBookmarkLesson(chLesson.id)}
                                  aria-label={bookmarked ? `Remove bookmark for ${chLesson.title}` : `Bookmark ${chLesson.title}`}
                                  className={`p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700/70 shrink-0 ${
                                    bookmarked ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-slate-500'
                                  }`}
                                >
                                  <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-500' : ''}`} />
                                </button>
                              </div>
                            );
                          }

                          // Multi-lesson chapter group
                          return (
                            <div
                              key={ch.number}
                              className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0B1120]/60 overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setCollapsedChapters((prev) => ({ ...prev, [ch.number]: !prev[ch.number] }))
                                }
                                className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                                    {ch.trackCode} · {ch.title}
                                  </div>
                                  <div className="text-[10px] font-mono tabular-nums text-slate-500">
                                    {visibleLessons.length} {visibleLessons.length === 1 ? 'lesson' : 'lessons'} · {chapterDoneCount}/{ch.lessons.length} done
                                  </div>
                                </div>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                                    chapterCollapsed ? '-rotate-90' : ''
                                  }`}
                                />
                              </button>

                              {!chapterCollapsed && (
                                <div className="px-1.5 pb-1.5 space-y-0.5 border-t border-slate-200/60 dark:border-slate-800/80 pt-1">
                                  {visibleLessons.map((chLesson) => {
                                    const active = chLesson.id === lesson.id;
                                    const st = lessonStatusMap[chLesson.id];
                                    const meta = getLessonEnrichment(chLesson.id);
                                    const bookmarked = (workspace.bookmarkedLessons ?? []).includes(chLesson.id);

                                    return (
                                      <div
                                        key={chLesson.id}
                                        className={`rounded-md transition-colors flex items-start gap-1.5 px-2 py-1.5 ${
                                          active
                                            ? 'bg-blue-600/12 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setActiveLessonId(chLesson.id)}
                                          className="flex-1 min-w-0 text-left flex items-start gap-1.5"
                                        >
                                          {st?.status === 'completed' ? (
                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                          ) : st?.status === 'locked' ? (
                                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                          ) : st?.status === 'in_progress' ? (
                                            <Circle className="w-3.5 h-3.5 text-blue-500 fill-blue-500/25 shrink-0 mt-0.5" />
                                          ) : (
                                            <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                                          )}
                                          <div className="min-w-0 flex-1">
                                            <div className={`text-[11px] truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                                              {chLesson.trackCode} · {chLesson.title}
                                            </div>
                                            <div className="text-[10px] font-mono tabular-nums text-slate-400 flex items-center gap-1">
                                              <span>{meta.difficulty}</span>
                                              <span aria-hidden="true">·</span>
                                              <span>
                                                {st?.status === 'completed'
                                                  ? 'Done'
                                                  : st?.status === 'in_progress'
                                                  ? `${st.stepsDone}/${st.totalSteps}`
                                                  : st?.status === 'locked'
                                                  ? 'Locked'
                                                  : `${chLesson.durationMin}m`}
                                              </span>
                                            </div>
                                          </div>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => toggleBookmarkLesson(chLesson.id)}
                                          aria-label={bookmarked ? `Remove bookmark for ${chLesson.title}` : `Bookmark ${chLesson.title}`}
                                          className={`p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700/70 shrink-0 ${
                                            bookmarked ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-slate-500'
                                          }`}
                                        >
                                          <Bookmark className={`w-3 h-3 ${bookmarked ? 'fill-amber-500' : ''}`} />
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Complete 15-Section Interactive Lesson Studio */}
        <div className="xl:col-span-9 space-y-5">
          {/* Lesson Header, Metadata, Prerequisites & Bookmark */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span>{activeTrackMeta?.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lesson.trackCode ?? `Ch ${String(lesson.chapterNumber).padStart(2, '0')}`} (Ch {String(lesson.chapterNumber).padStart(2, '0')})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{enrichment.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.durationMin} min</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      currentLessonStatus?.status === 'completed'
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : currentLessonStatus?.status === 'in_progress'
                        ? 'text-blue-600 dark:text-blue-400 font-semibold'
                        : currentLessonStatus?.status === 'locked'
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-slate-500'
                    }
                  >
                    {currentLessonStatus?.status === 'completed'
                      ? 'Completed'
                      : currentLessonStatus?.status === 'in_progress'
                      ? `In Progress (${currentLessonStatus.stepsDone}/${currentLessonStatus.totalSteps})`
                      : currentLessonStatus?.status === 'locked'
                      ? 'Prerequisite Recommended'
                      : 'Ready to Start'}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{lesson.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleBookmarkLesson(lesson.id)}
                  className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    isBookmarked
                      ? 'border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500' : ''}`} />
                  <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                </button>

                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setMode('guided')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'guided'
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Guided
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('explore')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      mode === 'explore'
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Explore
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleReadAloud}
                  className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-blue-500" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Aloud'}</span>
                </button>
              </div>
            </div>

            {/* Sibling Lesson Switcher when Chapter contains Multiple Granular Lessons */}
            {currentChapter.lessons.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-mono text-slate-500 mr-1">
                  {currentChapter.trackCode} Lessons ({currentChapter.lessons.length}):
                </span>
                {currentChapter.lessons.map((sib) => {
                  const isCurrent = sib.id === lesson.id;
                  const sibDone = lessonStatusMap[sib.id]?.status === 'completed';
                  return (
                    <button
                      key={sib.id}
                      type="button"
                      onClick={() => setActiveLessonId(sib.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                          : sibDone
                          ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {sib.trackCode} · {sib.title.split(':')[0].slice(0, 32)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Prerequisite Banner when Lesson is Locked */}
            {isLockedView && (
              <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-800 dark:text-slate-200 space-y-0.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Recommended Intra-Track Prerequisite Not Yet Started</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    For the smoothest progression inside {activeTrackMeta?.label}, start{' '}
                    {currentLessonStatus.unmetPrereqs
                      .map((pid) => ALL_LESSONS.find((l) => l.id === pid)?.title ?? pid)
                      .join(', ')}{' '}
                    first — or unlock this lesson permanently in your profile.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {currentLessonStatus.unmetPrereqs[0] && (
                    <button
                      type="button"
                      onClick={() => setActiveLessonId(currentLessonStatus.unmetPrereqs[0])}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap"
                    >
                      Go to Prerequisite
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => unlockLesson(lesson.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-medium inline-flex items-center gap-1 hover:bg-white dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock Lesson</span>
                  </button>
                </div>
              </div>
            )}

            {/* Section 1: Learning Objectives + Prerequisite Trail & Cross-Track Links */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="md:col-span-8 space-y-1.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">1. Learning Objectives</div>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {enrichment.learningObjectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
              <div className="md:col-span-4 space-y-2">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Prerequisites &amp; Path</div>
                  {enrichment.prerequisites.length === 0 ? (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      None — Independent entry point for {activeTrackMeta?.shortLabel}.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {enrichment.prerequisites.map((pid) => {
                        const pre = ALL_LESSONS.find((l) => l.id === pid);
                        if (!pre) return null;
                        const preDone = lessonStatusMap[pid]?.status === 'completed';
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => setActiveLessonId(pid)}
                            className="w-full text-left text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1.5"
                          >
                            {preDone ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate">
                              {pre.trackCode}: {pre.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {enrichment.relatedCrossLinks && enrichment.relatedCrossLinks.length > 0 && (
                  <div className="space-y-1 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Related Cross-Track Concepts
                    </div>
                    <div className="space-y-1">
                      {enrichment.relatedCrossLinks.map((cid) => {
                        const rel = ALL_LESSONS.find((l) => l.id === cid);
                        if (!rel) return null;
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => setActiveLessonId(cid)}
                            className="w-full text-left text-[11px] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline flex items-center gap-1.5"
                          >
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {rel.trackCode}: {rel.title}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step Progress Rail */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              {lesson.steps.map((s, idx) => {
                const done = !!workspace.completedSteps[`${lesson.id}:${idx}`];
                const curr = idx === stepIdx;
                return (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      setStepIdx(idx);
                      setFrame(35);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap border transition-colors ${
                      curr
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : done
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {idx + 1}. {s.title.split(':')[0].slice(0, 26)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 8 & 9: Interactive Animated Simulation Stage + Practical Experiment */}
          {!revisionMode && (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{currentStep.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{currentStep.subtitle}</p>
                </div>

                {/* Play / Pause / Loop / Replay / 0.5x–3x Speed Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (frame >= 100) setFrame(0);
                      setIsPlaying((p) => !p);
                    }}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoopAnimation((l) => !l)}
                    className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 ${
                      loopAnimation
                        ? 'border-blue-500/50 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Loop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFrame(0);
                      setIsPlaying(true);
                    }}
                    className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                  <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
                    {SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`px-2 py-1 text-[11px] font-mono ${
                          speed === sp
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Animation Timeline Scrubber */}
              <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
                <span className="shrink-0">Timeline</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={frame}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setFrame(Number(e.target.value));
                  }}
                  className="flex-1 accent-blue-600"
                  aria-label="Animation timeline scrubber"
                />
                <span className="w-10 text-right tabular-nums">{frame}%</span>
              </div>

              {/* Interactive Stage Switcher: Framer Motion InteractiveCanvas vs Chapter Visual Lab */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setStageView('canvas')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      stageView === 'canvas'
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Interactive Canvas
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView('lab')}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      stageView === 'lab'
                        ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Chapter Diagram Lab
                  </button>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {stageView === 'canvas'
                    ? 'Framer Motion live tick, candlestick, bid-ask & compounding sandbox'
                    : 'Dedicated chapter simulation & interactive parameters'}
                </span>
              </div>

              {stageView === 'canvas' ? (
                <InteractiveCanvas
                  concept={canvasConcept}
                  frame={frame}
                  mode={mode}
                  onConceptChange={setCanvasConcept}
                  showConceptTabs
                />
              ) : (
                <SeekhoVisualStage
                  key={`${lesson.id}-${lesson.visualType}`}
                  visualType={lesson.visualType}
                  stage={currentStep.visualStage}
                  frame={frame}
                  mode={mode}
                />
              )}

              {/* Section 9: Practical Experiment Callout + Direct Studio Module Link */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <div className="font-semibold text-blue-600 dark:text-blue-400">9. Practical Experiment</div>
                  <p className="text-slate-700 dark:text-slate-300">{enrichment.practicalExperiment.prompt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection(enrichment.practicalExperiment.targetSection)}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  <span>{enrichment.practicalExperiment.targetLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Sections 2, 3, 4, 5, 6: Core Concept, Analogy, Working Mechanism, Formula & Numerical Example */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!revisionMode && (
              <>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">2. Beginner-Friendly Explanation</div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{currentStep.concept}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">3. Real-World Indian Market Analogy</div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{currentStep.indianAnalogy}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">4. Detailed Working Mechanism</div>
                  <p className="text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#0B1120] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    {currentStep.internalWorking}
                  </p>
                </div>
              </>
            )}

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">5. Formula & Mathematical Explanation</div>
              <p className="text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-[#0B1120] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                {enrichment.formulaExplanation}
              </p>
            </div>

            <div className={`p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2 ${!revisionMode ? 'md:col-span-2' : ''}`}>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">6. Step-by-Step Numerical Example</div>
              <ol className="space-y-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 list-decimal pl-5 leading-relaxed">
                {enrichment.numericalExample.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
          </div>

          {/* Section 7: Authentic Historical Market Example with Full Data Provenance */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                7. Historical Indian Market Example & Data Provenance
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>{enrichment.historicalProof.exchange}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {enrichment.historicalProof.symbol}
                </span>
                <span aria-hidden="true">·</span>
                <span>{enrichment.historicalProof.historicalDate}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    enrichment.historicalProof.dataStatus === 'HISTORICAL'
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : enrichment.historicalProof.dataStatus === 'DELAYED'
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-amber-600 dark:text-amber-400 font-semibold'
                  }
                >
                  {enrichment.historicalProof.dataStatus}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              <p>
                <strong className="text-slate-900 dark:text-slate-100">{enrichment.historicalProof.instrument}:</strong>{' '}
                {enrichment.historicalProof.summary}
              </p>
              {!revisionMode && (
                <p className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {currentStep.historicalExample}
                </p>
              )}
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Source: {enrichment.historicalProof.dataSource} · Status: {enrichment.historicalProof.dataStatus}
              </div>
            </div>
          </div>

          {/* Expandable Deep-Dive + Step Navigation Controls */}
          {!revisionMode && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-4">
              <button
                type="button"
                onClick={() => setDeepDiveOpen((o) => !o)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>Deep-Dive Institutional Technical Note</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${deepDiveOpen ? 'rotate-180' : ''}`} />
              </button>
              {deepDiveOpen && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                  {currentStep.deepDive}
                </p>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={stepIdx === 0}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Step</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => markStepComplete(lesson.id, stepIdx)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                      isStepCompleted
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isStepCompleted ? 'Step Completed' : 'Mark Step Complete'}
                  </button>
                  {stepIdx < lesson.steps.length - 1 && (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <span>Next Step</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sections 10, 11, 12: Common Mistakes, Advantages/Risks, Real-World Use Cases & Personal Notes */}
          {!revisionMode && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  10–12. Mistakes, Advantages, Risks & Real-World Use Cases
                </h3>
                <div>
                  <div className="font-semibold text-amber-600 dark:text-amber-400">10. Common Mistakes & Misconceptions</div>
                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {lesson.commonMistakes.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">11a. Advantages</div>
                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {lesson.advantages.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-rose-600 dark:text-rose-400">11b. Limitations & Risks</div>
                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {lesson.disadvantages.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-blue-600 dark:text-blue-400">12. Real-World Use Cases</div>
                  <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {enrichment.realWorldUseCases.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Personal Notes & Takeaways</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Persisted automatically across refresh and account login.
                </p>
                <textarea
                  value={noteValue}
                  onChange={(e) => saveLessonNote(lesson.id, e.target.value)}
                  rows={10}
                  placeholder="Write your key formulas, checklists, assignment findings, or revision takeaways..."
                  className="mt-3 flex-1 w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>
          )}

          {/* Section 13: Knowledge-Check Quiz with Explanations */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  13. Knowledge-Check Quiz
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verify mastery and read explanations for every question.
                </p>
              </div>
              {workspace.quizScores[lesson.id] && (
                <span className="font-mono tabular-nums text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  Best Score: {workspace.quizScores[lesson.id].score}/{workspace.quizScores[lesson.id].total}
                </span>
              )}
            </div>

            <div className="space-y-4">
              {lesson.quiz.map((q, qIdx) => (
                <div
                  key={q.question}
                  className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {qIdx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const picked = selectedAnswers[qIdx] === optIdx;
                      const isCorrect = optIdx === q.correctIndex;
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200';
                      if (quizSubmitted) {
                        if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                        else if (picked && !isCorrect) cls = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                      } else if (picked) {
                        cls = 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            if (!quizSubmitted) setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
                          }}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <strong>Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleQuizSubmit}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
              >
                Submit Knowledge Check
              </button>
              {quizSubmitted && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  Retry Quiz
                </button>
              )}
            </div>
          </div>

          {/* Section 14 & 15: Practical Assignment + Lesson Summary & Next Lesson */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    14. Practical Assignment & Challenge
                  </h3>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      isAssignmentDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {isAssignmentDone ? 'COMPLETED' : 'PENDING'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{enrichment.assignment}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleAssignmentComplete(lesson.id)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isAssignmentDone
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{isAssignmentDone ? 'Assignment Completed' : 'Mark Assignment Complete'}</span>
              </button>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  15. Lesson Summary & Next Lesson
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{enrichment.summary}</p>
              </div>
              {recommendedNextLesson && (
                <button
                  type="button"
                  onClick={() => {
                    lesson.steps.forEach((_, idx) => markStepComplete(lesson.id, idx));
                    setActiveLessonId(recommendedNextLesson.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate">
                    Next: {recommendedNextLesson.trackCode ?? `Ch ${String(recommendedNextLesson.chapterNumber).padStart(2, '0')}`} · {recommendedNextLesson.title}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
