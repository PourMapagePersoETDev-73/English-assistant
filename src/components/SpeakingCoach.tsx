import { useEffect, useMemo, useRef, useState } from "react";
import {
  Mic,
  Square,
  Send,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { SPEAKING_CATEGORIES, SPEAKING_PROMPTS } from "../data/starterContent";
import type {
  CefrLevel,
  MistakeEntry,
  SpeakingCategory,
  SpeakingEvaluation,
  SpeakingPrompt,
} from "../types";

interface SpeakingCoachProps {
  activeLevel: CefrLevel;
  onRecordSpeaking: (newMistakes: MistakeEntry[]) => void;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export function SpeakingCoach({ activeLevel, onRecordSpeaking }: SpeakingCoachProps) {
  const [prompts, setPrompts] = useState<SpeakingPrompt[]>(SPEAKING_PROMPTS);
  const [activeCategory, setActiveCategory] = useState<"Toutes" | SpeakingCategory>("Toutes");
  const [selectedPrompt, setSelectedPrompt] = useState<SpeakingPrompt>(SPEAKING_PROMPTS[0]);
  const [customFollowUp, setCustomFollowUp] = useState<string | null>(null);
  const [generatingPrompt, setGeneratingPrompt] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micLevels, setMicLevels] = useState<number[]>(new Array(16).fill(12));
  const [recordedAudio, setRecordedAudio] = useState<{
    base64: string;
    mimeType: string;
    url: string;
  } | null>(null);

  const [typedDraft, setTypedDraft] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  const [modelAccent, setModelAccent] = useState<"us" | "uk" | "in" | "au">("us");
  const [playingModel, setPlayingModel] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const modelAudioRef = useRef<HTMLAudioElement | null>(null);

  const filteredPrompts = useMemo(() => {
    if (activeCategory === "Toutes") return prompts;
    return prompts.filter((p) => p.category === activeCategory);
  }, [prompts, activeCategory]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
      if (recordedAudio?.url) {
        URL.revokeObjectURL(recordedAudio.url);
      }
    };
  }, [recordedAudio]);

  const stopRecordingResources = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setMicLevels(new Array(16).fill(12));
  };

  const resetAttempt = () => {
    setRecordedAudio((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setTypedDraft("");
    setEvaluation(null);
    setElapsedSec(0);
    setError(null);
  };

  const handleGeneratePrompt = async () => {
    setGeneratingPrompt(true);
    setError(null);
    try {
      const targetCategory =
        activeCategory === "Toutes" ? SPEAKING_CATEGORIES[0] : activeCategory;
      const resp = await fetch("/api/speaking/prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level: activeLevel, category: targetCategory }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Impossible de créer un nouveau sujet.");

      const newPrompt = data as SpeakingPrompt;
      setPrompts((prev) => [newPrompt, ...prev]);
      setSelectedPrompt(newPrompt);
      setCustomFollowUp(null);
      resetAttempt();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de génération du sujet.");
    } finally {
      setGeneratingPrompt(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    setEvaluation(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        "Votre navigateur ne permet pas l'enregistrement micro ici. Vous pouvez saisir votre réponse par écrit ci-dessous."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const url = URL.createObjectURL(blob);

        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === "string" ? reader.result : "";
          const base64 = result.includes(",") ? result.split(",")[1] : "";
          setRecordedAudio((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return { base64, mimeType: finalMime, url };
          });
        };
        reader.readAsDataURL(blob);
        stopRecordingResources();
      };

      const AudioContextClass = window.AudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevels = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const raw = dataArray[i] ?? 0;
          bars.push(Math.max(12, Math.min(100, Math.round((raw / 255) * 100))));
        }
        setMicLevels(bars);
        rafRef.current = requestAnimationFrame(updateLevels);
      };
      rafRef.current = requestAnimationFrame(updateLevels);

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch {
      setError(
        "Accès au microphone refusé ou indisponible. Vérifiez les permissions du navigateur ou rédigez votre réponse ci-dessous."
      );
      stopRecordingResources();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleEvaluate = async () => {
    const activeQuestion = customFollowUp ?? selectedPrompt.question;
    if (!recordedAudio?.base64 && !typedDraft.trim()) {
      setError("Enregistrez votre voix ou tapez quelques phrases avant de demander la correction.");
      return;
    }

    setEvaluating(true);
    setError(null);
    try {
      const resp = await fetch("/api/speaking/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptTitle: selectedPrompt.title,
          promptQuestion: activeQuestion,
          level: activeLevel,
          audioBase64: recordedAudio?.base64 || "",
          mimeType: recordedAudio?.mimeType || "audio/webm",
          typedResponse: typedDraft.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || "Erreur lors de l'analyse orale.");
      }

      const evalData = data as SpeakingEvaluation;
      setEvaluation(evalData);

      const mistakes: MistakeEntry[] = (evalData.corrections ?? []).slice(0, 3).map((c, idx) => ({
        id: `err-spk-${Date.now()}-${idx}`,
        source: "speaking",
        category: c.category,
        promptExcerpt: `"${c.original}" → "${c.corrected}"`,
        noteFr: c.explanationFr,
        grammarRuleFr: c.grammarRuleFr,
        timestamp: Date.now(),
      }));
      onRecordSpeaking(mistakes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'évaluation.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleListenModel = async () => {
    if (!evaluation?.improvedC1Version) return;
    setPlayingModel(true);
    try {
      const resp = await fetch("/api/tts/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: evaluation.improvedC1Version,
          accent: modelAccent,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur audio");

      const url = base64ToBlobUrl(data.audioBase64, "audio/wav");
      if (modelAudioRef.current) modelAudioRef.current.pause();
      const audio = new Audio(url);
      modelAudioRef.current = audio;
      audio.onended = () => {
        setPlayingModel(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingModel(false);
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch {
      setPlayingModel(false);
    }
  };

  const activeQuestion = customFollowUp ?? selectedPrompt.question;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header & Scenario Picker */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              Palier {activeLevel} · {prompts.length} sujets disponibles + générateur IA
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Expression orale &amp; correction immédiate
            </h1>
          </div>

          <button
            type="button"
            disabled={generatingPrompt}
            onClick={() => void handleGeneratePrompt()}
            className="min-h-[42px] self-start inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {generatingPrompt ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Création du sujet...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Générer un nouveau sujet (IA)</span>
              </>
            )}
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0 pt-2 border-t border-[var(--border-soft)]">
          {(["Toutes", ...SPEAKING_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[var(--cta-dark)] border-[var(--cta-dark)] text-[var(--cta-dark-text)]"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Prompt Cards */}
        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0">
          {filteredPrompts.map((p) => {
            const active = selectedPrompt.id === p.id && !customFollowUp;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPrompt(p);
                  setCustomFollowUp(null);
                  resetAttempt();
                }}
                className={`min-w-[220px] sm:min-w-0 min-h-[76px] text-left p-3.5 rounded-xl border transition-colors ${
                  active
                    ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-primary)]"
                    : "bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                }`}
              >
                <p className="text-[11px] text-[var(--text-muted)]">{p.contextLabel}</p>
                <p className="mt-1 text-sm font-medium text-[var(--text-primary)] leading-snug">
                  {p.title}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Prompt + Recorder */}
        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-6 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {customFollowUp ? "Question de relance" : selectedPrompt.contextLabel} · Objectif{" "}
              {selectedPrompt.targetDurationSec}s
            </p>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {customFollowUp ? "Approfondissement" : selectedPrompt.title}
            </h2>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4">
              {activeQuestion}
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Conseil : {selectedPrompt.hintFr}
            </p>
          </div>

          {/* Microphone Controls */}
          <div className="border-t border-[var(--border-soft)] pt-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Enregistrement audio
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                {Math.floor(elapsedSec / 60)}:{(elapsedSec % 60).toString().padStart(2, "0")} / 0:
                {selectedPrompt.targetDurationSec}
              </span>
            </div>

            {/* Live Audio Level Bars */}
            <div
              className="h-14 bg-[var(--bg-studio)] rounded-xl px-4 flex items-center justify-center gap-1.5 border border-[var(--border-hero)]"
              aria-hidden="true"
            >
              {micLevels.map((lvl, idx) => (
                <span
                  key={idx}
                  className={`w-1.5 rounded-full transition-colors ${
                    isRecording ? "bg-[var(--accent-ring)]" : "bg-slate-700"
                  }`}
                  style={{ height: `${Math.max(18, lvl * 0.75)}%` }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors whitespace-nowrap active:scale-[0.99]"
                >
                  <Mic className="w-4 h-4" />
                  <span>{recordedAudio ? "Réenregistrer" : "Parler au micro"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Square className="w-4 h-4" />
                  <span>Terminer</span>
                </button>
              )}

              {(recordedAudio || typedDraft || evaluation) && (
                <button
                  type="button"
                  onClick={resetAttempt}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Effacer</span>
                </button>
              )}
            </div>

            {recordedAudio && (
              <div className="pt-1">
                <audio controls src={recordedAudio.url} className="w-full h-9" />
              </div>
            )}
          </div>

          {/* Optional Text Fallback / Notes */}
          <div className="border-t border-[var(--border-soft)] pt-4 space-y-2">
            <label htmlFor="speaking-draft" className="block text-xs font-medium text-[var(--text-secondary)]">
              Ou saisissez votre réponse en anglais (si vous ne pouvez pas parler maintenant)
            </label>
            <textarea
              id="speaking-draft"
              rows={3}
              value={typedDraft}
              onChange={(e) => setTypedDraft(e.target.value)}
              placeholder="Ex: Actually, we are working on the API module since three weeks, but..."
              className="w-full text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none rounded-xl p-3"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs text-red-700 dark:text-red-200 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl p-3"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={evaluating || isRecording || (!recordedAudio?.base64 && !typedDraft.trim())}
            onClick={() => void handleEvaluate()}
            className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] disabled:opacity-40 rounded-xl transition-colors"
          >
            {evaluating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyse &amp; correction en cours...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Analyser et corriger ma réponse</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Structured Feedback & C1 Audio Shadowing */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-6">
          {evaluation ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[var(--border-soft)]">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Diagnostic oral</p>
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Niveau estimé : {evaluation.estimatedLevel}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Analyse terminée</span>
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Ce que vous avez dit (verbatim)
                </p>
                <p className="text-sm text-[var(--text-primary)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-3.5 leading-relaxed">
                  &ldquo;{evaluation.transcript}&rdquo;
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Synthèse du coach
                </p>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {evaluation.frenchSummary}
                </p>
              </div>

              {/* Line-by-line Corrections */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Points à corriger ({evaluation.corrections.length})
                </p>
                {evaluation.corrections.length === 0 ? (
                  <p className="text-sm text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3.5">
                    Aucune faute majeure détectée sur cette prise de parole. Concentrez-vous sur la formulation C1 ci-dessous pour gagner en fluidité.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-soft)] border border-[var(--border-subtle)] rounded-xl">
                    {evaluation.corrections.map((c, idx) => (
                      <div key={idx} className="p-4 space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                          <span className="font-medium text-[var(--text-primary)]">{c.category}</span>
                        </div>
                        <p className="text-sm">
                          <span className="line-through text-red-600 dark:text-red-400 mr-2">
                            {c.original}
                          </span>
                          <span className="font-medium text-emerald-700 dark:text-emerald-300">
                            {c.corrected}
                          </span>
                        </p>
                        <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                          <span className="font-semibold text-[var(--accent-text)]">En clair : </span>
                          {c.explanationFr}
                        </p>
                        {c.grammarRuleFr && (
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-soft)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              Règle grammaticale :{" "}
                            </span>
                            {c.grammarRuleFr}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Natural C1 Version + Shadowing Audio */}
              <div className="bg-[var(--accent-soft)] border border-[var(--accent-border)] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-[var(--accent-text)]">
                    Version naturelle B2+ / C1 à écouter et répéter
                  </p>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Accent du modèle audio"
                      value={modelAccent}
                      onChange={(e) => setModelAccent(e.target.value as "us" | "uk" | "in" | "au")}
                      className="text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-[var(--text-primary)]"
                    >
                      <option value="us">Accent US</option>
                      <option value="uk">Accent UK</option>
                      <option value="in">Accent Indien</option>
                      <option value="au">Accent Australien</option>
                    </select>
                    <button
                      type="button"
                      disabled={playingModel}
                      onClick={() => void handleListenModel()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {playingModel ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>Écouter le modèle</span>
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {evaluation.improvedC1Version}
                </p>
              </div>

              {evaluation.fluencyTipsFr.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Conseils de fluidité
                  </p>
                  <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc pl-4">
                    {evaluation.fluencyTipsFr.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Follow-up prompt action */}
              <div className="pt-4 border-t border-[var(--border-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    Relance de l&apos;interlocuteur
                  </p>
                  <p className="text-xs text-[var(--text-primary)]">
                    {evaluation.followUpQuestion}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomFollowUp(evaluation.followUpQuestion);
                    resetAttempt();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-90 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Répondre à la relance</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-2.5 max-w-md mx-auto">
              <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                Votre retour détaillé apparaîtra ici
              </p>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Parlez 30 à 60 secondes sur le scénario choisi. La transcription conserve volontairement vos erreurs (temps, prépositions, faux-amis) pour vous montrer exactement quoi corriger, en clair et avec la règle grammaticale.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
