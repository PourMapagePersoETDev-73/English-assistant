import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Headphones,
  BookOpen,
  Mic,
} from "lucide-react";
import { STARTER_DIAGNOSTIC_QUESTIONS } from "../data/starterContent";
import type {
  AppSection,
  CefrLevel,
  DiagnosticListeningData,
  DiagnosticQuestion,
  DiagnosticResult,
} from "../types";

interface DiagnosticViewProps {
  existingResult: DiagnosticResult | null;
  onCompleteDiagnostic: (result: DiagnosticResult) => void;
  onNavigate: (section: AppSection) => void;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export function DiagnosticView({
  existingResult,
  onCompleteDiagnostic,
  onNavigate,
}: DiagnosticViewProps) {
  const [stage, setStage] = useState<"intro" | "reading" | "listening" | "result">(
    existingResult ? "result" : "intro"
  );

  const [practiceFrequency, setPracticeFrequency] = useState<string>("rusty");
  const [targetRequirement, setTargetRequirement] = useState<string>("785_b2");
  const [examPainPoint, setExamPainPoint] = useState<string>("linguaskill_hard_toeic_scary");

  const [questions, setQuestions] = useState<DiagnosticQuestion[]>(STARTER_DIAGNOSTIC_QUESTIONS);
  const [loadingFreshSet, setLoadingFreshSet] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [readingAnswers, setReadingAnswers] = useState<Record<number, number>>({});

  const [listeningData, setListeningData] = useState<DiagnosticListeningData | null>(null);
  const [listeningAudioUrl, setListeningAudioUrl] = useState<string | null>(null);
  const [loadingListening, setLoadingListening] = useState(false);
  const [listeningError, setListeningError] = useState<string | null>(null);
  const [listeningAnswers, setListeningAnswers] = useState<Record<number, number>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosticResult | null>(existingResult);

  useEffect(() => {
    setResult(existingResult);
    if (existingResult && stage === "intro") {
      setStage("result");
    }
  }, [existingResult, stage]);

  useEffect(() => {
    return () => {
      if (listeningAudioUrl) {
        URL.revokeObjectURL(listeningAudioUrl);
      }
    };
  }, [listeningAudioUrl]);

  const preloadListening = useCallback(async () => {
    setLoadingListening(true);
    setListeningError(null);
    try {
      const resp = await fetch("/api/diagnostic/listening", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur audio.");
      const url = base64ToBlobUrl(data.audioBase64, "audio/wav");
      setListeningAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setListeningData(data as DiagnosticListeningData);
    } catch (err) {
      setListeningError(
        err instanceof Error ? err.message : "Impossible de charger l'audio diagnostique."
      );
    } finally {
      setLoadingListening(false);
    }
  }, []);

  const handleStartTest = async (generateFreshSet: boolean) => {
    setAnalyzeError(null);
    setReadingAnswers({});
    setListeningAnswers({});
    setQIndex(0);

    if (generateFreshSet) {
      setLoadingFreshSet(true);
      try {
        const resp = await fetch("/api/diagnostic/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const data = await resp.json();
        if (resp.ok && Array.isArray(data.questions) && data.questions.length > 0) {
          setQuestions(data.questions as DiagnosticQuestion[]);
        }
      } catch {
        setQuestions(STARTER_DIAGNOSTIC_QUESTIONS);
      } finally {
        setLoadingFreshSet(false);
      }
    } else {
      setQuestions(STARTER_DIAGNOSTIC_QUESTIONS);
    }

    setStage("reading");
    void preloadListening();
  };

  const handleSubmitDiagnostic = async () => {
    setAnalyzing(true);
    setAnalyzeError(null);

    let b1Score = 0;
    let b1Total = 0;
    let b2Score = 0;
    let b2Total = 0;
    let c1Score = 0;
    let c1Total = 0;
    const missedTopics: string[] = [];

    questions.forEach((q, idx) => {
      const correct = readingAnswers[idx] === q.correctIndex;
      if (q.cefr === "B1") {
        b1Total += 1;
        if (correct) b1Score += 1;
      } else if (q.cefr === "C1") {
        c1Total += 1;
        if (correct) c1Score += 1;
      } else {
        b2Total += 1;
        if (correct) b2Score += 1;
      }
      if (!correct) {
        missedTopics.push(`${q.cefr} ${q.skillTag}`);
      }
    });

    let listeningScore = 0;
    const listeningTotal = listeningData?.questions.length ?? 0;
    if (listeningData) {
      listeningData.questions.forEach((lq, idx) => {
        if (listeningAnswers[idx] === lq.correctIndex) {
          listeningScore += 1;
        } else {
          missedTopics.push(`Écoute (${lq.cefr})`);
        }
      });
    }

    try {
      const payload = JSON.stringify({
        b1Score,
        b1Total,
        b2Score,
        b2Total,
        c1Score,
        c1Total,
        listeningScore,
        listeningTotal,
        examPainPoint,
        targetRequirement,
        practiceFrequency,
        missedTopics,
      });

      const runAnalyze = async () => {
        const resp = await fetch("/api/diagnostic/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        });
        let data: Partial<DiagnosticResult> & { error?: string } = {};
        try {
          data = (await resp.json()) as Partial<DiagnosticResult> & { error?: string };
        } catch {
          // non-JSON response fallback
        }
        return { resp, data };
      };

      let { resp, data } = await runAnalyze();
      if (!resp.ok && (resp.status === 503 || resp.status === 502)) {
        await new Promise((resolve) => setTimeout(resolve, 1400));
        ({ resp, data } = await runAnalyze());
      }

      if (!resp.ok) {
        if (resp.status === 404) {
          throw new Error(
            "Service serveur introuvable (404). L'application doit être exécutée avec son serveur Node.js (ex. via le lien Publish d'AI Studio, et non en hébergement statique GitHub Pages)."
          );
        }
        const msg =
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : "Le service d'analyse est momentanément très sollicité. Cliquez à nouveau pour relancer sans perdre vos réponses.";
        throw new Error(msg);
      }

      const tier: CefrLevel =
        data.recommendedTrainingTier === "B1" ||
        data.recommendedTrainingTier === "C1" ||
        data.recommendedTrainingTier === "B2"
          ? data.recommendedTrainingTier
          : "B2";

      const fullResult: DiagnosticResult = {
        cefrLevel: data.cefrLevel ?? "B2",
        recommendedTrainingTier: tier,
        toeicEstimate: data.toeicEstimate ?? "720 – 810 / 990",
        linguaskillEstimate: data.linguaskillEstimate ?? "160 – 169 (B2)",
        recommendedExam: data.recommendedExam ?? "TOEIC Listening & Reading",
        verdictHeadlineFr: data.verdictHeadlineFr ?? "",
        whyRecommendedFr: data.whyRecommendedFr ?? "",
        toeicFitFr: data.toeicFitFr ?? "",
        linguaskillFitFr: data.linguaskillFitFr ?? "",
        actionPlanFr: Array.isArray(data.actionPlanFr) ? data.actionPlanFr : [],
        completedAt: Date.now(),
        breakdown: {
          b1Score,
          b1Total,
          b2Score,
          b2Total,
          c1Score,
          c1Total,
          listeningScore,
          listeningTotal,
        },
      };

      setResult(fullResult);
      onCompleteDiagnostic(fullResult);
      setStage("result");
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Erreur d'analyse.");
    } finally {
      setAnalyzing(false);
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  };

  const currentQuestion = questions[qIndex];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Positionnement CECRL (B1 / B2 / C1) &amp; Orientation TOEIC vs Linguaskill
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Évaluation du niveau &amp; choix du test
          </h1>
        </div>

        {stage === "result" && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setStage("intro");
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouveau test (ou pour un ami)</span>
          </button>
        )}
      </section>

      {/* STAGE 1: INTRO & EXAM PROFILE */}
      {stage === "intro" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-8 space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                1. Votre profil de candidat (3 repères rapides)
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                En 5 minutes (8 phrases graduées B1→C1 + 1 courte écoute US/Indien), nous mesurons votre palier réel et comparons la stratégie la plus sûre entre le TOEIC et le Linguaskill.
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Pratique actuelle de l&apos;anglais
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: "rusty", label: "Plus pratiqué au quotidien" },
                    { id: "occasional", label: "Lecture / séries parfois" },
                    { id: "regular", label: "Usage régulier en cours/stage" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPracticeFrequency(opt.id)}
                      className={`px-3 py-2.5 text-left text-xs font-medium rounded-xl border transition-colors ${
                        practiceFrequency === opt.id
                          ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                          : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Exigence de votre école d&apos;ingénieur
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: "785_b2", label: "Validation B2 classique (785 TOEIC / 160 Linguaskill)" },
                    { id: "850_plus", label: "Objectif élevé (850+ TOEIC / 170+ Linguaskill)" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTargetRequirement(opt.id)}
                      className={`px-3 py-2.5 text-left text-xs font-medium rounded-xl border transition-colors ${
                        targetRequirement === opt.id
                          ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                          : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Votre ressenti face aux deux examens
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      id: "linguaskill_hard_toeic_scary",
                      label: "J'ai trouvé le Linguaskill dur en essai, et le TOEIC me fait un peu peur",
                    },
                    {
                      id: "b1_or_b2_unsure",
                      label: "Je ne sais pas encore si j'ai un niveau B1 ou B2 solide",
                    },
                    {
                      id: "hate_2h_marathon",
                      label: "Je redoute surtout l'endurance des 2 heures du TOEIC",
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setExamPainPoint(opt.id)}
                      className={`px-3.5 py-2.5 text-left text-xs font-medium rounded-xl border transition-colors ${
                        examPainPoint === opt.id
                          ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                          : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-soft)] flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loadingFreshSet}
                onClick={() => void handleStartTest(false)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors"
              >
                <span>Démarrer l&apos;évaluation rapide</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={loadingFreshSet}
                onClick={() => void handleStartTest(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] rounded-xl transition-colors"
              >
                {loadingFreshSet ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Création d&apos;un jeu inédit...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Générer des questions inédites (pour un ami)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Pourquoi le Linguaskill paraît souvent « dur » en essai
            </h2>
            <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
              <p>
                Le Linguaskill est un test <strong>adaptatif</strong> : dès que vous réussissez des questions B2, l&apos;algorithme monte immédiatement vers du C1/C1+ pour mesurer votre plafond. On finit donc toujours le test sur des questions où l&apos;on hésite — même quand on obtient déjà un très bon score B2 !
              </p>
              <p>
                À l&apos;inverse, le <strong>TOEIC</strong> a une réputation impressionnante (200 questions en 2 heures), mais il est <strong>100 % prévisible</strong> : pas d&apos;algorithme qui durcit les questions, des schémas de pièges récurrents, et un seuil à 785/990 atteignable par entraînement structuré.
              </p>
              <p className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-soft)]">
                Ce diagnostic va mesurer votre palier exact (B1, B1+, B2 ou C1) pour trancher objectivement.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 2: GRADED READING & GRAMMAR ITEMS */}
      {stage === "reading" && currentQuestion && (
        <section className="max-w-3xl mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>
              Étape 1 / 2 · Grammaire &amp; Lexique ·{" "}
              <strong className="text-[var(--text-primary)] tabular-nums">
                Question {qIndex + 1}/{questions.length}
              </strong>
            </span>
            <span>{currentQuestion.skillTag}</span>
          </div>

          <div className="h-1.5 w-full bg-[var(--bg-muted)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all"
              style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          <p className="text-lg sm:text-xl font-medium text-[var(--text-primary)] leading-relaxed">
            {currentQuestion.sentence}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const selected = readingAnswers[qIndex] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReadingAnswers((prev) => ({ ...prev, [qIndex]: idx }))}
                  className={`px-4 py-3 text-left text-sm font-medium rounded-xl border transition-colors ${
                    selected
                      ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                      : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--text-muted)]"
                  }`}
                >
                  <span className="font-mono text-xs opacity-60 mr-2.5">{idx + 1}.</span>
                  {opt}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[var(--border-soft)] flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={qIndex === 0}
              onClick={() => setQIndex((prev) => Math.max(0, prev - 1))}
              className="px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
            >
              Précédent
            </button>

            {qIndex + 1 < questions.length ? (
              <button
                type="button"
                disabled={typeof readingAnswers[qIndex] !== "number"}
                onClick={() => setQIndex((prev) => prev + 1)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-xl transition-colors"
              >
                <span>Question suivante</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={typeof readingAnswers[qIndex] !== "number"}
                onClick={() => setStage("listening")}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] disabled:opacity-40 rounded-xl transition-colors"
              >
                <span>Passer à l&apos;écoute courte</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* STAGE 3: SHORT CALIBRATED LISTENING */}
      {stage === "listening" && (
        <section className="max-w-3xl mx-auto bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Étape 2 / 2 · Compréhension orale calibrée (Duo US + Indien)
            </p>
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              Écoutez le court échange puis répondez aux 2 questions
            </h2>
          </div>

          {loadingListening ? (
            <div className="py-10 text-center space-y-3 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-text)] mx-auto" />
              <p className="text-sm text-[var(--text-secondary)]">
                Préparation de l&apos;extrait audio multi-accents...
              </p>
            </div>
          ) : listeningError ? (
            <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl space-y-3 text-sm text-red-800 dark:text-red-200">
              <p>{listeningError}</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => void preloadListening()}
                  className="px-3 py-1.5 text-xs font-medium bg-[var(--bg-surface)] border border-red-200 dark:border-red-800 rounded-lg"
                >
                  Réessayer l&apos;audio
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitDiagnostic()}
                  className="px-3 py-1.5 text-xs font-medium bg-[var(--cta-dark)] text-white rounded-lg"
                >
                  Calculer le bilan sans l&apos;audio
                </button>
              </div>
            </div>
          ) : listeningData ? (
            <>
              <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
                    aria-label={isPlaying ? "Pause" : "Lire l'extrait"}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      Extrait audio ({listeningData.accentLabel})
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Vous pouvez réécouter l&apos;extrait si nécessaire.
                    </p>
                  </div>
                </div>
                {listeningAudioUrl && (
                  <audio
                    ref={audioRef}
                    src={listeningAudioUrl}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                  />
                )}
              </div>

              <div className="space-y-6 divide-y divide-[var(--border-soft)]">
                {listeningData.questions.map((q, qIdx) => (
                  <div key={qIdx} className="pt-5 first:pt-0 space-y-3">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const selected = listeningAnswers[qIdx] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setListeningAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`px-3.5 py-2.5 text-left text-sm rounded-xl border transition-colors ${
                              selected
                                ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                                : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                            }`}
                          >
                            <span className="font-mono text-xs opacity-60 mr-2">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {analyzeError && (
                <div className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-200 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl p-3.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{analyzeError}</p>
                </div>
              )}

              <div className="pt-4 border-t border-[var(--border-soft)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-muted)]">
                  Le diagnostic va calibrer l&apos;application et votre planning sur votre niveau réel.
                </span>
                <button
                  type="button"
                  disabled={
                    analyzing ||
                    !listeningData.questions.every(
                      (_, idx) => typeof listeningAnswers[idx] === "number"
                    )
                  }
                  onClick={() => void handleSubmitDiagnostic()}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-xl transition-colors"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Calcul du niveau et recommandation...</span>
                    </>
                  ) : analyzeError ? (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>Réessayer l&apos;analyse</span>
                    </>
                  ) : (
                    <>
                      <span>Voir mon niveau &amp; test recommandé</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          ) : null}
        </section>
      )}

      {/* STAGE 4: RESULT & RECOMMENDATION */}
      {stage === "result" && result && (
        <div className="space-y-8">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Évaluation terminée · Parcours réglé automatiquement sur le palier{" "}
                    {result.recommendedTrainingTier}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] text-balance">
                  {result.verdictHeadlineFr}
                </h2>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {result.whyRecommendedFr}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--border-soft)] grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Palier B1</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {result.breakdown.b1Score}/{result.breakdown.b1Total}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Palier B2</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {result.breakdown.b2Score}/{result.breakdown.b2Total}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Palier C1</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {result.breakdown.c1Score}/{result.breakdown.c1Total}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Écoute accents</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--text-primary)] tabular-nums">
                    {result.breakdown.listeningScore}/{result.breakdown.listeningTotal}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Niveau CECRL estimé</p>
                  <p className="mt-1 font-display text-4xl font-bold text-[var(--accent-text)] tabular-nums">
                    {result.cefrLevel}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-soft)] space-y-3 text-sm">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">Test le plus adapté</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {result.recommendedExam}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">Projection TOEIC</span>
                    <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                      {result.toeicEstimate}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">Projection Linguaskill</span>
                    <span className="font-mono font-medium text-[var(--text-primary)] tabular-nums">
                      {result.linguaskillEstimate}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-soft)] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("listening")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Écoute ({result.recommendedTrainingTier})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("reading")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] rounded-xl transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Reading ({result.recommendedTrainingTier})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("speaking")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] rounded-xl transition-colors"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Oral</span>
                </button>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-2">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Option TOEIC pour ce profil
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {result.toeicFitFr}
              </p>
            </div>

            <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-2">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Option Linguaskill pour ce profil
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {result.linguaskillFitFr}
              </p>
            </div>

            <div className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Plan d&apos;action recommandé
              </h3>
              <ol className="space-y-2 text-sm text-[var(--text-secondary)] list-decimal pl-4">
                {result.actionPlanFr.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
