import { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  HelpCircle,
  Send,
  AlertTriangle,
} from "lucide-react";
import { STARTER_GRAMMAR_BY_LEVEL } from "../data/starterContent";
import type {
  CefrLevel,
  MistakeEntry,
  ReadingGrammarItem,
  ReadingPassageExercise,
} from "../types";

interface ReadingClinicProps {
  activeLevel: CefrLevel;
  onRecordReading: (isCorrect: boolean, mistake?: MistakeEntry) => void;
}

const FOCUS_OPTIONS = [
  { key: "mixed", label: "Mix complet" },
  { key: "tenses", label: "Temps & Conditionnels" },
  { key: "syntax", label: "Syntaxe & Inversions" },
  { key: "false_friends", label: "Faux-amis FR/EN" },
  { key: "connectors", label: "Connecteurs & Prépositions" },
];

export function ReadingClinic({ activeLevel, onRecordReading }: ReadingClinicProps) {
  const [subMode, setSubMode] = useState<"grammar" | "passage">("grammar");
  const [level, setLevel] = useState<CefrLevel>(activeLevel);
  const [focus, setFocus] = useState("mixed");

  const [items, setItems] = useState<ReadingGrammarItem[]>(
    STARTER_GRAMMAR_BY_LEVEL[activeLevel]
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [loadingGrammar, setLoadingGrammar] = useState(false);

  useEffect(() => {
    setLevel(activeLevel);
    setItems(STARTER_GRAMMAR_BY_LEVEL[activeLevel]);
    setCurrentIdx(0);
    setSelectedOpt(null);
  }, [activeLevel]);

  const [passage, setPassage] = useState<ReadingPassageExercise | null>(null);
  const [passageAnswers, setPassageAnswers] = useState<Record<number, number>>({});
  const [passageSubmitted, setPassageSubmitted] = useState(false);
  const [loadingPassage, setLoadingPassage] = useState(false);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorQuestion, setTutorQuestion] = useState("");
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const activeItem = items[currentIdx];

  const handleSelectGrammarOption = (optIdx: number) => {
    if (!activeItem || selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === activeItem.correctIndex;
    onRecordReading(
      isCorrect,
      isCorrect
        ? undefined
        : {
            id: `err-rdg-${Date.now()}`,
            source: "reading",
            category: activeItem.category,
            promptExcerpt: activeItem.sentence.replace(
              "______",
              `[${activeItem.options[activeItem.correctIndex]}]`
            ),
            noteFr: activeItem.explanationFr,
            grammarRuleFr: activeItem.grammarRuleFr,
            timestamp: Date.now(),
          }
    );
  };

  useEffect(() => {
    if (subMode !== "grammar") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (["1", "2", "3", "4"].includes(e.key) && selectedOpt === null && activeItem) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < activeItem.options.length) {
          handleSelectGrammarOption(idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleGenerateGrammar = async (targetFocus = focus, targetLevel = level) => {
    setLoadingGrammar(true);
    setError(null);
    setTutorOpen(false);
    setTutorAnswer(null);
    try {
      const resp = await fetch("/api/reading/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "grammar_clinic", focus: targetFocus, level: targetLevel }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur de génération.");
      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(data.items);
        setCurrentIdx(0);
        setSelectedOpt(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer de nouvelles questions.");
    } finally {
      setLoadingGrammar(false);
    }
  };

  const handleGeneratePassage = async (targetLevel = level) => {
    setLoadingPassage(true);
    setError(null);
    setPassageAnswers({});
    setPassageSubmitted(false);
    try {
      const resp = await fetch("/api/reading/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "passage", level: targetLevel }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur de génération.");
      setPassage(data as ReadingPassageExercise);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de générer le document.");
    } finally {
      setLoadingPassage(false);
    }
  };

  const handleSubmitPassage = () => {
    if (!passage) return;
    setPassageSubmitted(true);
    passage.questions.forEach((q, idx) => {
      const isCorrect = passageAnswers[idx] === q.correctIndex;
      onRecordReading(
        isCorrect,
        isCorrect
          ? undefined
          : {
              id: `err-pas-${Date.now()}-${idx}`,
              source: "reading",
              category: `Part 7 · ${q.category}`,
              promptExcerpt: q.question,
              noteFr: q.explanationFr,
              grammarRuleFr: q.grammarRuleFr,
              timestamp: Date.now(),
            }
      );
    });
  };

  const handleAskTutor = async () => {
    if (!tutorQuestion.trim() || !activeItem) return;
    setTutorLoading(true);
    try {
      const context = `Phrase : ${activeItem.sentence}\nOptions : ${activeItem.options.join(" / ")}\nBonne réponse : ${activeItem.options[activeItem.correctIndex]}\nExplication initiale : ${activeItem.explanationFr}`;
      const resp = await fetch("/api/tutor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: tutorQuestion.trim(), context }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur");
      setTutorAnswer(data.answer);
    } catch (err) {
      setTutorAnswer(err instanceof Error ? err.message : "Erreur lors de la réponse.");
    } finally {
      setTutorLoading(false);
    }
  };

  const goNextGrammar = () => {
    setSelectedOpt(null);
    setTutorOpen(false);
    setTutorAnswer(null);
    setTutorQuestion("");
    setCurrentIdx((prev) => (prev + 1 < items.length ? prev + 1 : 0));
  };

  return (
    <div className="space-y-8">
      {/* Header & Mode Switch */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              TOEIC Part 5 &amp; 7 / Linguaskill Reading · Série {level} ({items.length} questions)
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Clinique Reading &amp; pièges grammaticaux
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl">
              {(["B1", "B2", "C1"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setLevel(lvl);
                    setItems(STARTER_GRAMMAR_BY_LEVEL[lvl]);
                    setCurrentIdx(0);
                    setSelectedOpt(null);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    level === lvl
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl">
              <button
                type="button"
                onClick={() => setSubMode("grammar")}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  subMode === "grammar"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Phrases à pièges (Part 5)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubMode("passage");
                  if (!passage && !loadingPassage) {
                    void handleGeneratePassage(level);
                  }
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  subMode === "passage"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Document pro &amp; inférences (Part 7)
              </button>
            </div>
          </div>
        </div>

        {subMode === "grammar" && (
          <div className="pt-4 border-t border-[var(--border-soft)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {FOCUS_OPTIONS.map((f) => {
                const active = focus === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFocus(f.key)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[var(--cta-dark)] border-[var(--cta-dark)] text-[var(--cta-dark-text)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={loadingGrammar}
              onClick={() => void handleGenerateGrammar(focus)}
              className="min-h-[44px] w-full lg:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 active:scale-[0.99]"
            >
              {loadingGrammar ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Génération de 5 questions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Nouvelle série IA (5 questions)</span>
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-800 dark:text-red-200"
        >
          {error}
        </div>
      )}

      {/* SUBMODE 1: PART 5 / GRAMMAR CLINIC */}
      {subMode === "grammar" && activeItem && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-8 space-y-6">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>
                Question{" "}
                <strong className="text-[var(--text-primary)] tabular-nums">
                  {currentIdx + 1}/{items.length}
                </strong>{" "}
                · {activeItem.category}
              </span>
              <span className="hidden sm:inline">Touches 1 à 4</span>
            </div>

            <p className="text-base sm:text-xl font-medium text-[var(--text-primary)] leading-relaxed">
              {activeItem.sentence.split("______").map((part, idx, arr) => (
                <span key={idx}>
                  {part}
                  {idx < arr.length - 1 && (
                    <span className="inline-block min-w-[96px] mx-1 px-3 py-0.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-center font-semibold text-[var(--accent-text)]">
                      {selectedOpt !== null ? activeItem.options[activeItem.correctIndex] : "______"}
                    </span>
                  )}
                </span>
              ))}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeItem.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === activeItem.correctIndex;
                const answered = selectedOpt !== null;

                let cls =
                  "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-surface-alt)]";
                let badgeCls = "bg-[var(--bg-muted)] text-[var(--text-secondary)]";
                if (answered && isCorrect) {
                  cls =
                    "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-950 dark:text-emerald-100";
                  badgeCls = "bg-emerald-600 text-white";
                } else if (answered && isSelected && !isCorrect) {
                  cls =
                    "bg-red-50 dark:bg-red-950/50 border-red-400 text-red-950 dark:text-red-100";
                  badgeCls = "bg-red-600 text-white";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectGrammarOption(idx)}
                    className={`min-h-[50px] px-4 py-3 text-left text-sm font-medium rounded-xl border transition-all flex items-center justify-between gap-3 active:scale-[0.99] ${cls}`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-lg font-mono text-xs font-semibold inline-flex items-center justify-center shrink-0 ${badgeCls}`}
                      >
                        {idx + 1}
                      </span>
                      <span>{opt}</span>
                    </span>
                    {answered && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {answered && isSelected && !isCorrect && (
                      <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="pt-4 border-t border-[var(--border-soft)] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setTutorOpen((prev) => !prev)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Pas encore clair ? Poser une question</span>
                </button>

                <button
                  type="button"
                  onClick={goNextGrammar}
                  className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors active:scale-[0.99]"
                >
                  {currentIdx + 1 < items.length ? "Question suivante" : "Recommencer la série"}
                </button>
              </div>
            )}

            {tutorOpen && (
              <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={tutorQuestion}
                    onChange={(e) => setTutorQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleAskTutor();
                    }}
                    placeholder="Ex: Pourquoi on ne dit pas 'Even though' ici ?"
                    className="flex-1 min-h-[44px] text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    disabled={tutorLoading || !tutorQuestion.trim()}
                    onClick={() => void handleAskTutor()}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-xl"
                  >
                    {tutorLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Demander</span>
                  </button>
                </div>
                {tutorAnswer && (
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {tutorAnswer}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Zone: Dual Tip + Grammar Rule Panel */}
          <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              L&apos;astuce &amp; la règle
            </h2>

            {selectedOpt === null ? (
              <div className="py-5 space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>
                  Choisissez une réponse (ou appuyez sur{" "}
                  <span className="font-mono text-xs px-1.5 py-0.5 bg-[var(--bg-muted)] rounded">
                    1
                  </span>
                  –
                  <span className="font-mono text-xs px-1.5 py-0.5 bg-[var(--bg-muted)] rounded">
                    4
                  </span>
                  ) pour afficher l&apos;astuce en clair et la règle grammaticale associée.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    selectedOpt === activeItem.correctIndex
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                      : "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200"
                  }`}
                >
                  {selectedOpt === activeItem.correctIndex ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Bien vu ! Bon réflexe</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      <span>
                        Réponse attendue : {activeItem.options[activeItem.correctIndex]}
                      </span>
                    </>
                  )}
                </div>

                <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
                  <div className="flex items-start gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                    <span>{activeItem.trapWarningFr}</span>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-text)]">
                      En clair
                    </p>
                    <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                      {activeItem.explanationFr}
                    </p>
                  </div>

                  {activeItem.grammarRuleFr && (
                    <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                        Règle grammaticale
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {activeItem.grammarRuleFr}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Question stepper bar */}
            <div className="pt-4 border-t border-[var(--border-soft)] flex items-center gap-1">
              {items.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setSelectedOpt(null);
                    setTutorOpen(false);
                    setTutorAnswer(null);
                  }}
                  aria-label={`Aller à la question ${idx + 1}`}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    idx === currentIdx
                      ? "bg-[var(--accent)]"
                      : "bg-[var(--bg-muted)] hover:opacity-80"
                  }`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SUBMODE 2: PART 7 / DOCUMENT COMPREHENSION */}
      {subMode === "passage" && (
        <section className="space-y-6">
          {loadingPassage ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-12 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-text)] mx-auto" />
              <p className="text-sm text-[var(--text-secondary)]">
                Rédaction d&apos;un document technique avec questions à inférence...
              </p>
            </div>
          ) : passage ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Document Panel */}
              <article className="lg:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="space-y-1 pb-4 border-b border-[var(--border-soft)]">
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    {passage.documentType}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                    {passage.documentTitle}
                  </h2>
                  <p className="text-xs font-mono text-[var(--text-muted)]">
                    {passage.documentMeta}
                  </p>
                </div>
                <div className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {passage.documentBody}
                </div>
              </article>

              {/* Questions Panel */}
              <div className="lg:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Questions d&apos;inférence (3)
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleGeneratePassage()}
                    className="text-xs font-medium text-[var(--accent-text)] hover:underline"
                  >
                    Nouveau document
                  </button>
                </div>

                <div className="space-y-6 divide-y divide-[var(--border-soft)]">
                  {passage.questions.map((q, qIdx) => {
                    const chosen = passageAnswers[qIdx];
                    return (
                      <div key={qIdx} className="pt-6 first:pt-0 space-y-3">
                        <div className="space-y-1">
                          <p className="text-xs text-[var(--text-muted)]">
                            Question {qIdx + 1} · {q.category}
                          </p>
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {q.question}
                          </p>
                        </div>

                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let cls =
                              "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]";
                            if (!passageSubmitted && isSelected) {
                              cls =
                                "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]";
                            } else if (passageSubmitted && isCorrect) {
                              cls =
                                "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200";
                            } else if (passageSubmitted && isSelected && !isCorrect) {
                              cls =
                                "bg-red-50 dark:bg-red-950/50 border-red-400 text-red-900 dark:text-red-200";
                            }

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={passageSubmitted}
                                onClick={() =>
                                  setPassageAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                }
                                className={`w-full text-left px-3.5 py-2.5 text-sm rounded-xl border transition-colors flex items-center justify-between gap-2 ${cls}`}
                              >
                                <span>
                                  <span className="font-mono text-xs mr-2 opacity-75">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  {opt}
                                </span>
                                {passageSubmitted && isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                                {passageSubmitted && isSelected && !isCorrect && (
                                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {passageSubmitted && (
                          <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-2 text-xs">
                            <p className="font-medium text-amber-600 dark:text-amber-300">
                              {q.trapWarningFr}
                            </p>
                            <p className="text-[var(--text-primary)] leading-relaxed">
                              <span className="font-semibold text-[var(--accent-text)]">
                                En clair :{" "}
                              </span>
                              {q.explanationFr}
                            </p>
                            {q.grammarRuleFr && (
                              <p className="pt-2 border-t border-[var(--border-subtle)] text-[var(--text-secondary)] leading-relaxed">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  Règle grammaticale :{" "}
                                </span>
                                {q.grammarRuleFr}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-[var(--border-soft)]">
                  {!passageSubmitted ? (
                    <button
                      type="button"
                      disabled={
                        !passage.questions.every(
                          (_, idx) => typeof passageAnswers[idx] === "number"
                        )
                      }
                      onClick={handleSubmitPassage}
                      className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-xl transition-colors"
                    >
                      Valider mes réponses
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleGeneratePassage()}
                      className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors"
                    >
                      Charger un autre document
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
