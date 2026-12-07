import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Plus,
  Trash2,
  Sparkles,
  Headphones,
  Mic,
  BookOpen,
  Compass,
  ArrowRight,
  Flame,
} from "lucide-react";
import { buildDefaultWeeklyPlan } from "../data/starterContent";
import type {
  AccentKey,
  AppSection,
  CefrLevel,
  PlannedSession,
  PlannerModule,
  ProgressState,
  StudyGoalConfig,
  WeekdayIndex,
} from "../types";

interface PlanningViewProps {
  progress: ProgressState;
  onUpdateGoal: (nextGoal: StudyGoalConfig) => void;
  onUpdateWeeklyPlan: (nextPlan: PlannedSession[]) => void;
  onTogglePlannedDone: (sessionId: string, dateKey: string) => void;
  onLogStudyMinutes: (minutes: number, dateKey?: string) => void;
  onNavigate: (section: AppSection) => void;
  onLaunchAccent: (accent: AccentKey) => void;
}

const WEEKDAY_NAMES = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

const MODULE_LABELS: Record<PlannerModule, string> = {
  listening: "Écoute",
  speaking: "Oral",
  reading: "Reading",
  diagnostic: "Test niveau",
  rest: "Pause / Rattrapage",
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMondayWeekdayIndex(date: Date): WeekdayIndex {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return ((jsDay + 6) % 7) as WeekdayIndex;
}

export function computeStreak(studyLog: Record<string, number>): number {
  const today = new Date();
  let streak = 0;
  for (let offset = 0; offset < 365; offset += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = toDateKey(d);
    const mins = studyLog[key] ?? 0;
    if (mins > 0) {
      streak += 1;
    } else if (offset === 0) {
      // Allow today to not be logged yet if yesterday was active
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function PlanningView({
  progress,
  onUpdateGoal,
  onUpdateWeeklyPlan,
  onTogglePlannedDone,
  onLogStudyMinutes,
  onNavigate,
  onLaunchAccent,
}: PlanningViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);
  const todayWeekday = getMondayWeekdayIndex(today);

  // Focus Timer state
  const [presetMin, setPresetMin] = useState<number>(20);
  const [secondsLeft, setSecondsLeft] = useState<number>(20 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);

  // Custom slot form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDay, setNewDay] = useState<WeekdayIndex>(todayWeekday);
  const [newModule, setNewModule] = useState<PlannerModule>("listening");
  const [newTitle, setNewTitle] = useState("");
  const [newDuration, setNewDuration] = useState(15);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onLogStudyMinutes(presetMin, todayKey);
          setTimerNotice(`Bravo ! Séance de ${presetMin} min ajoutée à votre journée.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, presetMin, todayKey, onLogStudyMinutes]);

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    setPresetMin(mins);
    setSecondsLeft(mins * 60);
    setTimerNotice(null);
  };

  const handleLogManualTimer = () => {
    const elapsedSec = presetMin * 60 - secondsLeft;
    const loggedMin = elapsedSec >= 60 ? Math.round(elapsedSec / 60) : presetMin;
    onLogStudyMinutes(loggedMin, todayKey);
    setTimerRunning(false);
    setSecondsLeft(presetMin * 60);
    setTimerNotice(`+${loggedMin} min enregistrées pour aujourd'hui.`);
  };

  // Countdown to exam
  const daysRemaining = useMemo(() => {
    if (!progress.goalConfig.examDate) return null;
    const target = new Date(`${progress.goalConfig.examDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.ceil((target.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));
  }, [progress.goalConfig.examDate, today]);

  // Weekly minutes practiced (Mon -> Sun of current week)
  const weekStats = useMemo(() => {
    const monday = new Date(today);
    monday.setDate(today.getDate() - todayWeekday);
    let totalWeekMin = 0;
    const dayKeys: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = toDateKey(d);
      dayKeys.push(key);
      totalWeekMin += progress.studyLog[key] ?? 0;
    }
    const weeklyTargetMin = progress.goalConfig.dailyMinutes * 6;
    const pct = weeklyTargetMin > 0 ? Math.min(100, Math.round((totalWeekMin / weeklyTargetMin) * 100)) : 0;
    return { totalWeekMin, weeklyTargetMin, pct, dayKeys };
  }, [today, todayWeekday, progress.studyLog, progress.goalConfig.dailyMinutes]);

  // 12-week (84 days) activity grid
  const heatmapDays = useMemo(() => {
    const cells: Array<{ key: string; minutes: number }> = [];
    for (let offset = 83; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = toDateKey(d);
      cells.push({ key, minutes: progress.studyLog[key] ?? 0 });
    }
    return cells;
  }, [today, progress.studyLog]);

  const streak = useMemo(() => computeStreak(progress.studyLog), [progress.studyLog]);
  const todayMinutes = progress.studyLog[todayKey] ?? 0;
  const activeDaysTotal = useMemo(
    () => Object.values(progress.studyLog).filter((m) => m > 0).length,
    [progress.studyLog]
  );

  const handleGenerateAdaptivePlan = () => {
    const basePlan = buildDefaultWeeklyPlan(
      progress.activeLevel,
      progress.goalConfig.targetExam,
      progress.goalConfig.dailyMinutes
    );

    // Prioritize weak area from mistakes if present
    const readingErrors = progress.mistakes.filter((m) => m.source === "reading").length;
    const listeningErrors = progress.mistakes.filter((m) => m.source === "listening").length;
    if (listeningErrors > readingErrors && basePlan[1]) {
      basePlan[1] = {
        ...basePlan[1],
        module: "listening",
        title: `Renforcement écoute (Indien / Australien · ${progress.activeLevel})`,
        accent: "in",
        topic: "industry",
      };
    } else if (readingErrors > 0 && basePlan[3]) {
      basePlan[3] = {
        ...basePlan[3],
        module: "reading",
        title: `Révision pièges ciblés (${progress.activeLevel})`,
      };
    }
    onUpdateWeeklyPlan(basePlan);
  };

  const handleAddCustomSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim() || `${MODULE_LABELS[newModule]} (${newDuration} min)`;
    const item: PlannedSession = {
      id: `plan-${Date.now()}`,
      dayIndex: newDay,
      module: newModule,
      title,
      durationMin: Math.max(5, Math.min(120, newDuration)),
      accent: newModule === "listening" ? "mixed_in_us" : undefined,
      topic: newModule === "listening" ? "software" : undefined,
      completedDates: [],
    };
    onUpdateWeeklyPlan([...progress.weeklyPlan, item]);
    setNewTitle("");
    setShowAddForm(false);
  };

  const handleRemoveSlot = (id: string) => {
    onUpdateWeeklyPlan(progress.weeklyPlan.filter((s) => s.id !== id));
  };

  const handleStartSession = (session: PlannedSession) => {
    if (session.module === "listening") {
      onLaunchAccent(session.accent ?? "mixed_in_us");
    } else if (session.module === "speaking") {
      onNavigate("speaking");
    } else if (session.module === "reading") {
      onNavigate("reading");
    } else if (session.module === "diagnostic") {
      onNavigate("diagnostic");
    } else {
      onNavigate("listening");
    }
  };

  const timerMM = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const timerSS = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Section: Exam Goal + Focus Timer Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: Personal Goal, Exam Countdown & Settings */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Gestion du temps · Objectif long terme (plusieurs mois)
            </p>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Planning &amp; régularité quotidienne
              </h1>
              {daysRemaining !== null && (
                <span className="font-mono text-sm font-semibold text-[var(--accent-text)] tabular-nums">
                  {daysRemaining > 0
                    ? `J-${daysRemaining} avant l'examen`
                    : daysRemaining === 0
                    ? "Jour J"
                    : "Échéance passée"}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Mieux vaut 15 à 25 minutes chaque jour pendant 3 mois qu&apos;un marathon la veille. Réglez votre date d&apos;examen et votre rythme ci-dessous.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-soft)]">
            <div className="space-y-1.5">
              <label
                htmlFor="planner-username"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Votre prénom (accueil personnalisé)
              </label>
              <input
                id="planner-username"
                type="text"
                value={progress.goalConfig.userName}
                onChange={(e) =>
                  onUpdateGoal({ ...progress.goalConfig, userName: e.target.value })
                }
                placeholder="Ex: Thomas"
                className="w-full min-h-[42px] text-sm bg-[var(--bg-surface-alt)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl px-3.5 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="planner-exam-date"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Date visée pour le test
              </label>
              <input
                id="planner-exam-date"
                type="date"
                value={progress.goalConfig.examDate}
                onChange={(e) =>
                  onUpdateGoal({ ...progress.goalConfig, examDate: e.target.value })
                }
                className="w-full min-h-[42px] text-sm font-mono bg-[var(--bg-surface-alt)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl px-3.5 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Examen préparé
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-muted)] rounded-xl">
                {(["TOEIC", "Linguaskill"] as const).map((exam) => (
                  <button
                    key={exam}
                    type="button"
                    onClick={() => onUpdateGoal({ ...progress.goalConfig, targetExam: exam })}
                    className={`min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      progress.goalConfig.targetExam === exam
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {exam}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Rythme quotidien visé
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--bg-muted)] rounded-xl">
                {[15, 20, 30, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateGoal({ ...progress.goalConfig, dailyMinutes: mins })}
                    className={`min-h-[36px] text-xs font-mono font-medium rounded-lg transition-colors tabular-nums ${
                      progress.goalConfig.dailyMinutes === mins
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Weekly Progress Bar */}
          <div className="pt-4 border-t border-[var(--border-soft)] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                Volume de cette semaine ({weekStats.totalWeekMin} / {weekStats.weeklyTargetMin} min)
              </span>
              <span className="font-mono font-semibold text-[var(--accent-text)] tabular-nums">
                {weekStats.pct}%
              </span>
            </div>
            <div className="h-2.5 w-full bg-[var(--bg-muted)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
                style={{ width: `${weekStats.pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Integrated Focus Timer */}
        <div className="lg:col-span-5 bg-[var(--bg-hero)] text-[var(--text-hero)] rounded-2xl p-5 sm:p-7 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-hero-muted)]">
                <Clock className="w-4 h-4 text-[var(--accent-ring)]" />
                <span>Minuteur Focus de séance</span>
              </div>
              <span className="text-xs font-mono text-[var(--text-hero-muted)] tabular-nums">
                Aujourd&apos;hui : {todayMinutes} min
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 p-1 bg-[var(--bg-hero-chip)] border border-[var(--border-hero)] rounded-xl">
              {[10, 20, 30, 45].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => selectPreset(mins)}
                  className={`min-h-[34px] text-xs font-mono font-medium rounded-lg transition-colors tabular-nums ${
                    presetMin === mins
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--text-hero-muted)] hover:text-white"
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div className="py-2 text-center space-y-2">
            <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-white">
              {timerMM}:{timerSS}
            </p>
            <p className="text-xs text-[var(--text-hero-muted)]">
              {timerRunning
                ? "Session en cours — restez concentré sur un seul atelier."
                : "Lancez le chrono puis choisissez un exercice ci-dessous."}
            </p>
          </div>

          {timerNotice && (
            <p className="text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-700/60 rounded-xl px-3 py-2 text-center">
              {timerNotice}
            </p>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? "Pause" : "Démarrer"}</span>
              </button>

              <button
                type="button"
                onClick={() => selectPreset(presetMin)}
                aria-label="Réinitialiser le minuteur"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 text-slate-200 bg-[var(--bg-hero-chip)] border border-[var(--border-hero)] hover:bg-slate-700 rounded-xl transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleLogManualTimer}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Valider</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--border-hero)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-hero-muted)]">Accès direct :</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate("listening")}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-hero-chip)] hover:bg-slate-700 text-slate-100 inline-flex items-center gap-1 transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5 text-[var(--accent-ring)]" />
                  <span>Écoute</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("speaking")}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-hero-chip)] hover:bg-slate-700 text-slate-100 inline-flex items-center gap-1 transition-colors"
                >
                  <Mic className="w-3.5 h-3.5 text-[var(--accent-ring)]" />
                  <span>Oral</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("reading")}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-hero-chip)] hover:bg-slate-700 text-slate-100 inline-flex items-center gap-1 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[var(--accent-ring)]" />
                  <span>Reading</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Middle Section: 7-Day Interactive Weekly Schedule */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              Votre semaine type ({progress.goalConfig.targetExam} · palier {progress.activeLevel})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Cochez vos séances terminées ou cliquez sur « Démarrer » pour ouvrir l&apos;exercice prévu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un créneau</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateAdaptivePlan}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Adapter mon planning automatiquement</span>
            </button>
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddCustomSlot}
            className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">Jour</label>
              <select
                value={newDay}
                onChange={(e) => setNewDay(Number(e.target.value) as WeekdayIndex)}
                className="w-full min-h-[40px] text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg px-2.5"
              >
                {WEEKDAY_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">Atelier</label>
              <select
                value={newModule}
                onChange={(e) => setNewModule(e.target.value as PlannerModule)}
                className="w-full min-h-[40px] text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg px-2.5"
              >
                <option value="listening">Écoute multi-accents</option>
                <option value="reading">Reading &amp; Pièges</option>
                <option value="speaking">Oral &amp; Correction</option>
                <option value="diagnostic">Test de niveau</option>
                <option value="rest">Rattrapage / Pause</option>
              </select>
            </div>

            <div className="sm:col-span-4 space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Intitulé de la séance
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: Révision faux-amis + 1 écoute AU"
                className="w-full min-h-[40px] text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg px-3"
              />
            </div>

            <div className="sm:col-span-1 space-y-1">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">Min</label>
              <input
                type="number"
                min={5}
                max={120}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                className="w-full min-h-[40px] text-xs font-mono bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg px-2.5"
              />
            </div>

            <div className="sm:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[40px] px-3 text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-lg"
              >
                Ajouter
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {WEEKDAY_NAMES.map((dayName, idx) => {
            const dayIdx = idx as WeekdayIndex;
            const isToday = dayIdx === todayWeekday;
            const dayDateKey = weekStats.dayKeys[dayIdx] ?? todayKey;
            const daySessions = progress.weeklyPlan.filter((s) => s.dayIndex === dayIdx);

            return (
              <div
                key={dayName}
                className={`rounded-xl border p-3.5 flex flex-col justify-between space-y-3 transition-colors ${
                  isToday
                    ? "bg-[var(--accent-soft)] border-[var(--accent-border)]"
                    : "bg-[var(--bg-surface-alt)] border-[var(--border-subtle)]"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                      {dayName}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-semibold text-[var(--accent-text)]">
                        Aujourd&apos;hui
                      </span>
                    )}
                  </div>

                  {daySessions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-3">Aucun créneau prévu.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {daySessions.map((session) => {
                        const isDone = session.completedDates.includes(dayDateKey);
                        return (
                          <div
                            key={session.id}
                            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-2.5 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => onTogglePlannedDone(session.id, dayDateKey)}
                                className="flex items-start gap-2 text-left group"
                              >
                                <span
                                  className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                    isDone
                                      ? "bg-emerald-600 border-emerald-600 text-white"
                                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]"
                                  }`}
                                >
                                  {isDone && <CheckCircle2 className="w-3 h-3" />}
                                </span>
                                <span
                                  className={`text-xs font-medium leading-snug ${
                                    isDone
                                      ? "line-through text-[var(--text-muted)]"
                                      : "text-[var(--text-primary)]"
                                  }`}
                                >
                                  {session.title}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRemoveSlot(session.id)}
                                aria-label="Supprimer ce créneau"
                                className="text-[var(--text-muted)] hover:text-red-500 p-0.5 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                              <span className="font-mono tabular-nums">
                                {session.durationMin}m · {MODULE_LABELS[session.module]}
                              </span>

                              {session.module !== "rest" && (
                                <button
                                  type="button"
                                  onClick={() => handleStartSession(session)}
                                  className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent-text)] hover:underline"
                                >
                                  <span>Lancer</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Section: 12-Week Consistency Heatmap & Diagnostic Link */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-text)]" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                Régularité sur 12 semaines
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)] tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Série : {streak} jour{streak > 1 ? "s" : ""}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activeDaysTotal} jour{activeDaysTotal > 1 ? "s" : ""} actif
                {activeDaysTotal > 1 ? "s" : ""} au total
              </span>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1.5 pt-1" aria-label="Calendrier d'activité sur 84 jours">
            {Array.from({ length: 12 }).map((_, weekCol) => (
              <div key={weekCol} className="space-y-1.5">
                {Array.from({ length: 7 }).map((__, rowIdx) => {
                  const cell = heatmapDays[weekCol * 7 + rowIdx];
                  if (!cell) return null;
                  const mins = cell.minutes;
                  let bgClass = "bg-[var(--bg-muted)]";
                  if (mins >= 30) {
                    bgClass = "bg-[var(--accent)]";
                  } else if (mins >= 15) {
                    bgClass = "bg-emerald-500/80";
                  } else if (mins > 0) {
                    bgClass = "bg-emerald-400/50";
                  }
                  return (
                    <div
                      key={cell.key}
                      title={`${cell.key} : ${mins} min`}
                      className={`h-3.5 sm:h-4 w-full rounded-[4px] ${bgClass}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Il y a 12 semaines</span>
            <div className="flex items-center gap-1.5">
              <span>Moins</span>
              <span className="w-3 h-3 rounded-[3px] bg-[var(--bg-muted)] inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-emerald-400/50 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-emerald-500/80 inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-[var(--accent)] inline-block" />
              <span>Plus (30+ min)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Recalibrer votre parcours
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Après quelques semaines d&apos;entraînement, repassez le diagnostic rapide (5 min) pour vérifier si vous passez de B1 à B2 ou de B2 à C1 et reconfirmer le choix TOEIC / Linguaskill.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("diagnostic")}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors"
          >
            <Compass className="w-4 h-4" />
            <span>Ouvrir le test de niveau (5 min)</span>
          </button>
        </div>
      </section>
    </div>
  );
}
