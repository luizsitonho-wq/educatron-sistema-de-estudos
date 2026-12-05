/**
 * Tipos de dados centrais para o sistema educacional EducaTron - Sistema de Estudos
 * Módulo 1 (Material de Estudo e Resumos - Vermelho),
 * Módulo 2 (Videoaula e Estudo Guiado - Azul),
 * Módulo 3 (Sessão de Atividades Diversas - Amarelo),
 * Módulo 4 (Geração de Provas e Correção Integrada - Roxo),
 * Módulo 5 (Correção Orientada por Foto - Rosa),
 * Módulo 6 (Redação Betron - Cinza Escuro) e Módulo 7 (Diagnóstico e Relatórios - Verde).
 */

export type ExamCategory =
  | 'ENEM'
  | 'Vestibular'
  | 'Concurso'
  | 'Olimpíada'
  | 'Simulado de Trilha'
  | 'Outro';

export interface QuestionOption {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  text: string;
}

export type QuestionType = 'multiple_choice' | 'discursive';

export interface Question {
  id: string;
  number: number;
  text: string;
  contextText?: string;
  subject: string; // e.g., "Ciências da Natureza", "Matemática", "Linguagens"
  topic: string;   // e.g., "Termodinâmica", "Funções Exponenciais", "Genética"
  type: QuestionType;
  options?: QuestionOption[]; // Para múltipla escolha (4 ou 5 alternativas)
  correctAnswer: string;      // Letra correta (ex: "B") ou resposta esperada para discursiva
  answerVerified?: boolean;   // Indica se o gabarito oficial foi encontrado/confirmado no material
  expectedKeywords?: string[]; // Palavras-chave esperadas na resposta discursiva
  explanation: string;         // Explicação pedagógica detalhada
  difficulty: 'Fácil' | 'Médio' | 'Difícil';
}

export interface Exam {
  id: string;
  title: string;
  category: ExamCategory;
  year: number;
  institution: string;
  totalQuestions: number;
  durationMinutes: number;
  questions: Question[];
  uploadDate: string;
  sourceFileName?: string;
  sourceFileType?: 'pdf' | 'image';
  parsedWithOCR?: boolean;
  status: 'pronto' | 'processando' | 'rascunho';
}

export interface StudentAnswer {
  questionId: string;
  selectedOption?: string; // Para múltipla escolha
  discursiveText?: string; // Para discursiva
  isCorrect?: boolean;
  scorePercentage?: number; // 0 a 100% para discursivas ou ponderação
  feedback?: string;
  aiDetailedAnalysis?: string; // Análise pedagógica e personalizada do Gemini
}

export interface PerformanceSubjectSummary {
  subject: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface PerformanceTopicSummary {
  topic: string;
  subject: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  category: ExamCategory;
  date: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeSpentSeconds: number;
  answers: Record<string, StudentAnswer>;
  performanceBySubject: PerformanceSubjectSummary[];
  performanceByTopic: PerformanceTopicSummary[];
  incorrectTopicClusters: {
    topic: string;
    subject: string;
    errorCount: number;
    recommendation: string;
  }[];
  aiDiagnosis?: {
    overallFeedback: string;
    strengths: string[];
    weaknesses: string[];
    studyPlanAdvice: string;
  };
}

export type AccountType = 'ceti_student' | 'paid_subscriber';
export type UserCategoryType = 'ceti' | 'externo';

export type TechnicalCourse = 
  | 'Desenvolvimento de Sistemas' 
  | 'Administração' 
  | 'Guia de Turismo' 
  | 'Marketing Digital' 
  | 'Externo'
  | 'Outro / Geral';

export interface AuthorizedUserRecord {
  email: string;
  tipo_usuario: UserCategoryType;
  nome_civil: string;
  nome_social?: string;
  foto?: string;
  curso_tecnico: string;
  serie: string;
  turno: string;
  objetivo: string;
  senha_hash?: string;
  ativo: boolean;
  primeiro_acesso_concluido?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SavedSummaryRecord {
  id: string;
  summaryTitle: string;
  subject: string;
  topic: string;
  overview?: string;
  keyTopics?: string[];
  keyPoints: BetronSummaryPoint[];
  examTip?: string;
  fullSummaryText: string;
  createdAt: string;
}

export interface StudentProgressHistoryMetadata {
  activityState?: ActivitiesStorageState;
  flashcardsState?: Record<string, any> | null;
  essayDraftState?: {
    draftText: string;
    examModel: EssayExamModel;
    selectedThemeId: string;
    isCustomTheme: boolean;
    customThemeTitle: string;
    lastCorrectionResult: EssayCorrectionResult | null;
  } | null;
  customExams?: Exam[];
  studyStats?: {
    totalStudySeconds?: number;
    extraStudySeconds?: number;
    flashcardActivitiesCount?: number;
    activityXp?: number;
    bonusXp?: number;
    bonusStreakDays?: number;
    activityDates?: string[];
    lastActivityDate?: string;
    betronHidden?: boolean;
    betronPosition?: { x: number; y: number } | null;
  };
}

export interface StudentProgressRecord {
  email: string;
  ofensiva: number;
  xp_total: number;
  historico_simulados: ExamAttempt[];
  historico_atividades: StudentProgressHistoryMetadata;
  historico_redacoes: EssayCorrectionResult[];
  historico_correcoes_foto?: PhotoCorrectionRecord[];
  resumos_salvos: SavedSummaryRecord[];
  updated_at?: string;
}

export type SystemModuleKey =
  | 'summaries'
  | 'videolesson'
  | 'flashcards'
  | 'upload'
  | 'photocorrection'
  | 'essays'
  | 'profile';

export interface SystemModuleOverride {
  title?: string;
  description?: string;
}

export interface SystemPedagogicalParams {
  questoes_padrao_simulado: number;
  minutos_por_questao: number;
  nota_maxima_redacao: number;
  banca_padrao_redacao: string;
  meta_diaria_minutos: number;
  xp_por_acerto: number;
  xp_por_simulado: number;
  xp_por_redacao: number;
  xp_por_foto: number;
  instrucoes_ia_betron?: string;
}

export interface SystemFeaturesConfig {
  betron_mascot: boolean;
  pwa_install: boolean;
  gamificacao_ativa: boolean;
  permitir_externos: boolean;
  permitir_pdf_aluno: boolean;
}

export interface SystemConfigRecord {
  id?: string;
  nome_sistema?: string;
  subtitulo_sistema?: string;
  nome_escola?: string;
  texto_hero_titulo?: string;
  texto_hero_subtitulo?: string;
  rodape_tags?: string;
  aviso_geral: string;
  aviso_ativo?: boolean;
  modo_manutencao?: boolean;
  mensagem_manutencao?: string;
  series_disponiveis?: string[];
  turnos_disponiveis?: string[];
  cursos_tecnicos: string[];
  cores_cursos?: Record<string, string>;
  materias_gerais?: string[];
  materias_por_curso?: Record<string, string[]>;
  modulos_ativos?: Record<SystemModuleKey, boolean>;
  modulos_custom?: Partial<Record<SystemModuleKey, SystemModuleOverride>>;
  recursos_ativos?: SystemFeaturesConfig;
  parametros_pedagogicos?: SystemPedagogicalParams;
  provas_globais?: Exam[];
  bancas_instituicoes?: string[];
  bancas_redacao?: EssayThemePrompt[];
  texto_contato_gremio: string;
  texto_assinatura_externa: string;
  updated_at?: string;
}

export interface StudentSession {
  id: string;
  name: string;
  email: string;
  accountType: AccountType;
  tipo_usuario?: UserCategoryType;
  schoolName: string; // e.g. "CETI Governador Alberto Tavares Silva" or "Estudante Externo"
  gradeOrClass?: string;
  shift?: string;
  planName?: string;
  status: 'active';
  loginTime: string;
  // Campos de identificação, inclusão e curso técnico
  socialName?: string;
  civilName?: string;
  isTransPerson?: boolean;
  technicalCourse?: TechnicalCourse | string;
  targetGoal?: string;
  avatarUrl?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  targetGoal: string; // e.g. "ENEM & Vestibulares"
  schoolOrPrep: string;
  accountType?: AccountType;
  tipo_usuario?: UserCategoryType;
  planName?: string;
  avatarUrl?: string;
  streakDays: number;
  totalExamsTaken: number;
  totalEssaysTaken?: number;
  totalPhotoCorrectionsTaken?: number;
  totalPhotoQuestionsChecked?: number;
  totalPhotoQuestionsCorrect?: number;
  totalSolvedQuestions?: number;
  totalCorrectAnswers?: number;
  totalStudySeconds?: number;
  xp?: number;
  overallAccuracy: number;
  averageTimePerQuestionSeconds: number;
  activityDates?: string[];
  diagnosticHighlights: {
    strengths: string[];
    weaknesses: string[];
    criticalAction: string;
  };
  // Campos de identificação, inclusão e curso técnico
  socialName?: string;
  civilName?: string;
  isTransPerson?: boolean;
  technicalCourse?: TechnicalCourse | string;
}

export interface Flashcard {
  id: string;
  topic: string;
  subject: string;
  question: string;
  answer: string;
  explanation: string;
  round: number;
  mastered?: boolean;
  sourceBadge?: 'aluno' | 'admin_enriched' | 'edital' | 'gemini_ai';
  adminReference?: string;
  difficulty?: 'Fácil' | 'Médio' | 'Difícil';
  keyTakeaway?: string;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  sourceMode: 'pdf_edital' | 'manual_topics';
  sourceDetails: string;
  materialSummary?: string;
  topics: string[];
  cards: Flashcard[];
  currentRound: number;
  totalAvailableQuestions: number;
}

// ==========================================
// MÓDULO 5: CORREÇÃO ORIENTADA POR FOTO
// ==========================================

export type PhotoCorrectionQuestionStatus = 'Correta' | 'Parcial' | 'Incorreta';

export interface PhotoCorrectionQuestionItem {
  questionNumber: string;
  identifiedQuestion: string;
  studentAnswer: string;
  status: PhotoCorrectionQuestionStatus;
  stepByStepExplanation: string;
  keyConcept?: string;
}

export interface PhotoCorrectionRecord {
  id: string;
  activityTitle: string;
  subject: string;
  overallFeedback: string;
  imagePreviewDataUrl?: string;
  questions: PhotoCorrectionQuestionItem[];
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  accuracyPct: number;
  correctedAt: string;
  correctedAtIso: string;
}

// ==========================================
// MÓDULO 6: REDAÇÃO BETRON
// ==========================================

export type EssayExamModel = 'ENEM' | 'FUVEST' | 'UNICAMP' | 'VUNESP' | (string & {});

export interface EssayCompetencyScore {
  number: number; // 1 a 5
  name: string;   // e.g. "Competência 1: Domínio da Norma Padrão"
  score: number;  // 0 a 200 (em intervalos de 40: 0, 40, 80, 120, 160, 200)
  maxScore: number; // 200
  level: string;  // e.g. "Excelente", "Bom", "Mediano", "Insuficiente", "Precário"
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface EssayGrammarIssue {
  originalExcerpt: string;
  correctedExcerpt: string;
  ruleExplanation: string;
  category: 'Ortografia' | 'Regência' | 'Concordância' | 'Crase' | 'Pontuação' | 'Coesão / Conectivo';
}

export interface EssayParagraphAnalysis {
  paragraphIndex: number;
  type: 'Introdução' | 'Desenvolvimento 1' | 'Desenvolvimento 2' | 'Desenvolvimento 3' | 'Conclusão';
  summary: string;
  strengths: string;
  pointsToImprove: string;
}

export interface EssayInterventionAnalysis {
  hasAgent: boolean;
  agentDetail: string;
  hasAction: boolean;
  actionDetail: string;
  hasMeans: boolean;
  meansDetail: string;
  hasDetailing: boolean;
  detailingDetail: string;
  hasEffect: boolean;
  effectDetail: string;
  respectsHumanRights: boolean;
}

export interface EssayCorrectionResult {
  id: string;
  theme: string;
  examModel: EssayExamModel;
  essayText: string;
  totalScore: number; // 0 a 1000 (ENEM)
  maxTotalScore: number;
  gradeTier: 'Excelente (900+)' | 'Muito Bom (800-880)' | 'Bom (700-760)' | 'Regular (500-680)' | 'Precisa de Atenção (<500)';
  generalComment: string;
  competencies: EssayCompetencyScore[];
  paragraphAnalysis: EssayParagraphAnalysis[];
  grammarIssues: EssayGrammarIssue[];
  interventionAnalysis?: EssayInterventionAnalysis;
  nextStepTips: string[];
  correctedAt: string;
  correctedAtIso?: string;
}

export interface EssayThemePrompt {
  id: string;
  title: string;
  category: 'Sociedade' | 'Tecnologia' | 'Meio Ambiente' | 'Saúde' | 'Educação' | 'Cultura' | 'Economia';
  exam: EssayExamModel;
  year?: number;
  guidingQuestion: string;
  contextTexts: {
    title: string;
    content: string;
    source: string;
  }[];
}

// ==========================================
// MÓDULO 3: SESSÃO DE ATIVIDADES (ESTILO DUOLINGO)
// ==========================================

export type ActivityExerciseType = 'flashcard' | 'multiple_choice' | 'match' | 'discursive';

export interface FlashcardExercise {
  id: string;
  type: 'flashcard';
  topic: string;
  subject: string;
  question: string;
  answer: string;
  explanation: string;
  keyTakeaway?: string;
  sourceBadge?: 'aluno' | 'admin_enriched' | 'edital' | 'gemini_ai' | 'offline_bank';
}

export interface MultipleChoiceExercise {
  id: string;
  type: 'multiple_choice';
  topic: string;
  subject: string;
  question: string;
  options: string[]; // Exatamente 4 alternativas (0 a 3)
  correctIndex: number; // 0 a 3
  explanation: string;
}

export interface MatchPairItem {
  id: string;
  left: string;
  right: string;
}

export interface MatchExercise {
  id: string;
  type: 'match';
  topic: string;
  subject: string;
  instruction: string;
  pairs: MatchPairItem[];
  explanation?: string;
}

export interface DiscursiveExercise {
  id: string;
  type: 'discursive';
  topic: string;
  subject: string;
  question: string;
  referenceAnswer: string;
  expectedKeywords: string[];
  explanation: string;
}

export type ActivityExercise =
  | FlashcardExercise
  | MultipleChoiceExercise
  | MatchExercise
  | DiscursiveExercise;

export interface ActivityLesson {
  id: string;
  order: number;
  title: string;
  description: string;
  xpReward: number;
  exercises: ActivityExercise[];
}

export interface ActivityTrail {
  id: string;
  title: string;
  subject: string;
  topic: string;
  description: string;
  source: 'betron_ai' | 'offline_bank' | 'pdf_notes';
  createdAt: string;
  lessons: ActivityLesson[];
}

export interface ActivityLessonCompletion {
  lessonId: string;
  trailId: string;
  scorePct: number;
  xpEarned: number;
  completedAt: string;
  attemptsCount: number;
}

export type DiscursiveVerdict = 'completa' | 'parcial' | 'incorreta';

export interface DiscursiveEvaluationResult {
  verdict: DiscursiveVerdict;
  scorePct: number;
  feedback: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  usedOfflineFallback?: boolean;
}

export interface PendingActivityReview {
  exerciseId: string;
  trailId: string;
  trailTitle: string;
  lessonId: string;
  lessonTitle: string;
  exercise: ActivityExercise;
  wrongCount: number;
  lastMissedAt: string;
}

export interface ActivitiesStorageState {
  customTrails: ActivityTrail[];
  selectedTrailId: string | null;
  completedLessonIds: string[];
  lessonCompletions: Record<string, ActivityLessonCompletion>;
  totalActivityXp: number;
  pendingReviewExercises?: PendingActivityReview[];
  updatedAt?: string;
}

export interface BetronSummaryPoint {
  heading: string;
  detail: string;
}

export interface TrailActivitySourceItem {
  lessonTitle: string;
  isFocusLesson?: boolean;
  exerciseType: ActivityExerciseType;
  subject: string;
  topic: string;
  prompt: string;
  answer: string;
  explanation?: string;
  options?: string[];
  correctOptionIndex?: number;
  expectedKeywords?: string[];
  pairs?: { left: string; right: string }[];
}

export interface BetronSummaryTransfer {
  transferId: number;
  title: string;
  subject: string;
  topic: string;
  overview: string;
  keyTopics: string[];
  keyPoints: BetronSummaryPoint[];
  examTip?: string;
  fullSummaryText: string;
  targetQuestionCount?: number;
  includeDiscursive?: boolean;
  trailActivityItems?: TrailActivitySourceItem[];
}

export type Module1QuestionTypeMode = 'multiple_choice' | 'discursive' | 'mixed';

export type Module1AlternativesCount = 2 | 3 | 4 | 5;

export type Module1MaterialRole =
  | 'study_material'
  | 'photo_notes'
  | 'edital'
  | 'reference_matrix'
  | 'existing_exam';

export interface Module1MaterialInput {
  id: string;
  file?: File;
  name: string;
  role: Module1MaterialRole;
  kind: 'pdf' | 'image' | 'text';
  sizeLabel: string;
  mimeType?: string;
  extractedText?: string;
  fileBase64?: string;
}

export interface Module1CustomExamConfig {
  customCommand: string;
  questionTypeMode: Module1QuestionTypeMode;
  alternativesCount: Module1AlternativesCount;
  questionCount: number | 'auto';
  category: ExamCategory;
}

