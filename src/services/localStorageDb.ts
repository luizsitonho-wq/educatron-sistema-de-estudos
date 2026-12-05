import {
  ActivitiesStorageState,
  EssayCorrectionResult,
  EssayExamModel,
  Exam,
  ExamAttempt,
  PhotoCorrectionRecord,
  StudentSession,
  UserProfile
} from '../types';
import {
  EMAILS_AUTORIZADOS,
  UNAUTHORIZED_EMAIL_MESSAGE,
  normalizeAuthorizedEmail,
  isEmailAuthorized,
  refreshAuthorizedEmails,
  getAllAuthorizedEmails
} from '../config/authorizedEmails';
import {
  databaseService,
  buildStudentSessionFromUser,
  buildUserProfileFromRecords,
  computeConsecutiveStreak,
  computeStudentMetrics,
  createEmptyActivitiesState,
  createEmptyStudentProgressRecord,
  getLocalDateKey,
  isCetiStudentProfile,
  normalizeDbEmail
} from './databaseService';
import { resolveAccurateExamYear } from '../utils/examYear';

export {
  EMAILS_AUTORIZADOS,
  UNAUTHORIZED_EMAIL_MESSAGE,
  normalizeAuthorizedEmail,
  isEmailAuthorized,
  refreshAuthorizedEmails,
  getAllAuthorizedEmails,
  isCetiStudentProfile,
  getLocalDateKey,
  computeConsecutiveStreak,
  createEmptyActivitiesState
};

export interface UserProgressRecord {
  streakDays: number;
  totalExamsTaken: number;
  totalEssaysTaken: number;
  totalPhotoCorrectionsTaken?: number;
  totalPhotoQuestionsChecked?: number;
  totalPhotoQuestionsCorrect?: number;
  totalSolvedQuestions: number;
  totalCorrectAnswers: number;
  totalStudySeconds: number;
  extraStudySeconds?: number;
  flashcardActivitiesCount?: number;
  activityXp?: number;
  xp: number;
  overallAccuracy: number;
  averageTimePerQuestionSeconds: number;
  activityDates: string[];
  lastActivityDate?: string;
  diagnosticHighlights: {
    strengths: string[];
    weaknesses: string[];
    criticalAction: string;
  };
}

export interface EssayStorageState {
  draftText: string;
  examModel: EssayExamModel;
  selectedThemeId: string;
  isCustomTheme: boolean;
  customThemeTitle: string;
  lastCorrectionResult: EssayCorrectionResult | null;
  history: EssayCorrectionResult[];
  updatedAt?: string;
}

export function createEmptyProgress(): UserProgressRecord {
  return computeStudentMetrics(createEmptyStudentProgressRecord(''));
}

export function createInitialBlankProfile(overrides?: Partial<UserProfile>): UserProfile {
  const emptyProgress = createEmptyProgress();
  const isExternal =
    overrides?.tipo_usuario === 'externo' ||
    overrides?.accountType === 'paid_subscriber' ||
    (overrides?.technicalCourse || '').toLowerCase() === 'externo';
  const isCeti =
    overrides?.tipo_usuario === 'ceti' ||
    (!isExternal && overrides?.accountType === 'ceti_student');

  const defaultSchool = isExternal
    ? 'Estudante Externo'
    : isCeti
    ? 'CETI Governador Alberto Tavares Silva'
    : 'Sistema EducaTron';

  return {
    id: overrides?.id || `usr_${Date.now().toString(36)}`,
    name: overrides?.name || 'Estudante',
    email: overrides?.email || '',
    targetGoal: overrides?.targetGoal || 'ENEM & Vestibulares',
    schoolOrPrep: overrides?.schoolOrPrep || defaultSchool,
    accountType: overrides?.accountType,
    tipo_usuario: overrides?.tipo_usuario ?? (isCeti ? 'ceti' : isExternal ? 'externo' : undefined),
    planName: overrides?.planName,
    avatarUrl: overrides?.avatarUrl,
    civilName: overrides?.civilName,
    socialName: overrides?.socialName,
    isTransPerson: overrides?.isTransPerson,
    technicalCourse: overrides?.technicalCourse,
    streakDays: overrides?.streakDays ?? emptyProgress.streakDays,
    totalExamsTaken: overrides?.totalExamsTaken ?? emptyProgress.totalExamsTaken,
    totalEssaysTaken: overrides?.totalEssaysTaken ?? emptyProgress.totalEssaysTaken,
    totalPhotoCorrectionsTaken:
      overrides?.totalPhotoCorrectionsTaken ?? emptyProgress.totalPhotoCorrectionsTaken,
    totalPhotoQuestionsChecked:
      overrides?.totalPhotoQuestionsChecked ?? emptyProgress.totalPhotoQuestionsChecked,
    totalPhotoQuestionsCorrect:
      overrides?.totalPhotoQuestionsCorrect ?? emptyProgress.totalPhotoQuestionsCorrect,
    totalSolvedQuestions: overrides?.totalSolvedQuestions ?? emptyProgress.totalSolvedQuestions,
    totalCorrectAnswers: overrides?.totalCorrectAnswers ?? emptyProgress.totalCorrectAnswers,
    totalStudySeconds: overrides?.totalStudySeconds ?? emptyProgress.totalStudySeconds,
    xp: overrides?.xp ?? emptyProgress.xp,
    overallAccuracy: overrides?.overallAccuracy ?? emptyProgress.overallAccuracy,
    averageTimePerQuestionSeconds:
      overrides?.averageTimePerQuestionSeconds ?? emptyProgress.averageTimePerQuestionSeconds,
    activityDates: overrides?.activityDates ?? emptyProgress.activityDates,
    diagnosticHighlights: overrides?.diagnosticHighlights ?? emptyProgress.diagnosticHighlights
  };
}

export function computeProgressFromAttempts(
  attempts: ExamAttempt[],
  essays: EssayCorrectionResult[] = [],
  existingProgress?: UserProgressRecord | null,
  referenceDateKey?: string,
  photoCorrections: PhotoCorrectionRecord[] = []
): UserProgressRecord {
  const record = createEmptyStudentProgressRecord('');
  record.historico_simulados = Array.isArray(attempts) ? attempts : [];
  record.historico_redacoes = Array.isArray(essays) ? essays : [];
  record.historico_correcoes_foto = Array.isArray(photoCorrections) ? photoCorrections : [];
  record.historico_atividades.studyStats = {
    extraStudySeconds: existingProgress?.extraStudySeconds || 0,
    flashcardActivitiesCount: existingProgress?.flashcardActivitiesCount || 0,
    activityXp: existingProgress?.activityXp || 0,
    activityDates: existingProgress?.activityDates || []
  };
  return computeStudentMetrics(record, referenceDateKey);
}

export function validarAcessoLocal(): boolean {
  return databaseService.isCurrentSessionValidSync();
}

export function getStoredLocalSession(email?: string | null): StudentSession | null {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return null;
  if (!email && !databaseService.isCurrentSessionValidSync()) return null;
  const user = databaseService.getAuthorizedUserSync(targetEmail);
  if (!user || !user.ativo) return null;
  return buildStudentSessionFromUser(user);
}

export function getStoredLocalProfile(email?: string | null): UserProfile | null {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return null;
  const user = databaseService.getAuthorizedUserSync(targetEmail);
  if (!user) return null;
  const progress = databaseService.getStudentProgressSync(targetEmail);
  return buildUserProfileFromRecords(user, progress);
}

export function getStoredUserProgress(email?: string | null): UserProgressRecord | null {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return null;
  return computeStudentMetrics(databaseService.getStudentProgressSync(targetEmail));
}

export function recordRealActivityProgress(
  email: string | null | undefined,
  options?: {
    attempts?: ExamAttempt[];
    essays?: EssayCorrectionResult[];
    photoCorrections?: PhotoCorrectionRecord[];
    studySecondsDelta?: number;
    flashcardActivityDelta?: number;
    activityXpDelta?: number;
    activityDateKey?: string;
  }
): UserProgressRecord {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  const dateKey = options?.activityDateKey || getLocalDateKey();

  if (!targetEmail) {
    const temp = createEmptyStudentProgressRecord('');
    temp.historico_simulados = options?.attempts || [];
    temp.historico_redacoes = options?.essays || [];
    temp.historico_correcoes_foto = options?.photoCorrections || [];
    temp.historico_atividades.studyStats = {
      extraStudySeconds: options?.studySecondsDelta || 0,
      flashcardActivitiesCount: options?.flashcardActivityDelta || 0,
      activityXp: options?.activityXpDelta || 0,
      activityDates: dateKey ? [dateKey] : []
    };
    return computeStudentMetrics(temp, dateKey);
  }

  const cur = databaseService.getStudentProgressSync(targetEmail);
  const nextStats = {
    ...(cur.historico_atividades?.studyStats || {}),
    extraStudySeconds:
      (cur.historico_atividades?.studyStats?.extraStudySeconds || 0) +
      Math.max(0, options?.studySecondsDelta || 0),
    flashcardActivitiesCount:
      (cur.historico_atividades?.studyStats?.flashcardActivitiesCount || 0) +
      Math.max(0, options?.flashcardActivityDelta || 0),
    activityXp:
      (cur.historico_atividades?.studyStats?.activityXp || 0) +
      Math.max(0, options?.activityXpDelta || 0),
    activityDates: Array.from(
      new Set([
        ...(cur.historico_atividades?.studyStats?.activityDates || []),
        ...(dateKey ? [dateKey] : [])
      ])
    ).sort()
  };

  const previewRecord = {
    ...cur,
    historico_simulados: options?.attempts ?? cur.historico_simulados,
    historico_redacoes: options?.essays ?? cur.historico_redacoes,
    historico_correcoes_foto: options?.photoCorrections ?? cur.historico_correcoes_foto,
    historico_atividades: {
      ...cur.historico_atividades,
      studyStats: nextStats
    }
  };

  void databaseService.saveStudentProgress(targetEmail, previewRecord);
  return computeStudentMetrics(previewRecord, dateKey);
}

export function saveLocalProfileAndSession(
  session: StudentSession | null,
  profile: UserProfile
): void {
  const targetEmail = normalizeDbEmail(session?.email || profile.email);
  if (!targetEmail) return;
  const existing = databaseService.getAuthorizedUserSync(targetEmail);
  if (!existing) return;

  void databaseService.upsertAuthorizedUser({
    ...existing,
    nome_civil: profile.civilName || existing.nome_civil || profile.name,
    nome_social: profile.socialName,
    foto: profile.avatarUrl ?? session?.avatarUrl ?? existing.foto,
    objetivo: profile.targetGoal || existing.objetivo,
    curso_tecnico: profile.technicalCourse || existing.curso_tecnico,
    serie: session?.gradeOrClass || existing.serie,
    turno: session?.shift || existing.turno
  });
}

export function clearLocalActivation(): void {
  databaseService.setActiveSessionEmailSync(null);
}

export function getStoredStudentAvatar(email?: string | null): string | undefined {
  return databaseService.getAuthorizedUserSync(email)?.foto;
}

export function saveStudentAvatar(email: string, avatarUrl?: string): void {
  void databaseService.updateStudentAvatar(email, avatarUrl);
}

export function getStoredLocalExams(email?: string | null): Exam[] {
  const progress = databaseService.getStudentProgressSync(email);
  return Array.isArray(progress.historico_atividades?.customExams)
    ? progress.historico_atividades.customExams.map((exam) => ({
        ...exam,
        year: resolveAccurateExamYear({
          rawYear: exam?.year,
          title: exam?.title,
          sourceFileName: exam?.sourceFileName,
          uploadDate: exam?.uploadDate,
          id: exam?.id,
          institution: exam?.institution,
          category: exam?.category
        })
      }))
    : [];
}

export function saveLocalExams(email: string | null | undefined, exams: Exam[]): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveStudentCustomExams(targetEmail, exams);
}

export function getStoredLocalAttempts(email?: string | null): ExamAttempt[] {
  const progress = databaseService.getStudentProgressSync(email);
  return Array.isArray(progress.historico_simulados) ? progress.historico_simulados : [];
}

export function saveLocalAttempts(email: string | null | undefined, attempts: ExamAttempt[]): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveStudentProgress(targetEmail, (cur) => ({
    ...cur,
    historico_simulados: attempts
  }));
}

export function getLocalEssayState(email?: string | null): EssayStorageState | null {
  const progress = databaseService.getStudentProgressSync(email);
  const draft = progress.historico_atividades?.essayDraftState;
  const history = Array.isArray(progress.historico_redacoes) ? progress.historico_redacoes : [];
  if (!draft && history.length === 0) return null;
  return {
    draftText: draft?.draftText || '',
    examModel: draft?.examModel || 'ENEM',
    selectedThemeId: draft?.selectedThemeId || 'theme_enem_2024',
    isCustomTheme: Boolean(draft?.isCustomTheme),
    customThemeTitle: draft?.customThemeTitle || '',
    lastCorrectionResult: draft?.lastCorrectionResult || null,
    history,
    updatedAt: progress.updated_at
  };
}

export function saveLocalEssayState(
  email: string | null | undefined,
  state: EssayStorageState
): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveEssayState(targetEmail, state);
}

export async function hydrateEssayStateFromIdb(
  email?: string | null
): Promise<EssayStorageState | null> {
  await databaseService.initialize();
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return null;
  await databaseService.getStudentProgress(targetEmail);
  return getLocalEssayState(targetEmail);
}

export function getLocalActivitiesState(email?: string | null): ActivitiesStorageState {
  const progress = databaseService.getStudentProgressSync(email);
  const stored = progress.historico_atividades?.activityState;
  if (!stored) return createEmptyActivitiesState();
  return {
    customTrails: Array.isArray(stored.customTrails) ? stored.customTrails : [],
    selectedTrailId: typeof stored.selectedTrailId === 'string' ? stored.selectedTrailId : null,
    completedLessonIds: Array.isArray(stored.completedLessonIds) ? stored.completedLessonIds : [],
    lessonCompletions:
      stored.lessonCompletions && typeof stored.lessonCompletions === 'object'
        ? stored.lessonCompletions
        : {},
    totalActivityXp:
      typeof stored.totalActivityXp === 'number' && Number.isFinite(stored.totalActivityXp)
        ? Math.max(0, stored.totalActivityXp)
        : 0,
    pendingReviewExercises: Array.isArray(stored.pendingReviewExercises)
      ? stored.pendingReviewExercises.filter((item) => item && item.exerciseId && item.exercise)
      : [],
    updatedAt: stored.updatedAt
  };
}

export function saveLocalActivitiesState(
  email: string | null | undefined,
  state: ActivitiesStorageState
): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveActivitiesState(targetEmail, state);
}

export async function hydrateActivitiesStateFromIdb(
  email?: string | null
): Promise<ActivitiesStorageState | null> {
  await databaseService.initialize();
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return null;
  await databaseService.getStudentProgress(targetEmail);
  return getLocalActivitiesState(targetEmail);
}

export function getBetronHiddenPreference(email?: string | null): boolean {
  const progress = databaseService.getStudentProgressSync(email);
  return Boolean(progress.historico_atividades?.studyStats?.betronHidden);
}

export function saveBetronHiddenPreference(
  email: string | null | undefined,
  hidden: boolean
): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveBetronPreferences(targetEmail, { hidden });
}

export function getBetronPositionPreference(
  email?: string | null
): { x: number; y: number } | null {
  const progress = databaseService.getStudentProgressSync(email);
  const pos = progress.historico_atividades?.studyStats?.betronPosition;
  if (pos && typeof pos.x === 'number' && typeof pos.y === 'number') {
    return pos;
  }
  return null;
}

export function saveBetronPositionPreference(
  email: string | null | undefined,
  pos: { x: number; y: number }
): void {
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) return;
  void databaseService.saveBetronPreferences(targetEmail, { position: pos });
}

export function getLocalPhotoCorrections(email?: string | null): PhotoCorrectionRecord[] {
  return databaseService.getPhotoCorrectionsSync(email);
}

export async function hydrateFromIndexedDb(email?: string | null): Promise<{
  email: string | null;
  session: StudentSession | null;
  profile: UserProfile | null;
  progress: UserProgressRecord | null;
  exams: Exam[] | null;
  attempts: ExamAttempt[] | null;
  essays: EssayCorrectionResult[] | null;
  photoCorrections: PhotoCorrectionRecord[] | null;
  avatarUrl: string | undefined;
}> {
  await databaseService.initialize();
  const targetEmail = normalizeDbEmail(email || databaseService.getActiveSessionEmailSync());
  if (!targetEmail) {
    return {
      email: null,
      session: null,
      profile: null,
      progress: null,
      exams: null,
      attempts: null,
      essays: null,
      photoCorrections: null,
      avatarUrl: undefined
    };
  }

  const [user, progressRecord] = await Promise.all([
    databaseService.getAuthorizedUserByEmail(targetEmail),
    databaseService.getStudentProgress(targetEmail)
  ]);

  if (!user || !user.ativo) {
    return {
      email: targetEmail,
      session: null,
      profile: null,
      progress: null,
      exams: null,
      attempts: null,
      essays: null,
      photoCorrections: null,
      avatarUrl: undefined
    };
  }

  const session = buildStudentSessionFromUser(user);
  const profile = buildUserProfileFromRecords(user, progressRecord);
  const metrics = computeStudentMetrics(progressRecord);

  return {
    email: targetEmail,
    session,
    profile,
    progress: metrics,
    exams: progressRecord.historico_atividades?.customExams || [],
    attempts: progressRecord.historico_simulados || [],
    essays: progressRecord.historico_redacoes || [],
    photoCorrections: progressRecord.historico_correcoes_foto || [],
    avatarUrl: user.foto
  };
}
