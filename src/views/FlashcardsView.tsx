import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Database,
  FileText,
  Flame,
  Layers,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import {
  ActivitiesStorageState,
  ActivityExercise,
  ActivityLesson,
  ActivityTrail,
  BetronSummaryTransfer,
  PendingActivityReview,
  SavedSummaryRecord,
  SystemConfigRecord,
  UserProfile
} from '../types';
import { generateBetronActivityTrail } from '../services/activityTrailService';
import { AUTO_DETECT_SUBJECT_VALUE } from '../services/topicSubjectDetector';
import {
  createEmptyActivitiesState,
  getLocalActivitiesState,
  hydrateActivitiesStateFromIdb,
  saveLocalActivitiesState
} from '../services/localStorageDb';
import { databaseService } from '../services/databaseService';
import {
  buildSummaryMaterialForTrail,
  buildSummaryTransferFromTrail
} from '../services/betronSummaryUtils';
import { ActivityTrailMap } from '../components/activities/ActivityTrailMap';
import { ActivityLessonRunner } from '../components/activities/ActivityLessonRunner';

interface FlashcardsViewProps {
  userEmail: string;
  userProfile?: UserProfile;
  systemConfig?: SystemConfigRecord;
  initialTopics?: string[];
  initialSummaryTransfer?: BetronSummaryTransfer | null;
  onFlashcardActivity?: (studySeconds: number, xpEarned?: number) => void;
  onTakeExamFromTrail?: (summaryTransfer: BetronSummaryTransfer) => void;
  onOpenModule1?: () => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  userEmail,
  userProfile,
  systemConfig,
  initialTopics = [],
  initialSummaryTransfer = null,
  onFlashcardActivity,
  onTakeExamFromTrail,
  onOpenModule1
}) => {
  const [liveSystemConfig, setLiveSystemConfig] = useState<SystemConfigRecord>(
    () => systemConfig || databaseService.getSystemConfigSync()
  );

  useEffect(() => {
    if (systemConfig) setLiveSystemConfig(systemConfig);
  }, [systemConfig]);

  useEffect(() => {
    const handleConfigUpdated = () => {
      setLiveSystemConfig(databaseService.getSystemConfigSync());
    };
    window.addEventListener('educatron-system-config-updated', handleConfigUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleConfigUpdated);
  }, []);

  const resolvedUserRecord = useMemo(
    () => userProfile || databaseService.getAuthorizedUserSync(userEmail),
    [userProfile, userEmail]
  );

  const {
    general: generalDisciplines,
    courseSpecific: courseSpecificDisciplines,
    courseName: studentCourseName,
    courseColor: studentCourseColor
  } = useMemo(
    () => databaseService.getDisciplinesForStudentSync(resolvedUserRecord, liveSystemConfig),
    [resolvedUserRecord, liveSystemConfig]
  );
  // Estado isolado em educatron_${email}_atividades (sempre zerado para contas novas)
  const [activitiesState, setActivitiesState] = useState<ActivitiesStorageState>(() =>
    getLocalActivitiesState(userEmail)
  );

  // Lição ativa em execução no modo Duolingo
  const [activeLesson, setActiveLesson] = useState<ActivityLesson | null>(null);

  // Painel de criação de nova trilha usando exclusivamente resumos salvos do Módulo 1
  const [isGeneratorOpen, setIsGeneratorOpen] = useState<boolean>(() =>
    Boolean(
      initialSummaryTransfer ||
        initialTopics.length > 0 ||
        (activitiesState.customTrails || []).length === 0
    )
  );
  const [subjectInput, setSubjectInput] = useState<string>(
    initialSummaryTransfer?.subject || AUTO_DETECT_SUBJECT_VALUE
  );
  const [topicInput, setTopicInput] = useState(
    initialSummaryTransfer?.topic || (initialTopics.length > 0 ? initialTopics.join(', ') : '')
  );
  const [summaryTextInput, setSummaryTextInput] = useState(
    initialSummaryTransfer ? buildSummaryMaterialForTrail(initialSummaryTransfer) : ''
  );
  const [complementInput, setComplementInput] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [includeDiscursive, setIncludeDiscursive] = useState<boolean>(true);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStepMsg, setGenerationStepMsg] = useState('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationBanner, setGenerationBanner] = useState<string | null>(null);
  const [confirmDeleteTrailId, setConfirmDeleteTrailId] = useState<string | null>(null);

  const [savedSummaries, setSavedSummaries] = useState<SavedSummaryRecord[]>(() =>
    databaseService.getSavedSummariesSync(userEmail)
  );
  const [selectedImportedSummaries, setSelectedImportedSummaries] = useState<SavedSummaryRecord[]>([]);

  const autoTriggeredRef = useRef(false);
  const lastSummaryTransferIdRef = useRef<number | null>(null);

  // Sincroniza resumos salvos do Módulo 1 para importação no Módulo 3 (Atividades)
  useEffect(() => {
    let cancelled = false;
    void databaseService.getSavedSummaries(userEmail).then((list) => {
      if (!cancelled) setSavedSummaries(list);
    });
    const handleSummariesUpdated = () => {
      setSavedSummaries(databaseService.getSavedSummariesSync(userEmail));
    };
    window.addEventListener('educatron-summaries-updated', handleSummariesUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-summaries-updated', handleSummariesUpdated);
    };
  }, [userEmail]);

  // Hidrata atividades do IndexedDB caso o localStorage ainda não esteja populado
  useEffect(() => {
    let cancelled = false;
    hydrateActivitiesStateFromIdb(userEmail).then((idbState) => {
      if (cancelled || !idbState) return;
      setActivitiesState((prev) => {
        if (
          prev.customTrails.length > 0 ||
          prev.completedLessonIds.length > 0 ||
          prev.totalActivityXp > 0 ||
          (prev.pendingReviewExercises?.length || 0) > 0
        ) {
          return prev;
        }
        return idbState;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [userEmail]);

  // Persiste mudanças na chave educatron_${email}_atividades
  const updateActivitiesState = (updater: (prev: ActivitiesStorageState) => ActivitiesStorageState) => {
    setActivitiesState((prev) => {
      const next = updater(prev);
      saveLocalActivitiesState(userEmail, next);
      return next;
    });
  };

  // Lista apenas trilhas criadas pelo usuário (sem atividades pré-populados padrão)
  const allTrails = useMemo<ActivityTrail[]>(() => {
    return [...(activitiesState.customTrails || [])];
  }, [activitiesState.customTrails]);

  const activeTrail = useMemo<ActivityTrail | null>(() => {
    if (allTrails.length === 0) return null;
    const found = allTrails.find((t) => t.id === activitiesState.selectedTrailId);
    return found || allTrails[0];
  }, [allTrails, activitiesState.selectedTrailId]);

  const handleSelectTrail = (trailId: string) => {
    setActiveLesson(null);
    setConfirmDeleteTrailId(null);
    updateActivitiesState((prev) => ({
      ...prev,
      selectedTrailId: trailId
    }));
  };

  const handleDeleteTrail = (trailId: string) => {
    const targetTrail = allTrails.find((t) => t.id === trailId);
    if (!targetTrail) return;

    const deletedLessonIds = new Set((targetTrail.lessons || []).map((l) => l.id));
    const remainingTrails = allTrails.filter((t) => t.id !== trailId);

    if (activeLesson && deletedLessonIds.has(activeLesson.id)) {
      setActiveLesson(null);
    }

    updateActivitiesState((prev) => {
      const nextCustomTrails = (prev.customTrails || []).filter((t) => t.id !== trailId);
      const nextCompletedLessonIds = (prev.completedLessonIds || []).filter(
        (id) => !deletedLessonIds.has(id)
      );
      const nextCompletions: Record<string, any> = {};
      Object.entries(prev.lessonCompletions || {}).forEach(([k, v]) => {
        if (!deletedLessonIds.has(k)) {
          nextCompletions[k] = v;
        }
      });
      const nextPendingReviews = (prev.pendingReviewExercises || []).filter(
        (item) => item.trailId !== trailId && !deletedLessonIds.has(item.lessonId)
      );

      return {
        ...prev,
        customTrails: nextCustomTrails,
        selectedTrailId:
          prev.selectedTrailId === trailId
            ? nextCustomTrails[0]?.id || null
            : prev.selectedTrailId,
        completedLessonIds: nextCompletedLessonIds,
        lessonCompletions: nextCompletions,
        pendingReviewExercises: nextPendingReviews
      };
    });

    setConfirmDeleteTrailId(null);
    setGenerationBanner(`Trilha "${targetTrail.title}" removida do seu perfil.`);
    if (remainingTrails.length === 0) {
      setIsGeneratorOpen(true);
    }
  };

  const syncSelectedSummariesToInputs = (list: SavedSummaryRecord[]) => {
    setSelectedImportedSummaries(list);
    setGenerationError(null);
    if (list.length === 0) {
      setSummaryTextInput('');
      setTopicInput('');
      return;
    }
    if (list.length === 1) {
      const only = list[0];
      setSubjectInput(only.subject || AUTO_DETECT_SUBJECT_VALUE);
      setTopicInput(only.topic || only.summaryTitle || '');
      setSummaryTextInput(buildSummaryMaterialForTrail(only));
      return;
    }
    const distinctSubjects = Array.from(
      new Set(list.map((s) => (s.subject || '').trim()).filter(Boolean))
    );
    const unifiedSubject =
      distinctSubjects.length === 1 ? distinctSubjects[0] : AUTO_DETECT_SUBJECT_VALUE;
    const unifiedTitle =
      distinctSubjects.length === 1
        ? `Revisão Integrada: ${distinctSubjects[0]} (${list.length} tópicos)`
        : `Revisão Integrada (${list.length} tópicos)`;
    const combinedMaterial = list
      .map(
        (s, idx) =>
          `=== TÓPICO ${idx + 1} (${s.subject || 'Geral'}): ${s.summaryTitle} ===\n${buildSummaryMaterialForTrail(s)}`
      )
      .join('\n\n');

    setSubjectInput(unifiedSubject);
    setTopicInput(unifiedTitle);
    setSummaryTextInput(combinedMaterial);
  };

  const handleToggleSavedSummaryFromModule1 = (summary: SavedSummaryRecord) => {
    const exists = selectedImportedSummaries.some((item) => item.id === summary.id);
    const next = exists
      ? selectedImportedSummaries.filter((item) => item.id !== summary.id)
      : [...selectedImportedSummaries, summary];
    syncSelectedSummariesToInputs(next);
  };

  const handleSelectSavedSummaryFromModule1 = (
    summary: SavedSummaryRecord,
    autoGenerate = false
  ) => {
    const cleanTrailMaterial = buildSummaryMaterialForTrail(summary);
    syncSelectedSummariesToInputs([summary]);
    if (autoGenerate) {
      void handleGenerateNewTrail(
        summary.topic || summary.summaryTitle,
        cleanTrailMaterial,
        summary.subject || AUTO_DETECT_SUBJECT_VALUE
      );
    }
  };

  const handleGenerateNewTrail = async (
    overrideTopic?: string,
    overrideMaterialText?: string,
    overrideSubject?: string
  ) => {
    const activeSubject = overrideSubject ?? subjectInput;
    const cleanComplement = complementInput.trim();
    const rawTopic = (overrideTopic ?? topicInput).trim();
    const baseSummaryText = (overrideMaterialText ?? summaryTextInput).trim();

    if (!baseSummaryText && !overrideTopic) {
      setGenerationError(
        'Selecione pelo menos um resumo salvo do Módulo 1 para gerar sua trilha de atividades.'
      );
      return;
    }

    const chosenTopic =
      rawTopic ||
      (selectedImportedSummaries.length > 1
        ? `Revisão Integrada (${selectedImportedSummaries.length} tópicos)`
        : selectedImportedSummaries[0]?.topic || selectedImportedSummaries[0]?.summaryTitle) ||
      (activeSubject !== AUTO_DETECT_SUBJECT_VALUE ? activeSubject.trim() : 'Revisão de Conteúdo');

    const materialParts = [
      baseSummaryText,
      cleanComplement ? `Complemento / Foco da Atividade:\n${cleanComplement}` : ''
    ].filter(Boolean);
    const materialText = materialParts.join('\n\n');

    setIsGenerating(true);
    setGenerationProgress(10);
    setGenerationError(null);
    setGenerationBanner(null);

    try {
      const { trail, usedOfflineFallback, detectedSubject } = await generateBetronActivityTrail({
        includeDiscursive,
        topic: chosenTopic,
        subject: activeSubject,
        materialText,
        sourceType: 'manual',
        onProgress: (pct, msg) => {
          setGenerationProgress(pct);
          setGenerationStepMsg(msg);
        }
      });

      updateActivitiesState((prev) => ({
        ...(prev || createEmptyActivitiesState()),
        customTrails: [trail, ...(prev.customTrails || [])],
        selectedTrailId: trail.id
      }));

      setGenerationBanner(
        usedOfflineFallback
          ? `Trilha "${trail.title}" (${detectedSubject}) criada no modo offline com ${trail.lessons.length} lições coerentes ao(s) resumo(s)!`
          : `Trilha "${trail.title}" (${detectedSubject}) gerada pelo Betron com ${trail.lessons.length} lições interativas!`
      );
      setIsGeneratorOpen(false);
      setActiveLesson(null);
    } catch (err: any) {
      setGenerationError(err?.message || 'Erro ao gerar nova trilha de atividades.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Dispara geração automática quando veio um Resumo do Módulo 1
  useEffect(() => {
    if (!initialSummaryTransfer) return;
    if (lastSummaryTransferIdRef.current === initialSummaryTransfer.transferId) return;
    lastSummaryTransferIdRef.current = initialSummaryTransfer.transferId;
    autoTriggeredRef.current = true;

    setSelectedImportedSummaries([{
      id: `transfer_${initialSummaryTransfer.transferId}`,
      summaryTitle: initialSummaryTransfer.title,
      subject: initialSummaryTransfer.subject,
      topic: initialSummaryTransfer.topic,
      overview: initialSummaryTransfer.overview,
      keyTopics: initialSummaryTransfer.keyTopics,
      keyPoints: initialSummaryTransfer.keyPoints,
      examTip: initialSummaryTransfer.examTip,
      fullSummaryText: initialSummaryTransfer.fullSummaryText,
      createdAt: new Date().toISOString()
    }]);
    const cleanTransferMaterial = buildSummaryMaterialForTrail(initialSummaryTransfer);
    setSubjectInput(initialSummaryTransfer.subject || AUTO_DETECT_SUBJECT_VALUE);
    setTopicInput(initialSummaryTransfer.topic || initialSummaryTransfer.title || '');
    setSummaryTextInput(cleanTransferMaterial);
    setIsGeneratorOpen(true);
    setActiveLesson(null);

    void handleGenerateNewTrail(
      initialSummaryTransfer.topic || initialSummaryTransfer.title,
      cleanTransferMaterial,
      initialSummaryTransfer.subject || AUTO_DETECT_SUBJECT_VALUE
    );
  }, [initialSummaryTransfer]);

  // Dispara geração automática quando veio de "Praticar Erros em Atividades" no resultado do simulado
  useEffect(() => {
    if (initialSummaryTransfer) return;
    if (autoTriggeredRef.current) return;
    if (initialTopics.length === 0) return;
    autoTriggeredRef.current = true;

    const topicFromProps = initialTopics.join(', ');
    setTopicInput(topicFromProps);

    // Tenta vincular um resumo salvo do Módulo 1 relacionado ao tema errado, se existir
    const matchedSummary = savedSummaries.find((s) =>
      initialTopics.some((t) =>
        `${s.summaryTitle} ${s.topic} ${s.subject}`.toLowerCase().includes(t.toLowerCase())
      )
    );
    const matchedMaterial = matchedSummary ? buildSummaryMaterialForTrail(matchedSummary) : '';
    if (matchedSummary) {
      setSelectedImportedSummaries([matchedSummary]);
      setSummaryTextInput(matchedMaterial);
      setSubjectInput(matchedSummary.subject || AUTO_DETECT_SUBJECT_VALUE);
    }

    void handleGenerateNewTrail(
      topicFromProps,
      matchedMaterial || `Revisão focada nos tópicos com erro no simulado: ${topicFromProps}.`,
      matchedSummary?.subject
    );
  }, [initialTopics, initialSummaryTransfer, savedSummaries]);

  const PENDING_REVIEW_LESSON_ID = 'pending_review_session';
  const pendingReviewExercises = activitiesState.pendingReviewExercises || [];

  const handleRecordExerciseMistake = (exercise: ActivityExercise) => {
    const nowIso = new Date().toISOString();
    updateActivitiesState((prev) => {
      const currentPending = prev.pendingReviewExercises || [];
      const existingIdx = currentPending.findIndex((item) => item.exerciseId === exercise.id);
      if (existingIdx >= 0) {
        const updated = [...currentPending];
        updated[existingIdx] = {
          ...updated[existingIdx],
          exercise,
          wrongCount: updated[existingIdx].wrongCount + 1,
          lastMissedAt: nowIso
        };
        return { ...prev, pendingReviewExercises: updated };
      }

      const newEntry: PendingActivityReview = {
        exerciseId: exercise.id,
        trailId: activeTrail?.id || '',
        trailTitle: activeTrail?.title || 'Revisão de Atividades',
        lessonId: activeLesson?.id || '',
        lessonTitle: activeLesson?.title || 'Lição',
        exercise,
        wrongCount: 1,
        lastMissedAt: nowIso
      };
      return {
        ...prev,
        pendingReviewExercises: [newEntry, ...currentPending]
      };
    });
  };

  const handleMarkExerciseMastered = (exerciseId: string) => {
    updateActivitiesState((prev) => {
      const currentPending = prev.pendingReviewExercises || [];
      if (!currentPending.some((item) => item.exerciseId === exerciseId)) {
        return prev;
      }
      return {
        ...prev,
        pendingReviewExercises: currentPending.filter((item) => item.exerciseId !== exerciseId)
      };
    });
  };

  const handleStartPendingReviewLesson = () => {
    if (pendingReviewExercises.length === 0) return;
    const reviewLesson: ActivityLesson = {
      id: PENDING_REVIEW_LESSON_ID,
      order: 0,
      title: 'Atividades Guardadas para Refazer',
      description:
        'Tente novamente as atividades que você errou antes — agora sabendo a resposta — para concluí-las de vez.',
      xpReward: Math.min(80, Math.max(20, pendingReviewExercises.length * 15)),
      exercises: pendingReviewExercises.map((item) => item.exercise)
    };
    setActiveLesson(reviewLesson);
  };

  const getExercisePreview = (ex: ActivityExercise): { badge: string; text: string } => {
    if (ex.type === 'flashcard') return { badge: 'Flashcard', text: ex.question };
    if (ex.type === 'multiple_choice') return { badge: 'Múltipla Escolha', text: ex.question };
    if (ex.type === 'match') return { badge: 'Associação', text: ex.instruction };
    return { badge: 'Discursiva', text: ex.question };
  };

  const recordLessonCompletion = (result: {
    lesson: ActivityLesson;
    scorePct: number;
    xpEarned: number;
    elapsedSeconds: number;
  }) => {
    const { lesson, scorePct, xpEarned, elapsedSeconds } = result;
    const isReviewSession = lesson.id === PENDING_REVIEW_LESSON_ID;

    updateActivitiesState((prev) => {
      if (isReviewSession) {
        return {
          ...prev,
          totalActivityXp: (prev.totalActivityXp || 0) + xpEarned
        };
      }

      const existingCompletion = prev.lessonCompletions[lesson.id];
      const bestScore = existingCompletion
        ? Math.max(existingCompletion.scorePct, scorePct)
        : scorePct;
      const nextCompletedIds = prev.completedLessonIds.includes(lesson.id)
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, lesson.id];

      return {
        ...prev,
        completedLessonIds: nextCompletedIds,
        totalActivityXp: (prev.totalActivityXp || 0) + xpEarned,
        lessonCompletions: {
          ...prev.lessonCompletions,
          [lesson.id]: {
            lessonId: lesson.id,
            trailId: activeTrail?.id || '',
            scorePct: bestScore,
            xpEarned: (existingCompletion?.xpEarned || 0) + xpEarned,
            completedAt: new Date().toISOString(),
            attemptsCount: (existingCompletion?.attemptsCount || 0) + 1
          }
        }
      };
    });

    onFlashcardActivity?.(elapsedSeconds, xpEarned);
    setActiveLesson(null);
  };

  const handleCompleteLesson = (result: {
    lesson: ActivityLesson;
    scorePct: number;
    xpEarned: number;
    elapsedSeconds: number;
  }) => {
    recordLessonCompletion(result);
  };

  const handleCompleteLessonAndTakeExam = (result: {
    lesson: ActivityLesson;
    scorePct: number;
    xpEarned: number;
    elapsedSeconds: number;
  }) => {
    const finishedTrail = activeTrail;
    recordLessonCompletion(result);
    if (finishedTrail && onTakeExamFromTrail) {
      onTakeExamFromTrail(buildSummaryTransferFromTrail(finishedTrail, result.lesson));
    }
  };

  // Se o aluno iniciou uma lição, renderiza o fluxo focado estilo Duolingo
  if (activeLesson) {
    const isReviewSession = activeLesson.id === PENDING_REVIEW_LESSON_ID;
    const isFinalLesson =
      !isReviewSession &&
      Boolean(
        activeTrail &&
          activeTrail.lessons.length > 0 &&
          activeTrail.lessons[activeTrail.lessons.length - 1].id === activeLesson.id
      );
    return (
      <ActivityLessonRunner
        trailTitle={
          isReviewSession
            ? 'Revisão de Erros Guardados'
            : activeTrail?.title || 'Trilha de Atividades'
        }
        lesson={activeLesson}
        alreadyCompleted={
          isReviewSession ? false : activitiesState.completedLessonIds.includes(activeLesson.id)
        }
        isFinalLesson={isFinalLesson}
        onExit={() => setActiveLesson(null)}
        onExerciseMistake={handleRecordExerciseMistake}
        onExerciseMastered={handleMarkExerciseMastered}
        onCompleteLesson={handleCompleteLesson}
        onCompleteAndTakeExam={
          !isReviewSession && onTakeExamFromTrail ? handleCompleteLessonAndTakeExam : undefined
        }
      />
    );
  }

  const hasSelectedSummary = Boolean(selectedImportedSummaries.length > 0 || summaryTextInput.trim());

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 font-sans">
      {/* CABEÇALHO DA SESSÃO DE ATIVIDADES (Módulo 03 · Amarelo) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-300/70 dark:border-amber-800/60 p-4 sm:p-6 xl:p-7 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-5 transition-colors">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md shrink-0">
            <Compass className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">Módulo 03</span>
              <span>&bull;</span>
              <span>Trilha Interativa Multi-Formato</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Sessão de Atividades
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Gere trilhas interativas a partir dos resumos criados no Módulo 1: múltipla escolha rápida, associação de pares, questões discursivas avaliadas pelo Betron e flashcards de memorização.
            </p>
          </div>
        </div>

        {/* Resumo XP & Lições isolado por e-mail */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0 w-full xl:w-auto xl:justify-end">
          <div className="px-3.5 sm:px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-amber-500 fill-amber-500 shrink-0" />
            <div>
              <div className="text-sm font-black text-slate-900 dark:text-white leading-tight tabular-nums">
                {activitiesState.totalActivityXp} XP
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                XP em Atividades
              </div>
            </div>
          </div>

          <div className="px-3.5 sm:px-4 py-2.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-black text-slate-900 dark:text-white leading-tight tabular-nums">
                {activitiesState.completedLessonIds.length} lições
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Concluídas
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsGeneratorOpen((prev) => !prev)}
            className="col-span-2 sm:col-span-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{isGeneratorOpen ? 'Fechar Criador' : 'Nova Trilha (Resumo do Módulo 1)'}</span>
          </button>
        </div>
      </div>

      {/* Dica apontando o envio de arquivos/fotos exclusivamente para o Módulo 1 */}
      <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Fluxo Oficial do Betron:</strong> O envio de PDFs e fotos de material é feito exclusivamente no <strong>Módulo 1 — Material de Estudo e Resumos (Vermelho)</strong>. Aqui no Módulo 3 você seleciona um resumo gerado lá (ou concluído no Módulo 2) para criar sua trilha!
          </p>
        </div>
        {onOpenModule1 && (
          <button
            type="button"
            onClick={onOpenModule1}
            className="self-start sm:self-center shrink-0 px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-[11px] transition-colors cursor-pointer"
          >
            Ir ao Módulo 1
          </button>
        )}
      </div>

      {generationBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{generationBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setGenerationBanner(null)}
            className="p-1 rounded-lg hover:bg-emerald-200/40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ATIVIDADES GUARDADAS PARA REFAZER */}
      {pendingReviewExercises.length > 0 && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 rounded-3xl border-2 border-amber-300 dark:border-amber-800/70 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                <RotateCw className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Atividades Guardadas para Refazer ({pendingReviewExercises.length})
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  Você errou estas atividades anteriormente e já conferiu a resposta correta. Refaça e acerte para concluí-las definitivamente.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartPendingReviewLesson}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <RotateCw className="w-4 h-4" />
              <span>Tentar Novamente e Concluir</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {pendingReviewExercises.slice(0, 4).map((item) => {
              const preview = getExercisePreview(item.exercise);
              return (
                <div
                  key={item.exerciseId}
                  className="px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-amber-200 dark:border-amber-800/60 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                      <span>{preview.badge}</span>
                      <span>&bull;</span>
                      <span className="truncate text-slate-500 dark:text-slate-400">
                        {item.trailTitle}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {preview.text}
                    </p>
                  </div>
                  {item.wrongCount > 1 && (
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      {item.wrongCount}x
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {pendingReviewExercises.length > 4 && (
            <p className="text-[11px] font-semibold text-amber-900/80 dark:text-amber-300/80">
              + {pendingReviewExercises.length - 4} outras atividades aguardando tentativa de correção nesta sessão.
            </p>
          )}
        </div>
      )}

      {/* PAINEL DE GERAÇÃO DE NOVA TRILHA EXCLUSIVAMENTE COM RESUMOS DO MÓDULO 1 */}
      {isGeneratorOpen && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-300/80 dark:border-amber-800/60 p-6 sm:p-8 shadow-xs space-y-5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Gerar Trilha de Atividades a partir do Módulo 1
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Selecione abaixo um dos <strong>Resumos Salvos no Módulo 1</strong> para transformar em trilha interativa.
                </p>
              </div>
            </div>
          </div>

          {/* 1. SELETOR DE RESUMO SALVO DO MÓDULO 1 (OBRIGATÓRIO) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#800020] dark:text-[#ff5c5c] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  Resumos Salvos no Módulo 1 ({savedSummaries.length})
                  {selectedImportedSummaries.length > 0 &&
                    ` · ${selectedImportedSummaries.length} selecionado(s)`}
                </span>
              </label>
              {savedSummaries.length > 0 && (
                <div className="flex items-center gap-3">
                  {selectedImportedSummaries.length < savedSummaries.length && (
                    <button
                      type="button"
                      onClick={() => syncSelectedSummariesToInputs([...savedSummaries])}
                      className="text-[11px] font-bold text-[#800020] dark:text-[#ff5c5c] hover:underline cursor-pointer"
                    >
                      Selecionar todos ({savedSummaries.length})
                    </button>
                  )}
                  {selectedImportedSummaries.length > 0 && (
                    <button
                      type="button"
                      onClick={() => syncSelectedSummariesToInputs([])}
                      className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Limpar seleção
                    </button>
                  )}
                </div>
              )}
            </div>

            {selectedImportedSummaries.length > 0 && (
              <div className="p-4 rounded-2xl border-2 border-[#800020]/35 dark:border-[#ff5c5c]/40 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-mono font-bold text-[#800020] dark:text-[#ff5c5c]">
                    {selectedImportedSummaries.length > 1
                      ? `REVISÃO INTEGRADA · ${selectedImportedSummaries.length} RESUMOS UNIFICADOS`
                      : `RESUMO SELECIONADO · ${selectedImportedSummaries[0].subject}`}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {selectedImportedSummaries.length > 1
                      ? selectedImportedSummaries.map((s) => s.summaryTitle).join(' + ')
                      : selectedImportedSummaries[0].summaryTitle}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {selectedImportedSummaries.reduce(
                      (acc, s) => acc + (s.keyPoints || []).length,
                      0
                    )}{" "}
                    pontos-chave prontos para gerar a trilha
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 mb-3">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Questões Discursivas
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {includeDiscursive
                      ? "Ativadas: inclui questões abertas nas atividades."
                      : "Desativadas: apenas múltipla escolha, pares e flashcards."}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeDiscursive}
                  onClick={() => setIncludeDiscursive((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    includeDiscursive ? "bg-purple-600" : "bg-slate-300 dark:bg-slate-600"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      includeDiscursive ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleGenerateNewTrail()}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {selectedImportedSummaries.length > 1
                      ? `Gerar Trilha Integrada (${selectedImportedSummaries.length})`
                      : 'Gerar Trilha Agora'}
                  </button>
                  <button
                    type="button"
                    onClick={() => syncSelectedSummariesToInputs([])}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Limpar seleção"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {savedSummaries.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-72 overflow-y-auto pr-1">
                {savedSummaries.map((sum) => {
                  const isChecked = selectedImportedSummaries.some((s) => s.id === sum.id);
                  return (
                    <div
                      key={sum.id}
                      onClick={() => handleToggleSavedSummaryFromModule1(sum)}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                        isChecked
                          ? 'border-[#800020] dark:border-[#ff5c5c] bg-rose-50/60 dark:bg-rose-950/30 ring-2 ring-[#800020]/20'
                          : 'border-[#800020]/20 dark:border-[#ff5c5c]/25 bg-rose-50/20 dark:bg-rose-950/10 hover:border-[#800020]/60 dark:hover:border-[#ff5c5c]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-[10px] font-mono font-bold text-[#800020] dark:text-[#ff5c5c] truncate">
                            {sum.subject}
                          </div>
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2">
                            {sum.summaryTitle}
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-black shrink-0 transition-colors ${
                            isChecked
                              ? 'bg-[#800020] border-[#800020] text-white dark:bg-[#ff5c5c] dark:border-[#ff5c5c] dark:text-slate-950'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-2 pt-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleSavedSummaryFromModule1(sum)}
                          className={`flex-1 py-1.5 px-2.5 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-[#800020] text-white dark:bg-[#ff5c5c] dark:text-slate-950'
                              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isChecked ? 'Incluído na Trilha' : 'Marcar para Revisão'}
                        </button>
                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={() => handleSelectSavedSummaryFromModule1(sum, true)}
                          className="py-1.5 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                          title="Gerar trilha imediatamente apenas com este resumo"
                        >
                          Só este
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-5 rounded-2xl border-2 border-dashed border-[#800020]/25 dark:border-[#ff5c5c]/25 bg-rose-50/20 dark:bg-rose-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 dark:text-white">
                    Nenhum resumo encontrado no Módulo 1 nesta conta
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Envie seus arquivos PDF ou fotos do caderno no Módulo 1 para gerar um resumo e desbloquear a criação de trilhas aqui.
                  </p>
                </div>
                {onOpenModule1 && (
                  <button
                    type="button"
                    onClick={onOpenModule1}
                    className="self-start sm:self-center shrink-0 px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Criar Resumo no Módulo 1 &rarr;
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. COMPLEMENTO / FOCO OPCIONAL SOBRE O RESUMO */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Complemento / Foco da Trilha (opcional)</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                {complementInput.length} caracteres
              </span>
            </label>
            <input
              type="text"
              value={complementInput}
              onChange={(e) => setComplementInput(e.target.value)}
              placeholder="Ex: Enfatizar fórmulas, nível mais desafiador, focar em aplicação prática..."
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          {/* 3. DISCIPLINA (OPCIONAL) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Disciplina da Atividade</span>
            </label>
            <select
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value={AUTO_DETECT_SUBJECT_VALUE}>
                Usar disciplina do resumo selecionado (Recomendado)
              </option>
              {courseSpecificDisciplines.length > 0 && (
                <optgroup label={`Matérias do Curso · ${studentCourseName}`}>
                  {courseSpecificDisciplines.map((sub) => (
                    <option key={`course_${sub}`} value={sub}>
                      {sub}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Matérias Gerais do Sistema">
                {generalDisciplines.map((sub) => (
                  <option key={`gen_${sub}`} value={sub}>
                    {sub}
                  </option>
                ))}
              </optgroup>
            </select>
            {courseSpecificDisciplines.length > 0 && studentCourseColor && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold pt-0.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: studentCourseColor }}
                />
                <span style={{ color: studentCourseColor }}>
                  Curso {studentCourseName} · {courseSpecificDisciplines.length} matéria(s) do curso disponíveis
                </span>
              </div>
            )}
          </div>

          {generationError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{generationError}</span>
            </div>
          )}

          {isGenerating && (
            <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-200">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
                  <span>{generationStepMsg || 'Estruturando trilha com os 4 tipos de atividades...'}</span>
                </span>
                <span>{generationProgress}%</span>
              </div>
              <div className="w-full h-2 bg-amber-200 dark:bg-amber-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${generationProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {hasSelectedSummary
                ? 'Resumo do Módulo 1 pronto para virar trilha interativa.'
                : 'Selecione um resumo salvo do Módulo 1 acima para liberar a geração.'}
            </span>
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 mb-3">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Questões Discursivas
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {includeDiscursive
                      ? "Ativadas: inclui questões abertas nas atividades."
                      : "Desativadas: apenas múltipla escolha, pares e flashcards."}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeDiscursive}
                  onClick={() => setIncludeDiscursive((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    includeDiscursive ? "bg-purple-600" : "bg-slate-300 dark:bg-slate-600"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      includeDiscursive ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            <button
              type="button"
              disabled={isGenerating || !hasSelectedSummary}
              onClick={() => void handleGenerateNewTrail()}
              className="min-h-[46px] px-6 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Gerando Trilha...' : 'Gerar Trilha Interativa'}</span>
            </button>
          </div>
        </div>
      )}

      {/* SELETOR DE TRILHAS CRIADAS PELO ESTUDANTE */}
      {allTrails.length > 0 && activeTrail ? (
        <>
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Suas Trilhas de Atividades ({allTrails.length})</span>
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Salvo no perfil <code className="font-mono">{userEmail}</code>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {allTrails.map((trail) => {
                const isSelected = trail.id === activeTrail.id;
                const doneCount = trail.lessons.filter((l) =>
                  activitiesState.completedLessonIds.includes(l.id)
                ).length;
                const isConfirmingDelete = confirmDeleteTrailId === trail.id;

                return (
                  <div
                    key={trail.id}
                    onClick={() => {
                      if (!isConfirmingDelete) {
                        handleSelectTrail(trail.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && !isConfirmingDelete) {
                        e.preventDefault();
                        handleSelectTrail(trail.id);
                      }
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-amber-400 dark:border-amber-500 bg-amber-50/70 dark:bg-amber-950/25 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-300 dark:hover:border-amber-700'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-amber-700 dark:text-amber-300 truncate">
                          {trail.subject}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-slate-400">Personalizada</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteTrailId(isConfirmingDelete ? null : trail.id);
                            }}
                            title="Apagar trilha"
                            aria-label={`Apagar trilha ${trail.title}`}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {trail.title}
                      </div>
                    </div>

                    {isConfirmingDelete ? (
                      <div
                        className="flex items-center justify-between gap-2 pt-2 border-t border-rose-200 dark:border-rose-900/60 text-[11px]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="font-bold text-rose-700 dark:text-rose-300">
                          Apagar trilha?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteTrail(trail.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTrailId(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span>
                          {doneCount}/{trail.lessons.length} lições
                        </span>
                        <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300 font-bold">
                          <Layers className="w-3.5 h-3.5" />
                          <span>{isSelected ? 'Selecionada' : 'Abrir trilha'}</span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* MAPA DA TRILHA SELECIONADA */}
          <ActivityTrailMap
            trail={activeTrail}
            completedLessonIds={activitiesState.completedLessonIds}
            lessonCompletions={activitiesState.lessonCompletions}
            onStartLesson={(lesson) => setActiveLesson(lesson)}
            onDeleteTrail={handleDeleteTrail}
            onStartExamFromTrail={
              onTakeExamFromTrail
                ? (trail) => onTakeExamFromTrail(buildSummaryTransferFromTrail(trail))
                : undefined
            }
          />
        </>
      ) : !isGeneratorOpen ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-amber-300 dark:border-amber-800/70 p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Nenhuma trilha de atividades criada ainda
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Selecione um dos seus resumos salvos no Módulo 1 para gerar sua primeira trilha interativa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsGeneratorOpen(true)}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Importar Resumo e Gerar Trilha</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};
