import React, { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { NavigationGuideModal } from './components/NavigationGuideModal';
import { HomeView } from './views/HomeView';
import { SummariesView } from './views/SummariesView';
import { VideoLessonView } from './views/VideoLessonView';
import { UploadView } from './views/UploadView';
import { ExamTakerView } from './views/ExamTakerView';
import { ExamResultView } from './views/ExamResultView';
import { ProfileReportView } from './views/ProfileReportView';
import { FlashcardsView } from './views/FlashcardsView';
import { AuthGateView } from './views/auth/AuthGateView';
import { PhotoCorrectionView } from './views/PhotoCorrectionView';
import { EssayCorrectionView } from './views/EssayCorrectionView';

import {
  Exam,
  ExamAttempt,
  EssayCorrectionResult,
  PhotoCorrectionRecord,
  UserProfile,
  StudentSession,
  BetronSummaryTransfer,
  SystemConfigRecord
} from './types';
import { GraduationCap, HelpCircle, FileUp, Sparkles, Shield, Wrench, LogOut } from 'lucide-react';
import { BetronMascot, BetronActionPayload, BetronRestoreButton } from './components/BetronMascot';
import { CetiBrandMark } from './components/CetiBrandMark';
import { AdminPanelModal } from './components/AdminPanelModal';
import {
  databaseService,
  DEFAULT_SYSTEM_CONFIG,
  buildStudentSessionFromUser,
  buildUserProfileFromRecords
} from './services/databaseService';
import {
  getStoredLocalSession,
  getStoredLocalProfile,
  getStoredLocalExams,
  getStoredLocalAttempts,
  getLocalEssayState,
  getLocalPhotoCorrections,
  getStoredStudentAvatar,
  getStoredUserProgress,
  createInitialBlankProfile,
  computeProgressFromAttempts,
  recordRealActivityProgress,
  getLocalDateKey,
  saveLocalExams,
  saveLocalAttempts,
  saveLocalProfileAndSession,
  saveStudentAvatar,
  clearLocalActivation,
  hydrateFromIndexedDb,
  validarAcessoLocal,
  refreshAuthorizedEmails,
  getBetronHiddenPreference,
  saveBetronHiddenPreference,
  isCetiStudentProfile
} from './services/localStorageDb';
import { resolveAccurateExamYear } from './utils/examYear';

export const App: React.FC = () => {
  // Estado da navegação entre abas
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');

  // Hidratação síncrona do armazenamento local isolado por e-mail
  const [studentSession, setStudentSession] = useState<StudentSession | null>(() => getStoredLocalSession());

  const initialEmail = studentSession?.email || null;

  const [exams, setExams] = useState<Exam[]>(() =>
    initialEmail ? getStoredLocalExams(initialEmail) : []
  );
  const [activeExam, setActiveExam] = useState<Exam | null>(() => {
    const storedExams = initialEmail ? getStoredLocalExams(initialEmail) : [];
    return storedExams[0] || null;
  });
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() =>
    initialEmail ? getStoredLocalAttempts(initialEmail) : []
  );
  const [essayHistory, setEssayHistory] = useState<EssayCorrectionResult[]>(() =>
    initialEmail ? getLocalEssayState(initialEmail)?.history || [] : []
  );
  const [photoCorrections, setPhotoCorrections] = useState<PhotoCorrectionRecord[]>(() =>
    initialEmail ? getLocalPhotoCorrections(initialEmail) : []
  );
  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(() => {
    const storedAttempts = initialEmail ? getStoredLocalAttempts(initialEmail) : [];
    return storedAttempts[0] || null;
  });
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    if (!initialEmail) {
      return createInitialBlankProfile();
    }
    const storedProfile = getStoredLocalProfile(initialEmail);
    const storedSession = getStoredLocalSession(initialEmail);
    const storedAttempts = getStoredLocalAttempts(initialEmail);
    const storedEssays = getLocalEssayState(initialEmail)?.history || [];
    const storedPhotoCorrections = getLocalPhotoCorrections(initialEmail);
    const storedProgress = getStoredUserProgress(initialEmail);
    const progress = computeProgressFromAttempts(
      storedAttempts,
      storedEssays,
      storedProgress,
      undefined,
      storedPhotoCorrections
    );
    const recoveredAvatar =
      storedProfile?.avatarUrl ||
      storedSession?.avatarUrl ||
      getStoredStudentAvatar(initialEmail);

    if (storedProfile) {
      return createInitialBlankProfile({
        ...storedProfile,
        email: initialEmail,
        avatarUrl: recoveredAvatar,
        streakDays: progress.streakDays,
        totalExamsTaken: progress.totalExamsTaken,
        totalEssaysTaken: progress.totalEssaysTaken,
        totalPhotoCorrectionsTaken: progress.totalPhotoCorrectionsTaken,
        totalPhotoQuestionsChecked: progress.totalPhotoQuestionsChecked,
        totalPhotoQuestionsCorrect: progress.totalPhotoQuestionsCorrect,
        totalSolvedQuestions: progress.totalSolvedQuestions,
        totalCorrectAnswers: progress.totalCorrectAnswers,
        totalStudySeconds: progress.totalStudySeconds,
        xp: progress.xp,
        overallAccuracy: progress.overallAccuracy,
        averageTimePerQuestionSeconds: progress.averageTimePerQuestionSeconds,
        activityDates: progress.activityDates,
        diagnosticHighlights: progress.diagnosticHighlights
      });
    }

    if (storedSession) {
      return createInitialBlankProfile({
        id: storedSession.id,
        name: storedSession.socialName || storedSession.civilName || storedSession.name,
        civilName: storedSession.civilName,
        socialName: storedSession.socialName,
        isTransPerson: storedSession.isTransPerson,
        technicalCourse: storedSession.technicalCourse,
        accountType: storedSession.accountType,
        planName: storedSession.planName,
        schoolOrPrep: storedSession.schoolName,
        targetGoal: storedSession.targetGoal,
        email: initialEmail,
        avatarUrl: recoveredAvatar,
        streakDays: progress.streakDays,
        totalExamsTaken: progress.totalExamsTaken,
        totalEssaysTaken: progress.totalEssaysTaken,
        totalPhotoCorrectionsTaken: progress.totalPhotoCorrectionsTaken,
        totalPhotoQuestionsChecked: progress.totalPhotoQuestionsChecked,
        totalPhotoQuestionsCorrect: progress.totalPhotoQuestionsCorrect,
        totalSolvedQuestions: progress.totalSolvedQuestions,
        totalCorrectAnswers: progress.totalCorrectAnswers,
        totalStudySeconds: progress.totalStudySeconds,
        xp: progress.xp,
        overallAccuracy: progress.overallAccuracy,
        averageTimePerQuestionSeconds: progress.averageTimePerQuestionSeconds,
        activityDates: progress.activityDates,
        diagnosticHighlights: progress.diagnosticHighlights
      });
    }

    return createInitialBlankProfile({ email: initialEmail });
  });

  // Hidratação assíncrona via IndexedDB isolada pelo e-mail ativo
  const syncEmailWorkspaceFromIdb = React.useCallback((targetEmail: string) => {
    let cancelled = false;
    hydrateFromIndexedDb(targetEmail).then((idb) => {
      if (cancelled || !idb.email) return;
      if (idb.exams && idb.exams.length > 0) {
        setExams((prev) => (prev.length === 0 ? idb.exams! : prev));
        setActiveExam((prev) => prev || idb.exams![0]);
      }
      if (idb.attempts && idb.attempts.length > 0) {
        setAttempts((prev) => (prev.length === 0 ? idb.attempts! : prev));
        setLastAttempt((prev) => prev || idb.attempts![0]);
      }
      if (idb.essays && idb.essays.length > 0) {
        setEssayHistory((prev) => (prev.length === 0 ? idb.essays! : prev));
      }
      if (idb.photoCorrections && idb.photoCorrections.length > 0) {
        setPhotoCorrections((prev) => (prev.length === 0 ? idb.photoCorrections! : prev));
      }
      if (idb.profile || idb.avatarUrl || idb.progress) {
        setUserProfile((prev) =>
          createInitialBlankProfile({
            ...prev,
            ...(idb.profile || {}),
            ...(idb.progress || {}),
            avatarUrl: prev.avatarUrl || idb.avatarUrl
          })
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!studentSession?.email) return;
    return syncEmailWorkspaceFromIdb(studentSession.email);
  }, [studentSession?.email, syncEmailWorkspaceFromIdb]);

  const [systemConfig, setSystemConfig] = useState<SystemConfigRecord>(() =>
    databaseService.getSystemConfigSync()
  );
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [configVersion, setConfigVersion] = useState(0);

  // Revalidação Contínua: verifica integridade da whitelist no localStorage ao carregar, ao navegar ou quando o storage mudar
  const enforceLocalAccessIntegrity = React.useCallback((): boolean => {
    const valid = validarAcessoLocal();
    if (!valid) {
      setStudentSession((prev) => (prev ? null : prev));
      setUserProfile(createInitialBlankProfile());
      setExams([]);
      setActiveExam(null);
      setAttempts([]);
      setEssayHistory([]);
      setPhotoCorrections([]);
      setLastAttempt(null);
      setActiveTab('home');
      return false;
    }
    return true;
  }, []);

  const handleAdminDataChanged = React.useCallback(async () => {
    setConfigVersion((v) => v + 1);
    const cfg = await databaseService.getSystemConfig();
    setSystemConfig(cfg);

    if (!enforceLocalAccessIntegrity()) return;

    const activeEmail = databaseService.getActiveSessionEmailSync();
    if (activeEmail) {
      const [user, progress] = await Promise.all([
        databaseService.getAuthorizedUserByEmail(activeEmail),
        databaseService.getStudentProgress(activeEmail)
      ]);
      if (user && user.ativo) {
        setStudentSession(buildStudentSessionFromUser(user));
        setUserProfile(buildUserProfileFromRecords(user, progress));
      }
    }
  }, [enforceLocalAccessIntegrity]);

  useEffect(() => {
    let cancelled = false;
    databaseService
      .initialize()
      .then(async () => {
        await refreshAuthorizedEmails();
        const cfg = await databaseService.getSystemConfig();
        if (!cancelled) {
          setSystemConfig(cfg || DEFAULT_SYSTEM_CONFIG);
          enforceLocalAccessIntegrity();
        }
      })
      .catch(() => {
        // fallback local permanece operacional
      });
    return () => {
      cancelled = true;
    };
  }, [enforceLocalAccessIntegrity]);

  useEffect(() => {
    enforceLocalAccessIntegrity();
  }, [activeTab, enforceLocalAccessIntegrity]);

  useEffect(() => {
    const handleStorageOrFocusCheck = () => {
      enforceLocalAccessIntegrity();
    };
    window.addEventListener('storage', handleStorageOrFocusCheck);
    window.addEventListener('focus', handleStorageOrFocusCheck);
    return () => {
      window.removeEventListener('storage', handleStorageOrFocusCheck);
      window.removeEventListener('focus', handleStorageOrFocusCheck);
    };
  }, [enforceLocalAccessIntegrity]);

  // Libera registro do Service Worker (PWA) somente quando o e-mail estiver autorizado na whitelist
  useEffect(() => {
    if (!studentSession || !validarAcessoLocal()) return;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        registerSW({ immediate: true });
      })
      .catch(() => {
        // ignore in unsupported contexts
      });
  }, [studentSession]);

  useEffect(() => {
    const handleConfigEvt = () => {
      setSystemConfig(databaseService.getSystemConfigSync());
    };
    const handleProgressEvt = () => {
      const activeEmail = databaseService.getActiveSessionEmailSync();
      if (!activeEmail) return;
      void handleAdminDataChanged();
      setExams(getStoredLocalExams(activeEmail));
      setAttempts(getStoredLocalAttempts(activeEmail));
      setEssayHistory(getLocalEssayState(activeEmail)?.history || []);
      setPhotoCorrections(getLocalPhotoCorrections(activeEmail));
    };
    window.addEventListener('educatron-system-config-updated', handleConfigEvt);
    window.addEventListener('educatron-student-progress-updated', handleProgressEvt);
    return () => {
      window.removeEventListener('educatron-system-config-updated', handleConfigEvt);
      window.removeEventListener('educatron-student-progress-updated', handleProgressEvt);
    };
  }, [handleAdminDataChanged]);

  const isModuleEnabled = React.useCallback(
    (tab: ActiveTab): boolean => {
      if (tab === 'home' || tab === 'exam' || tab === 'results') {
        if (tab === 'exam' || tab === 'results') {
          return systemConfig.modulos_ativos?.upload !== false;
        }
        return true;
      }
      return (systemConfig.modulos_ativos as Record<string, boolean> | undefined)?.[tab] !== false;
    },
    [systemConfig.modulos_ativos]
  );

  useEffect(() => {
    if (!isModuleEnabled(activeTab)) {
      setActiveTab('home');
    }
  }, [activeTab, isModuleEnabled]);

  // Navegação protegida que revalida a integridade antes de abrir qualquer módulo
  const handleProtectedNavigate = (tab: ActiveTab) => {
    if (!enforceLocalAccessIntegrity()) return;
    if (!isModuleEnabled(tab)) return;
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Persistência contínua das provas e histórico de tentativas isolada pelo e-mail ativo
  useEffect(() => {
    if (!studentSession?.email) return;
    saveLocalExams(studentSession.email, exams);
  }, [studentSession?.email, exams]);

  useEffect(() => {
    if (!studentSession?.email) return;
    saveLocalAttempts(studentSession.email, attempts);
  }, [studentSession?.email, attempts]);

  // Função para sair / trocar de conta, limpando apenas a sessão ativa e zerando o estado em memória
  const handleLogout = () => {
    clearLocalActivation();
    setStudentSession(null);
    setUserProfile(createInitialBlankProfile());
    setExams([]);
    setActiveExam(null);
    setAttempts([]);
    setEssayHistory([]);
    setPhotoCorrections([]);
    setLastAttempt(null);
    setFlashcardTopics([]);
    setBetronExamTransfer(null);
    setBetronSummaryTransfer(null);
    setVideoSummaryTransfer(null);
    setQueuedFilesForModule1([]);
    setIsBetronHidden(false);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  
  // Modal do Guia de Uso do Sistema
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Tópicos passados para o módulo de flashcards (ex: ao clicar em "Gerar Flashcards dos Erros")
  const [flashcardTopics, setFlashcardTopics] = useState<string[]>([]);

  // Estados com dados transferidos entre módulos
  const [betronExamTransfer, setBetronExamTransfer] = useState<{
    rawText?: string;
    structuredExam?: any;
    summaryData?: BetronSummaryTransfer;
    transferId: number;
  } | null>(null);
  const [betronSummaryTransfer, setBetronSummaryTransfer] = useState<BetronSummaryTransfer | null>(null);
  const [videoSummaryTransfer, setVideoSummaryTransfer] = useState<BetronSummaryTransfer | null>(null);

  // Estado de visibilidade do mascote Betron (isolado por e-mail)
  const [isBetronHidden, setIsBetronHidden] = useState<boolean>(() =>
    initialEmail ? getBetronHiddenPreference(initialEmail) : false
  );

  const handleBetronHiddenChange = (hidden: boolean) => {
    setIsBetronHidden(hidden);
    if (studentSession?.email) {
      saveBetronHiddenPreference(studentSession.email, hidden);
    }
  };

  // Manipulador de ações transferidas pelo Betron ou entre módulos
  const handleBetronNavigate = (payload: BetronActionPayload) => {
    if (!enforceLocalAccessIntegrity()) return;
    if (payload.targetModule === 'summaries') {
      if (!isModuleEnabled('summaries')) return;
      setActiveTab('summaries');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'videolesson') {
      if (!isModuleEnabled('videolesson')) return;
      if (payload.summaryTransfer) {
        setVideoSummaryTransfer(payload.summaryTransfer);
      }
      setActiveTab('videolesson');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'upload') {
      if (!isModuleEnabled('upload')) return;
      if (payload.examRawText || payload.structuredExam || payload.summaryTransfer) {
        setBetronExamTransfer({
          rawText: payload.examRawText || payload.summaryTransfer?.fullSummaryText,
          structuredExam: payload.structuredExam,
          summaryData: payload.summaryTransfer,
          transferId: payload.transferId || Date.now()
        });
      }
      setActiveTab('upload');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'flashcards') {
      if (!isModuleEnabled('flashcards')) return;
      if (payload.summaryTransfer) {
        setBetronSummaryTransfer(payload.summaryTransfer);
        setFlashcardTopics([payload.summaryTransfer.topic]);
      } else if (payload.flashcardTopic) {
        setFlashcardTopics([payload.flashcardTopic]);
      }
      setActiveTab('flashcards');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'history') {
      if (!isModuleEnabled('profile')) return;
      setActiveTab('profile');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'photocorrection') {
      if (!isModuleEnabled('photocorrection')) return;
      setActiveTab('photocorrection');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (payload.targetModule === 'essays') {
      if (!isModuleEnabled('essays')) return;
      setActiveTab('essays');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Quando o aluno escolhe uma prova no catálogo ou lista
  const handleSelectExamToTake = (exam: Exam) => {
    if (!enforceLocalAccessIntegrity()) return;
    setActiveExam(exam);
    setActiveTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Quando o Módulo 4 (Geração de Provas) finaliza a extração do documento
  const handleExamReadyFromUpload = (newExam: Exam) => {
    if (!enforceLocalAccessIntegrity()) return;
    setExams((prev) => [newExam, ...prev]);
    setActiveExam(newExam);
    setActiveTab('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const applyProgressToProfile = (computedProgress: ReturnType<typeof computeProgressFromAttempts>) => {
    setUserProfile((prev) => {
      const updatedProfile: UserProfile = {
        ...prev,
        streakDays: computedProgress.streakDays,
        totalExamsTaken: computedProgress.totalExamsTaken,
        totalEssaysTaken: computedProgress.totalEssaysTaken,
        totalPhotoCorrectionsTaken: computedProgress.totalPhotoCorrectionsTaken,
        totalPhotoQuestionsChecked: computedProgress.totalPhotoQuestionsChecked,
        totalPhotoQuestionsCorrect: computedProgress.totalPhotoQuestionsCorrect,
        totalSolvedQuestions: computedProgress.totalSolvedQuestions,
        totalCorrectAnswers: computedProgress.totalCorrectAnswers,
        totalStudySeconds: computedProgress.totalStudySeconds,
        xp: computedProgress.xp,
        overallAccuracy: computedProgress.overallAccuracy,
        averageTimePerQuestionSeconds: computedProgress.averageTimePerQuestionSeconds,
        activityDates: computedProgress.activityDates,
        diagnosticHighlights: computedProgress.diagnosticHighlights
      };
      saveLocalProfileAndSession(studentSession, updatedProfile);
      return updatedProfile;
    });
  };

  // Quando a resolução da prova é finalizada dentro do Módulo 4 (Geração de Provas)
  const handleFinishExamAttempt = (newAttempt: ExamAttempt) => {
    const nextAttempts = [newAttempt, ...attempts];
    setLastAttempt(newAttempt);
    setAttempts(nextAttempts);

    // Recalcula todas as estatísticas reais e ofensiva consecutiva após atividade real no dia
    const computedProgress = recordRealActivityProgress(studentSession?.email, {
      attempts: nextAttempts,
      essays: essayHistory,
      photoCorrections,
      activityDateKey: getLocalDateKey(newAttempt.date) || getLocalDateKey()
    });
    applyProgressToProfile(computedProgress);

    setActiveTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Apaga uma prova do Banco de Provas & Simulados do aluno
  const handleDeleteExam = (examId: string) => {
    const nextExams = exams.filter((e) => e.id !== examId);
    setExams(nextExams);
    if (activeExam?.id === examId) {
      setActiveExam(nextExams[0] || null);
    }
  };

  // Apaga um registro de prova realizada no histórico e recalcula métricas
  const handleDeleteAttempt = (attemptId: string) => {
    const nextAttempts = attempts.filter((a) => a.id !== attemptId);
    setAttempts(nextAttempts);
    if (lastAttempt?.id === attemptId) {
      setLastAttempt(nextAttempts[0] || null);
    }
    const storedProgress = studentSession?.email
      ? getStoredUserProgress(studentSession.email)
      : null;
    const computedProgress = computeProgressFromAttempts(
      nextAttempts,
      essayHistory,
      storedProgress,
      undefined,
      photoCorrections
    );
    applyProgressToProfile(computedProgress);
  };

  // Quando o Módulo 5 (Correção Orientada por Foto) salva uma análise via Gemini Vision
  const handlePhotoCorrectionCompleted = (
    _savedRecord: PhotoCorrectionRecord,
    nextHistory: PhotoCorrectionRecord[],
    _studySeconds: number
  ) => {
    setPhotoCorrections(nextHistory);
    const storedProgress = studentSession?.email
      ? getStoredUserProgress(studentSession.email)
      : null;
    const computedProgress = computeProgressFromAttempts(
      attempts,
      essayHistory,
      storedProgress,
      undefined,
      nextHistory
    );
    applyProgressToProfile(computedProgress);
  };

  // Apaga uma correção por foto salva no histórico e recalcula métricas no Diagnóstico
  const handleDeletePhotoCorrection = (correctionId: string) => {
    const nextHistory = photoCorrections.filter((item) => item.id !== correctionId);
    setPhotoCorrections(nextHistory);
    if (studentSession?.email) {
      void databaseService.deletePhotoCorrection(studentSession.email, correctionId);
    }
    const storedProgress = studentSession?.email
      ? getStoredUserProgress(studentSession.email)
      : null;
    const computedProgress = computeProgressFromAttempts(
      attempts,
      essayHistory,
      storedProgress,
      undefined,
      nextHistory
    );
    applyProgressToProfile(computedProgress);
  };

  // Quando o Módulo 6 (Redação Betron) finaliza uma correção real de redação
  const handleEssayCompleted = (
    _result: EssayCorrectionResult,
    nextEssayHistory: EssayCorrectionResult[],
    studySeconds: number
  ) => {
    setEssayHistory(nextEssayHistory);
    const computedProgress = recordRealActivityProgress(studentSession?.email, {
      attempts,
      essays: nextEssayHistory,
      photoCorrections,
      studySecondsDelta: studySeconds,
      activityDateKey: getLocalDateKey()
    });
    applyProgressToProfile(computedProgress);
  };

  // Quando o Módulo 3 (Atividades) registra prática real na Sessão de Atividades
  const handleFlashcardActivity = (studySeconds: number, xpEarned = 0) => {
    const computedProgress = recordRealActivityProgress(studentSession?.email, {
      attempts,
      essays: essayHistory,
      photoCorrections,
      studySecondsDelta: studySeconds,
      flashcardActivityDelta: 1,
      activityXpDelta: xpEarned,
      activityDateKey: getLocalDateKey()
    });
    applyProgressToProfile(computedProgress);
  };

  // Redirecionamento para Flashcards focado nos erros do simulado
  const handleGenerateFlashcardsForMistakes = (topics: string[]) => {
    setFlashcardTopics(topics);
    setActiveTab('flashcards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Provas oficiais globais definidas no Painel ADM + provas próprias do aluno
  const mergedExams = React.useMemo(() => {
    const globalList = Array.isArray(systemConfig.provas_globais) ? systemConfig.provas_globais : [];
    const seen = new Set<string>();
    const combined: Exam[] = [];
    for (const ex of [...globalList, ...exams]) {
      if (!ex?.id || seen.has(ex.id)) continue;
      seen.add(ex.id);
      combined.push(ex);
    }
    return combined;
  }, [systemConfig.provas_globais, exams]);

  // Revisar uma tentativa antiga do histórico no Perfil
  const handleReviewAttempt = (attempt: ExamAttempt) => {
    setLastAttempt(attempt);
    const matchedExam: Exam =
      mergedExams.find((e) => e.id === attempt.examId) ||
      mergedExams[0] || {
        id: attempt.examId,
        title: attempt.examTitle,
        category: attempt.category,
        year: resolveAccurateExamYear({
          uploadDate: attempt.date,
          title: attempt.examTitle,
          id: attempt.examId,
          category: attempt.category
        }),
        institution: 'Simulado Registrado',
        totalQuestions: attempt.totalQuestions,
        durationMinutes: Math.max(10, Math.round(attempt.timeSpentSeconds / 60)),
        uploadDate: attempt.date,
        status: 'pronto',
        questions: Object.values(attempt.answers || {}).map((ans, idx) => ({
          id: ans.questionId || `q_${idx + 1}`,
          number: idx + 1,
          text: `Questão ${idx + 1}`,
          subject: attempt.performanceBySubject?.[0]?.subject || 'Geral',
          topic: attempt.performanceByTopic?.[0]?.topic || 'Revisão',
          type: ans.selectedOption ? 'multiple_choice' : 'discursive',
          correctAnswer: ans.selectedOption || '',
          explanation: ans.feedback || '',
          difficulty: 'Médio'
        }))
      };
    setActiveExam(matchedExam);
    setActiveTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Atualizar foto do estudante a partir do perfil (isolada por e-mail)
  const handleUpdateStudentAvatar = (avatarUrl?: string) => {
    const nextSession = studentSession ? { ...studentSession, avatarUrl } : null;
    if (nextSession) {
      setStudentSession(nextSession);
    }

    setUserProfile((prev) => {
      const updatedProfile: UserProfile = {
        ...prev,
        avatarUrl
      };
      saveLocalProfileAndSession(nextSession, updatedProfile);
      if (nextSession?.email || prev.email) {
        saveStudentAvatar(nextSession?.email || prev.email, avatarUrl);
      }
      return updatedProfile;
    });
  };

  // Arquivos aguardando processamento via drag & drop global (roteados exclusivamente para o Módulo 1)
  const [queuedFilesForModule1, setQueuedFilesForModule1] = useState<File[]>([]);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);

  // Manipuladores globais para capturar PDFs/fotos e enviá-los exclusivamente para o Módulo 1
  const handleGlobalDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isGlobalDragging) setIsGlobalDragging(true);
  };

  const handleGlobalDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Apenas desativa se saiu da tela principal
    if (e.currentTarget === e.target) {
      setIsGlobalDragging(false);
    }
  };

  const handleGlobalDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsGlobalDragging(false);

    if (!enforceLocalAccessIntegrity()) return;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const validFiles = Array.from(files).filter(
        (f) =>
          f.type === 'application/pdf' ||
          f.name.toLowerCase().endsWith('.pdf') ||
          f.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|heic|heif)$/i.test(f.name)
      );
      if (validFiles.length > 0) {
        setQueuedFilesForModule1(validFiles);
        setActiveTab('summaries');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // Blindagem DOM: Provas, Flashcards, Redação e Betron só são montados após validarAcessoLocal() retornar true
  const acessoAutorizado = Boolean(studentSession) && validarAcessoLocal();
  if (!acessoAutorizado) {
    return (
      <div className="relative min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
        <AuthGateView
          configRefreshKey={configVersion}
          onOpenAdmin={() => setIsAdminModalOpen(true)}
          onStudentLoginSuccess={(session, profileUpdates) => {
            if (!validarAcessoLocal()) {
              handleLogout();
              return;
            }
            const userExams = getStoredLocalExams(session.email);
            const userAttempts = getStoredLocalAttempts(session.email);
            const userEssays = getLocalEssayState(session.email)?.history || [];
            const userPhotoCorrections = getLocalPhotoCorrections(session.email);
            const storedProgress = getStoredUserProgress(session.email);
            const userProgress = computeProgressFromAttempts(
              userAttempts,
              userEssays,
              storedProgress,
              undefined,
              userPhotoCorrections
            );

            setStudentSession(session);
            setExams(userExams);
            setActiveExam(userExams[0] || null);
            setAttempts(userAttempts);
            setEssayHistory(userEssays);
            setPhotoCorrections(userPhotoCorrections);
            setLastAttempt(userAttempts[0] || null);
            setIsBetronHidden(getBetronHiddenPreference(session.email));
            setFlashcardTopics([]);
            setBetronExamTransfer(null);
            setBetronSummaryTransfer(null);
            setVideoSummaryTransfer(null);
            setQueuedFilesForModule1([]);

            const mergedProfile = createInitialBlankProfile({
              ...profileUpdates,
              id: session.id,
              email: session.email,
              avatarUrl: profileUpdates?.avatarUrl ?? session.avatarUrl,
              streakDays: userProgress.streakDays,
              totalExamsTaken: userProgress.totalExamsTaken,
              totalEssaysTaken: userProgress.totalEssaysTaken,
              totalPhotoCorrectionsTaken: userProgress.totalPhotoCorrectionsTaken,
              totalPhotoQuestionsChecked: userProgress.totalPhotoQuestionsChecked,
              totalPhotoQuestionsCorrect: userProgress.totalPhotoQuestionsCorrect,
              totalSolvedQuestions: userProgress.totalSolvedQuestions,
              totalCorrectAnswers: userProgress.totalCorrectAnswers,
              totalStudySeconds: userProgress.totalStudySeconds,
              xp: userProgress.xp,
              overallAccuracy: userProgress.overallAccuracy,
              averageTimePerQuestionSeconds: userProgress.averageTimePerQuestionSeconds,
              activityDates: userProgress.activityDates,
              diagnosticHighlights: userProgress.diagnosticHighlights
            });
            saveLocalProfileAndSession(session, mergedProfile);
            setUserProfile(mergedProfile);
            setActiveTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        <AdminPanelModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          onDataChanged={() => void handleAdminDataChanged()}
        />
      </div>
    );
  }

  if (systemConfig.modo_manutencao) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center border border-amber-500/30">
            <Wrench className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {systemConfig.nome_sistema || 'EducaTron'} &middot; Manutenção Programada
            </div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              Sistema em Atualização
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {systemConfig.mensagem_manutencao ||
                'O sistema está passando por uma rápida atualização administrativa. Tente novamente em alguns instantes.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair da Conta</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Administração</span>
            </button>
          </div>
        </div>
        <AdminPanelModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          onDataChanged={() => void handleAdminDataChanged()}
        />
      </div>
    );
  }

  return (
    <div 
      onDragOver={handleGlobalDragOver}
      onDragLeave={handleGlobalDragLeave}
      onDrop={handleGlobalDrop}
      className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-primary-600 selection:text-white relative transition-colors duration-200"
    >
      {/* Overlay Visual quando um arquivo é arrastado sobre a janela */}
      {isGlobalDragging && (
        <div className="fixed inset-0 z-50 bg-primary-950/75 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-white p-8 sm:p-12 rounded-3xl border-4 border-dashed border-primary-600 shadow-2xl text-center max-w-lg space-y-4 animate-in zoom-in-95">
            <div className="w-20 h-20 bg-primary-50 text-primary-600 rounded-3xl mx-auto flex items-center justify-center shadow-inner">
              <GraduationCap className="w-10 h-10 animate-bounce" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900">Solte seu material no Módulo 1!</h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                O {systemConfig.nome_sistema || 'EducaTron'} enviará seus arquivos <strong>PDF</strong> ou <strong>fotos</strong> para o <strong>Módulo 1 (Resumos)</strong> estruturar o conteúdo com o Betron.
              </p>
            </div>
            <div className="inline-block px-4 py-1.5 rounded-full bg-rose-50 text-[#800020] font-bold text-xs">
              Envio Exclusivo no Módulo 1 · Resumos Estruturados
            </div>
          </div>
        </div>
      )}

      {/* Barra de Navegação Superior */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleProtectedNavigate}
        userProfile={userProfile}
        systemConfig={systemConfig}
        onOpenGuide={() => setIsGuideOpen(true)}
        hasActiveExam={!!activeExam}
        hasLastResult={!!lastAttempt}
        onLogoutStudent={handleLogout}
        isPwaAuthorized={acessoAutorizado}
      />

      {/* Conteúdo Principal Dinâmico por Aba */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8">
        
        {activeTab === 'home' && (
          <HomeView
            exams={mergedExams}
            userEmail={studentSession!.email}
            userProfile={userProfile}
            systemConfig={systemConfig}
            avisoGeral={systemConfig.aviso_geral}
            onSelectExam={handleSelectExamToTake}
            onDeleteExam={handleDeleteExam}
            onNavigate={handleProtectedNavigate}
            onOpenGuide={() => setIsGuideOpen(true)}
            onSendSummaryToModule2={(transfer) =>
              handleBetronNavigate({
                targetModule: 'videolesson',
                summaryTransfer: transfer,
                transferId: transfer.transferId
              })
            }
            onSendSummaryToModule3={(transfer) =>
              handleBetronNavigate({
                targetModule: 'flashcards',
                summaryTransfer: transfer,
                transferId: transfer.transferId
              })
            }
            onSendSummaryToModule4={(transfer) =>
              handleBetronNavigate({
                targetModule: 'upload',
                summaryTransfer: transfer,
                examRawText: transfer.fullSummaryText,
                transferId: transfer.transferId
              })
            }
          />
        )}

        {activeTab === 'summaries' && (
          <SummariesView
            key={`sum_${studentSession!.email}`}
            userEmail={studentSession!.email}
            userProfile={userProfile}
            systemConfig={systemConfig}
            initialFiles={queuedFilesForModule1}
            onConsumeInitialFiles={() => setQueuedFilesForModule1([])}
            onSendToModule2={(transfer) =>
              handleBetronNavigate({
                targetModule: 'videolesson',
                summaryTransfer: transfer,
                transferId: transfer.transferId
              })
            }
            onSendToModule3={(transfer) =>
              handleBetronNavigate({
                targetModule: 'flashcards',
                summaryTransfer: transfer,
                transferId: transfer.transferId
              })
            }
            onSendToModule4={(transfer) =>
              handleBetronNavigate({
                targetModule: 'upload',
                summaryTransfer: transfer,
                examRawText: transfer.fullSummaryText,
                transferId: transfer.transferId
              })
            }
          />
        )}

        {activeTab === 'videolesson' && (
          <VideoLessonView
            key={`vl_${studentSession!.email}`}
            userEmail={studentSession!.email}
            initialSummaryTransfer={videoSummaryTransfer}
            onOpenModule1={() => handleProtectedNavigate('summaries')}
            onCompleteLessonAndGoToModule3={(transfer) =>
              handleBetronNavigate({
                targetModule: 'flashcards',
                summaryTransfer: transfer,
                transferId: transfer.transferId
              })
            }
          />
        )}

        {activeTab === 'upload' && (
          <UploadView
            userEmail={studentSession!.email}
            exams={mergedExams}
            onSelectExam={handleSelectExamToTake}
            onDeleteExam={handleDeleteExam}
            onOpenModule1={() => handleProtectedNavigate('summaries')}
            initialRawText={betronExamTransfer?.rawText || null}
            initialTransfer={betronExamTransfer}
            activeExam={activeExam}
            lastAttempt={lastAttempt}
            onResumeActiveExam={() => handleProtectedNavigate('exam')}
            onViewLastResult={() => handleProtectedNavigate('results')}
            onExamReady={(newExam) => {
              setBetronExamTransfer(null);
              handleExamReadyFromUpload(newExam);
            }}
          />
        )}

        {activeTab === 'exam' && (
          activeExam ? (
            <ExamTakerView
              exam={activeExam}
              onFinishExam={handleFinishExamAttempt}
              onCancel={() => handleProtectedNavigate('upload')}
            />
          ) : (
            <div className="max-w-2xl mx-auto my-8 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center border border-purple-100 dark:border-purple-900">
                <FileUp className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Nenhuma prova ativa no momento
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Importe um resumo do Módulo 1 no Módulo 4 (Provas &amp; Simulados) para gerar uma prova e começar a resolver questões.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleProtectedNavigate('upload')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <FileUp className="w-4 h-4" />
                  <span>Gerar ou Enviar Prova (Módulo 4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleProtectedNavigate('essays')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-slate-200" />
                  <span>Ir para Redação Betron</span>
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === 'results' && lastAttempt && activeExam && (
          <ExamResultView
            attempt={lastAttempt}
            exam={activeExam}
            onRetake={() => handleProtectedNavigate('exam')}
            onNavigateToProfile={() => handleProtectedNavigate('profile')}
            onGenerateFlashcardsForMistakes={handleGenerateFlashcardsForMistakes}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileReportView
            userProfile={userProfile}
            attempts={attempts}
            essayHistory={essayHistory}
            photoCorrectionHistory={photoCorrections}
            onReviewAttempt={handleReviewAttempt}
            onDeleteAttempt={handleDeleteAttempt}
            onDeletePhotoCorrection={handleDeletePhotoCorrection}
            onLogout={handleLogout}
            onUpdateAvatar={handleUpdateStudentAvatar}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            key={`fc_${studentSession!.email}`}
            userEmail={studentSession!.email}
            userProfile={userProfile}
            systemConfig={systemConfig}
            initialTopics={flashcardTopics}
            initialSummaryTransfer={betronSummaryTransfer}
            onFlashcardActivity={handleFlashcardActivity}
            onOpenModule1={() => handleProtectedNavigate('summaries')}
            onTakeExamFromTrail={(summaryTransfer) =>
              handleBetronNavigate({
                targetModule: 'upload',
                summaryTransfer,
                examRawText: summaryTransfer.fullSummaryText,
                transferId: summaryTransfer.transferId
              })
            }
          />
        )}

        {activeTab === 'photocorrection' && (
          <PhotoCorrectionView
            key={`photo_${studentSession!.email}`}
            userEmail={studentSession!.email}
            userProfile={userProfile}
            systemConfig={systemConfig}
            history={photoCorrections}
            onCorrectionCompleted={handlePhotoCorrectionCompleted}
            onDeleteCorrection={handleDeletePhotoCorrection}
            onOpenDiagnostic={() => handleProtectedNavigate('profile')}
          />
        )}

        {activeTab === 'essays' && (
          <EssayCorrectionView
            key={`essay_${studentSession!.email}`}
            userEmail={studentSession!.email}
            onBackToHome={() => handleProtectedNavigate('home')}
            onEssayCompleted={handleEssayCompleted}
          />
        )}

      </main>

      {/* Mascote Assistente Betron (Besouro-Robô) */}
      {systemConfig.recursos_ativos?.betron_mascot !== false && (
        <BetronMascot
          key={`betron_${studentSession!.email}`}
          userEmail={studentSession!.email}
          userProfile={userProfile}
          onNavigateToModule={handleBetronNavigate}
          isHidden={isBetronHidden}
          onHiddenChange={handleBetronHiddenChange}
        />
      )}

      {/* Modal Interativo do Guia de Navegação */}
      <NavigationGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onNavigate={handleProtectedNavigate}
      />

      {/* Painel do Administrador (Discreto e Protegido por Senha) */}
      <AdminPanelModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onDataChanged={() => void handleAdminDataChanged()}
      />

      {/* Rodapé do Sistema */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6 sm:py-8 mt-8 sm:mt-12 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <CetiBrandMark size="xs" />
            <span className="font-black text-[#800020] dark:text-[#ff1f3d] dark:drop-shadow-[0_0_10px_rgba(255,31,61,0.65)] educatron-brand-title transition-all">
              {systemConfig.nome_sistema || 'EducaTron'}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              —{' '}
              {isCetiStudentProfile(userProfile)
                ? systemConfig.nome_escola || 'CETI Governador Alberto Tavares Silva'
                : systemConfig.subtitulo_sistema || 'Sistema de Estudos Inteligente'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 text-slate-500">
            <button
              onClick={() => setIsGuideOpen(true)}
              className="hover:text-primary-600 dark:hover:text-primary-400 flex items-center gap-1 font-medium transition-colors cursor-pointer py-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Guia de Navegação</span>
            </button>
            <span className="hidden sm:inline">•</span>
            <span className="text-slate-400 hidden sm:inline">
              {systemConfig.rodape_tags || 'ENEM • FUVEST • Concursos • OBMEP'}
            </span>
            {isBetronHidden && systemConfig.recursos_ativos?.betron_mascot !== false && (
              <>
                <span className="hidden sm:inline">•</span>
                <BetronRestoreButton onClick={() => handleBetronHiddenChange(false)} />
              </>
            )}
            <span className="hidden sm:inline">•</span>
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              className="hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 text-slate-400 font-medium transition-colors cursor-pointer py-1"
            >
              <Shield className="w-3 h-3" />
              <span>Administração</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;

