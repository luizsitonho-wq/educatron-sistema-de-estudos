import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  X,
  Shield,
  Users,
  Settings,
  BarChart3,
  Plus,
  Search,
  Edit3,
  Trash2,
  Power,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogOut,
  School,
  UserCheck,
  Database,
  FileText,
  PenTool,
  Save,
  Copy,
  Check,
  RefreshCw,
  BookOpen,
  Layers,
  Palette,
  SlidersHorizontal,
  PlayCircle,
  FileUp,
  Camera,
  Trophy,
  Download,
  Upload,
  KeyRound,
  Wrench,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
  BookMarked,
  Flame,
  Clock,
  ChevronLeft,
  Zap
} from 'lucide-react';
import {
  AuthorizedUserRecord,
  SystemConfigRecord,
  SystemModuleKey,
  SystemFeaturesConfig,
  SystemModuleOverride,
  SystemPedagogicalParams,
  UserCategoryType,
  EssayThemePrompt,
  EssayExamModel,
  Exam,
  ExamCategory,
  Question,
  QuestionOption,
  StudentProgressRecord
} from '../types';
import { officialEssayThemes } from '../data/essayThemes';
import {
  COURSE_COLOR_PRESETS,
  ComputedDiagnosticSummary,
  databaseService,
  DEFAULT_ACTIVE_MODULES,
  DEFAULT_COURSE_COLORS,
  DEFAULT_COURSE_DISCIPLINES,
  DEFAULT_ESSAY_BANCAS,
  DEFAULT_GENERAL_DISCIPLINES,
  DEFAULT_PEDAGOGICAL_PARAMS,
  DEFAULT_SCHOOL_GRADES,
  DEFAULT_SCHOOL_SHIFTS,
  DEFAULT_SYSTEM_CONFIG,
  DEFAULT_SYSTEM_FEATURES,
  DEFAULT_TECHNICAL_COURSES,
  generateRandomAccessPassword,
  normalizeCourseColorsMap,
  normalizeCourseDisciplinesMap,
  normalizeHexColor,
  normalizeStringList
} from '../services/databaseService';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
}

type AdminTab = 'users' | 'subjects' | 'modules' | 'config' | 'exams' | 'essays' | 'overview';
type UserFilterMode = 'all' | 'ceti' | 'externo' | 'active' | 'inactive';
type WorkspaceSectionKey = 'summary' | 'trail' | 'exam' | 'attempt' | 'photo' | 'essay';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  activeColorClass?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  activeColorClass = 'bg-emerald-600'
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label || 'Alternar opção'}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
      checked ? activeColorClass : 'bg-slate-300 dark:bg-slate-700'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

const MODULE_META_LIST: Array<{
  key: SystemModuleKey;
  num: string;
  defaultTitle: string;
  defaultDesc: string;
  badgeCls: string;
  borderCls: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'summaries',
    num: '01',
    defaultTitle: 'Resumos & Material',
    defaultDesc: 'Envie PDFs e fotos do caderno para gerar resumos com Modo Leitura e PDF',
    badgeCls: 'bg-[#800020] text-white',
    borderCls: 'border-[#800020]/30',
    icon: BookOpen
  },
  {
    key: 'videolesson',
    num: '02',
    defaultTitle: 'Videoaula + Leitura',
    defaultDesc: 'Videoaulas do YouTube em tela dividida com o resumo do Módulo 1',
    badgeCls: 'bg-blue-700 text-white',
    borderCls: 'border-blue-500/30',
    icon: PlayCircle
  },
  {
    key: 'flashcards',
    num: '03',
    defaultTitle: 'Atividades',
    defaultDesc: 'Trilhas estilo Duolingo: quiz, associação, discursivas e flashcards',
    badgeCls: 'bg-amber-400 text-slate-950',
    borderCls: 'border-amber-500/40',
    icon: Layers
  },
  {
    key: 'upload',
    num: '04',
    defaultTitle: 'Provas & Simulados',
    defaultDesc: 'Simulados completos e correção integrada a partir dos resumos',
    badgeCls: 'bg-purple-700 text-white',
    borderCls: 'border-purple-500/30',
    icon: FileUp
  },
  {
    key: 'photocorrection',
    num: '05',
    defaultTitle: 'Correção por Foto',
    defaultDesc: 'Fotografe atividades do caderno ou apostila para correção passo a passo',
    badgeCls: 'bg-pink-600 text-white',
    borderCls: 'border-pink-500/30',
    icon: Camera
  },
  {
    key: 'essays',
    num: '06',
    defaultTitle: 'Redação Betron',
    defaultDesc: 'Correção oficial nas 5 competências do ENEM e vestibulares',
    badgeCls: 'bg-slate-800 text-white',
    borderCls: 'border-slate-500/30',
    icon: PenTool
  },
  {
    key: 'profile',
    num: '07',
    defaultTitle: 'Diagnóstico',
    defaultDesc: 'Métricas de evolução, histórico e relatório pedagógico em PDF',
    badgeCls: 'bg-emerald-600 text-white',
    borderCls: 'border-emerald-500/30',
    icon: BarChart3
  }
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  onDataChanged
}) => {
  // Autenticação administrativa em memória (nunca salva token no localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(false);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Estado global do painel administrativo
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [loadingData, setLoadingData] = useState(false);
  const [users, setUsers] = useState<AuthorizedUserRecord[]>([]);
  const [config, setConfig] = useState<SystemConfigRecord>(DEFAULT_SYSTEM_CONFIG);
  const [overviewStats, setOverviewStats] = useState<Awaited<
    ReturnType<typeof databaseService.getAdminOverviewStats>
  > | null>(null);
  const [panelFeedback, setPanelFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [configSaving, setConfigSaving] = useState(false);

  // ============================================================================
  // ABA 1: ALUNOS, ACESSOS E INSPETOR DE DADOS DO ALUNO
  // ============================================================================
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilterMode, setUserFilterMode] = useState<UserFilterMode>('all');
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [userEmailInput, setUserEmailInput] = useState('');
  const [userTypeInput, setUserTypeInput] = useState<UserCategoryType>('ceti');
  const [userCivilNameInput, setUserCivilNameInput] = useState('');
  const [userUseSocialName, setUserUseSocialName] = useState(false);
  const [userSocialNameInput, setUserSocialNameInput] = useState('');
  const [userGoalInput, setUserGoalInput] = useState('');
  const [userPasswordInput, setUserPasswordInput] = useState('');
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [userCourseInput, setUserCourseInput] = useState(DEFAULT_TECHNICAL_COURSES[0]);
  const [userGradeInput, setUserGradeInput] = useState(DEFAULT_SCHOOL_GRADES[2]);
  const [userShiftInput, setUserShiftInput] = useState(DEFAULT_SCHOOL_SHIFTS[0]);
  const [userActiveInput, setUserActiveInput] = useState(true);
  const [userSaving, setUserSaving] = useState(false);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(null);

  // Inspetor de dados e progresso do aluno
  const [inspectingStudentEmail, setInspectingStudentEmail] = useState<string | null>(null);
  const [studentWorkspace, setStudentWorkspace] = useState<{
    user: AuthorizedUserRecord | null;
    progress: StudentProgressRecord;
    metrics: ComputedDiagnosticSummary;
  } | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSectionKey>('summary');
  const [bonusXpInput, setBonusXpInput] = useState<number>(0);
  const [bonusStreakInput, setBonusStreakInput] = useState<number>(0);
  const [extraMinutesInput, setExtraMinutesInput] = useState<number>(0);
  const [statsSaving, setStatsSaving] = useState(false);
  const [confirmDeleteItemKey, setConfirmDeleteItemKey] = useState<string | null>(null);
  const [confirmResetStudent, setConfirmResetStudent] = useState(false);

  // ============================================================================
  // ABA 2: MATÉRIAS E CURSOS
  // ============================================================================
  const [cursosInput, setCursosInput] = useState<string[]>([...DEFAULT_TECHNICAL_COURSES]);
  const [newCourseText, setNewCourseText] = useState('');
  const [editingCourseName, setEditingCourseName] = useState<{
    original: string;
    draft: string;
  } | null>(null);
  const [materiasGeraisInput, setMateriasGeraisInput] = useState<string[]>([
    ...DEFAULT_GENERAL_DISCIPLINES
  ]);
  const [newGeneralSubjectText, setNewGeneralSubjectText] = useState('');
  const [editingGeneralSubject, setEditingGeneralSubject] = useState<{
    original: string;
    draft: string;
  } | null>(null);
  const [materiasPorCursoInput, setMateriasPorCursoInput] = useState<Record<string, string[]>>(() =>
    normalizeCourseDisciplinesMap(undefined, DEFAULT_TECHNICAL_COURSES, true)
  );
  const [coresCursosInput, setCoresCursosInput] = useState<Record<string, string>>(() =>
    normalizeCourseColorsMap(DEFAULT_COURSE_COLORS, DEFAULT_TECHNICAL_COURSES)
  );
  const [selectedCourseForSubjects, setSelectedCourseForSubjects] = useState<string>(
    DEFAULT_TECHNICAL_COURSES[0]
  );
  const [newCourseSubjectText, setNewCourseSubjectText] = useState('');
  const [editingCourseSubject, setEditingCourseSubject] = useState<{
    original: string;
    draft: string;
  } | null>(null);

  // ============================================================================
  // ABA 3: MÓDULOS, RECURSOS E PARÂMETROS PEDAGÓGICOS
  // ============================================================================
  const [modulosAtivosInput, setModulosAtivosInput] = useState<Record<SystemModuleKey, boolean>>({
    ...DEFAULT_ACTIVE_MODULES
  });
  const [modulosCustomInput, setModulosCustomInput] = useState<
    Partial<Record<SystemModuleKey, SystemModuleOverride>>
  >({});
  const [recursosAtivosInput, setRecursosAtivosInput] = useState<SystemFeaturesConfig>({
    ...DEFAULT_SYSTEM_FEATURES
  });
  const [pedParamsInput, setPedParamsInput] = useState<SystemPedagogicalParams>({
    ...DEFAULT_PEDAGOGICAL_PARAMS
  });

  // ============================================================================
  // ABA 4: IDENTIDADE, SÉRIES, TURNOS, AVISOS E MANUTENÇÃO
  // ============================================================================
  const [nomeSistemaInput, setNomeSistemaInput] = useState('EducaTron');
  const [subtituloSistemaInput, setSubtituloSistemaInput] = useState('Sistema de Estudos Inteligente');
  const [nomeEscolaInput, setNomeEscolaInput] = useState('CETI Governador Alberto Tavares Silva');
  const [heroTituloInput, setHeroTituloInput] = useState(
    DEFAULT_SYSTEM_CONFIG.texto_hero_titulo || ''
  );
  const [heroSubtituloInput, setHeroSubtituloInput] = useState(
    DEFAULT_SYSTEM_CONFIG.texto_hero_subtitulo || ''
  );
  const [rodapeTagsInput, setRodapeTagsInput] = useState(DEFAULT_SYSTEM_CONFIG.rodape_tags || '');
  const [avisoGeralInput, setAvisoGeralInput] = useState('');
  const [avisoAtivoInput, setAvisoAtivoInput] = useState(true);
  const [modoManutencaoInput, setModoManutencaoInput] = useState(false);
  const [mensagemManutencaoInput, setMensagemManutencaoInput] = useState(
    DEFAULT_SYSTEM_CONFIG.mensagem_manutencao || ''
  );
  const [seriesInput, setSeriesInput] = useState<string[]>([...DEFAULT_SCHOOL_GRADES]);
  const [newSerieText, setNewSerieText] = useState('');
  const [turnosInput, setTurnosInput] = useState<string[]>([...DEFAULT_SCHOOL_SHIFTS]);
  const [newTurnoText, setNewTurnoText] = useState('');
  const [gremioTextInput, setGremioTextInput] = useState('');
  const [externoTextInput, setExternoTextInput] = useState('');
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);

  // ============================================================================
  // ABA 5: PROVAS OFICIAIS GLOBAIS
  // ============================================================================
  const [provasGlobaisInput, setProvasGlobaisInput] = useState<Exam[]>([]);
  const [editingGlobalExamId, setEditingGlobalExamId] = useState<string | null>(null);
  const [gExamTitle, setGExamTitle] = useState('');
  const [gExamCategory, setGExamCategory] = useState<ExamCategory>('ENEM');
  const [gExamInstitution, setGExamInstitution] = useState('CETI / Simulado Oficial');
  const [gExamYear, setGExamYear] = useState<number>(new Date().getFullYear());
  const [gExamDuration, setGExamDuration] = useState<number>(45);
  const [gExamQuestions, setGExamQuestions] = useState<Question[]>([]);
  const [qTextInput, setQTextInput] = useState('');
  const [qSubjectInput, setQSubjectInput] = useState('Matemática');
  const [qTopicInput, setQTopicInput] = useState('Conteúdo Geral');
  const [qTypeInput, setQTypeInput] = useState<'multiple_choice' | 'discursive'>('multiple_choice');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qOptE, setQOptE] = useState('');
  const [qCorrectInput, setQCorrectInput] = useState('A');
  const [qDifficultyInput, setQDifficultyInput] = useState<'Fácil' | 'Médio' | 'Difícil'>('Médio');
  const [qExplanationInput, setQExplanationInput] = useState('');

  // ============================================================================
  // ABA 6: REDAÇÃO E BANCAS
  // ============================================================================
  const [bancasInstituicoesInput, setBancasInstituicoesInput] = useState<string[]>(
    () => config.bancas_instituicoes || DEFAULT_ESSAY_BANCAS
  );
  const [newBancaInstituicaoText, setNewBancaInstituicaoText] = useState('');
  const [bancasInput, setBancasInput] = useState<EssayThemePrompt[]>(
    () => config.bancas_redacao || officialEssayThemes
  );
  const [editingBancaId, setEditingBancaId] = useState<string | null>(null);
  const [bancaTitleInput, setBancaTitleInput] = useState('');
  const [bancaExamInput, setBancaExamInput] = useState<EssayExamModel>('ENEM');
  const [bancaCategoryInput, setBancaCategoryInput] = useState<string>('Sociedade');
  const [bancaYearInput, setBancaYearInput] = useState<number>(2024);
  const [bancaQuestionInput, setBancaQuestionInput] = useState('');

  // ============================================================================
  // ABA 7: BACKUP JSON & SENHA DO ADMINISTRADOR
  // ============================================================================
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [currentAdminPwdInput, setCurrentAdminPwdInput] = useState('');
  const [newAdminPwdInput, setNewAdminPwdInput] = useState('');
  const [confirmNewAdminPwdInput, setConfirmNewAdminPwdInput] = useState('');
  const [changingAdminPwd, setChangingAdminPwd] = useState(false);

  const syncFormStatesFromConfig = useCallback((loadedConfig: SystemConfigRecord) => {
    setNomeSistemaInput(loadedConfig.nome_sistema || 'EducaTron');
    setSubtituloSistemaInput(loadedConfig.subtitulo_sistema || 'Sistema de Estudos Inteligente');
    setNomeEscolaInput(loadedConfig.nome_escola || 'CETI Governador Alberto Tavares Silva');
    setHeroTituloInput(
      loadedConfig.texto_hero_titulo || DEFAULT_SYSTEM_CONFIG.texto_hero_titulo || ''
    );
    setHeroSubtituloInput(
      loadedConfig.texto_hero_subtitulo || DEFAULT_SYSTEM_CONFIG.texto_hero_subtitulo || ''
    );
    setRodapeTagsInput(loadedConfig.rodape_tags || DEFAULT_SYSTEM_CONFIG.rodape_tags || '');
    setAvisoGeralInput(loadedConfig.aviso_geral || '');
    setAvisoAtivoInput(loadedConfig.aviso_ativo !== false);
    setModoManutencaoInput(Boolean(loadedConfig.modo_manutencao));
    setMensagemManutencaoInput(
      loadedConfig.mensagem_manutencao || DEFAULT_SYSTEM_CONFIG.mensagem_manutencao || ''
    );

    const validGrades =
      loadedConfig.series_disponiveis && loadedConfig.series_disponiveis.length > 0
        ? normalizeStringList(loadedConfig.series_disponiveis)
        : [...DEFAULT_SCHOOL_GRADES];
    setSeriesInput(validGrades);
    setUserGradeInput((prev) => (validGrades.includes(prev) ? prev : validGrades[validGrades.length - 1] || validGrades[0]));

    const validShifts =
      loadedConfig.turnos_disponiveis && loadedConfig.turnos_disponiveis.length > 0
        ? normalizeStringList(loadedConfig.turnos_disponiveis)
        : [...DEFAULT_SCHOOL_SHIFTS];
    setTurnosInput(validShifts);
    setUserShiftInput((prev) => (validShifts.includes(prev) ? prev : validShifts[0]));

    const validCourses =
      loadedConfig.cursos_tecnicos && loadedConfig.cursos_tecnicos.length > 0
        ? loadedConfig.cursos_tecnicos
        : [...DEFAULT_TECHNICAL_COURSES];
    setCursosInput(validCourses);
    setUserCourseInput((prev) => (validCourses.includes(prev) ? prev : validCourses[0]));
    setSelectedCourseForSubjects((prev) => (validCourses.includes(prev) ? prev : validCourses[0]));

    const loadedGeneral = Array.isArray(loadedConfig.materias_gerais)
      ? normalizeStringList(loadedConfig.materias_gerais)
      : [...DEFAULT_GENERAL_DISCIPLINES];
    setMateriasGeraisInput(loadedGeneral);

    setMateriasPorCursoInput(
      normalizeCourseDisciplinesMap(loadedConfig.materias_por_curso, validCourses, true)
    );
    setCoresCursosInput(normalizeCourseColorsMap(loadedConfig.cores_cursos, validCourses));

    setModulosAtivosInput({
      ...DEFAULT_ACTIVE_MODULES,
      ...(loadedConfig.modulos_ativos || {})
    });
    setModulosCustomInput(loadedConfig.modulos_custom || {});
    setRecursosAtivosInput({
      ...DEFAULT_SYSTEM_FEATURES,
      ...(loadedConfig.recursos_ativos || {})
    });
    setPedParamsInput({
      ...DEFAULT_PEDAGOGICAL_PARAMS,
      ...(loadedConfig.parametros_pedagogicos || {})
    });

    setProvasGlobaisInput(
      Array.isArray(loadedConfig.provas_globais) ? loadedConfig.provas_globais : []
    );

    setGremioTextInput(loadedConfig.texto_contato_gremio || '');
    setExternoTextInput(loadedConfig.texto_assinatura_externa || '');

    if (
      Array.isArray(loadedConfig.bancas_instituicoes) &&
      loadedConfig.bancas_instituicoes.length > 0
    ) {
      setBancasInstituicoesInput(normalizeStringList(loadedConfig.bancas_instituicoes));
    } else {
      setBancasInstituicoesInput([...DEFAULT_ESSAY_BANCAS]);
    }

    if (Array.isArray(loadedConfig.bancas_redacao) && loadedConfig.bancas_redacao.length > 0) {
      setBancasInput(loadedConfig.bancas_redacao);
    } else {
      setBancasInput([...officialEssayThemes]);
    }
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [loadedUsers, loadedConfig, loadedStats] = await Promise.all([
        databaseService.getAuthorizedUsers(),
        databaseService.getSystemConfig(),
        databaseService.getAdminOverviewStats()
      ]);
      setUsers(loadedUsers);
      setConfig(loadedConfig);
      setOverviewStats(loadedStats);
      syncFormStatesFromConfig(loadedConfig);
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível carregar os dados administrativos.'
      });
    } finally {
      setLoadingData(false);
    }
  }, [syncFormStatesFromConfig]);

  // Verifica status de autenticação do servidor ao abrir o modal
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setAuthError(null);
    setPanelFeedback(null);

    const checkStatus = async () => {
      setAuthChecking(true);
      try {
        if (adminToken) {
          if (adminToken === 'local_client_admin_token') {
            if (!cancelled) {
              await loadAllAdminData();
            }
            return;
          }
          const verifyRes = await fetch('/api/betron', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`
            },
            body: JSON.stringify({ action: 'admin-verify', token: adminToken })
          });
          if (verifyRes.ok) {
            if (!cancelled) {
              await loadAllAdminData();
            }
            return;
          }
          if (!cancelled) setAdminToken(null);
        }

        const statusRes = await fetch('/api/betron', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'admin-status' })
        });
        if (statusRes.ok) {
          const data = await statusRes.json();
          if (!cancelled) {
            setRequiresSetup(Boolean(data?.requiresSetup));
          }
        } else {
          if (!cancelled) setRequiresSetup(false);
        }
      } catch {
        if (!cancelled) {
          setRequiresSetup(false);
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    };

    void checkStatus();
    return () => {
      cancelled = true;
    };
  }, [isOpen, adminToken, loadAllAdminData]);

  useEffect(() => { if (!isOpen) { setAdminToken(null); setPasswordInput(""); setAuthError(null); } }, [isOpen]);
  if (!isOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (authSubmitting) return;
    setAuthError(null);

    const expectedPass = (import.meta as any).env?.VITE_ADMIN_PASSWORD || 'Educatronadms080311*';
    const cleanPassword = passwordInput.trim();

    if (requiresSetup) {
      if (cleanPassword.length < 6) {
        setAuthError('Defina uma senha com pelo menos 6 caracteres.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('A confirmação de senha não confere.');
        return;
      }
    } else if (!cleanPassword) {
      setAuthError('Digite a senha de administrador.');
      return;
    }

    // Autenticação imediata se a senha bater, sem depender de rede
    if (cleanPassword === expectedPass) {
      setAdminToken('local_client_admin_token');
      setRequiresSetup(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      await loadAllAdminData();
      setAuthSubmitting(false);
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: requiresSetup ? 'admin-claim' : 'admin-login',
          password: cleanPassword
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Not JSON response');
      }

      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.success === true || data.ok === true || Boolean(data.token))) {
        setAdminToken(data.token || 'local_client_admin_token');
        setRequiresSetup(false);
        setPasswordInput('');
        setConfirmPasswordInput('');
        await loadAllAdminData();
        return;
      }

      setAuthError(data?.error || 'Senha de administrador incorreta.');
    } catch {
      setAuthError('Senha de administrador incorreta.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // ============================================================================
  // HANDLERS DA ABA 1: ALUNOS & INSPETOR DE WORKSPACE
  // ============================================================================
  const resetUserForm = () => {
    setEditingEmail(null);
    setUserEmailInput('');
    setUserTypeInput('ceti');
    setUserCivilNameInput('');
    setUserUseSocialName(false);
    setUserSocialNameInput('');
    setUserGoalInput('');
    setUserPasswordInput('');
    setShowUserPassword(false);
    setCopiedCreds(false);
    setUserCourseInput(cursosInput[0] || DEFAULT_TECHNICAL_COURSES[0]);
    setUserGradeInput(seriesInput[2] || seriesInput[0] || DEFAULT_SCHOOL_GRADES[2]);
    setUserShiftInput(turnosInput[0] || DEFAULT_SCHOOL_SHIFTS[0]);
    setUserActiveInput(true);
  };

  const handleStartEditUser = (u: AuthorizedUserRecord) => {
    setEditingEmail(u.email);
    setUserEmailInput(u.email);
    setUserTypeInput(u.tipo_usuario);
    setUserCivilNameInput(u.nome_civil || '');
    setUserUseSocialName(Boolean(u.nome_social));
    setUserSocialNameInput(u.nome_social || '');
    setUserGoalInput(u.objetivo || '');
    setUserPasswordInput('');
    setShowUserPassword(false);
    setCopiedCreds(false);
    setUserCourseInput(u.curso_tecnico || cursosInput[0] || DEFAULT_TECHNICAL_COURSES[0]);
    setUserGradeInput(u.serie || seriesInput[0] || DEFAULT_SCHOOL_GRADES[2]);
    setUserShiftInput(u.turno || turnosInput[0] || DEFAULT_SCHOOL_SHIFTS[0]);
    setUserActiveInput(u.ativo);
    setPanelFeedback(null);
  };

  const handleCopyCredentials = async () => {
    const cleanEmail = userEmailInput.trim().toLowerCase();
    const cleanPass = userPasswordInput.trim();
    if (!cleanEmail || !cleanPass) return;
    try {
      await navigator.clipboard.writeText(
        `${nomeSistemaInput || 'EducaTron'} - Dados de Acesso\nE-mail: ${cleanEmail}\nSenha: ${cleanPass}`
      );
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    } catch {
      // ignore clipboard fallback
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (userSaving) return;
    setPanelFeedback(null);

    const cleanEmail = userEmailInput.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setPanelFeedback({ type: 'error', message: 'Informe um e-mail válido para autorizar.' });
      return;
    }
    if (!userCivilNameInput.trim()) {
      setPanelFeedback({ type: 'error', message: 'Informe o nome civil do usuário.' });
      return;
    }
    if (!userGoalInput.trim()) {
      setPanelFeedback({
        type: 'error',
        message: 'Informe o objetivo do estudante com o sistema.'
      });
      return;
    }

    const isEditing = Boolean(editingEmail);
    const existing = isEditing ? users.find((item) => item.email === editingEmail) : undefined;
    const cleanPassword = userPasswordInput.trim();
    const needsPassword = !existing || !existing.senha_hash;

    if (needsPassword && cleanPassword.length < 6) {
      setPanelFeedback({
        type: 'error',
        message: 'Defina uma senha com pelo menos 6 caracteres para entregar ao estudante.'
      });
      return;
    }
    if (cleanPassword && cleanPassword.length < 6) {
      setPanelFeedback({
        type: 'error',
        message: 'A nova senha deve ter pelo menos 6 caracteres.'
      });
      return;
    }

    setUserSaving(true);
    try {
      await databaseService.upsertAuthorizedUser({
        email: cleanEmail,
        tipo_usuario: userTypeInput,
        nome_civil: userCivilNameInput.trim(),
        nome_social:
          userUseSocialName && userSocialNameInput.trim()
            ? userSocialNameInput.trim()
            : undefined,
        objetivo: userGoalInput.trim(),
        senha: cleanPassword || undefined,
        curso_tecnico: userTypeInput === 'ceti' ? userCourseInput : 'Externo',
        serie: userTypeInput === 'ceti' ? userGradeInput : 'EJA / Pré-Vestibular / Externo',
        turno: userTypeInput === 'ceti' ? userShiftInput : 'Externo',
        ativo: userActiveInput,
        primeiro_acesso_concluido: existing?.primeiro_acesso_concluido ?? true
      });

      await databaseService.ensureStudentProgressInitialized(cleanEmail);
      await loadAllAdminData();
      onDataChanged?.();
      resetUserForm();
      setPanelFeedback({
        type: 'success',
        message: isEditing
          ? `Cadastro de ${cleanEmail} atualizado com sucesso.`
          : `Acesso autorizado para ${cleanEmail}.`
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível salvar o usuário.'
      });
    } finally {
      setUserSaving(false);
    }
  };

  const handleToggleUserStatus = async (user: AuthorizedUserRecord) => {
    setPanelFeedback(null);
    await databaseService.setUserActiveStatus(user.email, !user.ativo);
    await loadAllAdminData();
    onDataChanged?.();
    setPanelFeedback({
      type: 'success',
      message: !user.ativo
        ? `Acesso de ${user.email} ativado.`
        : `Acesso de ${user.email} desativado.`
    });
  };

  const handleDeleteUser = async (email: string) => {
    setPanelFeedback(null);
    await databaseService.deleteAuthorizedUser(email);
    setConfirmDeleteEmail(null);
    if (editingEmail === email) {
      resetUserForm();
    }
    if (inspectingStudentEmail === email) {
      setInspectingStudentEmail(null);
      setStudentWorkspace(null);
    }
    await loadAllAdminData();
    onDataChanged?.();
    setPanelFeedback({
      type: 'success',
      message: `Usuário ${email} removido da base autorizada.`
    });
  };

  const openStudentWorkspace = async (email: string) => {
    setActiveTab('users');
    setInspectingStudentEmail(email);
    setWorkspaceLoading(true);
    setConfirmDeleteItemKey(null);
    setConfirmResetStudent(false);
    setPanelFeedback(null);
    try {
      const ws = await databaseService.getAdminStudentWorkspace(email);
      setStudentWorkspace(ws);
      const st = ws.progress.historico_atividades?.studyStats || {};
      setBonusXpInput(Number(st.bonusXp || 0));
      setBonusStreakInput(Number(st.bonusStreakDays || 0));
      setExtraMinutesInput(Math.round((Number(st.extraStudySeconds || 0)) / 60));
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível carregar os dados do aluno.'
      });
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const handleSaveStudentStats = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingStudentEmail || statsSaving) return;
    setStatsSaving(true);
    setPanelFeedback(null);
    try {
      await databaseService.adjustStudentStatsAdmin(inspectingStudentEmail, {
        bonusXp: Number(bonusXpInput) || 0,
        bonusStreakDays: Number(bonusStreakInput) || 0,
        extraStudySeconds: Math.max(0, Math.round((Number(extraMinutesInput) || 0) * 60))
      });
      await openStudentWorkspace(inspectingStudentEmail);
      await loadAllAdminData();
      onDataChanged?.();
      setPanelFeedback({
        type: 'success',
        message: `Métricas e ajustes de ${inspectingStudentEmail} atualizados.`
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Erro ao ajustar métricas do aluno.'
      });
    } finally {
      setStatsSaving(false);
    }
  };

  const handleDeleteWorkspaceItem = async (section: WorkspaceSectionKey, itemId: string) => {
    if (!inspectingStudentEmail) return;
    setPanelFeedback(null);
    try {
      await databaseService.deleteStudentItemAdmin(inspectingStudentEmail, section, itemId);
      setConfirmDeleteItemKey(null);
      await openStudentWorkspace(inspectingStudentEmail);
      await loadAllAdminData();
      onDataChanged?.();
      setPanelFeedback({
        type: 'success',
        message: 'Registro removido com sucesso da conta do aluno.'
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Erro ao excluir registro da conta do aluno.'
      });
    }
  };

  const handleResetStudentWorkspace = async () => {
    if (!inspectingStudentEmail) return;
    setPanelFeedback(null);
    try {
      await databaseService.resetStudentProgressAdmin(inspectingStudentEmail);
      setConfirmResetStudent(false);
      await openStudentWorkspace(inspectingStudentEmail);
      await loadAllAdminData();
      onDataChanged?.();
      setPanelFeedback({
        type: 'success',
        message: `Progresso, históricos e materiais de ${inspectingStudentEmail} foram zerados.`
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível zerar os dados do aluno.'
      });
    }
  };

  // ============================================================================
  // HANDLERS DA ABA 2: MATÉRIAS E CURSOS
  // ============================================================================
  const getCourseColorFromForm = (courseName?: string): string => {
    const clean = String(courseName || '').trim();
    if (!clean || clean.toLowerCase() === 'externo') return '#059669';
    const matched = Object.entries(coresCursosInput).find(
      ([k]) => k.trim().toLowerCase() === clean.toLowerCase()
    );
    if (matched) return normalizeHexColor(matched[1], '#059669');
    return databaseService.getCourseColorSync(clean, config) || '#059669';
  };

  const handleAddCourse = () => {
    const trimmed = newCourseText.trim();
    if (!trimmed) return;
    if (cursosInput.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setNewCourseText('');
      return;
    }
    const nextCourses = [...cursosInput, trimmed];
    setCursosInput(nextCourses);
    setMateriasPorCursoInput((prev) => ({
      ...prev,
      [trimmed]: prev[trimmed] || []
    }));
    setCoresCursosInput((prev) => {
      if (prev[trimmed]) return prev;
      const usedColors = new Set(Object.values(prev).map((c) => c.toLowerCase()));
      const defEntry = Object.entries(DEFAULT_COURSE_COLORS).find(
        ([k]) => k.toLowerCase() === trimmed.toLowerCase()
      );
      const nextColor =
        (defEntry && defEntry[1]) ||
        COURSE_COLOR_PRESETS.find((c) => !usedColors.has(c.toLowerCase())) ||
        COURSE_COLOR_PRESETS[(nextCourses.length - 1) % COURSE_COLOR_PRESETS.length];
      return {
        ...prev,
        [trimmed]: nextColor
      };
    });
    setSelectedCourseForSubjects(trimmed);
    setNewCourseText('');
  };

  const handleConfirmRenameCourse = () => {
    if (!editingCourseName) return;
    const original = editingCourseName.original;
    const renamed = editingCourseName.draft.trim();
    setEditingCourseName(null);
    if (!renamed || renamed === original) return;
    if (
      cursosInput.some(
        (c) => c.toLowerCase() === renamed.toLowerCase() && c.toLowerCase() !== original.toLowerCase()
      )
    ) {
      setPanelFeedback({ type: 'error', message: `O curso "${renamed}" já existe.` });
      return;
    }
    setCursosInput((prev) => prev.map((c) => (c === original ? renamed : c)));
    setMateriasPorCursoInput((prev) => {
      const next = { ...prev };
      const existingList = next[original] || [];
      delete next[original];
      next[renamed] = existingList;
      return next;
    });
    setCoresCursosInput((prev) => {
      const next = { ...prev };
      const existingColor = next[original] || getCourseColorFromForm(original);
      delete next[original];
      next[renamed] = existingColor;
      return next;
    });
    if (selectedCourseForSubjects === original) {
      setSelectedCourseForSubjects(renamed);
    }
    if (userCourseInput === original) {
      setUserCourseInput(renamed);
    }
  };

  const handleRemoveCourse = (courseToRemove: string) => {
    if (cursosInput.length <= 1) {
      setPanelFeedback({
        type: 'error',
        message: 'Mantenha pelo menos um curso técnico cadastrado.'
      });
      return;
    }
    const nextCourses = cursosInput.filter((c) => c !== courseToRemove);
    setCursosInput(nextCourses);
    setMateriasPorCursoInput((prev) => {
      const next = { ...prev };
      delete next[courseToRemove];
      return next;
    });
    setCoresCursosInput((prev) => {
      const next = { ...prev };
      delete next[courseToRemove];
      return next;
    });
    if (selectedCourseForSubjects === courseToRemove) {
      setSelectedCourseForSubjects(nextCourses[0] || '');
    }
  };

  const handleChangeCourseColor = (course: string, rawColor: string) => {
    if (!course) return;
    const normalized = normalizeHexColor(rawColor, getCourseColorFromForm(course));
    setCoresCursosInput((prev) => ({
      ...prev,
      [course]: normalized
    }));
  };

  const handleAddGeneralSubject = () => {
    const trimmed = newGeneralSubjectText.trim();
    if (!trimmed) return;
    if (materiasGeraisInput.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewGeneralSubjectText('');
      return;
    }
    setMateriasGeraisInput((prev) => [...prev, trimmed]);
    setNewGeneralSubjectText('');
  };

  const handleConfirmRenameGeneralSubject = () => {
    if (!editingGeneralSubject) return;
    const original = editingGeneralSubject.original;
    const renamed = editingGeneralSubject.draft.trim();
    setEditingGeneralSubject(null);
    if (!renamed || renamed === original) return;
    setMateriasGeraisInput((prev) =>
      normalizeStringList(prev.map((item) => (item === original ? renamed : item)))
    );
  };

  const handleRemoveGeneralSubject = (subjectToRemove: string) => {
    if (materiasGeraisInput.length <= 1) {
      setPanelFeedback({
        type: 'error',
        message: 'Mantenha pelo menos uma matéria geral no sistema.'
      });
      return;
    }
    setMateriasGeraisInput((prev) => prev.filter((s) => s !== subjectToRemove));
  };

  const handleAddCourseSubject = () => {
    const course = selectedCourseForSubjects;
    const trimmed = newCourseSubjectText.trim();
    if (!course || !trimmed) return;
    const currentList = materiasPorCursoInput[course] || [];
    if (currentList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setNewCourseSubjectText('');
      return;
    }
    setMateriasPorCursoInput((prev) => ({
      ...prev,
      [course]: [...(prev[course] || []), trimmed]
    }));
    setNewCourseSubjectText('');
  };

  const handleConfirmRenameCourseSubject = () => {
    if (!editingCourseSubject || !selectedCourseForSubjects) return;
    const original = editingCourseSubject.original;
    const renamed = editingCourseSubject.draft.trim();
    setEditingCourseSubject(null);
    if (!renamed || renamed === original) return;
    setMateriasPorCursoInput((prev) => ({
      ...prev,
      [selectedCourseForSubjects]: normalizeStringList(
        (prev[selectedCourseForSubjects] || []).map((item) =>
          item === original ? renamed : item
        )
      )
    }));
  };

  const handleRemoveCourseSubject = (subjectToRemove: string) => {
    if (!selectedCourseForSubjects) return;
    setMateriasPorCursoInput((prev) => ({
      ...prev,
      [selectedCourseForSubjects]: (prev[selectedCourseForSubjects] || []).filter(
        (s) => s !== subjectToRemove
      )
    }));
  };

  const handleRestoreDefaultSubjects = () => {
    setMateriasGeraisInput([...DEFAULT_GENERAL_DISCIPLINES]);
    setMateriasPorCursoInput((prev) => {
      const next: Record<string, string[]> = { ...prev };
      for (const course of cursosInput) {
        const defEntry = Object.entries(DEFAULT_COURSE_DISCIPLINES).find(
          ([k]) => k.toLowerCase() === course.toLowerCase()
        );
        if (defEntry) {
          next[course] = [...defEntry[1]];
        }
      }
      return next;
    });
    setCoresCursosInput((prev) =>
      normalizeCourseColorsMap(
        DEFAULT_COURSE_COLORS,
        cursosInput.length ? cursosInput : Object.keys(prev)
      )
    );
    setPanelFeedback({
      type: 'success',
      message:
        'Matérias e cores padrão restauradas no formulário. Clique em "Salvar Matérias e Cursos" para aplicar.'
    });
  };

  // ============================================================================
  // SALVAMENTO CENTRALIZADO DE CONFIGURAÇÕES DO SISTEMA
  // ============================================================================
  const savePartialConfig = async (
    patch: Partial<SystemConfigRecord>,
    successMessage: string
  ) => {
    if (configSaving) return;
    setConfigSaving(true);
    setPanelFeedback(null);
    try {
      const updated = await databaseService.updateSystemConfig(patch);
      setConfig(updated);
      syncFormStatesFromConfig(updated);
      onDataChanged?.();
      setPanelFeedback({ type: 'success', message: successMessage });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Erro ao salvar configurações do sistema.'
      });
    } finally {
      setConfigSaving(false);
    }
  };

  const handleSaveSubjectsTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (materiasGeraisInput.length === 0) {
      setPanelFeedback({
        type: 'error',
        message: 'Cadastre pelo menos uma matéria geral para o sistema.'
      });
      return;
    }
    await savePartialConfig(
      {
        cursos_tecnicos: cursosInput,
        cores_cursos: coresCursosInput,
        materias_gerais: materiasGeraisInput,
        materias_por_curso: materiasPorCursoInput
      },
      'Matérias, cursos técnicos e cores salvos e aplicados em todo o sistema.'
    );
  };

  const handleSaveModulesTab = async (e: React.FormEvent) => {
    e.preventDefault();
    const anyModuleEnabled = Object.values(modulosAtivosInput).some(Boolean);
    if (!anyModuleEnabled) {
      setPanelFeedback({
        type: 'error',
        message: 'Mantenha pelo menos um módulo de estudo ativo.'
      });
      return;
    }
    await savePartialConfig(
      {
        modulos_ativos: modulosAtivosInput,
        modulos_custom: modulosCustomInput,
        recursos_ativos: recursosAtivosInput,
        parametros_pedagogicos: pedParamsInput
      },
      'Módulos, recursos globais e regras pedagógicas aplicadas em todo o sistema.'
    );
  };

  const handleSaveSystemInfoTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeSistemaInput.trim()) {
      setPanelFeedback({ type: 'error', message: 'O nome do sistema não pode ficar vazio.' });
      return;
    }
    if (seriesInput.length === 0 || turnosInput.length === 0) {
      setPanelFeedback({
        type: 'error',
        message: 'Mantenha pelo menos uma série e um turno cadastrados.'
      });
      return;
    }
    await savePartialConfig(
      {
        nome_sistema: nomeSistemaInput.trim(),
        subtitulo_sistema: subtituloSistemaInput.trim(),
        nome_escola: nomeEscolaInput.trim(),
        texto_hero_titulo: heroTituloInput.trim(),
        texto_hero_subtitulo: heroSubtituloInput.trim(),
        rodape_tags: rodapeTagsInput.trim(),
        aviso_geral: avisoGeralInput,
        aviso_ativo: avisoAtivoInput,
        modo_manutencao: modoManutencaoInput,
        mensagem_manutencao: mensagemManutencaoInput,
        series_disponiveis: seriesInput,
        turnos_disponiveis: turnosInput,
        texto_contato_gremio: gremioTextInput,
        texto_assinatura_externa: externoTextInput
      },
      'Identidade, séries, turnos, comunicados e manutenção salvos com sucesso.'
    );
  };

  const handleResetFactoryConfig = async () => {
    setConfigSaving(true);
    setPanelFeedback(null);
    try {
      const resetCfg = await databaseService.resetSystemConfigToDefaults();
      setConfig(resetCfg);
      syncFormStatesFromConfig(resetCfg);
      setConfirmFactoryReset(false);
      onDataChanged?.();
      setPanelFeedback({
        type: 'success',
        message: 'Todas as configurações do sistema foram restauradas para o padrão de fábrica.'
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Erro ao restaurar configurações padrão.'
      });
    } finally {
      setConfigSaving(false);
    }
  };

  // ============================================================================
  // HANDLERS DA ABA 5: PROVAS OFICIAIS GLOBAIS
  // ============================================================================
  const resetGlobalExamBuilder = () => {
    setEditingGlobalExamId(null);
    setGExamTitle('');
    setGExamCategory('ENEM');
    setGExamInstitution(`${nomeEscolaInput || 'CETI'} · Simulado Oficial`);
    setGExamYear(new Date().getFullYear());
    setGExamDuration(45);
    setGExamQuestions([]);
    setQTextInput('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQOptE('');
    setQCorrectInput('A');
    setQExplanationInput('');
  };

  const handleAddQuestionToGlobalExam = () => {
    if (!qTextInput.trim()) {
      setPanelFeedback({ type: 'error', message: 'Digite o enunciado da questão antes de adicionar.' });
      return;
    }
    const nextNum = gExamQuestions.length + 1;
    const options: QuestionOption[] | undefined =
      qTypeInput === 'multiple_choice'
        ? (
            [
              { id: 'A', text: qOptA.trim() },
              { id: 'B', text: qOptB.trim() },
              { id: 'C', text: qOptC.trim() },
              { id: 'D', text: qOptD.trim() },
              { id: 'E', text: qOptE.trim() }
            ] as QuestionOption[]
          ).filter((opt) => opt.text.length > 0)
        : undefined;

    if (qTypeInput === 'multiple_choice' && (!options || options.length < 2)) {
      setPanelFeedback({
        type: 'error',
        message: 'Preencha pelo menos 2 alternativas (ex: A e B) para questão objetiva.'
      });
      return;
    }

    const newQ: Question = {
      id: `gq_${Date.now()}_${nextNum}`,
      number: nextNum,
      text: qTextInput.trim(),
      subject: qSubjectInput.trim() || 'Geral',
      topic: qTopicInput.trim() || 'Simulado Oficial',
      type: qTypeInput,
      options,
      correctAnswer: qCorrectInput.trim() || (options ? options[0].id : 'Resposta esperada'),
      answerVerified: true,
      explanation: qExplanationInput.trim() || 'Resolução comentada pelo professor/ADM.',
      difficulty: qDifficultyInput
    };
    setGExamQuestions((prev) => [...prev, newQ]);
    setQTextInput('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQOptE('');
    setQExplanationInput('');
    setPanelFeedback(null);
  };

  const handleSaveGlobalExamDraftToList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gExamTitle.trim()) {
      setPanelFeedback({ type: 'error', message: 'Informe o título da prova oficial.' });
      return;
    }
    if (gExamQuestions.length === 0) {
      setPanelFeedback({
        type: 'error',
        message: 'Adicione pelo menos 1 questão antes de salvar a prova oficial.'
      });
      return;
    }
    const renumbered = gExamQuestions.map((q, i) => ({ ...q, number: i + 1 }));
    const builtExam: Exam = {
      id: editingGlobalExamId || `global_exam_${Date.now()}`,
      title: gExamTitle.trim(),
      category: gExamCategory,
      year: Number(gExamYear) || new Date().getFullYear(),
      institution: gExamInstitution.trim() || 'Simulado Oficial',
      totalQuestions: renumbered.length,
      durationMinutes: Math.max(5, Number(gExamDuration) || 30),
      questions: renumbered,
      uploadDate: new Date().toISOString(),
      status: 'pronto'
    };

    const nextList = editingGlobalExamId
      ? provasGlobaisInput.map((ex) => (ex.id === editingGlobalExamId ? builtExam : ex))
      : [builtExam, ...provasGlobaisInput];

    setProvasGlobaisInput(nextList);
    await savePartialConfig(
      { provas_globais: nextList },
      editingGlobalExamId
        ? `Prova oficial "${builtExam.title}" atualizada para todos os alunos!`
        : `Prova oficial "${builtExam.title}" publicada para todos os alunos!`
    );
    resetGlobalExamBuilder();
  };

  const handleEditGlobalExam = (ex: Exam) => {
    setEditingGlobalExamId(ex.id);
    setGExamTitle(ex.title);
    setGExamCategory(ex.category);
    setGExamInstitution(ex.institution);
    setGExamYear(ex.year);
    setGExamDuration(ex.durationMinutes);
    setGExamQuestions(ex.questions || []);
    setPanelFeedback(null);
  };

  const handleDeleteGlobalExam = async (examId: string) => {
    const nextList = provasGlobaisInput.filter((ex) => ex.id !== examId);
    setProvasGlobaisInput(nextList);
    if (editingGlobalExamId === examId) {
      resetGlobalExamBuilder();
    }
    await savePartialConfig(
      { provas_globais: nextList },
      'Prova oficial removida do catálogo global.'
    );
  };

  // ============================================================================
  // HANDLERS DA ABA 6: BANCAS E TEMAS DE REDAÇÃO
  // ============================================================================
  const handleAddBancaInstituicao = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newBancaInstituicaoText.trim();
    if (!trimmed) return;
    const exists = bancasInstituicoesInput.some((b) => b.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setPanelFeedback({
        type: 'error',
        message: `A banca/universidade "${trimmed}" já está cadastrada.`
      });
      return;
    }
    const next = [...bancasInstituicoesInput, trimmed];
    setBancasInstituicoesInput(next);
    setBancaExamInput(trimmed);
    setNewBancaInstituicaoText('');
    setPanelFeedback({
      type: 'success',
      message: `Banca/Instituição "${trimmed}" adicionada. Clique em "Salvar Alterações das Bancas" para gravar.`
    });
  };

  const handleDeleteBancaInstituicao = (bancaName: string) => {
    if (bancasInstituicoesInput.length <= 1) {
      setPanelFeedback({
        type: 'error',
        message: 'É necessário manter pelo menos uma banca ou universidade ativa no sistema.'
      });
      return;
    }
    const next = bancasInstituicoesInput.filter((b) => b !== bancaName);
    setBancasInstituicoesInput(next);
    if (bancaExamInput === bancaName) {
      setBancaExamInput(next[0] || 'ENEM');
    }
  };

  const handleSaveBancaItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bancaTitleInput.trim() || !bancaQuestionInput.trim()) {
      setPanelFeedback({
        type: 'error',
        message: 'Preencha o título e a proposta da banca de redação.'
      });
      return;
    }
    const existing = editingBancaId ? bancasInput.find((b) => b.id === editingBancaId) : null;
    const newItem: EssayThemePrompt = {
      id: editingBancaId || `banca_${Date.now()}`,
      title: bancaTitleInput.trim(),
      exam: bancaExamInput,
      category: bancaCategoryInput as any,
      year: Number(bancaYearInput) || 2024,
      guidingQuestion: bancaQuestionInput.trim(),
      contextTexts: existing?.contextTexts?.length
        ? existing.contextTexts
        : [
            {
              title: `Texto I - Coletânea e Textos Motivadores (${bancaExamInput} ${bancaYearInput})`,
              content: bancaQuestionInput.trim(),
              source: `${bancaExamInput} ${bancaYearInput}`
            }
          ]
    };
    let next = [...bancasInput];
    if (editingBancaId) {
      next = next.map((b) => (b.id === editingBancaId ? newItem : b));
    } else {
      next.unshift(newItem);
    }
    setBancasInput(next);
    setEditingBancaId(null);
    setBancaTitleInput('');
    setBancaQuestionInput('');
    setPanelFeedback({
      type: 'success',
      message: editingBancaId ? 'Tema atualizado na lista!' : 'Novo tema adicionado à lista!'
    });
  };

  const handleResetBancasToDefault = () => {
    setBancasInstituicoesInput([...DEFAULT_ESSAY_BANCAS]);
    setBancasInput([...officialEssayThemes]);
    setEditingBancaId(null);
    setBancaTitleInput('');
    setBancaQuestionInput('');
    setBancaExamInput('ENEM');
    setPanelFeedback({
      type: 'success',
      message:
        'Bancas e temas redefinidos para os padrões oficiais. Clique em "Salvar Alterações das Bancas" para confirmar.'
    });
  };

  const handleEditBanca = (thm: EssayThemePrompt) => {
    setEditingBancaId(thm.id);
    setBancaTitleInput(thm.title);
    setBancaExamInput(thm.exam);
    setBancaCategoryInput(thm.category);
    setBancaYearInput(thm.year || 2024);
    setBancaQuestionInput(thm.guidingQuestion);
  };

  const handleDeleteBanca = (id: string) => {
    setBancasInput(bancasInput.filter((b) => b.id !== id));
    if (editingBancaId === id) {
      setEditingBancaId(null);
      setBancaTitleInput('');
      setBancaQuestionInput('');
    }
  };

  const handleSaveBancasToSystem = async () => {
    if (!adminToken) return;
    await savePartialConfig(
      {
        bancas_instituicoes: bancasInstituicoesInput,
        bancas_redacao: bancasInput
      },
      'Bancas, universidades e temas de redação salvos e sincronizados em todo o sistema!'
    );
  };

  // ============================================================================
  // HANDLERS DA ABA 7: BACKUP JSON & ALTERAR SENHA ADMIN
  // ============================================================================
  const handleExportBackupJson = () => {
    try {
      const payload = databaseService.exportCentralDatabaseBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8'
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `educatron_backup_${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setPanelFeedback({
        type: 'success',
        message: 'Backup completo em JSON baixado com sucesso.'
      });
    } catch {
      setPanelFeedback({
        type: 'error',
        message: 'Não foi possível gerar o arquivo de backup.'
      });
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPanelFeedback(null);
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText);
      const res = await databaseService.importCentralDatabaseBackup(parsed);
      await loadAllAdminData();
      onDataChanged?.();
      setPanelFeedback({
        type: 'success',
        message: `Backup restaurado: ${res.usersCount} usuários e ${res.progressCount} registros de progresso carregados.`
      });
    } catch (err: any) {
      setPanelFeedback({
        type: 'error',
        message: err?.message || 'Arquivo JSON de backup inválido.'
      });
    } finally {
      if (backupFileInputRef.current) {
        backupFileInputRef.current.value = '';
      }
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || changingAdminPwd) return;
    setPanelFeedback(null);

    if (!currentAdminPwdInput) {
      setPanelFeedback({ type: 'error', message: 'Informe a senha atual do administrador.' });
      return;
    }
    if (newAdminPwdInput.trim().length < 6) {
      setPanelFeedback({
        type: 'error',
        message: 'A nova senha administrativa deve ter pelo menos 6 caracteres.'
      });
      return;
    }
    if (newAdminPwdInput !== confirmNewAdminPwdInput) {
      setPanelFeedback({
        type: 'error',
        message: 'A confirmação da nova senha não confere.'
      });
      return;
    }

    setChangingAdminPwd(true);
    try {
      const res = await fetch('/api/betron', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          action: 'admin-change-password',
          token: adminToken,
          currentPassword: currentAdminPwdInput,
          newPassword: newAdminPwdInput
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setPanelFeedback({
          type: 'error',
          message: data?.error || 'Não foi possível alterar a senha administrativa.'
        });
        return;
      }
      if (data?.token) {
        setAdminToken(data.token);
      }
      setCurrentAdminPwdInput('');
      setNewAdminPwdInput('');
      setConfirmNewAdminPwdInput('');
      setPanelFeedback({
        type: 'success',
        message: 'Senha de administrador atualizada com criptografia segura!'
      });
    } catch {
      setPanelFeedback({
        type: 'error',
        message: 'Erro de conexão ao atualizar a senha de administrador.'
      });
    } finally {
      setChangingAdminPwd(false);
    }
  };

  // Filtragem de usuários
  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (userFilterMode === 'ceti' && u.tipo_usuario !== 'ceti') return false;
    if (userFilterMode === 'externo' && u.tipo_usuario !== 'externo') return false;
    if (userFilterMode === 'active' && !u.ativo) return false;
    if (userFilterMode === 'inactive' && u.ativo) return false;
    if (!normalizedQuery) return true;
    return (
      u.email.toLowerCase().includes(normalizedQuery) ||
      (u.nome_civil || '').toLowerCase().includes(normalizedQuery) ||
      (u.nome_social || '').toLowerCase().includes(normalizedQuery) ||
      (u.curso_tecnico || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const adminTabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    activeCls: string;
  }> = [
    {
      id: 'users',
      label: '1. Alunos & Dados',
      icon: Users,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'subjects',
      label: '2. Matérias & Cursos',
      icon: BookOpen,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'modules',
      label: '3. Módulos & Regras',
      icon: SlidersHorizontal,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'config',
      label: '4. Sistema & Textos',
      icon: Settings,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'exams',
      label: '5. Provas Oficiais',
      icon: FileUp,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'essays',
      label: '6. Redação & Bancas',
      icon: PenTool,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    },
    {
      id: 'overview',
      label: '7. Visão Geral & Backup',
      icon: BarChart3,
      activeCls: 'border-[#800020] text-[#800020] dark:border-[#ff5c5c] dark:text-[#ff5c5c] bg-white dark:bg-slate-900'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-6xl min-h-[100dvh] sm:min-h-0 sm:max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border-0 sm:border border-[#800020]/25 dark:border-[#ff5c5c]/25 rounded-none sm:rounded-2xl shadow-2xl overflow-y-auto my-auto">
        {/* Cabeçalho do Painel ADM */}
        <div className="px-5 py-4 border-b border-[#800020]/15 dark:border-[#ff5c5c]/20 flex items-center justify-between bg-gradient-to-r from-rose-50/90 via-white to-slate-50 dark:from-[#26000a] dark:via-slate-950 dark:to-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#800020] dark:bg-[#9a0026] text-white flex items-center justify-center shrink-0 shadow-sm shadow-[#800020]/30">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black text-[#800020] dark:text-[#ff1f3d] leading-tight truncate">
                  Central Administrativa &middot; {nomeSistemaInput || 'EducaTron'}
                </h2>
                {modoManutencaoInput && (
                  <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                    Modo Manutenção Ativo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Database className="w-3 h-3 shrink-0" />
                <span>
                  Base:{' '}
                  {databaseService.getStorageMode() === 'supabase'
                    ? 'Supabase Conectado'
                    : 'Armazenamento Unificado Local'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <button
                type="button"
                onClick={() => {
                  setAdminToken(null);
                  setPanelFeedback(null);
                  setInspectingStudentEmail(null);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                title="Bloquear painel"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bloquear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fechar Painel Administrativo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Conteúdo: Gate de Senha ou Painel Completo */}
        {authChecking ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#800020] dark:text-[#ff5c5c]" />
            <span className="text-xs font-medium">Verificando acesso administrativo...</span>
          </div>
        ) : !adminToken ? (
          <form onSubmit={handleAuthSubmit} className="p-6 sm:p-8 max-w-md mx-auto space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-[#800020] dark:text-[#ff5c5c] border border-[#800020]/20 dark:border-[#ff5c5c]/30 mx-auto flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {requiresSetup
                  ? 'Definir Senha de Administrador (Primeiro Acesso)'
                  : 'Acesso Restrito à Administração'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {requiresSetup
                  ? 'Nenhuma senha foi configurada ainda no servidor. Crie sua senha de administrador para proteger todo o sistema.'
                  : 'Digite a senha de administrador para gerenciar alunos, módulos, matérias, provas e configurações.'}
              </p>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {requiresSetup ? 'Nova Senha de Administrador *' : 'Senha de Administrador *'}
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={requiresSetup ? 'Mínimo de 6 caracteres' : 'Digite a senha'}
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-[#800020] focus:ring-1 focus:ring-[#800020] dark:focus:border-[#ff5c5c] dark:focus:ring-[#ff5c5c]"
              />
            </div>

            {requiresSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirmar Senha *
                </label>
                <input
                  type="password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Repita a senha escolhida"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-[#800020] focus:ring-1 focus:ring-[#800020] dark:focus:border-[#ff5c5c] dark:focus:ring-[#ff5c5c]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#800020] hover:bg-[#9a0026] dark:bg-[#9a0026] dark:hover:bg-[#b8002e] disabled:opacity-60 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-sm shadow-[#800020]/25"
            >
              {authSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validando...</span>
                </>
              ) : (
                <span>{requiresSetup ? 'Definir Senha e Entrar' : 'Entrar na Administração'}</span>
              )}
            </button>
          </form>
        ) : (
          <div className="flex flex-col max-h-[84vh]">
            {/* Barra de Navegação das 7 Abas Organizadas */}
            <div className="px-4 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-50/60 dark:bg-slate-950/30">
              {adminTabs.map((t) => {
                const TabIcon = t.icon;
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setPanelFeedback(null);
                      if (t.id === 'overview') {
                        void loadAllAdminData();
                      }
                    }}
                    className={`px-3 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      isActive
                        ? t.activeCls
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Corpo Rolável */}
            <div className="p-4 sm:p-5 overflow-y-auto overflow-x-hidden space-y-5">
              {panelFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                    panelFeedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {panelFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span className="font-medium">{panelFeedback.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPanelFeedback(null)}
                    className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* ================================================================
                  ABA 1: ALUNOS, ACESSOS E WORKSPACE DO ESTUDANTE
                 ================================================================ */}
              {activeTab === 'users' && (
                inspectingStudentEmail ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectingStudentEmail(null);
                          setStudentWorkspace(null);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Voltar para Lista de Alunos</span>
                      </button>

                      <div className="flex items-center gap-2">
                        {confirmResetStudent ? (
                          <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-xs">
                            <span className="font-bold text-rose-700 dark:text-rose-300">
                              Apagar todo o progresso?
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleResetStudentWorkspace()}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetStudent(false)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmResetStudent(true)}
                            className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Zerar Todo Progresso</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {workspaceLoading || !studentWorkspace ? (
                      <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                        <span>Carregando workspace do estudante...</span>
                      </div>
                    ) : (
                      <div className="space-y-5">
                        {/* Cabeçalho + Métricas Reais */}
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-black text-slate-900 dark:text-white">
                                {studentWorkspace.user?.nome_social ||
                                  studentWorkspace.user?.nome_civil ||
                                  inspectingStudentEmail}
                              </h3>
                              <span className="px-2 py-0.5 rounded bg-blue-600/10 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                                {studentWorkspace.user?.tipo_usuario === 'ceti'
                                  ? studentWorkspace.user.curso_tecnico || 'CETI'
                                  : 'Externo'}
                              </span>
                            </div>
                            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {inspectingStudentEmail}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                            <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                                <Zap className="w-3 h-3 text-amber-500" /> XP Total
                              </div>
                              <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                                {studentWorkspace.metrics.xp}
                              </div>
                            </div>
                            <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                                <Flame className="w-3 h-3 text-orange-500" /> Ofensiva
                              </div>
                              <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                                {studentWorkspace.metrics.streakDays} dias
                              </div>
                            </div>
                            <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                                <Clock className="w-3 h-3 text-blue-500" /> Estudo
                              </div>
                              <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                                {(studentWorkspace.metrics.totalStudySeconds / 3600).toFixed(1)}h
                              </div>
                            </div>
                            <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                              <div className="text-[10px] font-bold text-slate-400 uppercase">
                                Aproveitamento
                              </div>
                              <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {studentWorkspace.metrics.overallAccuracy}%
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Ajuste Manual de XP / Ofensiva / Tempo */}
                        <form
                          onSubmit={handleSaveStudentStats}
                          className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-[#800020]/20 dark:border-[#ff5c5c]/25 space-y-3"
                        >
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <SlidersHorizontal className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                            <span>Ajuste Administrativo de Pontuação, Ofensiva e Tempo de Estudo</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Bônus / Ajuste de XP
                              </label>
                              <input
                                type="number"
                                value={bonusXpInput}
                                onChange={(e) => setBonusXpInput(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Bônus de Ofensiva (dias)
                              </label>
                              <input
                                type="number"
                                value={bonusStreakInput}
                                onChange={(e) => setBonusStreakInput(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Tempo Extra (minutos)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={extraMinutesInput}
                                onChange={(e) => setExtraMinutesInput(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={statsSaving}
                              className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              {statsSaving ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Save className="w-3.5 h-3.5" />
                              )}
                              <span>Aplicar Ajustes</span>
                            </button>
                          </div>
                        </form>

                        {/* Navegador de Registros da Conta */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                {
                                  key: 'summary' as WorkspaceSectionKey,
                                  label: `Resumos (${studentWorkspace.progress.resumos_salvos?.length || 0})`
                                },
                                {
                                  key: 'trail' as WorkspaceSectionKey,
                                  label: `Trilhas (${studentWorkspace.progress.historico_atividades?.activityState?.customTrails?.length || 0})`
                                },
                                {
                                  key: 'exam' as WorkspaceSectionKey,
                                  label: `Provas Próprias (${studentWorkspace.progress.historico_atividades?.customExams?.length || 0})`
                                },
                                {
                                  key: 'attempt' as WorkspaceSectionKey,
                                  label: `Simulados Feitos (${studentWorkspace.progress.historico_simulados?.length || 0})`
                                },
                                {
                                  key: 'photo' as WorkspaceSectionKey,
                                  label: `Correções Foto (${studentWorkspace.progress.historico_correcoes_foto?.length || 0})`
                                },
                                {
                                  key: 'essay' as WorkspaceSectionKey,
                                  label: `Redações (${studentWorkspace.progress.historico_redacoes?.length || 0})`
                                }
                              ]
                            ).map((sec) => (
                              <button
                                key={sec.key}
                                type="button"
                                onClick={() => {
                                  setWorkspaceSection(sec.key);
                                  setConfirmDeleteItemKey(null);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                  workspaceSection === sec.key
                                    ? 'bg-[#800020] dark:bg-[#9a0026] text-white shadow-xs'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                              >
                                {sec.label}
                              </button>
                            ))}
                          </div>

                          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 max-h-80 overflow-y-auto bg-white dark:bg-slate-900">
                            {(() => {
                              const p = studentWorkspace.progress;
                              const rows: Array<{ id: string; title: string; subtitle: string }> =
                                workspaceSection === 'summary'
                                  ? (p.resumos_salvos || []).map((s) => ({
                                      id: s.id,
                                      title: s.summaryTitle,
                                      subtitle: `${s.subject} • ${s.keyPoints?.length || 0} pontos`
                                    }))
                                  : workspaceSection === 'trail'
                                  ? (p.historico_atividades?.activityState?.customTrails || []).map(
                                      (t) => ({
                                        id: t.id,
                                        title: t.title,
                                        subtitle: `${t.subject || 'Trilha'} • ${t.lessons?.length || 0} lições`
                                      })
                                    )
                                  : workspaceSection === 'exam'
                                  ? (p.historico_atividades?.customExams || []).map((ex) => ({
                                      id: ex.id,
                                      title: ex.title,
                                      subtitle: `${ex.category} • ${ex.totalQuestions} questões`
                                    }))
                                  : workspaceSection === 'attempt'
                                  ? (p.historico_simulados || []).map((att) => ({
                                      id: att.id,
                                      title: att.examTitle,
                                      subtitle: `${att.percentage}% (${att.score}/${att.totalQuestions})`
                                    }))
                                  : workspaceSection === 'photo'
                                  ? (p.historico_correcoes_foto || []).map((ph) => ({
                                      id: ph.id,
                                      title: ph.activityTitle,
                                      subtitle: `${ph.subject} • ${ph.accuracyPct}% acerto`
                                    }))
                                  : (p.historico_redacoes || []).map((es) => ({
                                      id: es.id,
                                      title: es.theme,
                                      subtitle: `${es.examModel} • Nota ${es.totalScore}/${es.maxTotalScore || 1000}`
                                    }));

                              if (rows.length === 0) {
                                return (
                                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                    Nenhum registro encontrado nesta categoria para este aluno.
                                  </div>
                                );
                              }

                              return rows.map((row) => {
                                const delKey = `${workspaceSection}:${row.id}`;
                                const isConfirming = confirmDeleteItemKey === delKey;
                                return (
                                  <div
                                    key={row.id}
                                    className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-bold text-slate-900 dark:text-white truncate">
                                        {row.title}
                                      </div>
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {row.subtitle}
                                      </div>
                                    </div>

                                    {isConfirming ? (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleDeleteWorkspaceItem(workspaceSection, row.id)
                                          }
                                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                                        >
                                          Confirmar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteItemKey(null)}
                                          className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] cursor-pointer"
                                        >
                                          Não
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteItemKey(delKey)}
                                        className="px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Apagar</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <form
                      onSubmit={handleSaveUser}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <Plus className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                          <span>
                            {editingEmail
                              ? `Editando acesso: ${editingEmail}`
                              : 'Cadastrar / Autorizar Novo E-mail'}
                          </span>
                        </h3>
                        {editingEmail && (
                          <button
                            type="button"
                            onClick={resetUserForm}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                          >
                            Cancelar edição
                          </button>
                        )}
                      </div>

                      {!recursosAtivosInput.permitir_externos && userTypeInput === 'externo' && (
                        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-800 dark:text-amber-200 font-medium">
                          Atenção: o acesso de contas externas está bloqueado nas configurações (Aba 3 · Módulos &amp; Regras).
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            E-mail *
                          </label>
                          <input
                            type="email"
                            required
                            disabled={Boolean(editingEmail)}
                            value={userEmailInput}
                            onChange={(e) => setUserEmailInput(e.target.value)}
                            placeholder="aluno@dominio.com"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white disabled:opacity-60"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Nome Civil *
                          </label>
                          <input
                            type="text"
                            required
                            value={userCivilNameInput}
                            onChange={(e) => setUserCivilNameInput(e.target.value)}
                            placeholder="Nome completo"
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Tipo de Usuário *
                          </label>
                          <select
                            value={userTypeInput}
                            onChange={(e) => setUserTypeInput(e.target.value as UserCategoryType)}
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-semibold"
                          >
                            <option value="ceti">Aluno CETI</option>
                            <option value="externo">Usuário Externo</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Objetivo com o sistema *
                          </label>
                          <input
                            type="text"
                            required
                            value={userGoalInput}
                            onChange={(e) => setUserGoalInput(e.target.value)}
                            placeholder="Ex: Passar no ENEM, Medicina..."
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            {editingEmail
                              ? 'Nova Senha de Acesso (deixe em branco para manter a atual)'
                              : 'Senha de Acesso para o Estudante * (mín. 6 caracteres)'}
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative flex-1 min-w-[180px]">
                              <input
                                type={showUserPassword ? 'text' : 'password'}
                                value={userPasswordInput}
                                onChange={(e) => setUserPasswordInput(e.target.value)}
                                placeholder={
                                  editingEmail
                                    ? 'Digite para redefinir a senha'
                                    : 'Crie ou gere uma senha'
                                }
                                className="w-full pl-3 pr-9 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setShowUserPassword((prev) => !prev)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                                title={showUserPassword ? 'Ocultar senha' : 'Mostrar senha'}
                              >
                                {showUserPassword ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setUserPasswordInput(generateRandomAccessPassword(8));
                                setShowUserPassword(true);
                                setCopiedCreds(false);
                              }}
                              className="px-3 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Gerar Senha</span>
                            </button>

                            {userEmailInput.trim() && userPasswordInput.trim() && (
                              <button
                                type="button"
                                onClick={() => void handleCopyCredentials()}
                                className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                {copiedCreds ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>{copiedCreds ? 'Copiado!' : 'Copiar Dados'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col justify-end">
                          <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={userUseSocialName}
                              onChange={(e) => {
                                setUserUseSocialName(e.target.checked);
                                if (!e.target.checked) setUserSocialNameInput('');
                              }}
                              className="rounded border-slate-300 text-primary-600"
                            />
                            <span>Usar Nome Social</span>
                          </label>
                          {userUseSocialName && (
                            <input
                              type="text"
                              value={userSocialNameInput}
                              onChange={(e) => setUserSocialNameInput(e.target.value)}
                              placeholder="Nome social preferido"
                              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                            />
                          )}
                        </div>

                        {userTypeInput === 'ceti' && (
                          <>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Curso Técnico
                              </label>
                              <select
                                value={userCourseInput}
                                onChange={(e) => setUserCourseInput(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              >
                                {cursosInput.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Série (configurada na Aba 4)
                              </label>
                              <select
                                value={userGradeInput}
                                onChange={(e) => setUserGradeInput(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              >
                                {seriesInput.map((g) => (
                                  <option key={g} value={g}>
                                    {g}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                                Turno (configurado na Aba 4)
                              </label>
                              <select
                                value={userShiftInput}
                                onChange={(e) => setUserShiftInput(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              >
                                {turnosInput.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={userActiveInput}
                            onChange={(e) => setUserActiveInput(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>Acesso ativo no sistema</span>
                        </label>

                        <button
                          type="submit"
                          disabled={userSaving}
                          className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          {userSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>{editingEmail ? 'Salvar Alterações' : 'Autorizar E-mail'}</span>
                        </button>
                      </div>
                    </form>

                    {/* Filtros + Busca + Lista de Cadastrados */}
                    <div className="space-y-3">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { id: 'all', label: `Todos (${users.length})` },
                              {
                                id: 'ceti',
                                label: `CETI (${users.filter((u) => u.tipo_usuario === 'ceti').length})`
                              },
                              {
                                id: 'externo',
                                label: `Externos (${users.filter((u) => u.tipo_usuario === 'externo').length})`
                              },
                              {
                                id: 'active',
                                label: `Ativos (${users.filter((u) => u.ativo).length})`
                              },
                              {
                                id: 'inactive',
                                label: `Desativados (${users.filter((u) => !u.ativo).length})`
                              }
                            ] as Array<{ id: UserFilterMode; label: string }>
                          ).map((flt) => (
                            <button
                              key={flt.id}
                              type="button"
                              onClick={() => setUserFilterMode(flt.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                userFilterMode === flt.id
                                  ? 'bg-[#800020] text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {flt.label}
                            </button>
                          ))}
                        </div>

                        <div className="relative w-full lg:w-72">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por nome, e-mail ou curso..."
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>

                      {loadingData ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          Carregando lista...
                        </div>
                      ) : filteredUsers.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                          Nenhum usuário encontrado para o filtro informado.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                          {filteredUsers.map((u) => (
                            <div
                              key={u.email}
                              className="p-3.5 bg-white dark:bg-slate-900 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {u.nome_social || u.nome_civil || u.email}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                      u.tipo_usuario === 'ceti'
                                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                                        : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20'
                                    }`}
                                  >
                                    {u.tipo_usuario === 'ceti' ? 'Aluno CETI' : 'Externo'}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                      u.ativo
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    {u.ativo ? 'Ativo' : 'Desativado'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-mono">{u.email}</span>
                                  {u.nome_social && u.nome_civil && (
                                    <>
                                      <span>&bull;</span>
                                      <span>Civil: {u.nome_civil}</span>
                                    </>
                                  )}
                                  {u.tipo_usuario === 'ceti' && u.curso_tecnico && (
                                    <>
                                      <span>&bull;</span>
                                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                                        <span
                                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                                          style={{
                                            backgroundColor: getCourseColorFromForm(u.curso_tecnico)
                                          }}
                                        />
                                        <span>
                                          {u.curso_tecnico}
                                          {u.serie ? ` (${u.serie})` : ''}
                                        </span>
                                      </span>
                                    </>
                                  )}
                                  <span>&bull;</span>
                                  <span>Objetivo: {u.objetivo || 'Não informado'}</span>
                                  <span>&bull;</span>
                                  <span
                                    className={
                                      u.senha_hash
                                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                        : 'text-amber-600 dark:text-amber-400 font-semibold'
                                    }
                                  >
                                    {u.senha_hash ? 'Senha definida' : 'Sem senha'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void openStudentWorkspace(u.email)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                                  title="Gerenciar XP, Ofensiva, Resumos, Provas, Redações e Fotos desta conta"
                                >
                                  <Database className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                                  <span>Dados &amp; XP</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleStartEditUser(u)}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Editar</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => void handleToggleUserStatus(u)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                    u.ativo
                                      ? 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                                      : 'border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                                  }`}
                                >
                                  <Power className="w-3.5 h-3.5" />
                                  <span>{u.ativo ? 'Desativar' : 'Ativar'}</span>
                                </button>

                                {confirmDeleteEmail === u.email ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteUser(u.email)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteEmail(null)}
                                      className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs cursor-pointer"
                                    >
                                      Não
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteEmail(u.email)}
                                    className="px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Excluir</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* ================================================================
                  ABA 2: MATÉRIAS E CURSOS TÉCNICOS
                 ================================================================ */}
              {activeTab === 'subjects' && (
                <form onSubmit={handleSaveSubjectsTab} className="space-y-6">
                  {/* Bloco A: Matérias Gerais */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                          <span>Matérias Gerais do Sistema ({materiasGeraisInput.length})</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Exibidas em todo o sistema (Resumos, Banco de Resumos, Atividades e Correção por Foto) para todas as contas.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRestoreDefaultSubjects}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Restaurar padrão</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {materiasGeraisInput.map((subj) => {
                        const isEditingThis = editingGeneralSubject?.original === subj;
                        if (isEditingThis) {
                          return (
                            <div
                              key={subj}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#800020] dark:border-[#ff5c5c]"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={editingGeneralSubject.draft}
                                onChange={(e) =>
                                  setEditingGeneralSubject({
                                    original: subj,
                                    draft: e.target.value
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleConfirmRenameGeneralSubject();
                                  } else if (e.key === 'Escape') {
                                    setEditingGeneralSubject(null);
                                  }
                                }}
                                className="w-36 text-xs font-semibold text-slate-900 dark:text-white bg-transparent focus:outline-hidden"
                              />
                              <button
                                type="button"
                                onClick={handleConfirmRenameGeneralSubject}
                                className="text-emerald-600 hover:text-emerald-500 cursor-pointer"
                                title="Confirmar nome"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingGeneralSubject(null)}
                                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                title="Cancelar"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        }
                        return (
                          <span
                            key={subj}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
                          >
                            <span>{subj}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingGeneralSubject({ original: subj, draft: subj })
                              }
                              className="text-slate-400 hover:text-blue-600 cursor-pointer"
                              title={`Renomear ${subj}`}
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveGeneralSubject(subj)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title={`Remover ${subj}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newGeneralSubjectText}
                        onChange={(e) => setNewGeneralSubjectText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddGeneralSubject();
                          }
                        }}
                        placeholder="Nome da nova matéria geral (ex: Educação Física, Artes, Espanhol)..."
                        className="w-full min-w-0 flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddGeneralSubject}
                        className="px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold w-full sm:w-auto flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar Matéria</span>
                      </button>
                    </div>
                  </div>

                  {/* Bloco B: Cursos Técnicos, Cores e Matérias Específicas */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <School className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Cursos Técnicos, Cores &amp; Matérias Específicas</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Cadastre os cursos técnicos, defina a cor específica de cada curso e escolha quais matérias aparecerão automaticamente na conta dos alunos matriculados.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cursos Técnicos Cadastrados ({cursosInput.length})
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {cursosInput.map((course) => {
                          const isEditingCourse = editingCourseName?.original === course;
                          const isSelectedCourse = selectedCourseForSubjects === course;
                          const specificCount = (materiasPorCursoInput[course] || []).length;
                          const courseColor = getCourseColorFromForm(course);

                          if (isEditingCourse) {
                            return (
                              <div
                                key={course}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border-2"
                                style={{ borderColor: courseColor }}
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingCourseName.draft}
                                  onChange={(e) =>
                                    setEditingCourseName({
                                      original: course,
                                      draft: e.target.value
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleConfirmRenameCourse();
                                    } else if (e.key === 'Escape') {
                                      setEditingCourseName(null);
                                    }
                                  }}
                                  className="w-44 text-xs font-semibold text-slate-900 dark:text-white bg-transparent focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={handleConfirmRenameCourse}
                                  className="text-emerald-600 hover:text-emerald-500 cursor-pointer"
                                  title="Confirmar nome do curso"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCourseName(null)}
                                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                  title="Cancelar"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={course}
                              style={{ '--course-color': courseColor } as React.CSSProperties}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                                isSelectedCourse
                                  ? 'border-[var(--course-color)] bg-[color-mix(in_srgb,var(--course-color)_14%,transparent)] text-slate-900 dark:text-white shadow-xs ring-1 ring-[var(--course-color)]'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedCourseForSubjects(course)}
                                className="inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 border border-black/15 shadow-2xs"
                                  style={{ backgroundColor: courseColor }}
                                />
                                <span>{course}</span>
                                <span
                                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                                    isSelectedCourse
                                      ? 'bg-[var(--course-color)] text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {specificCount}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingCourseName({ original: course, draft: course })
                                }
                                className="text-slate-400 hover:text-blue-600 cursor-pointer"
                                title={`Renomear ${course}`}
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCourse(course)}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                title={`Remover ${course}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={newCourseText}
                          onChange={(e) => setNewCourseText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCourse();
                            }
                          }}
                          placeholder="Nome do novo curso técnico..."
                          className="w-full min-w-0 flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddCourse}
                          className="px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold w-full sm:w-auto flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar Curso</span>
                        </button>
                      </div>
                    </div>

                    {selectedCourseForSubjects && (() => {
                      const activeCourseColor = getCourseColorFromForm(selectedCourseForSubjects);
                      return (
                        <div
                          style={{ '--course-color': activeCourseColor } as React.CSSProperties}
                          className="p-3.5 sm:p-4 rounded-xl bg-white dark:bg-slate-900 border-2 border-[color-mix(in_srgb,var(--course-color)_38%,transparent)] space-y-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-extrabold text-[var(--course-color)] flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5" />
                                <span>
                                  Configuração do Curso: {selectedCourseForSubjects}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                Cor de identificação e matérias exclusivas exibidas na conta dos alunos deste curso.
                              </p>
                            </div>
                            <span className="text-[11px] font-mono font-bold text-[var(--course-color)] tabular-nums">
                              {(materiasPorCursoInput[selectedCourseForSubjects] || []).length}{' '}
                              matéria(s)
                            </span>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <Palette className="w-4 h-4 text-[var(--course-color)] shrink-0" />
                              <div>
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                  Cor Específica do Curso
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Aplicada nos selos, filtros e destaque do curso na conta do aluno.
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {COURSE_COLOR_PRESETS.map((preset) => {
                                  const isCurrentPreset =
                                    activeCourseColor.toLowerCase() === preset.toLowerCase();
                                  return (
                                    <button
                                      key={preset}
                                      type="button"
                                      onClick={() =>
                                        handleChangeCourseColor(selectedCourseForSubjects, preset)
                                      }
                                      title={`Selecionar cor ${preset.toUpperCase()}`}
                                      aria-label={`Selecionar cor ${preset}`}
                                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-transform cursor-pointer ${
                                        isCurrentPreset
                                          ? 'scale-110 ring-2 ring-offset-1 ring-slate-900 dark:ring-white border-white'
                                          : 'border-black/15 hover:scale-105'
                                      }`}
                                      style={{ backgroundColor: preset }}
                                    >
                                      {isCurrentPreset && (
                                        <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>

                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 cursor-pointer hover:border-slate-400">
                                <input
                                  type="color"
                                  value={activeCourseColor}
                                  onChange={(e) =>
                                    handleChangeCourseColor(
                                      selectedCourseForSubjects,
                                      e.target.value
                                    )
                                  }
                                  aria-label={`Escolher cor personalizada para ${selectedCourseForSubjects}`}
                                  className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                                />
                                <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200 uppercase">
                                  {activeCourseColor}
                                </span>
                              </label>
                            </div>
                          </div>

                          {(materiasPorCursoInput[selectedCourseForSubjects] || []).length === 0 ? (
                            <div className="p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                              Nenhuma matéria específica cadastrada para este curso técnico ainda.
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {(materiasPorCursoInput[selectedCourseForSubjects] || []).map(
                                (subj) => {
                                  const isEditingCourseSubj =
                                    editingCourseSubject?.original === subj;
                                  if (isEditingCourseSubj) {
                                    return (
                                      <div
                                        key={subj}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[color-mix(in_srgb,var(--course-color)_10%,transparent)] border border-[var(--course-color)]"
                                      >
                                        <input
                                          type="text"
                                          autoFocus
                                          value={editingCourseSubject.draft}
                                          onChange={(e) =>
                                            setEditingCourseSubject({
                                              original: subj,
                                              draft: e.target.value
                                            })
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                              e.preventDefault();
                                              handleConfirmRenameCourseSubject();
                                            } else if (e.key === 'Escape') {
                                              setEditingCourseSubject(null);
                                            }
                                          }}
                                          className="w-40 text-xs font-semibold text-slate-900 dark:text-white bg-transparent focus:outline-hidden"
                                        />
                                        <button
                                          type="button"
                                          onClick={handleConfirmRenameCourseSubject}
                                          className="text-emerald-600 hover:text-emerald-500 cursor-pointer"
                                          title="Confirmar nome"
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingCourseSubject(null)}
                                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                                          title="Cancelar"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    );
                                  }
                                  return (
                                    <span
                                      key={subj}
                                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[color-mix(in_srgb,var(--course-color)_10%,transparent)] border border-[color-mix(in_srgb,var(--course-color)_38%,transparent)] text-xs font-semibold text-slate-900 dark:text-slate-100"
                                    >
                                      <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: activeCourseColor }}
                                      />
                                      <span>{subj}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingCourseSubject({
                                            original: subj,
                                            draft: subj
                                          })
                                        }
                                        className="text-slate-400 hover:text-blue-600 cursor-pointer"
                                        title={`Renomear ${subj}`}
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveCourseSubject(subj)}
                                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                        title={`Remover ${subj}`}
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </span>
                                  );
                                }
                              )}
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={newCourseSubjectText}
                              onChange={(e) => setNewCourseSubjectText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddCourseSubject();
                                }
                              }}
                              placeholder={`Adicionar matéria específica para ${selectedCourseForSubjects}...`}
                              className="w-full min-w-0 flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={handleAddCourseSubject}
                              style={{ backgroundColor: activeCourseColor }}
                              className="px-3.5 py-2 rounded-xl hover:opacity-90 text-white text-xs font-bold w-full sm:w-auto flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                                <span>Adicionar ao Curso</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:justify-end pt-2">
                    <button
                      type="submit"
                      disabled={configSaving}
                      className="px-5 py-2.5 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-extrabold text-xs w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {configSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>Salvar Matérias e Cursos</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================================
                  ABA 3: MÓDULOS, RECURSOS GLOBAIS & PARÂMETROS PEDAGÓGICOS
                 ================================================================ */}
              {activeTab === 'modules' && (
                <form onSubmit={handleSaveModulesTab} className="space-y-6">
                  {/* Seção 1: Ativação e Personalização dos 7 Módulos */}
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        <span>Controle dos 7 Módulos de Estudo</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Ative ou desative módulos na barra e na tela inicial, ou personalize seus títulos e descrições.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {MODULE_META_LIST.map((mod) => {
                        const ModIcon = mod.icon;
                        const isEnabled = modulosAtivosInput[mod.key] !== false;
                        const custom = modulosCustomInput[mod.key] || {};
                        return (
                          <div
                            key={mod.key}
                            className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                              isEnabled
                                ? `bg-white dark:bg-slate-900 ${mod.borderCls}`
                                : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 opacity-70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-xl ${mod.badgeCls} flex items-center justify-center shrink-0`}
                                >
                                  <ModIcon className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <div className="text-[10px] font-mono font-bold text-slate-400">
                                    MÓDULO {mod.num}
                                  </div>
                                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                    {custom.title?.trim() || mod.defaultTitle}
                                  </div>
                                </div>
                              </div>

                              <ToggleSwitch
                                checked={isEnabled}
                                label={`Ativar ${mod.defaultTitle}`}
                                onChange={(next) =>
                                  setModulosAtivosInput((prev) => ({ ...prev, [mod.key]: next }))
                                }
                              />
                            </div>

                            <div className="grid grid-cols-1 gap-1.5 pt-1">
                              <input
                                type="text"
                                value={custom.title ?? ''}
                                onChange={(e) =>
                                  setModulosCustomInput((prev) => ({
                                    ...prev,
                                    [mod.key]: {
                                      ...(prev[mod.key] || {}),
                                      title: e.target.value
                                    }
                                  }))
                                }
                                placeholder={`Título padrão: ${mod.defaultTitle}`}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                              />
                              <input
                                type="text"
                                value={custom.description ?? ''}
                                onChange={(e) =>
                                  setModulosCustomInput((prev) => ({
                                    ...prev,
                                    [mod.key]: {
                                      ...(prev[mod.key] || {}),
                                      description: e.target.value
                                    }
                                  }))
                                }
                                placeholder={`Descrição: ${mod.defaultDesc}`}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Seção 2: Recursos Globais */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Recursos Globais do Sistema</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        {
                          key: 'betron_mascot' as keyof SystemFeaturesConfig,
                          title: 'Assistente Betron',
                          desc: 'Mascote interativo flutuante nos módulos'
                        },
                        {
                          key: 'pwa_install' as keyof SystemFeaturesConfig,
                          title: 'Botão Instalar App (PWA)',
                          desc: 'Atalho de instalação na barra superior'
                        },
                        {
                          key: 'gamificacao_ativa' as keyof SystemFeaturesConfig,
                          title: 'Gamificação (XP e Ofensiva)',
                          desc: 'Selo de ofensiva, XP e cards de metas'
                        },
                        {
                          key: 'permitir_externos' as keyof SystemFeaturesConfig,
                          title: 'Login Público Externo',
                          desc: 'Permite login de estudantes externos'
                        },
                        {
                          key: 'permitir_pdf_aluno' as keyof SystemFeaturesConfig,
                          title: 'Exportação PDF pelos Alunos',
                          desc: 'Downloads em PDF nos Resumos e Diagnóstico'
                        }
                      ].map((feat) => (
                        <div
                          key={feat.key}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {feat.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {feat.desc}
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={recursosAtivosInput[feat.key]}
                            label={feat.title}
                            onChange={(next) =>
                              setRecursosAtivosInput((prev) => ({
                                ...prev,
                                [feat.key]: next
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seção 3: Parâmetros Pedagógicos & XP */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-emerald-600" />
                        <span>Parâmetros Pedagógicos &amp; Regras de XP</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Define o padrão inicial dos simulados, redação e o peso de XP concedido por cada ação estudantil.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Questões / Simulado
                        </label>
                        <input
                          type="number"
                          min={3}
                          max={90}
                          value={pedParamsInput.questoes_padrao_simulado}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              questoes_padrao_simulado: Number(e.target.value) || 10
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Minutos / Questão
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={pedParamsInput.minutos_por_questao}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              minutos_por_questao: Number(e.target.value) || 3
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Meta Diária (min)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={480}
                          value={pedParamsInput.meta_diaria_minutos}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              meta_diaria_minutos: Number(e.target.value) || 30
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Nota Máx. Redação
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={1000}
                          value={pedParamsInput.nota_maxima_redacao}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              nota_maxima_redacao: Number(e.target.value) || 1000
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Banca Padrão Redação
                        </label>
                        <select
                          value={pedParamsInput.banca_padrao_redacao}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              banca_padrao_redacao: e.target.value
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          {bancasInstituicoesInput.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          XP / Acerto Prova
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          value={pedParamsInput.xp_por_acerto}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              xp_por_acerto: Number(e.target.value) || 0
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          XP / Simulado
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={pedParamsInput.xp_por_simulado}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              xp_por_simulado: Number(e.target.value) || 0
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          XP / Redação
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={pedParamsInput.xp_por_redacao}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              xp_por_redacao: Number(e.target.value) || 0
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          XP / Correção Foto
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={pedParamsInput.xp_por_foto}
                          onChange={(e) =>
                            setPedParamsInput((p) => ({
                              ...p,
                              xp_por_foto: Number(e.target.value) || 0
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Orientações Pedagógicas Extras do Betron (opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={pedParamsInput.instrucoes_ia_betron || ''}
                        onChange={(e) =>
                          setPedParamsInput((p) => ({
                            ...p,
                            instrucoes_ia_betron: e.target.value
                          }))
                        }
                        placeholder="Ex: Priorizar linguagem clara do Ensino Médio Integral e contextualização ENEM..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={configSaving}
                      className="px-5 py-2.5 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-extrabold text-xs w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      {configSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>Salvar Módulos, Recursos e Regras</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================================
                  ABA 4: IDENTIDADE, SÉRIES, TURNOS, AVISOS E MANUTENÇÃO
                 ================================================================ */}
              {activeTab === 'config' && (
                <form onSubmit={handleSaveSystemInfoTab} className="space-y-5">
                  {/* Bloco 1: Identidade & Textos */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <BookMarked className="w-4 h-4 text-amber-600" />
                      <span>Identidade Visual e Textos Principais</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Nome do Sistema *
                        </label>
                        <input
                          type="text"
                          required
                          value={nomeSistemaInput}
                          onChange={(e) => setNomeSistemaInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Subtítulo do Sistema
                        </label>
                        <input
                          type="text"
                          value={subtituloSistemaInput}
                          onChange={(e) => setSubtituloSistemaInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Nome da Escola / Instituição
                        </label>
                        <input
                          type="text"
                          value={nomeEscolaInput}
                          onChange={(e) => setNomeEscolaInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Título Principal do Painel Inicial (Hero)
                        </label>
                        <input
                          type="text"
                          value={heroTituloInput}
                          onChange={(e) => setHeroTituloInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Tags do Rodapé e Login
                        </label>
                        <input
                          type="text"
                          value={rodapeTagsInput}
                          onChange={(e) => setRodapeTagsInput(e.target.value)}
                          placeholder="ENEM • FUVEST • Concursos • OBMEP"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Descrição do Painel Inicial (Hero)
                      </label>
                      <textarea
                        rows={2}
                        value={heroSubtituloInput}
                        onChange={(e) => setHeroSubtituloInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Bloco 2: Séries e Turnos */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Séries / Turmas Disponíveis ({seriesInput.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {seriesInput.map((serie) => (
                          <span
                            key={serie}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                          >
                            <span>{serie}</span>
                            {seriesInput.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSeriesInput((prev) => prev.filter((s) => s !== serie))
                                }
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={newSerieText}
                          onChange={(e) => setNewSerieText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = newSerieText.trim();
                              if (val && !seriesInput.includes(val)) {
                                setSeriesInput((prev) => [...prev, val]);
                              }
                              setNewSerieText('');
                            }
                          }}
                          placeholder="Nova série (ex: 3º Ano B)..."
                          className="w-full min-w-0 flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newSerieText.trim();
                            if (val && !seriesInput.includes(val)) {
                              setSeriesInput((prev) => [...prev, val]);
                            }
                            setNewSerieText('');
                          }}
                            className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar Série</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Turnos Disponíveis ({turnosInput.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {turnosInput.map((turno) => (
                          <span
                            key={turno}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                          >
                            <span>{turno}</span>
                            {turnosInput.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setTurnosInput((prev) => prev.filter((t) => t !== turno))
                                }
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={newTurnoText}
                          onChange={(e) => setNewTurnoText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = newTurnoText.trim();
                              if (val && !turnosInput.includes(val)) {
                                setTurnosInput((prev) => [...prev, val]);
                              }
                              setNewTurnoText('');
                            }
                          }}
                          placeholder="Novo turno (ex: Semipresencial)..."
                          className="w-full min-w-0 flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = newTurnoText.trim();
                            if (val && !turnosInput.includes(val)) {
                              setTurnosInput((prev) => [...prev, val]);
                            }
                            setNewTurnoText('');
                          }}
                            className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Adicionar Turno</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bloco 3: Comunicado Geral & Modo Manutenção */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/70 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-amber-900 dark:text-amber-200">
                          Comunicado Geral (Login e Início)
                        </span>
                        <ToggleSwitch
                          checked={avisoAtivoInput}
                          label="Exibir Comunicado Geral"
                          activeColorClass="bg-amber-500"
                          onChange={setAvisoAtivoInput}
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={avisoGeralInput}
                        onChange={(e) => setAvisoGeralInput(e.target.value)}
                        placeholder="Ex: Simulado geral aberto até sexta-feira às 18h."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    <div
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        modoManutencaoInput
                          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Wrench className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                            Modo Manutenção
                          </span>
                        </div>
                        <ToggleSwitch
                          checked={modoManutencaoInput}
                          label="Ativar Modo Manutenção"
                          activeColorClass="bg-rose-600"
                          onChange={setModoManutencaoInput}
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={mensagemManutencaoInput}
                        onChange={(e) => setMensagemManutencaoInput(e.target.value)}
                        placeholder="Mensagem exibida aos estudantes enquanto o modo manutenção estiver ligado..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Bloco 4: Mensagens da Tela de Login */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Mensagem / Contato do Grêmio Estudantil (CETI)
                      </label>
                      <textarea
                        rows={2}
                        value={gremioTextInput}
                        onChange={(e) => setGremioTextInput(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                        Informações de Acesso / Assinatura Externa
                      </label>
                      <textarea
                        rows={2}
                        value={externoTextInput}
                        onChange={(e) => setExternoTextInput(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {confirmFactoryReset ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-rose-600 dark:text-rose-400">
                          Restaurar toda a configuração padrão?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleResetFactoryConfig()}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmFactoryReset(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmFactoryReset(true)}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Restaurar Padrões de Fábrica</span>
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={configSaving}
                      className="px-5 py-2.5 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-extrabold text-xs w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      {configSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>Salvar Informações do Sistema</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ================================================================
                  ABA 5: PROVAS OFICIAIS GLOBAIS
                 ================================================================ */}
              {activeTab === 'exams' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveGlobalExamDraftToList}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          <FileUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span>
                            {editingGlobalExamId
                              ? 'Editar Prova Oficial Global'
                              : 'Criar Nova Prova / Simulado Oficial (Visível para Todos os Alunos)'}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Provas publicadas aqui aparecem automaticamente no Banco de Provas de todas as contas com selo Oficial.
                        </p>
                      </div>
                      {editingGlobalExamId && (
                        <button
                          type="button"
                          onClick={resetGlobalExamBuilder}
                          className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Cancelar Edição
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Título da Prova *
                        </label>
                        <input
                          type="text"
                          value={gExamTitle}
                          onChange={(e) => setGExamTitle(e.target.value)}
                          placeholder="Ex: Simulado Geral CETI 1º Bimestre"
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Categoria
                        </label>
                        <select
                          value={gExamCategory}
                          onChange={(e) => setGExamCategory(e.target.value as ExamCategory)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          {(['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro'] as ExamCategory[]).map(
                            (c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          Instituição
                        </label>
                        <input
                          type="text"
                          value={gExamInstitution}
                          onChange={(e) => setGExamInstitution(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Ano
                          </label>
                          <input
                            type="number"
                            value={gExamYear}
                            onChange={(e) => setGExamYear(Number(e.target.value) || 2025)}
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Minutos
                          </label>
                          <input
                            type="number"
                            min={5}
                            value={gExamDuration}
                            onChange={(e) => setGExamDuration(Number(e.target.value) || 30)}
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Construtor de Questão */}
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Adicionar Questão à Prova ({gExamQuestions.length} adicionada(s))
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <input
                          type="text"
                          value={qSubjectInput}
                          onChange={(e) => setQSubjectInput(e.target.value)}
                          placeholder="Matéria (Ex: Matemática)"
                          className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={qTopicInput}
                          onChange={(e) => setQTopicInput(e.target.value)}
                          placeholder="Tópico (Ex: Funções)"
                          className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <select
                          value={qTypeInput}
                          onChange={(e) =>
                            setQTypeInput(e.target.value as 'multiple_choice' | 'discursive')
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          <option value="multiple_choice">Múltipla Escolha</option>
                          <option value="discursive">Discursiva</option>
                        </select>
                        <select
                          value={qDifficultyInput}
                          onChange={(e) =>
                            setQDifficultyInput(e.target.value as 'Fácil' | 'Médio' | 'Difícil')
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          <option value="Fácil">Fácil</option>
                          <option value="Médio">Médio</option>
                          <option value="Difícil">Difícil</option>
                        </select>
                      </div>

                      <textarea
                        rows={2}
                        value={qTextInput}
                        onChange={(e) => setQTextInput(e.target.value)}
                        placeholder="Enunciado da questão..."
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />

                      {qTypeInput === 'multiple_choice' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={qOptA}
                            onChange={(e) => setQOptA(e.target.value)}
                            placeholder="Alternativa A *"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={qOptB}
                            onChange={(e) => setQOptB(e.target.value)}
                            placeholder="Alternativa B *"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={qOptC}
                            onChange={(e) => setQOptC(e.target.value)}
                            placeholder="Alternativa C"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={qOptD}
                            onChange={(e) => setQOptD(e.target.value)}
                            placeholder="Alternativa D"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={qOptE}
                            onChange={(e) => setQOptE(e.target.value)}
                            placeholder="Alternativa E"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                          />
                          <select
                            value={qCorrectInput}
                            onChange={(e) => setQCorrectInput(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200"
                          >
                            {['A', 'B', 'C', 'D', 'E'].map((l) => (
                              <option key={l} value={l}>
                                Gabarito: {l}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={qCorrectInput}
                          onChange={(e) => setQCorrectInput(e.target.value)}
                          placeholder="Resposta esperada para correção da questão discursiva..."
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      )}

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={qExplanationInput}
                          onChange={(e) => setQExplanationInput(e.target.value)}
                          placeholder="Explicação pedagógica (opcional)"
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddQuestionToGlobalExam}
                          className="px-3.5 py-1.5 rounded-lg bg-[#800020] hover:bg-[#9a0026] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar Questão</span>
                        </button>
                      </div>

                      {gExamQuestions.length > 0 && (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                          {gExamQuestions.map((q, idx) => (
                            <div
                              key={q.id}
                              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="truncate text-slate-800 dark:text-slate-100">
                                <strong>#{idx + 1}</strong> [{q.subject}] {q.text}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setGExamQuestions((prev) => prev.filter((item) => item.id !== q.id))
                                }
                                className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={configSaving}
                        className="px-5 py-2.5 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-extrabold text-xs w-full sm:w-auto flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {configSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        <span>
                          {editingGlobalExamId ? 'Atualizar Prova Oficial' : 'Publicar Prova Oficial'}
                        </span>
                      </button>
                    </div>
                  </form>

                  {/* Lista de Provas Oficiais Publicadas */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Provas Oficiais Publicadas ({provasGlobaisInput.length})
                    </div>
                    {provasGlobaisInput.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                        Nenhuma prova oficial publicada no momento.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {provasGlobaisInput.map((ex) => (
                          <div
                            key={ex.id}
                            className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                {ex.category} &middot; {ex.year} &middot; {ex.totalQuestions} questões
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                {ex.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {ex.institution}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleEditGlobalExam(ex)}
                                className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                                title="Editar Prova"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteGlobalExam(ex.id)}
                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                                title="Excluir Prova"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ================================================================
                  ABA 6: REDAÇÃO E BANCAS
                 ================================================================ */}
              {activeTab === 'essays' && (
                <div className="space-y-6">
                  {/* SEÇÃO 1: BANCAS EXAMINADORAS */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <School className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                          Bancas Examinadoras, Universidades &amp; Instituições
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {bancasInstituicoesInput.length} bancas cadastradas
                      </span>
                    </div>

                    <form
                      onSubmit={handleAddBancaInstituicao}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                    >
                      <input
                        type="text"
                        value={newBancaInstituicaoText}
                        onChange={(e) => setNewBancaInstituicaoText(e.target.value)}
                        placeholder="Nome da Universidade / Banca (Ex: UEMA, UFPI, UERJ, ITA...)"
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar Banca / Instituição</span>
                      </button>
                    </form>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {bancasInstituicoesInput.map((banca) => {
                        const themeCount = bancasInput.filter(
                          (t) => (t.exam || '').trim().toUpperCase() === banca.trim().toUpperCase()
                        ).length;
                        return (
                          <div
                            key={banca}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs shadow-2xs"
                          >
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {banca}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                              {themeCount} {themeCount === 1 ? 'tema' : 'temas'}
                            </span>
                            {bancasInstituicoesInput.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteBancaInstituicao(banca)}
                                title={`Remover banca ${banca}`}
                                className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer transition-colors"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* SEÇÃO 2: FORMULÁRIO DE TEMA DE REDAÇÃO */}
                  <form
                    onSubmit={handleSaveBancaItem}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <PenTool className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                        <span>
                          {editingBancaId
                            ? 'Editar Tema de Redação'
                            : 'Cadastrar Novo Tema de Redação'}
                        </span>
                      </h3>
                      {editingBancaId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBancaId(null);
                            setBancaTitleInput('');
                            setBancaQuestionInput('');
                          }}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Cancelar Edição
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Banca / Universidade
                        </label>
                        <select
                          value={bancaExamInput}
                          onChange={(e) => setBancaExamInput(e.target.value as EssayExamModel)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          {bancasInstituicoesInput.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Categoria Temática
                        </label>
                        <select
                          value={bancaCategoryInput}
                          onChange={(e) => setBancaCategoryInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          {[
                            'Sociedade',
                            'Tecnologia',
                            'Meio Ambiente',
                            'Saúde',
                            'Educação',
                            'Cultura',
                            'Economia'
                          ].map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Ano da Prova
                        </label>
                        <input
                          type="number"
                          value={bancaYearInput}
                          onChange={(e) => setBancaYearInput(Number(e.target.value) || 2024)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Título do Tema
                      </label>
                      <input
                        type="text"
                        value={bancaTitleInput}
                        onChange={(e) => setBancaTitleInput(e.target.value)}
                        placeholder="Ex: Desafios para a valorização da herança africana no Brasil"
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Enunciado / Proposta de Redação
                      </label>
                      <textarea
                        rows={3}
                        value={bancaQuestionInput}
                        onChange={(e) => setBancaQuestionInput(e.target.value)}
                        placeholder="A partir da leitura dos textos motivadores..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs cursor-pointer"
                      >
                        {editingBancaId ? 'Atualizar Tema' : 'Adicionar Tema à Banca'}
                      </button>
                    </div>
                  </form>

                  {/* SEÇÃO 3: TEMAS CADASTRADOS */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Temas e Propostas Cadastradas ({bancasInput.length})
                    </h3>

                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                      {bancasInput.map((thm) => (
                        <div
                          key={thm.id}
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                {thm.exam} {thm.year}
                              </span>
                              <span>&bull;</span>
                              <span>{thm.category}</span>
                            </div>
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                              {thm.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleEditBanca(thm)}
                              title="Editar Tema"
                              className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBanca(thm.id)}
                              title="Apagar Tema"
                              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3">
                      <button
                        type="button"
                        onClick={handleResetBancasToDefault}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Restaurar Temas &amp; Bancas Padrão</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSaveBancasToSystem()}
                        disabled={configSaving}
                        className="px-5 py-2.5 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#800020]/20"
                      >
                        {configSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        <span>Salvar Alterações das Bancas</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ================================================================
                  ABA 7: VISÃO GERAL, BACKUP JSON E SEGURANÇA DO ADMINISTRADOR
                 ================================================================ */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Cards Consolidados */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      {
                        label: 'Alunos Ativos',
                        val: overviewStats?.totalActiveStudents ?? 0,
                        sub: `${overviewStats?.totalCetiActive ?? 0} CETI • ${overviewStats?.totalExternalActive ?? 0} Ext.`,
                        icon: UserCheck,
                        cls: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300'
                      },
                      {
                        label: 'Resumos Salvos',
                        val: overviewStats?.totalResumosSalvos ?? 0,
                        sub: 'Módulo 1',
                        icon: BookOpen,
                        cls: 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70 text-[#800020] dark:text-[#ff5c5c]'
                      },
                      {
                        label: 'Trilhas Concluídas',
                        val: overviewStats?.totalTrilhasConcluidas ?? 0,
                        sub: 'Módulo 3',
                        icon: Trophy,
                        cls: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300'
                      },
                      {
                        label: 'Simulados',
                        val: overviewStats?.totalSimuladosRealizados ?? 0,
                        sub: 'Módulo 4',
                        icon: FileText,
                        cls: 'bg-purple-50/80 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800/70 text-purple-700 dark:text-purple-300'
                      },
                      {
                        label: 'Fotos Corrigidas',
                        val: overviewStats?.totalCorrecoesFoto ?? 0,
                        sub: 'Módulo 5',
                        icon: Camera,
                        cls: 'bg-pink-50/80 dark:bg-pink-950/30 border-pink-200 dark:border-pink-800/70 text-pink-700 dark:text-pink-300'
                      },
                      {
                        label: 'Redações',
                        val: overviewStats?.totalRedacoesCorrigidas ?? 0,
                        sub: 'Módulo 6',
                        icon: PenTool,
                        cls: 'bg-slate-100 dark:bg-slate-800/70 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }
                    ].map((card, i) => {
                      const CIcon = card.icon;
                      return (
                        <div key={i} className={`p-3.5 rounded-2xl border ${card.cls} space-y-1`}>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-bold uppercase truncate">
                              {card.label}
                            </span>
                            <CIcon className="w-3.5 h-3.5 shrink-0" />
                          </div>
                          <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                            {card.val}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {card.sub}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tabela de Progresso com Inspecionar Direto */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200">
                      Resumo de Progresso por Estudante ({overviewStats?.studentRows.length ?? 0})
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto">
                      {(overviewStats?.studentRows || []).map((row) => (
                        <div
                          key={row.email}
                          className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs bg-white dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {row.nome}
                            </span>{' '}
                            <span className="text-slate-400 font-mono text-[11px]">
                              ({row.email})
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                            <span>{row.xp_total} XP</span>
                            <span>{row.ofensiva}d</span>
                            <span>{row.resumosCount} res.</span>
                            <span>{row.trilhasConcluidasCount} trilhas</span>
                            <span>{row.simuladosCount} sim.</span>
                            <span>{row.fotosCount} fotos</span>
                            <span>{row.redacoesCount} red.</span>
                            <button
                              type="button"
                              onClick={() => void openStudentWorkspace(row.email)}
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
                            >
                              Inspecionar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Backup JSON + Segurança da Senha Administrativa */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-600" />
                        <span>Backup &amp; Restauração Completa (JSON)</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Exporte ou restaure todos os cadastros de alunos, progressos, resumos, provas oficiais e configurações do sistema em um único arquivo JSON.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleExportBackupJson}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Exportar Backup JSON</span>
                        </button>

                        <input
                          ref={backupFileInputRef}
                          type="file"
                          accept="application/json,.json"
                          onChange={(e) => void handleImportBackupFile(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => backupFileInputRef.current?.click()}
                          className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Importar Backup JSON</span>
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={handleChangeAdminPassword}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                        <Lock className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c]" />
                        <span>Segurança: Alterar Senha do Administrador</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="password"
                          value={currentAdminPwdInput}
                          onChange={(e) => setCurrentAdminPwdInput(e.target.value)}
                          placeholder="Senha atual"
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="password"
                          value={newAdminPwdInput}
                          onChange={(e) => setNewAdminPwdInput(e.target.value)}
                          placeholder="Nova senha (6+)"
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                        <input
                          type="password"
                          value={confirmNewAdminPwdInput}
                          onChange={(e) => setConfirmNewAdminPwdInput(e.target.value)}
                          placeholder="Confirmar nova senha"
                          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={changingAdminPwd}
                          className="px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {changingAdminPwd ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="w-3.5 h-3.5" />
                          )}
                          <span>Atualizar Senha ADM</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
