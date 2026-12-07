import { useMemo } from "react";
import {
  ArrowRight,
  Headphones,
  Mic,
  BookOpen,
  AlertTriangle,
  Trash2,
  Compass,
  CheckCircle2,
  QrCode,
  CalendarDays,
  Flame,
  Check,
} from "lucide-react";
import {
  ACCENT_OPTIONS,
  LISTENING_PROPOSALS,
  SPEAKING_PROMPTS,
} from "../data/starterContent";
import { computeStreak, getMondayWeekdayIndex, toDateKey } from "./PlanningView";
import type { AccentKey, AppSection, CefrLevel, ProgressState, TopicKey } from "../types";

interface DashboardViewProps {
  progress: ProgressState;
  onNavigate: (section: AppSection) => void;
  onLevelChange: (level: CefrLevel) => void;
  onLaunchAccent: (accent: AccentKey, topic?: TopicKey) => void;
  onOpenShare: () => void;
  onResetProgress: () => void;
  onResolveMistake: (id: string) => void;
  onTogglePlannedDone: (sessionId: string, dateKey: string) => void;
}

export function DashboardView({
  progress,
  onNavigate,
  onLevelChange,
  onLaunchAccent,
  onOpenShare,
  onResetProgress,
  onResolveMistake,
  onTogglePlannedDone,
}: DashboardViewProps) {
  const readingAccuracy =
    progress.readingTotal > 0
      ? Math.round((progress.readingCorrect / progress.readingTotal) * 100)
      : null;

  const listeningAccuracy =
    progress.listeningTotalQuestions > 0
      ? Math.round((progress.listeningCorrect / progress.listeningTotalQuestions) * 100)
      : null;

  const combinedValues = [readingAccuracy, listeningAccuracy].filter(
    (v): v is number => v !== null
  );
  const overallAccuracy =
    combinedValues.length > 0
      ? Math.round(combinedValues.reduce((a, b) => a + b, 0) / combinedValues.length)
      : 0;

  const ringRadius = 30;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc * (1 - overallAccuracy / 100);

  const diag = progress.diagnosticResult;
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);
  const todayWeekday = getMondayWeekdayIndex(today);
  const todayMinutes = progress.studyLog[todayKey] ?? 0;
  const streak = useMemo(() => computeStreak(progress.studyLog), [progress.studyLog]);

  const daysToExam = useMemo(() => {
    if (!progress.goalConfig.examDate) return null;
    const target = new Date(`${progress.goalConfig.examDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.ceil((target.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));
  }, [progress.goalConfig.examDate, today]);

  const todaysPlanned = useMemo(
    () => progress.weeklyPlan.filter((s) => s.dayIndex === todayWeekday),
    [progress.weeklyPlan, todayWeekday]
  );

  // Rotate daily suggestions deterministically from the calendar day so every day feels fresh
  const dayOfYear = useMemo(() => {
    const start = new Date(today.getFullYear(), 0, 0);
    return Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }, [today]);

  const dailyListeningProposal =
    LISTENING_PROPOSALS[dayOfYear % LISTENING_PROPOSALS.length] ?? LISTENING_PROPOSALS[0];
  const dailySpeakingPrompt =
    SPEAKING_PROMPTS[dayOfYear % SPEAKING_PROMPTS.length] ?? SPEAKING_PROMPTS[0];

  const greetingPrefix = progress.goalConfig.userName.trim()
    ? `Bonjour ${progress.goalConfig.userName.trim()}`
    : "Votre séance du jour";

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Split: Bold Deep Anchor + Crisp Diagnostic/Verdict Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 bg-[var(--bg-hero)] text-[var(--text-hero)] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-hero-muted)]">
                <span>{greetingPrefix}</span>
                <span aria-hidden="true">·</span>
                <span>Objectif {progress.goalConfig.targetExam}</span>
                {daysToExam !== null && daysToExam > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">J-{daysToExam}</span>
                  </>
                )}
              </div>

              {/* Level Segmented Control */}
              <div className="flex items-center gap-1 p-1 bg-[var(--bg-hero-chip)] border border-[var(--border-hero)] rounded-xl">
                {(["B1", "B2", "C1"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onLevelChange(lvl)}
                    className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      progress.activeLevel === lvl
                        ? "bg-[var(--accent)] text-white shadow-xs"
                        : "text-[var(--text-hero-muted)] hover:text-white"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start justify-between gap-5">
              <div className="space-y-3">
                <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-hero)] text-balance leading-tight">
                  Un entraînement quotidien clair pour décrocher votre niveau ingénieur.
                </h1>
                <p className="text-sm sm:text-base text-[var(--text-hero-muted)] leading-relaxed max-w-xl">
                  Écoutez de vrais dialogues multi-accents (US, UK, Indien, Australien), corrigez votre oral et progressez chaque jour avec des astuces en clair et la règle grammaticale associée.
                </p>
              </div>

              {/* Readiness SVG Ring */}
              <div
                className="hidden sm:flex flex-col items-center shrink-0 bg-[var(--bg-hero-chip)] border border-[var(--border-hero)] rounded-2xl px-4 py-3"
                aria-label="Indicateur de précision"
              >
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.28)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--accent-ring)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={combinedValues.length > 0 ? ringDashOffset : ringCirc * 0.72}
                    />
                  </svg>
                  <span className="absolute font-display text-base font-bold text-white tabular-nums">
                    {combinedValues.length > 0 ? `${overallAccuracy}%` : progress.activeLevel}
                  </span>
                </div>
                <span className="mt-1 text-[11px] font-medium text-[var(--text-hero-muted)]">
                  {combinedValues.length > 0 ? "Précision" : "Palier actif"}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[var(--border-hero)] flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("diagnostic")}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors whitespace-nowrap shrink-0 active:scale-[0.99]"
            >
              <Compass className="w-4 h-4" />
              <span>{diag ? "Mon bilan & choix du test" : "Évaluer mon niveau (5 min)"}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("planning")}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-100 bg-[var(--bg-hero-chip)] hover:opacity-90 border border-[var(--border-hero)] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarDays className="w-4 h-4 text-[var(--accent-ring)]" />
              <span>Mon planning</span>
            </button>
            <button
              type="button"
              onClick={onOpenShare}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4 text-[var(--accent-ring)]" />
              <span>QR Partage</span>
            </button>
          </div>
        </div>

        {/* Diagnostic Verdict or TOEIC vs Linguaskill Clarity Card */}
        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between">
          {diag ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Dernier bilan enregistré</span>
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Palier {diag.recommendedTrainingTier}
                </span>
              </div>

              <div>
                <p className="text-xs text-[var(--text-muted)]">Niveau détecté &amp; test recommandé</p>
                <p className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                  {diag.cefrLevel} · {diag.recommendedExam}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 py-3 border-y border-[var(--border-soft)] text-xs">
                <div>
                  <span className="text-[var(--text-muted)] block">Projection TOEIC</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {diag.toeicEstimate}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)] block">Projection Linguaskill</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {diag.linguaskillEstimate}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-4">
                {diag.whyRecommendedFr}
              </p>

              <button
                type="button"
                onClick={() => onNavigate("diagnostic")}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] hover:underline"
              >
                <span>Voir le bilan complet ou tester un ami</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                TOEIC ou Linguaskill : lequel vous correspond ?
              </h2>
              <div className="space-y-3.5 text-sm text-[var(--text-secondary)]">
                <div className="pb-3 border-b border-[var(--border-soft)]">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Pourquoi le Linguaskill semble si dur en essai
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Plus vous réussissez, plus il envoie des questions difficiles (niveau C1) jusqu&apos;à ce que vous bloquiez. On a donc l&apos;impression de rater la fin, même quand on décroche déjà un bon B2.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    Pourquoi le TOEIC reste très prenable
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Toujours les mêmes 200 QCM en 2h, sans piège adaptatif. En connaissant ses astuces récurrentes, on atteint 785/990 beaucoup plus sereinement qu&apos;on ne le croit.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("diagnostic")}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)] hover:underline"
              >
                <span>Faire le test rapide pour trancher</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Progress KPI Strip */}
      <section aria-label="Progression enregistrée">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-medium text-[var(--text-muted)]">Régularité</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--accent-text)] tabular-nums inline-flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-amber-500" />
              <span>{streak} j</span>
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums truncate">
              Aujourd&apos;hui : {todayMinutes} / {progress.goalConfig.dailyMinutes} min
            </p>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-medium text-[var(--text-muted)]">Écoutes</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {progress.listeningCompleted}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums truncate">
              {listeningAccuracy !== null
                ? `${listeningAccuracy}% juste (${progress.listeningCorrect}/${progress.listeningTotalQuestions})`
                : "Prêt à démarrer"}
            </p>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-medium text-[var(--text-muted)]">Précision Reading</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {readingAccuracy !== null ? `${readingAccuracy}%` : "—"}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums truncate">
              {progress.readingTotal > 0
                ? `${progress.readingCorrect}/${progress.readingTotal} réponses justes`
                : `45 pièges calibrés prêts`}
            </p>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-medium text-[var(--text-muted)]">Oral &amp; Carnet</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {progress.speakingCompleted}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums truncate">
              {progress.mistakes.length} point{progress.mistakes.length > 1 ? "s" : ""} à revoir
            </p>
          </div>
        </div>
      </section>

      {/* Daily Proposals & Today's Planned Tasks (Built for Daily Return Over Months) */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Propositions du jour · Routine {progress.goalConfig.dailyMinutes} min
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Un trio varié qui tourne chaque jour pour entretenir écoute, oral et grammaire sans lassitude.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("planning")}
            className="min-h-[38px] self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-90 border border-[var(--accent-border)] rounded-xl transition-colors whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Gérer mon planning</span>
          </button>
        </div>

        {todaysPlanned.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-[var(--border-soft)]">
            <span className="text-xs font-medium text-[var(--text-muted)]">Prévu aujourd&apos;hui :</span>
            {todaysPlanned.map((slot) => {
              const done = slot.completedDates.includes(todayKey);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onTogglePlannedDone(slot.id, todayKey)}
                  className={`min-h-[36px] inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors ${
                    done
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 line-through"
                      : "bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${done ? "opacity-100" : "opacity-35"}`} />
                  <span>
                    {slot.title} ({slot.durationMin} min)
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Proposal 1: Listening */}
          <button
            type="button"
            onClick={() => onLaunchAccent(dailyListeningProposal.accent, dailyListeningProposal.topic)}
            className="text-left bg-[var(--bg-surface-alt)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-xl p-4 transition-colors flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--accent-text)]">
                Proposition Écoute · ~8 min
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {dailyListeningProposal.title}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {dailyListeningProposal.subtitleFr}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
              <span>Lancer ce dialogue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Proposal 2: Reading */}
          <button
            type="button"
            onClick={() => onNavigate("reading")}
            className="text-left bg-[var(--bg-surface-alt)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-xl p-4 transition-colors flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                Proposition Reading · ~5 min
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                5 pièges rapides ({progress.activeLevel}) + double règle
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                15 cartes prêtes par palier avec explication « En clair » et « Règle grammaticale ».
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
              <span>Ouvrir la série Reading</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Proposal 3: Speaking */}
          <button
            type="button"
            onClick={() => onNavigate("speaking")}
            className="text-left bg-[var(--bg-surface-alt)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-xl p-4 transition-colors flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                Proposition Oral · {dailySpeakingPrompt.targetDurationSec}s
              </p>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {dailySpeakingPrompt.title}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {dailySpeakingPrompt.category} · Correction mot à mot + modèle audio.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
              <span>M&apos;entraîner sur ce sujet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* 3 Core Modules */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Ateliers d&apos;entraînement (palier {progress.activeLevel})
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Explications en clair + règle grammaticale complète
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onNavigate("listening")}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-2xl p-5 sm:p-6 shadow-xs transition-all flex flex-col justify-between group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-300 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                01. Écoute Multi-Accents
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                10 contextes pro et 6 profils d&apos;accents (US, UK, Indien, Australien), vitesse réglable et QCM à pièges.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
              <span>Ouvrir le studio audio</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("speaking")}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-2xl p-5 sm:p-6 shadow-xs transition-all flex flex-col justify-between group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 flex items-center justify-center">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                02. Oral &amp; Correction
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                16 sujets classés + générateur IA infini : voyez vos fautes corrigées et écoutez le modèle C1 à répéter.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
              <span>Commencer à parler</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("reading")}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-2xl p-5 sm:p-6 shadow-xs transition-all flex flex-col justify-between group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.99]"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
                03. Reading &amp; Astuces
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                45 phrases pièges prêtes par niveau, textes techniques Part 7 et double explication instantanée.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)]">
              <span>Démarrer la série</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Accents Reference + Mistake Notebook */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Repères rapides par accent
            </h2>
            <span className="text-xs text-[var(--text-muted)]">1 clic pour écouter</span>
          </div>

          <div className="divide-y divide-[var(--border-soft)]">
            {ACCENT_OPTIONS.slice(0, 4).map((acc) => (
              <div
                key={acc.key}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                    <span>{acc.label}</span>
                    <span className="text-[var(--text-muted)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-normal text-[var(--text-muted)] tabular-nums">
                      {progress.accentsPracticed[acc.key] ?? 0} session
                      {(progress.accentsPracticed[acc.key] ?? 0) > 1 ? "s" : ""}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {acc.watchpointFr}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchAccent(acc.key)}
                  className="min-h-[40px] self-start sm:self-center px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-90 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Pratiquer
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Carnet de révision
              </h2>
              {(progress.mistakes.length > 0 || diag !== null) && (
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Nouveau candidat</span>
                </button>
              )}
            </div>

            {progress.mistakes.length === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-[var(--border-subtle)] rounded-xl px-4">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Aucune erreur en attente
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Dès que vous bloquez sur un piège, l&apos;astuce s&apos;ajoute ici pour vos révisions des prochains jours.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-soft)] max-h-80 overflow-y-auto pr-1">
                {progress.mistakes.slice(0, 10).map((m) => (
                  <div key={m.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="font-medium text-[var(--text-primary)]">{m.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {m.source === "reading"
                            ? "Reading"
                            : m.source === "listening"
                            ? "Écoute"
                            : "Oral"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResolveMistake(m.id)}
                        className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                      >
                        Maîtrisé ✓
                      </button>
                    </div>
                    <p className="text-xs font-medium text-[var(--text-primary)] line-clamp-1">
                      {m.promptExcerpt}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {m.noteFr}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
