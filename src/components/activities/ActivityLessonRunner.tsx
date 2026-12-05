import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  FileText,
  Flame,
  HelpCircle,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  RotateCw,
  Sparkles,
  Trophy,
  X,
  XCircle
} from 'lucide-react';
import {
  ActivityExercise,
  ActivityLesson,
  DiscursiveEvaluationResult,
  DiscursiveExercise,
  FlashcardExercise,
  MatchExercise,
  MultipleChoiceExercise
} from '../../types';
import { evaluateDiscursiveResponse } from '../../services/activityTrailService';

interface QueueItem {
  queueKey: string;
  baseId: string;
  exercise: ActivityExercise;
  isReviewReinforcement?: boolean;
}

interface ActivityLessonRunnerProps {
  trailTitle: string;
  lesson: ActivityLesson;
  alreadyCompleted: boolean;
  isFinalLesson?: boolean;
  onExit: () => void;
  onExerciseMistake?: (exercise: ActivityExercise) => void;
  onExerciseMastered?: (exerciseId: string) => void;
  onCompleteLesson: (result: {
    lesson: ActivityLesson;
    scorePct: number;
    xpEarned: number;
    elapsedSeconds: number;
  }) => void;
  onCompleteAndTakeExam?: (result: {
    lesson: ActivityLesson;
    scorePct: number;
    xpEarned: number;
    elapsedSeconds: number;
  }) => void;
}

const EXERCISE_LABELS: Record<ActivityExercise['type'], { label: string; hint: string }> = {
  flashcard: { label: 'Flashcard de Memorização', hint: 'Tente lembrar antes de virar o cartão' },
  multiple_choice: { label: 'Múltipla Escolha Rápida', hint: 'Escolha 1 entre as 4 alternativas' },
  match: { label: 'Associação / Pares', hint: 'Toque em um termo à esquerda e seu par à direita' },
  discursive: { label: 'Questão Discursiva Curta', hint: 'Escreva com suas palavras para avaliação' }
};

function shuffleArrayDeterministic<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 1000003;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Evita ordem idêntica à original quando houver 2+ itens
  if (arr.length > 1 && arr.every((v, idx) => v === items[idx])) {
    const first = arr.shift()!;
    arr.push(first);
  }
  return arr;
}

export const ActivityLessonRunner: React.FC<ActivityLessonRunnerProps> = ({
  trailTitle,
  lesson,
  alreadyCompleted,
  isFinalLesson = false,
  onExit,
  onExerciseMistake,
  onExerciseMastered,
  onCompleteLesson,
  onCompleteAndTakeExam
}) => {
  const startedAtRef = useRef<number>(Date.now());

  const [queue, setQueue] = useState<QueueItem[]>(() =>
    lesson.exercises.map((ex, idx) => ({
      queueKey: `${ex.id}_init_${idx}`,
      baseId: ex.id,
      exercise: ex,
      isReviewReinforcement: false
    }))
  );
  const [cursor, setCursor] = useState(0);
  const [completedBaseIds, setCompletedBaseIds] = useState<string[]>([]);
  const [pendingRetryIds, setPendingRetryIds] = useState<string[]>([]);
  const [exerciseScores, setExerciseScores] = useState<Record<string, number>>({});
  const [requeueNotice, setRequeueNotice] = useState<string | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  // Estado Flashcard
  const [isFlipped, setIsFlipped] = useState(false);

  // Estado Múltipla Escolha
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // Estado Match (Pares)
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{ leftId: string; rightId: string } | null>(null);
  const [matchMistakesCount, setMatchMistakesCount] = useState(0);

  // Estado Discursiva Curta
  const [discursiveText, setDiscursiveText] = useState('');
  const [isEvaluatingDiscursive, setIsEvaluatingDiscursive] = useState(false);
  const [discursiveEval, setDiscursiveEval] = useState<DiscursiveEvaluationResult | null>(null);

  const currentItem = queue[cursor];
  const currentExercise = currentItem?.exercise;
  const totalUnique = Math.max(1, lesson.exercises.length);
  const progressPct = isFinished
    ? 100
    : Math.min(100, Math.round((completedBaseIds.length / totalUnique) * 100));

  // Reseta estado por exercício quando cursor muda
  useEffect(() => {
    setIsFlipped(false);
    setSelectedOption(null);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedPairIds([]);
    setMismatchPair(null);
    setMatchMistakesCount(0);
    setDiscursiveText('');
    setIsEvaluatingDiscursive(false);
    setDiscursiveEval(null);
  }, [cursor, currentItem?.queueKey]);

  const shuffledRightPairs = useMemo(() => {
    if (!currentExercise || currentExercise.type !== 'match') return [];
    return shuffleArrayDeterministic(currentExercise.pairs, currentItem.queueKey);
  }, [currentExercise, currentItem?.queueKey]);

  const summaryStats = useMemo(() => {
    const scores = Object.values(exerciseScores);
    const avgPct =
      scores.length > 0
        ? Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length)
        : 100;
    const baseXp = alreadyCompleted ? Math.max(15, Math.round(lesson.xpReward * 0.4)) : lesson.xpReward;
    const bonusXp = avgPct >= 90 && !alreadyCompleted ? 10 : 0;
    const xpEarned = baseXp + bonusXp;
    const elapsedSeconds = Math.max(
      20,
      Math.min(3600, Math.round((Date.now() - startedAtRef.current) / 1000))
    );
    return { avgPct, xpEarned, elapsedSeconds };
  }, [exerciseScores, alreadyCompleted, lesson.xpReward, isFinished]);

  const advanceToNext = (baseId: string, scorePct: number, markMastered = true) => {
    setRequeueNotice(null);
    const nextScores = {
      ...exerciseScores,
      [baseId]: Math.max(exerciseScores[baseId] ?? 0, scorePct)
    };
    setExerciseScores(nextScores);

    if (markMastered) {
      if (!completedBaseIds.includes(baseId)) {
        setCompletedBaseIds([...completedBaseIds, baseId]);
      }
      setPendingRetryIds((prev) => prev.filter((id) => id !== baseId));
      onExerciseMastered?.(baseId);
    }

    if (cursor + 1 < queue.length) {
      setCursor((prev) => prev + 1);
    } else {
      setIsFinished(true);
    }
  };

  const scheduleExerciseRetry = (
    ex: ActivityExercise,
    partialScorePct: number,
    noticeText: string
  ) => {
    const reinforcementItem: QueueItem = {
      queueKey: `${ex.id}_retry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      baseId: ex.id,
      exercise: ex,
      isReviewReinforcement: true
    };
    setQueue((prev) => [...prev, reinforcementItem]);
    setPendingRetryIds((prev) => (prev.includes(ex.id) ? prev : [...prev, ex.id]));
    setExerciseScores((prev) => ({
      ...prev,
      [ex.id]: prev[ex.id] ?? partialScorePct
    }));
    onExerciseMistake?.(ex);
    setRequeueNotice(noticeText);
    setCursor((prev) => prev + 1);
  };

  // Handler Flashcard: "Ainda estou aprendendo" reenvia para o final da lição
  const handleFlashcardLearning = (ex: FlashcardExercise) => {
    scheduleExerciseRetry(
      ex,
      60,
      'Cartão guardado para o final desta lição! Agora sabendo a resposta, revise e confirme para concluir.'
    );
  };

  const handleFlashcardMastered = (ex: FlashcardExercise) => {
    advanceToNext(ex.id, exerciseScores[ex.id] ?? 100, true);
  };

  // Handler Múltipla Escolha
  const handleSelectMcOption = (ex: MultipleChoiceExercise, idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    const isCorrect = idx === ex.correctIndex;
    if (isCorrect) {
      setExerciseScores((prev) => ({
        ...prev,
        [ex.id]: Math.max(prev[ex.id] ?? 0, currentItem?.isReviewReinforcement ? 85 : 100)
      }));
    } else {
      onExerciseMistake?.(ex);
      setExerciseScores((prev) => ({
        ...prev,
        [ex.id]: prev[ex.id] ?? 35
      }));
    }
  };

  // Handler Pares (Match)
  const tryResolvePair = (ex: MatchExercise, leftId: string, rightId: string) => {
    if (leftId === rightId) {
      const nextMatched = [...matchedPairIds, leftId];
      setMatchedPairIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);
      setMismatchPair(null);
      if (nextMatched.length === ex.pairs.length) {
        if (matchMistakesCount > 0) {
          onExerciseMistake?.(ex);
        }
        const penalty = Math.min(40, matchMistakesCount * 10);
        setExerciseScores((prev) => ({
          ...prev,
          [ex.id]: Math.max(prev[ex.id] ?? 0, Math.max(60, 100 - penalty))
        }));
      }
    } else {
      setMatchMistakesCount((prev) => prev + 1);
      setMismatchPair({ leftId, rightId });
      setTimeout(() => {
        setMismatchPair(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 650);
    }
  };

  const handleTapLeftPair = (ex: MatchExercise, pairId: string) => {
    if (matchedPairIds.includes(pairId) || mismatchPair) return;
    if (selectedRightId) {
      tryResolvePair(ex, pairId, selectedRightId);
    } else {
      setSelectedLeftId((prev) => (prev === pairId ? null : pairId));
    }
  };

  const handleTapRightPair = (ex: MatchExercise, pairId: string) => {
    if (matchedPairIds.includes(pairId) || mismatchPair) return;
    if (selectedLeftId) {
      tryResolvePair(ex, selectedLeftId, pairId);
    } else {
      setSelectedRightId((prev) => (prev === pairId ? null : pairId));
    }
  };

  // Handler Questão Discursiva Curta
  const handleSubmitDiscursive = async (ex: DiscursiveExercise) => {
    if (!discursiveText.trim() || isEvaluatingDiscursive) return;
    setIsEvaluatingDiscursive(true);
    try {
      const evaluation = await evaluateDiscursiveResponse({
        question: ex.question,
        studentAnswer: discursiveText.trim(),
        referenceAnswer: ex.referenceAnswer,
        expectedKeywords: ex.expectedKeywords || []
      });
      setDiscursiveEval(evaluation);
      if (evaluation.verdict === 'incorreta') {
        onExerciseMistake?.(ex);
      }
      setExerciseScores((prev) => ({
        ...prev,
        [ex.id]: Math.max(prev[ex.id] ?? 0, evaluation.scorePct)
      }));
    } finally {
      setIsEvaluatingDiscursive(false);
    }
  };

  if (isFinished) {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-10 shadow-sm text-center space-y-6 animate-in fade-in duration-200">
        <div className="w-20 h-20 rounded-3xl bg-amber-400/20 border border-amber-400/40 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center">
          <Trophy className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {trailTitle} &bull; Etapa {lesson.order}
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Lição concluída com sucesso!
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Você dominou os exercícios de memorização, múltipla escolha, associação e resposta discursiva de <strong>{lesson.title}</strong>.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
            <div className="text-xl font-black text-amber-700 dark:text-amber-300">
              +{summaryStats.xpEarned} XP
            </div>
            <div className="text-[11px] font-semibold text-amber-800/80 dark:text-amber-400/80 mt-0.5">
              {alreadyCompleted ? 'XP de Revisão' : 'XP Conquistado'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">
              {summaryStats.avgPct}%
            </div>
            <div className="text-[11px] font-semibold text-emerald-800/80 dark:text-emerald-400/80 mt-0.5">
              Aproveitamento
            </div>
          </div>

            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
              <div className="text-xl font-black text-amber-700 dark:text-amber-300">
                {totalUnique}/{totalUnique}
              </div>
              <div className="text-[11px] font-semibold text-amber-800/80 dark:text-amber-400/80 mt-0.5">
                Etapas Vencidas
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>Ofensiva diária e histórico salvos localmente no seu e-mail</span>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            {onCompleteAndTakeExam && (
              <button
                type="button"
                onClick={() =>
                  onCompleteAndTakeExam({
                    lesson,
                    scorePct: summaryStats.avgPct,
                    xpEarned: summaryStats.xpEarned,
                    elapsedSeconds: summaryStats.elapsedSeconds
                  })
                }
                className="w-full sm:w-auto min-w-[230px] min-h-[48px] px-7 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isFinalLesson ? 'Fazer Simulado Completo' : 'Fazer Simulado Agora'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onCompleteLesson({
                  lesson,
                  scorePct: summaryStats.avgPct,
                  xpEarned: summaryStats.xpEarned,
                  elapsedSeconds: summaryStats.elapsedSeconds
                })
              }
              className="w-full sm:w-auto min-w-[210px] min-h-[48px] px-7 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-sm transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>Continuar na Trilha</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    if (!currentExercise) {
      return null;
    }

    const meta = EXERCISE_LABELS[currentExercise.type];
    const optionLetters = ['A', 'B', 'C', 'D'];

    return (
      <div className="max-w-4xl mx-auto space-y-5 pb-8">
        {/* Barra Superior de Progresso */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Sair</span>
            </button>

            <div className="flex-1">
              <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/70 dark:border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(8, progressPct)}%` }}
                />
              </div>
            </div>

          <div className="text-right shrink-0">
            <div className="text-xs font-black text-amber-600 dark:text-amber-400">
              +{lesson.xpReward} XP
            </div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {completedBaseIds.length}/{totalUnique}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
          <div className="flex flex-wrap items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
            {currentExercise.type === 'flashcard' && <Layers className="w-4 h-4 text-amber-500" />}
            {currentExercise.type === 'multiple_choice' && <HelpCircle className="w-4 h-4 text-primary-600 dark:text-primary-400" />}
            {currentExercise.type === 'match' && <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            {currentExercise.type === 'discursive' && <MessageSquare className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
            <span>{meta.label}</span>
            {currentItem.isReviewReinforcement && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                Tentativa de Correção
              </span>
            )}
            {pendingRetryIds.length > 0 && !currentItem.isReviewReinforcement && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {pendingRetryIds.length} guardada(s) para refazer
              </span>
            )}
          </div>
          <span className="text-[11px]">
            {currentExercise.subject} &bull; {currentExercise.topic}
          </span>
        </div>
      </div>

      {currentItem.isReviewReinforcement && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2">
          <RotateCw className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            Revisão de erro: você já conferiu a resposta correta anteriormente. Acerte esta tentativa para concluir a atividade!
          </span>
        </div>
      )}

      {requeueNotice && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center justify-between gap-2">
          <span>{requeueNotice}</span>
          <button
            type="button"
            onClick={() => setRequeueNotice(null)}
            className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-amber-800/50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TIPO 1: FLASHCARD DE MEMORIZAÇÃO */}
      {currentExercise.type === 'flashcard' && (
        <div className="space-y-4">
          <div
            onClick={() => setIsFlipped((prev) => !prev)}
            className="perspective-1000 cursor-pointer group"
          >
            <div
              className={`relative w-full min-h-[300px] sm:min-h-[330px] transition-transform duration-500 transform-style-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRENTE */}
              <div className="absolute inset-0 backface-hidden bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200 dark:border-slate-700 group-hover:border-amber-400 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Frente &bull; Pergunta
                  </span>
                  <span className="text-slate-400 font-medium">{meta.hint}</span>
                </div>

                <div className="my-auto py-4 text-center space-y-2">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                    {currentExercise.question}
                  </h3>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <RotateCw className="w-4 h-4" />
                  <span>Clique no cartão para revelar a resposta</span>
                </div>
              </div>

              {/* VERSO */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-slate-900 text-white rounded-3xl border-2 border-emerald-500/60 p-6 sm:p-8 flex flex-col justify-between shadow-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-emerald-400">
                    Verso &bull; Resposta &amp; Síntese
                  </span>
                  <span className="text-slate-400">{currentExercise.topic}</span>
                </div>

                <div className="my-auto py-3 space-y-3 overflow-y-auto max-h-[210px]">
                  <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
                    {currentExercise.answer}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-700 pt-2.5">
                    {currentExercise.explanation}
                  </p>
                  {currentExercise.keyTakeaway && (
                    <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-semibold">
                      Ponto-chave: {currentExercise.keyTakeaway}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Clique para voltar à pergunta</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleFlashcardLearning(currentExercise)}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCw className="w-4 h-4 shrink-0" />
              <span>Ainda estou aprendendo</span>
            </button>

            <button
              type="button"
              onClick={() => handleFlashcardMastered(currentExercise)}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Já sei</span>
            </button>
          </div>
        </div>
      )}

      {/* TIPO 2: MÚLTIPLA ESCOLHA RÁPIDA (4 ALTERNATIVAS) */}
      {currentExercise.type === 'multiple_choice' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Múltipla Escolha &bull; {currentExercise.topic}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {currentExercise.question}
            </h3>
          </div>

          <div className="space-y-2.5">
            {currentExercise.options.slice(0, 4).map((opt, idx) => {
              const hasAnswered = selectedOption !== null;
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentExercise.correctIndex;

              let cardClass =
                'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 hover:border-amber-400 hover:bg-amber-50/40 dark:hover:bg-amber-950/30 text-slate-800 dark:text-slate-100';
              if (hasAnswered) {
                if (isCorrectOption) {
                  cardClass =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 ring-2 ring-emerald-500/20';
                } else if (isSelected) {
                  cardClass =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100 ring-2 ring-rose-500/20';
                } else {
                  cardClass =
                    'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => handleSelectMcOption(currentExercise, idx)}
                  className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 ${
                    hasAnswered ? 'cursor-default' : 'cursor-pointer'
                  } ${cardClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-black shrink-0 text-slate-700 dark:text-slate-200">
                      {optionLetters[idx] || idx + 1}
                    </span>
                    <span className="text-sm font-semibold leading-snug">{opt}</span>
                  </div>

                  {hasAnswered && isCorrectOption && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {hasAnswered && isSelected && !isCorrectOption && (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="space-y-4 pt-2 animate-in fade-in duration-150">
              <div
                className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1.5 ${
                  selectedOption === currentExercise.correctIndex
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                }`}
              >
                <div className="font-black flex items-center gap-1.5">
                  {selectedOption === currentExercise.correctIndex ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Correto! Resposta certa confirmada.</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      <span>
                        Incorreto. Alternativa correta: {optionLetters[currentExercise.correctIndex]} —{' '}
                        {currentExercise.options[currentExercise.correctIndex]}
                      </span>
                    </>
                  )}
                </div>
                <p className="leading-relaxed opacity-90">{currentExercise.explanation}</p>
                {selectedOption !== currentExercise.correctIndex && (
                  <p className="text-[11px] font-bold text-rose-800 dark:text-rose-200 pt-1 border-t border-rose-200 dark:border-rose-800/60">
                    Como você errou, esta questão ficará guardada para você tentar novamente ao final, agora sabendo a resposta certa, e só então será concluída.
                  </p>
                )}
              </div>

              {selectedOption === currentExercise.correctIndex ? (
                <button
                  type="button"
                  onClick={() =>
                    advanceToNext(
                      currentExercise.id,
                      currentItem.isReviewReinforcement ? 85 : 100,
                      true
                    )
                  }
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{currentItem.isReviewReinforcement ? 'Acertou! Concluir Atividade' : 'Continuar'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    scheduleExerciseRetry(
                      currentExercise,
                      35,
                      'Questão guardada para o final da lição! Agora sabendo a resposta, acerte para concluir.'
                    )
                  }
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Guardar para Tentar Novamente</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TIPO 3: ASSOCIAÇÃO / PARES (MATCH) */}
      {currentExercise.type === 'match' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Associação de Pares &bull; {currentExercise.topic}
              </p>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {currentExercise.instruction}
              </h3>
            </div>
            <div className="text-xs font-black px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0 self-start">
              {matchedPairIds.length}/{currentExercise.pairs.length} pares
            </div>
          </div>

          {mismatchPair && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Esses dois itens não formam um par. Tente outra combinação!</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {/* Coluna Esquerda: Conceitos / Termos */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Conceito / Termo
              </div>
              {currentExercise.pairs.map((pair) => {
                const isMatched = matchedPairIds.includes(pair.id);
                const isSelected = selectedLeftId === pair.id;
                const isWrong = mismatchPair?.leftId === pair.id;

                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleTapLeftPair(currentExercise, pair.id)}
                    className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border-2 text-left text-xs sm:text-sm font-bold transition-all flex items-center justify-between gap-2 ${
                      isMatched
                        ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 opacity-50 line-through cursor-default'
                        : isWrong
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                        : isSelected
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-2 ring-amber-400/30 cursor-pointer'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:border-amber-400 cursor-pointer'
                    }`}
                  >
                    <span>{pair.left}</span>
                    {isMatched && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Coluna Direita: Definições / Fórmulas */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Definição / Fórmula
              </div>
              {shuffledRightPairs.map((pair) => {
                const isMatched = matchedPairIds.includes(pair.id);
                const isSelected = selectedRightId === pair.id;
                const isWrong = mismatchPair?.rightId === pair.id;

                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleTapRightPair(currentExercise, pair.id)}
                    className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border-2 text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between gap-2 ${
                      isMatched
                        ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 opacity-50 line-through cursor-default'
                        : isWrong
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                        : isSelected
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 ring-2 ring-amber-400/30 cursor-pointer'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-700 dark:text-slate-200 hover:border-amber-400 cursor-pointer'
                    }`}
                  >
                    <span>{pair.right}</span>
                    {isMatched && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {matchedPairIds.length === currentExercise.pairs.length && (
            <div className="space-y-3 pt-2 animate-in fade-in duration-150">
              <div
                className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1.5 ${
                  matchMistakesCount === 0
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
                }`}
              >
                <div className="font-black flex items-center gap-1.5">
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      matchMistakesCount === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  />
                  <span>
                    {matchMistakesCount === 0
                      ? 'Todos os pares conectados sem erros!'
                      : `Pares conectados com ${matchMistakesCount} ${matchMistakesCount === 1 ? 'erro' : 'erros'}.`}
                  </span>
                </div>
                {currentExercise.explanation && <p>{currentExercise.explanation}</p>}
                {matchMistakesCount > 0 && (
                  <p className="text-[11px] font-bold pt-1 border-t border-amber-200 dark:border-amber-800/60">
                    Como houve erro nesta associação e você já descobriu os pares corretos, esta atividade ficará guardada para você refazer sem erros e concluir.
                  </p>
                )}
              </div>

              {matchMistakesCount === 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    advanceToNext(
                      currentExercise.id,
                      exerciseScores[currentExercise.id] ?? 100,
                      true
                    )
                  }
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{currentItem.isReviewReinforcement ? 'Perfeito! Concluir Atividade' : 'Continuar'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    scheduleExerciseRetry(
                      currentExercise,
                      Math.max(55, 100 - matchMistakesCount * 10),
                      'Associação guardada! Como agora você já viu os pares certos, refaça sem erros ao final para concluir.'
                    )
                  }
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Guardar para Refazer Sem Erros</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TIPO 4: QUESTÃO DISCURSIVA CURTA */}
      {currentExercise.type === 'discursive' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              Questão Discursiva Curta &bull; {currentExercise.topic}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {currentExercise.question}
            </h3>
          </div>

          <div className="space-y-2">
            <textarea
              value={discursiveText}
              disabled={Boolean(discursiveEval) || isEvaluatingDiscursive}
              onChange={(e) => setDiscursiveText(e.target.value)}
              rows={4}
              placeholder="Escreva sua resposta objetiva aqui (1 a 4 frases)..."
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition-colors disabled:opacity-80"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Avaliada pelo Betrom ou comparação offline por palavras-chave</span>
              <span>{discursiveText.trim().length} caracteres</span>
            </div>
          </div>

          {!discursiveEval ? (
            <button
              type="button"
              disabled={!discursiveText.trim() || isEvaluatingDiscursive}
              onClick={() => handleSubmitDiscursive(currentExercise)}
              className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isEvaluatingDiscursive ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Avaliando sua resposta...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Enviar Resposta</span>
                </>
              )}
            </button>
          ) : (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Veredito: Completa, Parcial ou Incorreta */}
              <div
                className={`p-4 rounded-2xl border space-y-2 text-xs sm:text-sm ${
                  discursiveEval.verdict === 'completa'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                    : discursiveEval.verdict === 'parcial'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-black">
                  <span className="flex items-center gap-1.5">
                    {discursiveEval.verdict === 'completa' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    )}
                    {discursiveEval.verdict === 'parcial' && (
                      <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    )}
                    {discursiveEval.verdict === 'incorreta' && (
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    )}
                    <span>
                      Avaliação:{' '}
                      {discursiveEval.verdict === 'completa'
                        ? 'Completa'
                        : discursiveEval.verdict === 'parcial'
                        ? 'Parcial'
                        : 'Incorreta'}
                    </span>
                  </span>
                  <span>{discursiveEval.scorePct}%</span>
                </div>
                <p className="leading-relaxed">{discursiveEval.feedback}</p>
              </div>

              {/* Gabarito Comentado */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs sm:text-sm">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                  <span>Gabarito Comentado</span>
                </div>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {currentExercise.referenceAnswer}
                </p>
                <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed border-t border-slate-200 dark:border-slate-800 pt-2">
                  {currentExercise.explanation}
                </p>
              </div>

              {discursiveEval.verdict === 'incorreta' && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                  Como a resposta ficou incorreta, agora que você conferiu o gabarito comentado, esta atividade ficará guardada para você responder corretamente ao final e concluir!
                </div>
              )}

              {discursiveEval.verdict === 'incorreta' ? (
                <button
                  type="button"
                  onClick={() =>
                    scheduleExerciseRetry(
                      currentExercise,
                      discursiveEval.scorePct,
                      'Discursiva guardada! Agora sabendo o gabarito, responda ao final da lição para concluir.'
                    )
                  }
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Guardar para Tentar Novamente</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => advanceToNext(currentExercise.id, discursiveEval.scorePct, true)}
                  className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{currentItem.isReviewReinforcement ? 'Acertou! Concluir Atividade' : 'Continuar'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
