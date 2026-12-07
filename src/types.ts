export type AppSection =
  | "dashboard"
  | "planning"
  | "diagnostic"
  | "listening"
  | "speaking"
  | "reading";

export type CefrLevel = "B1" | "B2" | "C1";

export type ThemeId = "light" | "dark" | "warm" | "indigo";

export type AccentKey = "us" | "uk" | "in" | "au" | "mixed_in_us" | "mixed_uk_au";

export type TopicKey =
  | "software"
  | "industry"
  | "energy"
  | "client"
  | "office"
  | "ai_data"
  | "mobility"
  | "cyber"
  | "product"
  | "procurement";

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Lundi ... 6 = Dimanche

export type PlannerModule = "listening" | "speaking" | "reading" | "diagnostic" | "rest";

export interface PlannedSession {
  id: string;
  dayIndex: WeekdayIndex;
  module: PlannerModule;
  title: string;
  durationMin: number;
  accent?: AccentKey;
  topic?: TopicKey;
  completedDates: string[]; // YYYY-MM-DD dates when completed
}

export interface StudyGoalConfig {
  userName: string;
  targetExam: "TOEIC" | "Linguaskill";
  examDate: string; // YYYY-MM-DD
  dailyMinutes: number;
}

export interface ListeningTurn {
  speaker: string;
  text: string;
}

export interface ListeningQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  trapType: string;
  explanationFr: string;
  grammarRuleFr?: string;
}

export interface ListeningExercise {
  id: string;
  accentKey: AccentKey;
  accentLabel: string;
  topicKey: TopicKey;
  difficulty: CefrLevel;
  title: string;
  contextFr: string;
  speakers: Array<{ name: string; role: string }>;
  turns: ListeningTurn[];
  questions: ListeningQuestion[];
  accentNotesFr: string[];
  audioBase64: string;
}

export type SpeakingCategory =
  | "Projets & Réunions"
  | "Incidents & Technique"
  | "Entretiens & Carrière"
  | "Débats TOEIC / Linguaskill";

export interface SpeakingPrompt {
  id: string;
  category: SpeakingCategory;
  title: string;
  contextLabel: string;
  question: string;
  hintFr: string;
  targetDurationSec: number;
}

export interface SpeakingCorrectionItem {
  original: string;
  corrected: string;
  category: string;
  explanationFr: string;
  grammarRuleFr?: string;
}

export interface SpeakingEvaluation {
  transcript: string;
  estimatedLevel: string;
  frenchSummary: string;
  improvedC1Version: string;
  corrections: SpeakingCorrectionItem[];
  fluencyTipsFr: string[];
  followUpQuestion: string;
}

export interface ReadingGrammarItem {
  sentence: string;
  options: string[];
  correctIndex: number;
  category: string;
  trapWarningFr: string;
  explanationFr: string;
  grammarRuleFr?: string;
}

export interface ReadingPassageQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  category: string;
  trapWarningFr: string;
  explanationFr: string;
  grammarRuleFr?: string;
}

export interface ReadingPassageExercise {
  mode: "passage";
  documentType: string;
  documentTitle: string;
  documentMeta: string;
  documentBody: string;
  questions: ReadingPassageQuestion[];
}

export interface DiagnosticQuestion {
  cefr: CefrLevel;
  skillTag: string;
  sentence: string;
  options: string[];
  correctIndex: number;
  explanationFr: string;
  grammarRuleFr?: string;
}

export interface DiagnosticListeningData {
  accentLabel: string;
  turns: ListeningTurn[];
  questions: Array<{
    cefr: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanationFr: string;
  }>;
  audioBase64: string;
}

export interface DiagnosticResult {
  cefrLevel: string;
  recommendedTrainingTier: CefrLevel;
  toeicEstimate: string;
  linguaskillEstimate: string;
  recommendedExam: string;
  verdictHeadlineFr: string;
  whyRecommendedFr: string;
  toeicFitFr: string;
  linguaskillFitFr: string;
  actionPlanFr: string[];
  completedAt: number;
  breakdown: {
    b1Score: number;
    b1Total: number;
    b2Score: number;
    b2Total: number;
    c1Score: number;
    c1Total: number;
    listeningScore: number;
    listeningTotal: number;
  };
}

export interface MistakeEntry {
  id: string;
  source: "reading" | "listening" | "speaking";
  category: string;
  promptExcerpt: string;
  noteFr: string;
  grammarRuleFr?: string;
  timestamp: number;
}

export interface ProgressState {
  activeLevel: CefrLevel;
  diagnosticResult: DiagnosticResult | null;
  listeningCompleted: number;
  listeningCorrect: number;
  listeningTotalQuestions: number;
  readingCorrect: number;
  readingTotal: number;
  speakingCompleted: number;
  accentsPracticed: Record<string, number>;
  mistakes: MistakeEntry[];
  studyLog: Record<string, number>; // YYYY-MM-DD -> minutes practiced
  goalConfig: StudyGoalConfig;
  weeklyPlan: PlannedSession[];
}

export interface AppVersionInfo {
  version: string;
  releaseDate: string;
  codename: string;
  highlights: string[];
  packsCount: {
    grammarItems: number;
    speakingPrompts: number;
    listeningTopics: number;
    accents: number;
  };
}
