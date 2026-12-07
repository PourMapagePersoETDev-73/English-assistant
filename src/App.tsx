import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TopBar } from "./components/TopBar";
import { DashboardView } from "./components/DashboardView";
import { PlanningView, computeStreak, toDateKey } from "./components/PlanningView";
import { DiagnosticView } from "./components/DiagnosticView";
import { ListeningLab } from "./components/ListeningLab";
import { SpeakingCoach } from "./components/SpeakingCoach";
import { ReadingClinic } from "./components/ReadingClinic";
import { ShareQrModal } from "./components/ShareQrModal";
import { VersionUpdateModal } from "./components/VersionUpdateModal";
import { buildDefaultWeeklyPlan } from "./data/starterContent";
import type {
  AccentKey,
  AppSection,
  AppVersionInfo,
  CefrLevel,
  DiagnosticResult,
  MistakeEntry,
  PlannedSession,
  ProgressState,
  StudyGoalConfig,
  ThemeId,
  TopicKey,
} from "./types";

const STORAGE_KEY = "cadence_toeic_progress_v1";
const THEME_STORAGE_KEY = "cadence_theme_v1";

function defaultExamDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 45);
  return toDateKey(d);
}

const DEFAULT_GOAL: StudyGoalConfig = {
  userName: "",
  targetExam: "TOEIC",
  examDate: defaultExamDateString(),
  dailyMinutes: 20,
};

const DEFAULT_PROGRESS: ProgressState = {
  activeLevel: "B2",
  diagnosticResult: null,
  listeningCompleted: 0,
  listeningCorrect: 0,
  listeningTotalQuestions: 0,
  readingCorrect: 0,
  readingTotal: 0,
  speakingCompleted: 0,
  accentsPracticed: {},
  mistakes: [],
  studyLog: {},
  goalConfig: DEFAULT_GOAL,
  weeklyPlan: buildDefaultWeeklyPlan("B2", "TOEIC", 20),
};

const FALLBACK_VERSION: AppVersionInfo = {
  version: "2.2.0",
  releaseDate: "2026-12-06",
  codename: "Planning & Multi-Thèmes",
  highlights: [
    "Planning hebdomadaire avec compte à rebours d'examen et minuteur Focus intégré.",
    "4 thèmes visuels sélectionnables (Clair Studio, Nuit Focus, Campus Sauge, Atelier Indigo).",
    "45 pièges Reading calibrés, 16 sujets d'oral + générateur IA, 10 contextes d'écoute.",
    "Double explication systématique (« En clair » sans jargon + « Règle grammaticale »).",
  ],
  packsCount: {
    grammarItems: 45,
    speakingPrompts: 16,
    listeningTopics: 10,
    accents: 6,
  },
};

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const activeLevel: CefrLevel =
      parsed.activeLevel === "B1" || parsed.activeLevel === "C1" || parsed.activeLevel === "B2"
        ? parsed.activeLevel
        : "B2";
    const goalConfig: StudyGoalConfig = {
      ...DEFAULT_GOAL,
      ...(parsed.goalConfig ?? {}),
    };
    const weeklyPlan =
      Array.isArray(parsed.weeklyPlan) && parsed.weeklyPlan.length > 0
        ? parsed.weeklyPlan
        : buildDefaultWeeklyPlan(activeLevel, goalConfig.targetExam, goalConfig.dailyMinutes);

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      activeLevel,
      diagnosticResult: parsed.diagnosticResult ?? null,
      accentsPracticed: parsed.accentsPracticed ?? {},
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      studyLog: parsed.studyLog ?? {},
      goalConfig,
      weeklyPlan,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function loadTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "warm" || raw === "indigo") {
      return raw;
    }
  } catch {
    // ignore
  }
  return "light";
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>("dashboard");
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  const [theme, setTheme] = useState<ThemeId>(loadTheme);
  const [targetAccent, setTargetAccent] = useState<AccentKey>("mixed_in_us");
  const [targetTopic, setTargetTopic] = useState<TopicKey>("software");
  const [listeningTrigger, setListeningTrigger] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);

  // Version & MàJ state
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo>(FALLBACK_VERSION);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatusMsg, setUpdateStatusMsg] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [progress]);

  const fetchVersionInfo = useCallback(async (openModalAfter = false) => {
    setCheckingUpdate(true);
    try {
      const resp = await fetch("/api/app/version");
      if (resp.ok) {
        const data = (await resp.json()) as AppVersionInfo;
        setVersionInfo(data);
        setUpdateStatusMsg(`Vous utilisez la dernière version (v${data.version})`);
      } else {
        setUpdateStatusMsg(`Version locale v${FALLBACK_VERSION.version} active`);
      }
      setLastCheckedAt(Date.now());
      if (openModalAfter) {
        setVersionModalOpen(true);
      }
    } catch {
      setUpdateStatusMsg("Impossible de joindre le serveur pour vérifier la MàJ.");
      if (openModalAfter) {
        setVersionModalOpen(true);
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  useEffect(() => {
    void fetchVersionInfo(false);
  }, [fetchVersionInfo]);

  const handleLogStudyMinutes = useCallback((minutes: number, dateKey?: string) => {
    if (minutes <= 0) return;
    const key = dateKey ?? toDateKey(new Date());
    setProgress((prev) => ({
      ...prev,
      studyLog: {
        ...prev.studyLog,
        [key]: (prev.studyLog[key] ?? 0) + minutes,
      },
    }));
  }, []);

  const handleLevelChange = useCallback((level: CefrLevel) => {
    setProgress((prev) => ({
      ...prev,
      activeLevel: level,
    }));
  }, []);

  const handleCompleteDiagnostic = useCallback((result: DiagnosticResult) => {
    const todayKey = toDateKey(new Date());
    const recommendedExam: "TOEIC" | "Linguaskill" = result.recommendedExam
      .toLowerCase()
      .includes("linguaskill")
      ? "Linguaskill"
      : "TOEIC";
    setProgress((prev) => ({
      ...prev,
      activeLevel: result.recommendedTrainingTier,
      diagnosticResult: result,
      goalConfig: {
        ...prev.goalConfig,
        targetExam: recommendedExam,
      },
      studyLog: {
        ...prev.studyLog,
        [todayKey]: (prev.studyLog[todayKey] ?? 0) + 5,
      },
    }));
  }, []);

  const handleLaunchAccent = useCallback((accent: AccentKey, topic?: TopicKey) => {
    setTargetAccent(accent);
    if (topic) setTargetTopic(topic);
    setActiveSection("listening");
    setListeningTrigger((prev) => prev + 1);
  }, []);

  const handleRecordListening = useCallback(
    (
      accent: AccentKey,
      correctCount: number,
      totalCount: number,
      newMistakes: MistakeEntry[]
    ) => {
      const todayKey = toDateKey(new Date());
      setProgress((prev) => ({
        ...prev,
        listeningCompleted: prev.listeningCompleted + 1,
        listeningCorrect: prev.listeningCorrect + correctCount,
        listeningTotalQuestions: prev.listeningTotalQuestions + totalCount,
        accentsPracticed: {
          ...prev.accentsPracticed,
          [accent]: (prev.accentsPracticed[accent] ?? 0) + 1,
        },
        mistakes: [...newMistakes, ...prev.mistakes].slice(0, 50),
        studyLog: {
          ...prev.studyLog,
          [todayKey]: (prev.studyLog[todayKey] ?? 0) + 8,
        },
      }));
    },
    []
  );

  const handleRecordSpeaking = useCallback((newMistakes: MistakeEntry[]) => {
    const todayKey = toDateKey(new Date());
    setProgress((prev) => ({
      ...prev,
      speakingCompleted: prev.speakingCompleted + 1,
      mistakes: [...newMistakes, ...prev.mistakes].slice(0, 50),
      studyLog: {
        ...prev.studyLog,
        [todayKey]: (prev.studyLog[todayKey] ?? 0) + 5,
      },
    }));
  }, []);

  const handleRecordReading = useCallback((isCorrect: boolean, mistake?: MistakeEntry) => {
    const todayKey = toDateKey(new Date());
    setProgress((prev) => ({
      ...prev,
      readingCorrect: prev.readingCorrect + (isCorrect ? 1 : 0),
      readingTotal: prev.readingTotal + 1,
      mistakes: mistake ? [mistake, ...prev.mistakes].slice(0, 50) : prev.mistakes,
      studyLog: {
        ...prev.studyLog,
        [todayKey]: (prev.studyLog[todayKey] ?? 0) + 2,
      },
    }));
  }, []);

  const handleResolveMistake = useCallback((mistakeId: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }));
  }, []);

  const handleUpdateGoal = useCallback((nextGoal: StudyGoalConfig) => {
    setProgress((prev) => ({
      ...prev,
      goalConfig: nextGoal,
    }));
  }, []);

  const handleUpdateWeeklyPlan = useCallback((nextPlan: PlannedSession[]) => {
    setProgress((prev) => ({
      ...prev,
      weeklyPlan: nextPlan,
    }));
  }, []);

  const handleTogglePlannedDone = useCallback((sessionId: string, dateKey: string) => {
    setProgress((prev) => {
      let addedMinutes = 0;
      const nextPlan = prev.weeklyPlan.map((session) => {
        if (session.id !== sessionId) return session;
        const alreadyDone = session.completedDates.includes(dateKey);
        if (!alreadyDone) {
          addedMinutes = session.durationMin;
        }
        return {
          ...session,
          completedDates: alreadyDone
            ? session.completedDates.filter((d) => d !== dateKey)
            : [...session.completedDates, dateKey],
        };
      });

      const nextLog = { ...prev.studyLog };
      if (addedMinutes > 0 && (nextLog[dateKey] ?? 0) < addedMinutes) {
        nextLog[dateKey] = (nextLog[dateKey] ?? 0) + addedMinutes;
      }

      return {
        ...prev,
        weeklyPlan: nextPlan,
        studyLog: nextLog,
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const todayKey = toDateKey(new Date());
  const todayMinutes = progress.studyLog[todayKey] ?? 0;
  const streakDays = useMemo(() => computeStreak(progress.studyLog), [progress.studyLog]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onOpenShare={() => setShareOpen(true)}
        theme={theme}
        onSelectTheme={setTheme}
        version={versionInfo.version}
        checkingUpdate={checkingUpdate}
        onOpenVersionModal={() => setVersionModalOpen(true)}
        onCheckUpdate={() => void fetchVersionInfo(true)}
        userName={progress.goalConfig.userName}
        streakDays={streakDays}
        todayMinutes={todayMinutes}
        dailyGoalMinutes={progress.goalConfig.dailyMinutes}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSection === "dashboard" && (
              <DashboardView
                progress={progress}
                onNavigate={setActiveSection}
                onLevelChange={handleLevelChange}
                onLaunchAccent={handleLaunchAccent}
                onOpenShare={() => setShareOpen(true)}
                onResetProgress={handleResetProgress}
                onResolveMistake={handleResolveMistake}
                onTogglePlannedDone={handleTogglePlannedDone}
              />
            )}

            {activeSection === "planning" && (
              <PlanningView
                progress={progress}
                onUpdateGoal={handleUpdateGoal}
                onUpdateWeeklyPlan={handleUpdateWeeklyPlan}
                onTogglePlannedDone={handleTogglePlannedDone}
                onLogStudyMinutes={handleLogStudyMinutes}
                onNavigate={setActiveSection}
                onLaunchAccent={handleLaunchAccent}
              />
            )}

            {activeSection === "diagnostic" && (
              <DiagnosticView
                existingResult={progress.diagnosticResult}
                onCompleteDiagnostic={handleCompleteDiagnostic}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === "listening" && (
              <ListeningLab
                activeLevel={progress.activeLevel}
                initialAccent={targetAccent}
                initialTopic={targetTopic}
                autoTriggerSignal={listeningTrigger}
                onRecordListening={handleRecordListening}
              />
            )}

            {activeSection === "speaking" && (
              <SpeakingCoach
                activeLevel={progress.activeLevel}
                onRecordSpeaking={handleRecordSpeaking}
              />
            )}

            {activeSection === "reading" && (
              <ReadingClinic
                activeLevel={progress.activeLevel}
                onRecordReading={handleRecordReading}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="hidden md:block border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-5 mt-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <span>
            Cadence v{versionInfo.version} · Entraînement TOEIC &amp; Linguaskill pour ingénieurs
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setVersionModalOpen(true)}
              className="hover:text-[var(--text-primary)] underline-offset-4 hover:underline"
            >
              Notes de version &amp; MàJ
            </button>
            <span>Progression sauvegardée localement</span>
          </div>
        </div>
      </footer>

      <ShareQrModal open={shareOpen} onClose={() => setShareOpen(false)} />
      <VersionUpdateModal
        open={versionModalOpen}
        onClose={() => setVersionModalOpen(false)}
        versionInfo={versionInfo}
        checking={checkingUpdate}
        updateStatusMsg={updateStatusMsg}
        lastCheckedAt={lastCheckedAt}
        onCheckUpdate={() => void fetchVersionInfo(false)}
        onSoftRefresh={() => window.location.reload()}
      />
    </div>
  );
}
