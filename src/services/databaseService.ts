import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AccountType,
  ActivitiesStorageState,
  AuthorizedUserRecord,
  EssayCorrectionResult,
  Exam,
  ExamAttempt,
  PhotoCorrectionRecord,
  SavedSummaryRecord,
  StudentProgressRecord,
  StudentSession,
  SystemConfigRecord,
  SystemFeaturesConfig,
  SystemModuleKey,
  SystemModuleOverride,
  SystemPedagogicalParams,
  UserCategoryType,
  UserProfile
} from '../types';
import { resolveAccurateExamYear } from '../utils/examYear';
import { officialEssayThemes } from '../data/essayThemes';

// ============================================================================
// CONFIGURAÇÃO SUPABASE (OPCIONAL) & FALLBACK UNIFICADO LOCAL
// ============================================================================

const RAW_SUPABASE_URL =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL
    ? String((import.meta as any).env.VITE_SUPABASE_URL).trim()
    : '';

const RAW_SUPABASE_ANON_KEY =
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY
    ? String((import.meta as any).env.VITE_SUPABASE_ANON_KEY).trim()
    : '';

function isValidSupabaseHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl === 'undefined' || rawUrl === 'null') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      !parsed.hostname.includes('seu-projeto') &&
      !parsed.hostname.includes('your-project')
    );
  } catch {
    return false;
  }
}

function isValidSupabaseKey(rawKey: string): boolean {
  if (!rawKey || rawKey === 'undefined' || rawKey === 'null') return false;
  if (rawKey.startsWith('sua_') || rawKey.startsWith('your_')) return false;
  return rawKey.length >= 16;
}

const SUPABASE_URL = isValidSupabaseHttpUrl(RAW_SUPABASE_URL) ? RAW_SUPABASE_URL : '';
const SUPABASE_ANON_KEY = isValidSupabaseKey(RAW_SUPABASE_ANON_KEY) ? RAW_SUPABASE_ANON_KEY : '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabaseClient: SupabaseClient | null = null;
let supabaseInitFailed = false;

function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || supabaseInitFailed) return null;
  if (!supabaseClient) {
    try {
      supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false }
      });
    } catch {
      supabaseInitFailed = true;
      supabaseClient = null;
      return null;
    }
  }
  return supabaseClient;
}

const UNIFIED_DB_STORAGE_KEY = 'educatron_central_db_v1';
const ACTIVE_SESSION_EMAIL_KEY = 'educatron_active_session_email';
const IDB_NAME = 'educatron_central_idb';
const IDB_VERSION = 1;
const IDB_STORE = 'central_tables';
const IDB_SNAPSHOT_KEY = 'central_database_snapshot';

export const DEFAULT_TECHNICAL_COURSES: string[] = [
  'Desenvolvimento de Sistemas',
  'Administração',
  'Guia de Turismo',
  'Marketing Digital'
];

export const DEFAULT_GENERAL_DISCIPLINES: string[] = [
  'Matemática',
  'Física',
  'Química',
  'Biologia',
  'História',
  'Geografia',
  'Língua Portuguesa',
  'Literatura',
  'Redação ENEM',
  'Filosofia',
  'Sociologia',
  'Inglês',
  'Direito Constitucional',
  'Direito Administrativo'
];

export const DEFAULT_COURSE_DISCIPLINES: Record<string, string[]> = {
  'Desenvolvimento de Sistemas': [
    'Desenvolvimento de Sistemas',
    'Lógica de Programação',
    'Banco de Dados',
    'Desenvolvimento Web',
    'Redes de Computadores'
  ],
  'Administração': [
    'Gestão Empresarial',
    'Contabilidade Básica',
    'Recursos Humanos',
    'Empreendedorismo'
  ],
  'Guia de Turismo': [
    'Turismo e Hospitalidade',
    'Patrimônio Cultural e Histórico',
    'Geografia Turística',
    'Ecoturismo e Roteiros'
  ],
  'Marketing Digital': [
    'Marketing Digital e Mídias Sociais',
    'Comunicação e Copywriting',
    'Design e Produção Audiovisual',
    'E-commerce e Métricas'
  ]
};

export function normalizeStringList(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const val = String(raw ?? '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(val);
  }
  return result;
}

export const COURSE_COLOR_PRESETS: string[] = [
  '#2563eb', // Azul
  '#059669', // Esmeralda
  '#d97706', // Âmbar
  '#9333ea', // Roxo
  '#800020', // Vinho CETI
  '#db2777', // Rosa
  '#0891b2', // Ciano
  '#4f46e5', // Índigo
  '#dc2626', // Vermelho
  '#0d9488'  // Turquesa
];

export const DEFAULT_COURSE_COLORS: Record<string, string> = {
  'Desenvolvimento de Sistemas': '#2563eb',
  'Administração': '#059669',
  'Guia de Turismo': '#d97706',
  'Marketing Digital': '#9333ea'
};

export function normalizeHexColor(raw: unknown, fallback = '#059669'): string {
  const val = String(raw ?? '').trim();
  const shortMatch = /^#([0-9a-f]{3})$/i.exec(val);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (/^#([0-9a-f]{6})$/i.test(val)) {
    return val.toLowerCase();
  }
  return fallback;
}

export function normalizeCourseColorsMap(
  rawMap: unknown,
  courses: string[]
): Record<string, string> {
  const source =
    rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)
      ? (rawMap as Record<string, unknown>)
      : null;

  const result: Record<string, string> = {};
  const courseLookup = new Map<string, string>();
  for (const course of courses) {
    courseLookup.set(course.toLowerCase(), course);
  }

  if (source) {
    for (const [rawCourse, rawColor] of Object.entries(source)) {
      const cleanCourse = String(rawCourse || '').trim();
      if (!cleanCourse) continue;
      const canonicalCourse = courseLookup.get(cleanCourse.toLowerCase()) || cleanCourse;
      const normalized = normalizeHexColor(rawColor, '');
      if (normalized) {
        result[canonicalCourse] = normalized;
      }
    }
  }

  courses.forEach((course, idx) => {
    if (!result[course]) {
      const defaultEntry = Object.entries(DEFAULT_COURSE_COLORS).find(
        ([k]) => k.toLowerCase() === course.toLowerCase()
      );
      result[course] = defaultEntry
        ? defaultEntry[1]
        : COURSE_COLOR_PRESETS[idx % COURSE_COLOR_PRESETS.length];
    }
  });

  return result;
}

export function normalizeCourseDisciplinesMap(
  rawMap: unknown,
  courses: string[],
  useDefaultsWhenMissing = true
): Record<string, string[]> {
  const source =
    rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)
      ? (rawMap as Record<string, unknown>)
      : null;

  const result: Record<string, string[]> = {};
  const courseLookup = new Map<string, string>();
  for (const course of courses) {
    courseLookup.set(course.toLowerCase(), course);
  }

  if (source) {
    for (const [rawCourse, rawList] of Object.entries(source)) {
      const cleanCourse = String(rawCourse || '').trim();
      if (!cleanCourse) continue;
      const canonicalCourse = courseLookup.get(cleanCourse.toLowerCase()) || cleanCourse;
      result[canonicalCourse] = normalizeStringList(rawList);
    }
  }

  for (const course of courses) {
    if (result[course] === undefined) {
      if (useDefaultsWhenMissing && !source) {
        const defaultEntry = Object.entries(DEFAULT_COURSE_DISCIPLINES).find(
          ([k]) => k.toLowerCase() === course.toLowerCase()
        );
        result[course] = defaultEntry ? [...defaultEntry[1]] : [];
      } else {
        result[course] = [];
      }
    }
  }

  return result;
}

export const DEFAULT_ESSAY_BANCAS = ['ENEM', 'FUVEST', 'UNICAMP', 'VUNESP'];

export const DEFAULT_SCHOOL_GRADES: string[] = [
  '1º Ano - Ensino Médio Integral',
  '2º Ano - Ensino Médio Integral',
  '3º Ano - Ensino Médio Integral (Foco ENEM)',
  'Outro / Turma CETI'
];

export const DEFAULT_SCHOOL_SHIFTS: string[] = [
  'Tempo Integral',
  'Manhã',
  'Tarde',
  'Noite'
];

export const DEFAULT_ACTIVE_MODULES: Record<SystemModuleKey, boolean> = {
  summaries: true,
  videolesson: true,
  flashcards: true,
  upload: true,
  photocorrection: true,
  essays: true,
  profile: true
};

export const DEFAULT_SYSTEM_FEATURES: SystemFeaturesConfig = {
  betron_mascot: true,
  pwa_install: true,
  gamificacao_ativa: true,
  permitir_externos: true,
  permitir_pdf_aluno: true
};

export const DEFAULT_PEDAGOGICAL_PARAMS: SystemPedagogicalParams = {
  questoes_padrao_simulado: 10,
  minutos_por_questao: 3,
  nota_maxima_redacao: 1000,
  banca_padrao_redacao: 'ENEM',
  meta_diaria_minutos: 30,
  xp_por_acerto: 20,
  xp_por_simulado: 50,
  xp_por_redacao: 100,
  xp_por_foto: 40,
  instrucoes_ia_betron: ''
};

export const DEFAULT_SYSTEM_CONFIG: SystemConfigRecord = {
  id: 'default',
  nome_sistema: 'EducaTron',
  subtitulo_sistema: 'Sistema de Estudos Inteligente',
  nome_escola: 'CETI Governador Alberto Tavares Silva',
  texto_hero_titulo: 'Simulados inteligentes & aprendizagem guiada pelo Betron',
  texto_hero_subtitulo:
    'Organize seu material em resumos no Módulo 1, assista à videoaula no Módulo 2, pratique trilhas estilo Duolingo no Módulo 3, resolva simulados no Módulo 4, corrija atividades do caderno por foto no Módulo 5, treine redação no Módulo 6 e acompanhe seu diagnóstico no Módulo 7.',
  rodape_tags: 'ENEM • FUVEST • Concursos • OBMEP',
  aviso_geral: '',
  aviso_ativo: true,
  modo_manutencao: false,
  mensagem_manutencao:
    'O sistema está passando por uma rápida atualização administrativa. Tente novamente em alguns instantes.',
  series_disponiveis: [...DEFAULT_SCHOOL_GRADES],
  turnos_disponiveis: [...DEFAULT_SCHOOL_SHIFTS],
  cursos_tecnicos: [...DEFAULT_TECHNICAL_COURSES],
  cores_cursos: normalizeCourseColorsMap(DEFAULT_COURSE_COLORS, DEFAULT_TECHNICAL_COURSES),
  materias_gerais: [...DEFAULT_GENERAL_DISCIPLINES],
  materias_por_curso: normalizeCourseDisciplinesMap(undefined, DEFAULT_TECHNICAL_COURSES, true),
  modulos_ativos: { ...DEFAULT_ACTIVE_MODULES },
  modulos_custom: {},
  recursos_ativos: { ...DEFAULT_SYSTEM_FEATURES },
  parametros_pedagogicos: { ...DEFAULT_PEDAGOGICAL_PARAMS },
  provas_globais: [],
  bancas_instituicoes: [...DEFAULT_ESSAY_BANCAS],
  bancas_redacao: [...officialEssayThemes],
  texto_contato_gremio:
    'Caso seja aluno do CETI Governador Alberto Tavares Silva, entre em contato com o Grêmio Estudantil para liberar seu cadastro.',
  texto_assinatura_externa:
    'Para público externo, solicite sua assinatura para liberar o acesso ao sistema.'
};

function normalizeActiveModules(
  rawModules: Partial<Record<SystemModuleKey, boolean>> | undefined,
  fallbackModules?: Record<SystemModuleKey, boolean>
): Record<SystemModuleKey, boolean> {
  const base = { ...DEFAULT_ACTIVE_MODULES, ...(fallbackModules || {}) };
  if (!rawModules || typeof rawModules !== 'object') return base;
  return {
    summaries: rawModules.summaries !== undefined ? Boolean(rawModules.summaries) : base.summaries,
    videolesson:
      rawModules.videolesson !== undefined ? Boolean(rawModules.videolesson) : base.videolesson,
    flashcards:
      rawModules.flashcards !== undefined ? Boolean(rawModules.flashcards) : base.flashcards,
    upload: rawModules.upload !== undefined ? Boolean(rawModules.upload) : base.upload,
    photocorrection:
      rawModules.photocorrection !== undefined
        ? Boolean(rawModules.photocorrection)
        : base.photocorrection,
    essays: rawModules.essays !== undefined ? Boolean(rawModules.essays) : base.essays,
    profile: rawModules.profile !== undefined ? Boolean(rawModules.profile) : base.profile
  };
}

function normalizeModulesCustom(
  rawCustom: Partial<Record<SystemModuleKey, SystemModuleOverride>> | undefined,
  fallbackCustom?: Partial<Record<SystemModuleKey, SystemModuleOverride>>
): Partial<Record<SystemModuleKey, SystemModuleOverride>> {
  const source = rawCustom && typeof rawCustom === 'object' ? rawCustom : fallbackCustom || {};
  const out: Partial<Record<SystemModuleKey, SystemModuleOverride>> = {};
  (Object.keys(DEFAULT_ACTIVE_MODULES) as SystemModuleKey[]).forEach((key) => {
    const entry = source[key];
    if (entry && typeof entry === 'object') {
      const title = typeof entry.title === 'string' ? entry.title.trim() : '';
      const description = typeof entry.description === 'string' ? entry.description.trim() : '';
      if (title || description) {
        out[key] = {
          ...(title ? { title } : {}),
          ...(description ? { description } : {})
        };
      }
    }
  });
  return out;
}

function normalizeSystemFeatures(
  rawFeatures: Partial<SystemFeaturesConfig> | undefined,
  fallbackFeatures?: SystemFeaturesConfig
): SystemFeaturesConfig {
  const base = { ...DEFAULT_SYSTEM_FEATURES, ...(fallbackFeatures || {}) };
  if (!rawFeatures || typeof rawFeatures !== 'object') return base;
  return {
    betron_mascot:
      rawFeatures.betron_mascot !== undefined
        ? Boolean(rawFeatures.betron_mascot)
        : base.betron_mascot,
    pwa_install:
      rawFeatures.pwa_install !== undefined ? Boolean(rawFeatures.pwa_install) : base.pwa_install,
    gamificacao_ativa:
      rawFeatures.gamificacao_ativa !== undefined
        ? Boolean(rawFeatures.gamificacao_ativa)
        : base.gamificacao_ativa,
    permitir_externos:
      rawFeatures.permitir_externos !== undefined
        ? Boolean(rawFeatures.permitir_externos)
        : base.permitir_externos,
    permitir_pdf_aluno:
      rawFeatures.permitir_pdf_aluno !== undefined
        ? Boolean(rawFeatures.permitir_pdf_aluno)
        : base.permitir_pdf_aluno
  };
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function normalizePedagogicalParams(
  rawParams: Partial<SystemPedagogicalParams> | undefined,
  fallbackParams?: SystemPedagogicalParams
): SystemPedagogicalParams {
  const base = { ...DEFAULT_PEDAGOGICAL_PARAMS, ...(fallbackParams || {}) };
  if (!rawParams || typeof rawParams !== 'object') return base;
  return {
    questoes_padrao_simulado: clampInt(
      rawParams.questoes_padrao_simulado,
      base.questoes_padrao_simulado,
      3,
      90
    ),
    minutos_por_questao: clampInt(rawParams.minutos_por_questao, base.minutos_por_questao, 1, 15),
    nota_maxima_redacao: clampInt(rawParams.nota_maxima_redacao, base.nota_maxima_redacao, 10, 1000),
    banca_padrao_redacao:
      typeof rawParams.banca_padrao_redacao === 'string' && rawParams.banca_padrao_redacao.trim()
        ? rawParams.banca_padrao_redacao.trim()
        : base.banca_padrao_redacao,
    meta_diaria_minutos: clampInt(rawParams.meta_diaria_minutos, base.meta_diaria_minutos, 5, 480),
    xp_por_acerto: clampInt(rawParams.xp_por_acerto, base.xp_por_acerto, 0, 500),
    xp_por_simulado: clampInt(rawParams.xp_por_simulado, base.xp_por_simulado, 0, 1000),
    xp_por_redacao: clampInt(rawParams.xp_por_redacao, base.xp_por_redacao, 0, 1000),
    xp_por_foto: clampInt(rawParams.xp_por_foto, base.xp_por_foto, 0, 1000),
    instrucoes_ia_betron:
      typeof rawParams.instrucoes_ia_betron === 'string'
        ? rawParams.instrucoes_ia_betron
        : base.instrucoes_ia_betron || ''
  };
}

export function normalizeSystemConfigRecord(
  rawCfg: Partial<SystemConfigRecord> | null | undefined,
  fallbackCfg?: SystemConfigRecord
): SystemConfigRecord {
  const courses =
    Array.isArray(rawCfg?.cursos_tecnicos) && normalizeStringList(rawCfg.cursos_tecnicos).length > 0
      ? normalizeStringList(rawCfg.cursos_tecnicos)
      : fallbackCfg?.cursos_tecnicos && fallbackCfg.cursos_tecnicos.length > 0
      ? normalizeStringList(fallbackCfg.cursos_tecnicos)
      : [...DEFAULT_TECHNICAL_COURSES];

  const hasRawGeneral = Array.isArray(rawCfg?.materias_gerais);
  const materiasGerais = hasRawGeneral
    ? normalizeStringList(rawCfg?.materias_gerais)
    : Array.isArray(fallbackCfg?.materias_gerais)
    ? normalizeStringList(fallbackCfg.materias_gerais)
    : [...DEFAULT_GENERAL_DISCIPLINES];

  const rawMapSource =
    rawCfg?.materias_por_curso && typeof rawCfg.materias_por_curso === 'object'
      ? rawCfg.materias_por_curso
      : fallbackCfg?.materias_por_curso;

  const materiasPorCurso = normalizeCourseDisciplinesMap(rawMapSource, courses, true);

  const rawColorSource =
    rawCfg?.cores_cursos && typeof rawCfg.cores_cursos === 'object'
      ? rawCfg.cores_cursos
      : fallbackCfg?.cores_cursos;

  const coresCursos = normalizeCourseColorsMap(rawColorSource, courses);

  const bancasInstituicoes =
    Array.isArray(rawCfg?.bancas_instituicoes) && normalizeStringList(rawCfg.bancas_instituicoes).length > 0
      ? normalizeStringList(rawCfg.bancas_instituicoes)
      : fallbackCfg?.bancas_instituicoes && fallbackCfg.bancas_instituicoes.length > 0
      ? normalizeStringList(fallbackCfg.bancas_instituicoes)
      : [...DEFAULT_ESSAY_BANCAS];

  const bancasRedacao =
    Array.isArray(rawCfg?.bancas_redacao) && rawCfg.bancas_redacao.length > 0
      ? rawCfg.bancas_redacao
      : fallbackCfg?.bancas_redacao && fallbackCfg.bancas_redacao.length > 0
      ? fallbackCfg.bancas_redacao
      : [...officialEssayThemes];

  const seriesDisponiveis =
    Array.isArray(rawCfg?.series_disponiveis) && normalizeStringList(rawCfg.series_disponiveis).length > 0
      ? normalizeStringList(rawCfg.series_disponiveis)
      : fallbackCfg?.series_disponiveis && fallbackCfg.series_disponiveis.length > 0
      ? normalizeStringList(fallbackCfg.series_disponiveis)
      : [...DEFAULT_SCHOOL_GRADES];

  const turnosDisponiveis =
    Array.isArray(rawCfg?.turnos_disponiveis) && normalizeStringList(rawCfg.turnos_disponiveis).length > 0
      ? normalizeStringList(rawCfg.turnos_disponiveis)
      : fallbackCfg?.turnos_disponiveis && fallbackCfg.turnos_disponiveis.length > 0
      ? normalizeStringList(fallbackCfg.turnos_disponiveis)
      : [...DEFAULT_SCHOOL_SHIFTS];

  const provasGlobais = Array.isArray(rawCfg?.provas_globais)
    ? rawCfg.provas_globais
    : Array.isArray(fallbackCfg?.provas_globais)
    ? fallbackCfg.provas_globais
    : [];

  return {
    id: 'default',
    nome_sistema:
      typeof rawCfg?.nome_sistema === 'string' && rawCfg.nome_sistema.trim()
        ? rawCfg.nome_sistema.trim()
        : fallbackCfg?.nome_sistema || DEFAULT_SYSTEM_CONFIG.nome_sistema,
    subtitulo_sistema:
      typeof rawCfg?.subtitulo_sistema === 'string' && rawCfg.subtitulo_sistema.trim()
        ? rawCfg.subtitulo_sistema.trim()
        : fallbackCfg?.subtitulo_sistema || DEFAULT_SYSTEM_CONFIG.subtitulo_sistema,
    nome_escola:
      typeof rawCfg?.nome_escola === 'string' && rawCfg.nome_escola.trim()
        ? rawCfg.nome_escola.trim()
        : fallbackCfg?.nome_escola || DEFAULT_SYSTEM_CONFIG.nome_escola,
    texto_hero_titulo:
      typeof rawCfg?.texto_hero_titulo === 'string' && rawCfg.texto_hero_titulo.trim()
        ? rawCfg.texto_hero_titulo.trim()
        : fallbackCfg?.texto_hero_titulo || DEFAULT_SYSTEM_CONFIG.texto_hero_titulo,
    texto_hero_subtitulo:
      typeof rawCfg?.texto_hero_subtitulo === 'string' && rawCfg.texto_hero_subtitulo.trim()
        ? rawCfg.texto_hero_subtitulo.trim()
        : fallbackCfg?.texto_hero_subtitulo || DEFAULT_SYSTEM_CONFIG.texto_hero_subtitulo,
    rodape_tags:
      typeof rawCfg?.rodape_tags === 'string' && rawCfg.rodape_tags.trim()
        ? rawCfg.rodape_tags.trim()
        : fallbackCfg?.rodape_tags || DEFAULT_SYSTEM_CONFIG.rodape_tags,
    aviso_geral:
      typeof rawCfg?.aviso_geral === 'string'
        ? rawCfg.aviso_geral
        : fallbackCfg?.aviso_geral ?? DEFAULT_SYSTEM_CONFIG.aviso_geral,
    aviso_ativo:
      rawCfg?.aviso_ativo !== undefined
        ? Boolean(rawCfg.aviso_ativo)
        : fallbackCfg?.aviso_ativo !== undefined
        ? Boolean(fallbackCfg.aviso_ativo)
        : true,
    modo_manutencao:
      rawCfg?.modo_manutencao !== undefined
        ? Boolean(rawCfg.modo_manutencao)
        : Boolean(fallbackCfg?.modo_manutencao),
    mensagem_manutencao:
      typeof rawCfg?.mensagem_manutencao === 'string' && rawCfg.mensagem_manutencao.trim()
        ? rawCfg.mensagem_manutencao
        : fallbackCfg?.mensagem_manutencao || DEFAULT_SYSTEM_CONFIG.mensagem_manutencao,
    series_disponiveis: seriesDisponiveis,
    turnos_disponiveis: turnosDisponiveis,
    cursos_tecnicos: courses,
    cores_cursos: coresCursos,
    materias_gerais:
      materiasGerais.length > 0 || hasRawGeneral ? materiasGerais : [...DEFAULT_GENERAL_DISCIPLINES],
    materias_por_curso: materiasPorCurso,
    modulos_ativos: normalizeActiveModules(rawCfg?.modulos_ativos, fallbackCfg?.modulos_ativos),
    modulos_custom: normalizeModulesCustom(rawCfg?.modulos_custom, fallbackCfg?.modulos_custom),
    recursos_ativos: normalizeSystemFeatures(rawCfg?.recursos_ativos, fallbackCfg?.recursos_ativos),
    parametros_pedagogicos: normalizePedagogicalParams(
      rawCfg?.parametros_pedagogicos,
      fallbackCfg?.parametros_pedagogicos
    ),
    provas_globais: provasGlobais,
    bancas_instituicoes: bancasInstituicoes,
    bancas_redacao: bancasRedacao,
    texto_contato_gremio:
      typeof rawCfg?.texto_contato_gremio === 'string' && rawCfg.texto_contato_gremio.trim()
        ? rawCfg.texto_contato_gremio
        : fallbackCfg?.texto_contato_gremio || DEFAULT_SYSTEM_CONFIG.texto_contato_gremio,
    texto_assinatura_externa:
      typeof rawCfg?.texto_assinatura_externa === 'string' &&
      rawCfg.texto_assinatura_externa.trim()
        ? rawCfg.texto_assinatura_externa
        : fallbackCfg?.texto_assinatura_externa || DEFAULT_SYSTEM_CONFIG.texto_assinatura_externa,
    updated_at: rawCfg?.updated_at ?? fallbackCfg?.updated_at
  };
}

export const INITIAL_AUTHORIZED_USERS: AuthorizedUserRecord[] = [];

export const APP_DATA_VERSION = '1.0.0-clean';
const APP_DATA_VERSION_KEY = 'educatron_app_data_version';

function checkAndResetOldCacheIfNeeded(): void {
  if (typeof window === 'undefined') return;
  try {
    const storedVersion = localStorage.getItem(APP_DATA_VERSION_KEY);
    if (storedVersion !== APP_DATA_VERSION) {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('educatron_') || k.startsWith('eduprovas_'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(APP_DATA_VERSION_KEY, APP_DATA_VERSION);
      try {
        if (typeof indexedDB !== 'undefined') {
          indexedDB.deleteDatabase(IDB_NAME);
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
}

interface UnifiedCentralDatabase {
  usuarios_autorizados: Record<string, AuthorizedUserRecord>;
  progresso_alunos: Record<string, StudentProgressRecord>;
  configuracoes_sistema: SystemConfigRecord;
}

let inMemoryDbCache: UnifiedCentralDatabase | null = null;

// ============================================================================
// UTILITÁRIOS PUROS (NORMALIZAÇÃO, DATAS, CÁLCULO REAL DE PROGRESSO)
// ============================================================================

export function normalizeDbEmail(email?: string | null): string {
  return String(email || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const out = new Uint8Array(new ArrayBuffer(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateRandomAccessPassword(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet[bytes[i] % alphabet.length];
  }
  return result;
}

export async function hashUserPassword(
  plainPassword: string,
  existingSaltHex?: string
): Promise<string> {
  const saltBytes: Uint8Array<ArrayBuffer> = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : (() => {
        const b = new Uint8Array(new ArrayBuffer(16));
        if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
          globalThis.crypto.getRandomValues(b);
        } else {
          for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
        }
        return b;
      })();
  const saltHex = bytesToHex(saltBytes);
  const encoder = new TextEncoder();
  const subtle = typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined;
  if (!subtle) {
    throw new Error('Criptografia WebCrypto indisponível neste ambiente.');
  }
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(plainPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 10000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  const hashHex = bytesToHex(new Uint8Array(derivedBits));
  return `pbkdf2$${saltHex}$${hashHex}`;
}

export async function verifyUserPassword(
  plainPassword: string,
  storedHash?: string | null
): Promise<boolean> {
  if (!storedHash || !plainPassword) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex) return false;
  const candidate = await hashUserPassword(plainPassword, saltHex);
  const candidateHex = candidate.split('$')[2] || '';
  if (candidateHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    diff |= candidateHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export function isCetiStudentProfile(
  profile?: {
    tipo_usuario?: UserCategoryType;
    accountType?: AccountType;
    schoolOrPrep?: string;
    schoolName?: string;
    technicalCourse?: string;
  } | null
): boolean {
  if (!profile) return false;
  if (profile.tipo_usuario === 'externo') return false;
  if (profile.tipo_usuario === 'ceti') return true;
  if (profile.accountType === 'paid_subscriber') return false;
  if ((profile.technicalCourse || '').toLowerCase() === 'externo') return false;
  if (profile.accountType === 'ceti_student') return true;
  const school = (profile.schoolOrPrep || profile.schoolName || '').toLowerCase();
  return school.includes('ceti') || school.includes('alberto tavares');
}

export function getLocalDateKey(dateInput: Date | string | number = new Date()): string {
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const brMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (brMatch) {
      return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    }
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + deltaDays);
  return utc.toISOString().slice(0, 10);
}

export function computeConsecutiveStreak(
  activityDates: string[],
  referenceDateKey: string = getLocalDateKey()
): number {
  const validDays = Array.from(
    new Set(
      (activityDates || [])
        .map((d) => getLocalDateKey(d))
        .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    )
  ).sort();

  if (validDays.length === 0 || !referenceDateKey) return 0;

  const daySet = new Set(validDays);
  const yesterdayKey = shiftDateKey(referenceDateKey, -1);

  let anchorDay: string | null = null;
  if (daySet.has(referenceDateKey)) {
    anchorDay = referenceDateKey;
  } else if (daySet.has(yesterdayKey)) {
    anchorDay = yesterdayKey;
  } else {
    return 0;
  }

  let streak = 0;
  let cursor = anchorDay;
  while (daySet.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function createEmptyActivitiesState(): ActivitiesStorageState {
  return {
    customTrails: [],
    selectedTrailId: null,
    completedLessonIds: [],
    lessonCompletions: {},
    totalActivityXp: 0,
    pendingReviewExercises: []
  };
}

export function createEmptyStudentProgressRecord(email = ''): StudentProgressRecord {
  return {
    email: normalizeDbEmail(email),
    ofensiva: 0,
    xp_total: 0,
    historico_simulados: [],
    historico_atividades: {
      activityState: createEmptyActivitiesState(),
      flashcardsState: null,
      essayDraftState: null,
      customExams: [],
      studyStats: {
        totalStudySeconds: 0,
        extraStudySeconds: 0,
        flashcardActivitiesCount: 0,
        activityXp: 0,
        activityDates: [],
        betronHidden: false,
        betronPosition: null
      }
    },
    historico_redacoes: [],
    historico_correcoes_foto: [],
    resumos_salvos: [],
    updated_at: new Date().toISOString()
  };
}

export interface ComputedDiagnosticSummary {
  streakDays: number;
  totalExamsTaken: number;
  totalEssaysTaken: number;
  totalPhotoCorrectionsTaken: number;
  totalPhotoQuestionsChecked: number;
  totalPhotoQuestionsCorrect: number;
  totalSolvedQuestions: number;
  totalCorrectAnswers: number;
  totalStudySeconds: number;
  extraStudySeconds: number;
  flashcardActivitiesCount: number;
  activityXp: number;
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

export function computeStudentMetrics(
  progress: StudentProgressRecord,
  referenceDateKey: string = getLocalDateKey()
): ComputedDiagnosticSummary {
  const safeAttempts = Array.isArray(progress.historico_simulados)
    ? progress.historico_simulados
    : [];
  const safeEssays = Array.isArray(progress.historico_redacoes)
    ? progress.historico_redacoes
    : [];
  const safePhotoCorrections = Array.isArray(progress.historico_correcoes_foto)
    ? progress.historico_correcoes_foto
    : [];
  const stats = progress.historico_atividades?.studyStats || {};

  const activityDates = Array.from(
    new Set(
      [
        ...(stats.activityDates || []).map((d) => getLocalDateKey(d)),
        ...safeAttempts.map((a) => getLocalDateKey(a.date)),
        ...safeEssays.map((e) => getLocalDateKey(e.correctedAtIso || e.correctedAt)),
        ...safePhotoCorrections.map((p) => getLocalDateKey(p.correctedAtIso || p.correctedAt))
      ].filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    )
  ).sort();

  const baseStreakDays = computeConsecutiveStreak(activityDates, referenceDateKey);
  const bonusStreakDays = Number(stats.bonusStreakDays || 0);
  const streakDays = Math.max(0, baseStreakDays + bonusStreakDays);
  const totalExamsTaken = safeAttempts.length;
  const totalEssaysTaken = safeEssays.length;
  const totalPhotoCorrectionsTaken = safePhotoCorrections.length;
  const totalPhotoQuestionsChecked = safePhotoCorrections.reduce(
    (acc, item) => acc + (item.totalQuestions || item.questions?.length || 0),
    0
  );
  const totalPhotoQuestionsCorrect = safePhotoCorrections.reduce(
    (acc, item) => acc + (item.correctCount || 0),
    0
  );
  const totalSolvedQuestions = safeAttempts.reduce(
    (acc, item) => acc + (item.totalQuestions || 0),
    0
  );
  const totalCorrectAnswers = safeAttempts.reduce((acc, item) => acc + (item.score || 0), 0);
  const examTimeSeconds = safeAttempts.reduce(
    (acc, item) => acc + (item.timeSpentSeconds || 0),
    0
  );
  const extraStudySeconds = Math.max(0, Math.round(stats.extraStudySeconds || 0));
  const totalStudySeconds = examTimeSeconds + extraStudySeconds;

  const overallAccuracy =
    totalSolvedQuestions > 0
      ? Math.round((totalCorrectAnswers / totalSolvedQuestions) * 100)
      : totalExamsTaken > 0
      ? Math.round(
          safeAttempts.reduce((acc, item) => acc + (item.percentage || 0), 0) / totalExamsTaken
        )
      : totalPhotoQuestionsChecked > 0
      ? Math.round((totalPhotoQuestionsCorrect / totalPhotoQuestionsChecked) * 100)
      : 0;

  const averageTimePerQuestionSeconds =
    totalSolvedQuestions > 0 ? Math.round(examTimeSeconds / totalSolvedQuestions) : 0;

  const flashcardActivitiesCount = Math.max(0, stats.flashcardActivitiesCount || 0);
  const activityXp = Math.max(
    0,
    stats.activityXp || 0,
    progress.historico_atividades?.activityState?.totalActivityXp || 0
  );
  const pedParams =
    inMemoryDbCache?.configuracoes_sistema?.parametros_pedagogicos || DEFAULT_PEDAGOGICAL_PARAMS;
  const bonusXp = Number(stats.bonusXp || 0);
  const xp = Math.max(
    0,
    totalCorrectAnswers * pedParams.xp_por_acerto +
      totalExamsTaken * pedParams.xp_por_simulado +
      totalEssaysTaken * pedParams.xp_por_redacao +
      totalPhotoCorrectionsTaken * pedParams.xp_por_foto +
      totalPhotoQuestionsCorrect * 15 +
      activityXp +
      flashcardActivitiesCount * 25 +
      bonusXp
  );

  if (totalExamsTaken === 0) {
    const photoSubjectStats: Record<string, { subject: string; correct: number; total: number }> = {};
    for (const pc of safePhotoCorrections) {
      const subj = pc.subject || 'Atividade Escolar';
      const qCount = pc.totalQuestions || pc.questions?.length || 0;
      const cCount = pc.correctCount || 0;
      if (qCount > 0) {
        if (!photoSubjectStats[subj]) {
          photoSubjectStats[subj] = { subject: subj, correct: 0, total: 0 };
        }
        photoSubjectStats[subj].correct += cCount;
        photoSubjectStats[subj].total += qCount;
      }
    }
    const rankedPhoto = Object.values(photoSubjectStats)
      .filter((s) => s.total > 0)
      .map((s) => ({ ...s, pct: Math.round((s.correct / s.total) * 100) }));

    const photoStrengths = rankedPhoto
      .filter((s) => s.pct >= 70)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 4)
      .map((s) => `${s.subject} — foto (${s.pct}% de acerto)`);

    const photoWeaknessesList = rankedPhoto
      .filter((s) => s.pct < 70)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 4);

    const photoWeaknesses = photoWeaknessesList.map(
      (s) => `${s.subject} — foto (${s.pct}% de acerto)`
    );

    const criticalAction =
      totalPhotoCorrectionsTaken > 0
        ? photoWeaknessesList.length > 0
          ? `Nas atividades corrigidas por foto (Módulo 5), priorize revisão em ${photoWeaknessesList[0].subject} (${photoWeaknessesList[0].pct}% de acerto) com o passo a passo guiado antes do próximo simulado.`
          : 'Ótimo desempenho nas atividades corrigidas por foto (Módulo 5)! Realize um simulado no Módulo 4 para ampliar seu diagnóstico.'
        : 'Realize seu primeiro simulado, correção de atividade por foto ou redação para gerar automaticamente o diagnóstico de pontos fortes e temas prioritários.';

    return {
      streakDays,
      totalExamsTaken: 0,
      totalEssaysTaken,
      totalPhotoCorrectionsTaken,
      totalPhotoQuestionsChecked,
      totalPhotoQuestionsCorrect,
      totalSolvedQuestions: 0,
      totalCorrectAnswers: 0,
      totalStudySeconds,
      extraStudySeconds,
      flashcardActivitiesCount,
      activityXp,
      xp,
      overallAccuracy,
      averageTimePerQuestionSeconds: 0,
      activityDates,
      lastActivityDate: activityDates[activityDates.length - 1],
      diagnosticHighlights: {
        strengths: photoStrengths,
        weaknesses: photoWeaknesses,
        criticalAction
      }
    };
  }

  const topicStats: Record<
    string,
    { topic: string; subject: string; correct: number; total: number }
  > = {};
  for (const attempt of safeAttempts) {
    for (const pt of attempt.performanceByTopic || []) {
      if (!topicStats[pt.topic]) {
        topicStats[pt.topic] = {
          topic: pt.topic,
          subject: pt.subject,
          correct: 0,
          total: 0
        };
      }
      topicStats[pt.topic].correct += pt.correct;
      topicStats[pt.topic].total += pt.total;
    }
  }

  const rankedTopics = Object.values(topicStats)
    .filter((t) => t.total > 0)
    .map((t) => ({
      ...t,
      pct: Math.round((t.correct / t.total) * 100)
    }));

  const strengths = rankedTopics
    .filter((t) => t.pct >= 70)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4)
    .map((t) => `${t.topic} (${t.pct}% de acerto)`);

  const weaknessesList = rankedTopics
    .filter((t) => t.pct < 70)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 4);

  const weaknesses = weaknessesList.map((t) => `${t.topic} (${t.pct}% de acerto)`);

  const criticalAction =
    weaknessesList.length > 0
      ? `Prioridade de revisão: focar em ${weaknessesList[0].topic} (${weaknessesList[0].pct}% de acerto). Pratique atividades diversas (quiz, pares, discursivas e flashcards) sobre esse tema no Módulo 3 antes do próximo simulado.`
      : 'Excelente consistência nos simulados realizados! Continue praticando novos cadernos e trilhas de atividades diversas no Módulo 3 para manter o rendimento.';

  return {
    streakDays,
    totalExamsTaken,
    totalEssaysTaken,
    totalPhotoCorrectionsTaken,
    totalPhotoQuestionsChecked,
    totalPhotoQuestionsCorrect,
    totalSolvedQuestions,
    totalCorrectAnswers,
    totalStudySeconds,
    extraStudySeconds,
    flashcardActivitiesCount,
    activityXp,
    xp,
    overallAccuracy,
    averageTimePerQuestionSeconds,
    activityDates,
    lastActivityDate: safeAttempts[0]?.date || activityDates[activityDates.length - 1],
    diagnosticHighlights: {
      strengths,
      weaknesses,
      criticalAction
    }
  };
}

export function buildUserProfileFromRecords(
  user?: AuthorizedUserRecord | null,
  progress?: StudentProgressRecord | null
): UserProfile {
  const safeProgress = progress || createEmptyStudentProgressRecord(user?.email || '');
  const metrics = computeStudentMetrics(safeProgress);
  const isCeti = user ? user.tipo_usuario === 'ceti' : false;
  const displayName = user?.nome_social?.trim() || user?.nome_civil?.trim() || 'Estudante';
  const schoolName =
    inMemoryDbCache?.configuracoes_sistema?.nome_escola ||
    'CETI Governador Alberto Tavares Silva';
  const systemName =
    inMemoryDbCache?.configuracoes_sistema?.nome_sistema || 'EducaTron';

  return {
    id: `usr_${(user?.email || 'anonimo').replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'anon'}`,
    name: displayName,
    email: user?.email || '',
    targetGoal: user?.objetivo?.trim() || 'ENEM & Vestibulares',
    schoolOrPrep: user
      ? isCeti
        ? schoolName
        : 'Estudante Externo'
      : `Sistema ${systemName}`,
    accountType: user ? (isCeti ? 'ceti_student' : 'paid_subscriber') : undefined,
    tipo_usuario: user?.tipo_usuario,
    planName: user ? (isCeti ? 'Aluno CETI Autorizado' : 'Estudante Externo') : undefined,
    avatarUrl: user?.foto,
    civilName: user?.nome_civil,
    socialName: user?.nome_social,
    isTransPerson: Boolean(user?.nome_social),
    technicalCourse: user?.curso_tecnico,
    streakDays: metrics.streakDays,
    totalExamsTaken: metrics.totalExamsTaken,
    totalEssaysTaken: metrics.totalEssaysTaken,
    totalPhotoCorrectionsTaken: metrics.totalPhotoCorrectionsTaken,
    totalPhotoQuestionsChecked: metrics.totalPhotoQuestionsChecked,
    totalPhotoQuestionsCorrect: metrics.totalPhotoQuestionsCorrect,
    totalSolvedQuestions: metrics.totalSolvedQuestions,
    totalCorrectAnswers: metrics.totalCorrectAnswers,
    totalStudySeconds: metrics.totalStudySeconds,
    xp: metrics.xp,
    overallAccuracy: metrics.overallAccuracy,
    averageTimePerQuestionSeconds: metrics.averageTimePerQuestionSeconds,
    activityDates: metrics.activityDates,
    diagnosticHighlights: metrics.diagnosticHighlights
  };
}

export function buildStudentSessionFromUser(user: AuthorizedUserRecord): StudentSession {
  const isCeti = user.tipo_usuario === 'ceti';
  const displayName = user.nome_social?.trim() || user.nome_civil?.trim() || 'Estudante';
  const schoolName =
    inMemoryDbCache?.configuracoes_sistema?.nome_escola ||
    'CETI Governador Alberto Tavares Silva';
  return {
    id: `usr_${user.email.replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'aluno'}`,
    name: displayName,
    civilName: user.nome_civil,
    socialName: user.nome_social,
    isTransPerson: Boolean(user.nome_social),
    technicalCourse: isCeti ? user.curso_tecnico : 'Externo',
    targetGoal: user.objetivo || 'ENEM & Vestibulares',
    gradeOrClass: user.serie,
    shift: user.turno,
    email: user.email,
    accountType: isCeti ? 'ceti_student' : 'paid_subscriber',
    tipo_usuario: user.tipo_usuario,
    schoolName: isCeti ? schoolName : 'Estudante Externo',
    planName: isCeti ? 'Aluno CETI Autorizado' : 'Estudante Externo',
    status: 'active',
    loginTime: new Date().toISOString(),
    avatarUrl: user.foto
  };
}

// ============================================================================
// ARMAZENAMENTO UNIFICADO NO NAVEGADOR + BACKUP INDEXEDDB
// ============================================================================

function openCentralIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbWriteSnapshot(dbData: UnifiedCentralDatabase): Promise<void> {
  const db = await openCentralIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dbData, IDB_SNAPSHOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbReadSnapshot(): Promise<UnifiedCentralDatabase | null> {
  const db = await openCentralIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_SNAPSHOT_KEY);
      req.onsuccess = () => resolve((req.result as UnifiedCentralDatabase) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function buildSeededCentralDatabase(): UnifiedCentralDatabase {
  const usuarios: Record<string, AuthorizedUserRecord> = {};
  for (const user of INITIAL_AUTHORIZED_USERS) {
    const email = normalizeDbEmail(user.email);
    usuarios[email] = {
      ...user,
      email,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }
  return {
    usuarios_autorizados: usuarios,
    progresso_alunos: {},
    configuracoes_sistema: { ...DEFAULT_SYSTEM_CONFIG }
  };
}

function normalizeCentralDatabase(raw: any): UnifiedCentralDatabase {
  const seeded = buildSeededCentralDatabase();
  const nextUsers: Record<string, AuthorizedUserRecord> =
    raw?.usuarios_autorizados && typeof raw.usuarios_autorizados === 'object'
      ? { ...raw.usuarios_autorizados }
      : { ...seeded.usuarios_autorizados };

  const cleanedUsers: Record<string, AuthorizedUserRecord> = {};
  for (const [k, u] of Object.entries(nextUsers)) {
    if (!u || typeof u !== 'object') continue;
    const rawUser = u as AuthorizedUserRecord;
    const email = normalizeDbEmail(rawUser.email || k);
    if (!email) continue;
    cleanedUsers[email] = {
      email,
      tipo_usuario: rawUser.tipo_usuario === 'externo' ? 'externo' : 'ceti',
      nome_civil: String(rawUser.nome_civil || '').trim(),
      nome_social: rawUser.nome_social ? String(rawUser.nome_social).trim() : undefined,
      foto: rawUser.foto,
      curso_tecnico: String(rawUser.curso_tecnico || ''),
      serie: String(rawUser.serie || ''),
      turno: String(rawUser.turno || ''),
      objetivo: String(rawUser.objetivo || '').trim(),
      senha_hash: rawUser.senha_hash ? String(rawUser.senha_hash) : undefined,
      ativo: rawUser.ativo !== false,
      primeiro_acesso_concluido: Boolean(rawUser.primeiro_acesso_concluido),
      created_at: rawUser.created_at,
      updated_at: rawUser.updated_at
    };
  }

  const rawProgress =
    raw?.progresso_alunos && typeof raw.progresso_alunos === 'object'
      ? raw.progresso_alunos
      : {};
  const cleanedProgress: Record<string, StudentProgressRecord> = {};
  for (const [k, p] of Object.entries(rawProgress)) {
    if (!p || typeof p !== 'object') continue;
    const email = normalizeDbEmail((p as StudentProgressRecord).email || k);
    if (!email) continue;
    const base = createEmptyStudentProgressRecord(email);
    const rec = p as StudentProgressRecord;
    cleanedProgress[email] = {
      email,
      ofensiva: Number(rec.ofensiva) || 0,
      xp_total: Number(rec.xp_total) || 0,
      historico_simulados: Array.isArray(rec.historico_simulados) ? rec.historico_simulados : [],
      historico_atividades: {
        ...base.historico_atividades,
        ...(rec.historico_atividades || {}),
        customExams: Array.isArray(rec.historico_atividades?.customExams)
          ? rec.historico_atividades.customExams.map((exam) => ({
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
          : [],
        studyStats: {
          ...base.historico_atividades.studyStats,
          ...(rec.historico_atividades?.studyStats || {})
        }
      },
      historico_redacoes: Array.isArray(rec.historico_redacoes) ? rec.historico_redacoes : [],
      historico_correcoes_foto: Array.isArray(rec.historico_correcoes_foto)
        ? rec.historico_correcoes_foto
        : [],
      resumos_salvos: Array.isArray(rec.resumos_salvos) ? rec.resumos_salvos : [],
      updated_at: rec.updated_at || base.updated_at
    };
  }

  const cleanedConfig = normalizeSystemConfigRecord(
    raw?.configuracoes_sistema || {},
    DEFAULT_SYSTEM_CONFIG
  );

  return {
    usuarios_autorizados: cleanedUsers,
    progresso_alunos: cleanedProgress,
    configuracoes_sistema: cleanedConfig
  };
}

function readCentralDatabaseSync(): UnifiedCentralDatabase {
  if (inMemoryDbCache) return inMemoryDbCache;
  checkAndResetOldCacheIfNeeded();
  if (typeof window === 'undefined') {
    inMemoryDbCache = buildSeededCentralDatabase();
    return inMemoryDbCache;
  }

  try {
    const raw = localStorage.getItem(UNIFIED_DB_STORAGE_KEY);
    if (raw) {
      inMemoryDbCache = normalizeCentralDatabase(JSON.parse(raw));
      return inMemoryDbCache;
    }
  } catch {
    // fallback to seeded
  }

  const seeded = buildSeededCentralDatabase();
  inMemoryDbCache = seeded;
  persistCentralDatabaseSync(seeded);
  return seeded;
}

function persistCentralDatabaseSync(db: UnifiedCentralDatabase): void {
  inMemoryDbCache = db;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(UNIFIED_DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Se localStorage exceder cota, IndexedDB guarda a cópia integral
    }
  }
  void idbWriteSnapshot(db);
}

// ============================================================================
// SERVIÇO CENTRALIZADO DE BANCO DE DADOS (databaseService)
// ============================================================================

export const databaseService = {
  /**
   * Indica se a aplicação está conectada ao Supabase ou usando o banco unificado local.
   */
  getStorageMode(): 'supabase' | 'local' {
    return getSupabase() ? 'supabase' : 'local';
  },

  /**
   * Hidrata o snapshot local do IndexedDB ou do Supabase na inicialização.
   */
  async initialize(): Promise<void> {
    const localDb = readCentralDatabaseSync();
    if (!isSupabaseConfigured && typeof window !== 'undefined') {
      const idbSnap = await idbReadSnapshot();
      if (idbSnap && !localStorage.getItem(UNIFIED_DB_STORAGE_KEY)) {
        const normalized = normalizeCentralDatabase(idbSnap);
        inMemoryDbCache = normalized;
        try {
          localStorage.setItem(UNIFIED_DB_STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // ignore
        }
        return;
      }
    }

    const sb = getSupabase();
    if (sb) {
      try {
        const [{ data: usersData }, { data: configData }] = await Promise.all([
          sb.from('usuarios_autorizados').select('*'),
          sb.from('configuracoes_sistema').select('*').eq('id', 'default').maybeSingle()
        ]);

        if (Array.isArray(usersData) && usersData.length > 0) {
          const map: Record<string, AuthorizedUserRecord> = {};
          for (const row of usersData as AuthorizedUserRecord[]) {
            const em = normalizeDbEmail(row.email);
            if (em) map[em] = { ...row, email: em };
          }
          localDb.usuarios_autorizados = map;
        }
        if (configData) {
          localDb.configuracoes_sistema = {
            ...DEFAULT_SYSTEM_CONFIG,
            ...(configData as SystemConfigRecord)
          };
        }
        persistCentralDatabaseSync(localDb);
      } catch {
        // Fallback silencioso para snapshot local caso o Supabase esteja indisponível
      }
    }
  },

  // --------------------------------------------------------------------------
  // PONTEIRO DA SESSÃO ATIVA NO DISPOSITIVO
  // --------------------------------------------------------------------------

  getActiveSessionEmailSync(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      const email = normalizeDbEmail(localStorage.getItem(ACTIVE_SESSION_EMAIL_KEY));
      return email || null;
    } catch {
      return null;
    }
  },

  setActiveSessionEmailSync(email: string | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (email) {
        localStorage.setItem(ACTIVE_SESSION_EMAIL_KEY, normalizeDbEmail(email));
      } else {
        localStorage.removeItem(ACTIVE_SESSION_EMAIL_KEY);
      }
    } catch {
      // ignore
    }
  },

  isCurrentSessionValidSync(): boolean {
    const email = this.getActiveSessionEmailSync();
    if (!email) return false;
    const db = readCentralDatabaseSync();
    const user = db.usuarios_autorizados[email];
    return Boolean(user && user.ativo === true);
  },

  // --------------------------------------------------------------------------
  // COLEÇÃO 1: usuarios_autorizados
  // --------------------------------------------------------------------------

  getAuthorizedUserSync(email?: string | null): AuthorizedUserRecord | null {
    const targetEmail = normalizeDbEmail(email || this.getActiveSessionEmailSync());
    if (!targetEmail) return null;
    const db = readCentralDatabaseSync();
    return db.usuarios_autorizados[targetEmail] || null;
  },

  getAllAuthorizedUsersSync(): AuthorizedUserRecord[] {
    const db = readCentralDatabaseSync();
    return Object.values(db.usuarios_autorizados).sort((a, b) =>
      (a.nome_civil || a.email).localeCompare(b.nome_civil || b.email, 'pt-BR')
    );
  },

  async getAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('usuarios_autorizados')
          .select('*')
          .order('email', { ascending: true });
        if (!error && Array.isArray(data)) {
          const db = readCentralDatabaseSync();
          const nextMap: Record<string, AuthorizedUserRecord> = {};
          for (const row of data as AuthorizedUserRecord[]) {
            const email = normalizeDbEmail(row.email);
            if (email) nextMap[email] = { ...row, email };
          }
          db.usuarios_autorizados = nextMap;
          persistCentralDatabaseSync(db);
          return Object.values(nextMap);
        }
      } catch {
        // Fallback silencioso para base local
      }
    }
    return this.getAllAuthorizedUsersSync();
  },

  async getAuthorizedUserByEmail(rawEmail: string): Promise<AuthorizedUserRecord | null> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return null;
    const sb = getSupabase();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('usuarios_autorizados')
          .select('*')
          .eq('email', email)
          .maybeSingle();
        if (!error) {
          const db = readCentralDatabaseSync();
          if (data) {
            const normalizedRow: AuthorizedUserRecord = {
              ...(data as AuthorizedUserRecord),
              email
            };
            db.usuarios_autorizados[email] = normalizedRow;
            persistCentralDatabaseSync(db);
            return normalizedRow;
          }
          return null;
        }
      } catch {
        // Fallback silencioso para base local
      }
    }
    return this.getAuthorizedUserSync(email);
  },

  async validateLoginEmail(rawEmail: string): Promise<{
    authorized: boolean;
    user: AuthorizedUserRecord | null;
    needsOnboarding: boolean;
    blockMessage: string;
  }> {
    const email = normalizeDbEmail(rawEmail);
    const config = await this.getSystemConfig();
    const blockMessage = `${config.texto_contato_gremio} ${config.texto_assinatura_externa}`.trim();

    if (!email) {
      return {
        authorized: false,
        user: null,
        needsOnboarding: false,
        blockMessage
      };
    }

    const user = await this.getAuthorizedUserByEmail(email);
    if (!user || !user.ativo) {
      return {
        authorized: false,
        user: user || null,
        needsOnboarding: false,
        blockMessage
      };
    }

    const needsOnboarding = !user.primeiro_acesso_concluido || !String(user.objetivo || '').trim();
    return {
      authorized: true,
      user,
      needsOnboarding,
      blockMessage: ''
    };
  },

  async validateLoginCredentials(
    rawEmail: string,
    rawPassword: string
  ): Promise<{
    authorized: boolean;
    user: AuthorizedUserRecord | null;
    progress: StudentProgressRecord | null;
    errorReason: string;
    blockMessage: string;
  }> {
    const email = normalizeDbEmail(rawEmail);
    const password = String(rawPassword || '');
    const config = await this.getSystemConfig();
    const blockMessage = `${config.texto_contato_gremio} ${config.texto_assinatura_externa}`.trim();

    if (!email || !password) {
      return {
        authorized: false,
        user: null,
        progress: null,
        errorReason: 'Informe seu e-mail e sua senha de acesso.',
        blockMessage
      };
    }

    const user = await this.getAuthorizedUserByEmail(email);
    if (!user) {
      return {
        authorized: false,
        user: null,
        progress: null,
        errorReason: 'E-mail ou senha inválidos, ou cadastro não autorizado.',
        blockMessage
      };
    }

    if (!user.ativo) {
      return {
        authorized: false,
        user,
        progress: null,
        errorReason: 'Este acesso está temporariamente desativado pela administração.',
        blockMessage
      };
    }

    if (!user.senha_hash) {
      return {
        authorized: false,
        user,
        progress: null,
        errorReason:
          'Este e-mail ainda não possui senha definida. Solicite sua senha ao Grêmio Estudantil ou à Administração.',
        blockMessage
      };
    }

    const passwordMatches = await verifyUserPassword(password, user.senha_hash);
    if (!passwordMatches) {
      return {
        authorized: false,
        user: null,
        progress: null,
        errorReason: 'E-mail ou senha inválidos.',
        blockMessage
      };
    }

    const finalizedUser = user.primeiro_acesso_concluido
      ? user
      : await this.upsertAuthorizedUser({
          ...user,
          primeiro_acesso_concluido: true
        });
    const progress = await this.ensureStudentProgressInitialized(finalizedUser.email);
    this.setActiveSessionEmailSync(finalizedUser.email);

    return {
      authorized: true,
      user: finalizedUser,
      progress,
      errorReason: '',
      blockMessage: ''
    };
  },

  async upsertAuthorizedUser(input: {
    email: string;
    tipo_usuario: UserCategoryType;
    nome_civil: string;
    nome_social?: string;
    foto?: string;
    curso_tecnico?: string;
    serie?: string;
    turno?: string;
    objetivo?: string;
    senha?: string;
    senha_hash?: string;
    ativo: boolean;
    primeiro_acesso_concluido?: boolean;
  }): Promise<AuthorizedUserRecord> {
    const email = normalizeDbEmail(input.email);
    if (!email) {
      throw new Error('E-mail inválido.');
    }
    const db = readCentralDatabaseSync();
    const existing = db.usuarios_autorizados[email];
    const nowIso = new Date().toISOString();
    const isExternal = input.tipo_usuario === 'externo';

    let resolvedSenhaHash = input.senha_hash ?? existing?.senha_hash;
    if (input.senha && input.senha.trim().length > 0) {
      resolvedSenhaHash = await hashUserPassword(input.senha.trim());
    }

    const record: AuthorizedUserRecord = {
      email,
      tipo_usuario: input.tipo_usuario,
      nome_civil: String(input.nome_civil || existing?.nome_civil || '').trim(),
      nome_social:
        input.nome_social !== undefined
          ? input.nome_social?.trim() || undefined
          : existing?.nome_social,
      foto: input.foto !== undefined ? input.foto : existing?.foto,
      curso_tecnico: isExternal
        ? 'Externo'
        : String(input.curso_tecnico || existing?.curso_tecnico || DEFAULT_TECHNICAL_COURSES[0]).trim(),
      serie: isExternal
        ? 'EJA / Pré-Vestibular / Externo'
        : String(input.serie || existing?.serie || '').trim(),
      turno: isExternal ? 'Externo' : String(input.turno || existing?.turno || '').trim(),
      objetivo: String(
        input.objetivo !== undefined ? input.objetivo : existing?.objetivo || ''
      ).trim(),
      senha_hash: resolvedSenhaHash,
      ativo: Boolean(input.ativo),
      primeiro_acesso_concluido:
        input.primeiro_acesso_concluido !== undefined
          ? input.primeiro_acesso_concluido
          : Boolean(existing?.primeiro_acesso_concluido),
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso
    };

    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.from('usuarios_autorizados').upsert(record, { onConflict: 'email' });
      if (error) {
        throw new Error(error.message);
      }
    }

    db.usuarios_autorizados[email] = record;
    persistCentralDatabaseSync(db);
    return record;
  },

  async completeFirstAccessOnboarding(
    rawEmail: string,
    payload: {
      nome_civil?: string;
      nome_social?: string;
      foto?: string;
      objetivo: string;
    }
  ): Promise<{ user: AuthorizedUserRecord; progress: StudentProgressRecord }> {
    const email = normalizeDbEmail(rawEmail);
    const existing = await this.getAuthorizedUserByEmail(email);
    if (!existing || !existing.ativo) {
      throw new Error('Usuário não autorizado ou desativado.');
    }

    const updatedUser = await this.upsertAuthorizedUser({
      ...existing,
      nome_civil: payload.nome_civil?.trim() || existing.nome_civil,
      nome_social: payload.nome_social?.trim() || undefined,
      foto: payload.foto !== undefined ? payload.foto : existing.foto,
      objetivo: payload.objetivo.trim(),
      primeiro_acesso_concluido: true
    });

    // Garante que todo novo usuário comece com progresso zerado vinculado ao seu e-mail
    const progress = await this.ensureStudentProgressInitialized(email);
    this.setActiveSessionEmailSync(email);
    return { user: updatedUser, progress };
  },

  async setUserActiveStatus(rawEmail: string, ativo: boolean): Promise<AuthorizedUserRecord | null> {
    const email = normalizeDbEmail(rawEmail);
    const existing = await this.getAuthorizedUserByEmail(email);
    if (!existing) return null;
    const updated = await this.upsertAuthorizedUser({
      ...existing,
      ativo
    });
    if (!ativo && this.getActiveSessionEmailSync() === email) {
      this.setActiveSessionEmailSync(null);
    }
    return updated;
  },

  async deleteAuthorizedUser(rawEmail: string): Promise<void> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return;
    const sb = getSupabase();
    if (sb) {
      await sb.from('usuarios_autorizados').delete().eq('email', email);
    }
    const db = readCentralDatabaseSync();
    delete db.usuarios_autorizados[email];
    delete db.progresso_alunos[email];
    persistCentralDatabaseSync(db);
    if (this.getActiveSessionEmailSync() === email) {
      this.setActiveSessionEmailSync(null);
    }
  },

  async updateStudentAvatar(rawEmail: string, avatarUrl?: string): Promise<AuthorizedUserRecord | null> {
    const email = normalizeDbEmail(rawEmail);
    const existing = await this.getAuthorizedUserByEmail(email);
    if (!existing) return null;
    return this.upsertAuthorizedUser({
      ...existing,
      foto: avatarUrl
    });
  },

  // --------------------------------------------------------------------------
  // COLEÇÃO 2: progresso_alunos
  // --------------------------------------------------------------------------

  getStudentProgressSync(email?: string | null): StudentProgressRecord {
    const targetEmail = normalizeDbEmail(email || this.getActiveSessionEmailSync());
    if (!targetEmail) return createEmptyStudentProgressRecord('');
    const db = readCentralDatabaseSync();
    return db.progresso_alunos[targetEmail] || createEmptyStudentProgressRecord(targetEmail);
  },

  async ensureStudentProgressInitialized(rawEmail: string): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return createEmptyStudentProgressRecord('');
    const db = readCentralDatabaseSync();
    const sb = getSupabase();

    if (sb) {
      const { data } = await sb
        .from('progresso_alunos')
        .select('*')
        .eq('email', email)
        .maybeSingle();
      if (data) {
        const remoteRecord = normalizeCentralDatabase({
          progresso_alunos: { [email]: data }
        }).progresso_alunos[email];
        const localRecord = db.progresso_alunos[email];
        const localHasMore =
          localRecord &&
          ((localRecord.xp_total || 0) > (remoteRecord.xp_total || 0) ||
            (localRecord.ofensiva || 0) > (remoteRecord.ofensiva || 0) ||
            (localRecord.historico_simulados?.length || 0) > (remoteRecord.historico_simulados?.length || 0) ||
            (localRecord.historico_redacoes?.length || 0) > (remoteRecord.historico_redacoes?.length || 0));
        if (localHasMore) {
          await sb.from('progresso_alunos').upsert(localRecord, { onConflict: 'email' });
          return localRecord;
        }
        db.progresso_alunos[email] = remoteRecord;
        persistCentralDatabaseSync(db);
        return remoteRecord;
      }
    }

    if (db.progresso_alunos[email]) {
      const localExisting = db.progresso_alunos[email];
      if (sb) {
        await sb.from('progresso_alunos').upsert(localExisting, { onConflict: 'email' });
      }
      return localExisting;
    }

    const empty = createEmptyStudentProgressRecord(email);
    if (sb) {
      await sb.from('progresso_alunos').upsert(empty, { onConflict: 'email' });
    }
    db.progresso_alunos[email] = empty;
    persistCentralDatabaseSync(db);
    return empty;
  },

  async getStudentProgress(rawEmail: string): Promise<StudentProgressRecord> {
    return this.ensureStudentProgressInitialized(rawEmail);
  },

  async saveStudentProgress(
    rawEmail: string,
    updater:
      | Partial<StudentProgressRecord>
      | ((current: StudentProgressRecord) => StudentProgressRecord)
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return createEmptyStudentProgressRecord('');
    const db = readCentralDatabaseSync();
    const current = db.progresso_alunos[email] || createEmptyStudentProgressRecord(email);

    const nextRaw =
      typeof updater === 'function'
        ? updater(current)
        : {
            ...current,
            ...updater,
            email
          };

    const metrics = computeStudentMetrics(nextRaw);
    const nextRecord: StudentProgressRecord = {
      ...nextRaw,
      email,
      ofensiva: metrics.streakDays,
      xp_total: metrics.xp,
      historico_atividades: {
        ...nextRaw.historico_atividades,
        studyStats: {
          ...(nextRaw.historico_atividades?.studyStats || {}),
          totalStudySeconds: metrics.totalStudySeconds,
          extraStudySeconds: metrics.extraStudySeconds,
          flashcardActivitiesCount: metrics.flashcardActivitiesCount,
          activityXp: metrics.activityXp,
          activityDates: metrics.activityDates,
          lastActivityDate: metrics.lastActivityDate
        }
      },
      updated_at: new Date().toISOString()
    };

    db.progresso_alunos[email] = nextRecord;
    persistCentralDatabaseSync(db);

    const sb = getSupabase();
    if (sb) {
      try {
        const { error } = await sb.from('progresso_alunos').upsert(nextRecord, { onConflict: 'email' });
        if (error) console.error("[EducaTron] Falha ao sincronizar progresso:", error.message);
      } catch {
        // Mantém backup local intacto
      }
    }

    return nextRecord;
  },

  async saveStudentCustomExams(rawEmail: string, exams: Exam[]): Promise<StudentProgressRecord> {
    return this.saveStudentProgress(rawEmail, (cur) => ({
      ...cur,
      historico_atividades: {
        ...cur.historico_atividades,
        customExams: exams
      }
    }));
  },

  async recordExamAttempt(
    rawEmail: string,
    newAttempt: ExamAttempt
  ): Promise<StudentProgressRecord> {
    const dateKey = getLocalDateKey(newAttempt.date) || getLocalDateKey();
    return this.saveStudentProgress(rawEmail, (cur) => {
      const existingIds = new Set(cur.historico_simulados.map((a) => a.id));
      const nextAttempts = existingIds.has(newAttempt.id)
        ? cur.historico_simulados.map((a) => (a.id === newAttempt.id ? newAttempt : a))
        : [newAttempt, ...cur.historico_simulados];

      const prevDates = cur.historico_atividades?.studyStats?.activityDates || [];
      return {
        ...cur,
        historico_simulados: nextAttempts,
        historico_atividades: {
          ...cur.historico_atividades,
          studyStats: {
            ...(cur.historico_atividades?.studyStats || {}),
            activityDates: Array.from(new Set([...prevDates, ...(dateKey ? [dateKey] : [])])).sort()
          }
        }
      };
    });
  },

  async saveEssayState(
    rawEmail: string,
    state: {
      draftText: string;
      examModel: any;
      selectedThemeId: string;
      isCustomTheme: boolean;
      customThemeTitle: string;
      lastCorrectionResult: EssayCorrectionResult | null;
      history: EssayCorrectionResult[];
    },
    studySecondsDelta = 0
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    const dateKey = studySecondsDelta > 0 ? getLocalDateKey() : '';
    const updated = await this.saveStudentProgress(email, (cur) => {
      const prevStats = cur.historico_atividades?.studyStats || {};
      const prevDates = prevStats.activityDates || [];
      const nextHistory = Array.isArray(state.history) ? state.history : [];
      return {
        ...cur,
        historico_redacoes: nextHistory,
        totalEssaysTaken: nextHistory.length,
        historico_atividades: {
          ...cur.historico_atividades,
          essayDraftState: {
            draftText: state.draftText,
            examModel: state.examModel,
            selectedThemeId: state.selectedThemeId,
            isCustomTheme: state.isCustomTheme,
            customThemeTitle: state.customThemeTitle,
            lastCorrectionResult: state.lastCorrectionResult
          },
          studyStats: {
            ...prevStats,
            extraStudySeconds: (prevStats.extraStudySeconds || 0) + Math.max(0, studySecondsDelta),
            activityDates: dateKey
              ? Array.from(new Set([...prevDates, dateKey])).sort()
              : prevDates
          }
        }
      };
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('educatron-essays-updated', { detail: { email } })
      );
    }

    return updated;
  },

  async deleteEssayCorrection(
    rawEmail: string,
    essayId: string
  ): Promise<EssayCorrectionResult[]> {
    const email = normalizeDbEmail(rawEmail);
    if (!email || !essayId) return [];
    const updated = await this.saveStudentProgress(email, (cur) => {
      const nextHistory = (cur.historico_redacoes || []).filter((item: any) => item.id !== essayId);
      return {
        ...cur,
        historico_redacoes: nextHistory,
        totalEssaysTaken: nextHistory.length
      };
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('educatron-essays-updated', { detail: { email } })
      );
    }

    return updated.historico_redacoes || [];
  },

  async saveActivitiesState(
    rawEmail: string,
    activityState: ActivitiesStorageState,
    deltas?: { studySecondsDelta?: number; xpEarned?: number; countActivity?: boolean }
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    const studyDelta = Math.max(0, deltas?.studySecondsDelta || 0);
    const xpDelta = Math.max(0, deltas?.xpEarned || 0);
    const dateKey = studyDelta > 0 || xpDelta > 0 || deltas?.countActivity ? getLocalDateKey() : '';

    const updated = await this.saveStudentProgress(email, (cur) => {
      const prevStats = cur.historico_atividades?.studyStats || {};
      const prevDates = prevStats.activityDates || [];
      return {
        ...cur,
        historico_atividades: {
          ...cur.historico_atividades,
          activityState: {
            ...activityState,
            updatedAt: new Date().toISOString()
          },
          studyStats: {
            ...prevStats,
            extraStudySeconds: (prevStats.extraStudySeconds || 0) + studyDelta,
            flashcardActivitiesCount:
              (prevStats.flashcardActivitiesCount || 0) + (deltas?.countActivity ? 1 : 0),
            activityXp: Math.max(
              (prevStats.activityXp || 0) + xpDelta,
              activityState.totalActivityXp || 0
            ),
            activityDates: dateKey
              ? Array.from(new Set([...prevDates, dateKey])).sort()
              : prevDates
          }
        }
      };
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-activities-updated', { detail: { email } }));
    }

    return updated;
  },

  getSavedSummariesSync(rawEmail?: string | null): SavedSummaryRecord[] {
    const email = normalizeDbEmail(rawEmail || this.getActiveSessionEmailSync());
    if (!email) return [];
    const progress = this.getStudentProgressSync(email);
    return Array.isArray(progress.resumos_salvos) ? progress.resumos_salvos : [];
  },

  async getSavedSummaries(rawEmail: string): Promise<SavedSummaryRecord[]> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return [];
    const progress = await this.getStudentProgress(email);
    return Array.isArray(progress.resumos_salvos) ? progress.resumos_salvos : [];
  },

  async saveSummaryToStudent(
    rawEmail: string,
    summary: Omit<SavedSummaryRecord, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    const newItem: SavedSummaryRecord = {
      id: summary.id || `sum_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      summaryTitle: summary.summaryTitle,
      subject: summary.subject,
      topic: summary.topic,
      overview: summary.overview,
      keyTopics: summary.keyTopics,
      keyPoints: summary.keyPoints,
      examTip: summary.examTip,
      fullSummaryText: summary.fullSummaryText,
      createdAt: summary.createdAt || new Date().toISOString()
    };

    const updated = await this.saveStudentProgress(email, (cur) => ({
      ...cur,
      resumos_salvos: [
        newItem,
        ...(cur.resumos_salvos || []).filter((item) => item.id !== newItem.id)
      ].slice(0, 40)
    }));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-summaries-updated', { detail: { email } }));
    }

    return updated;
  },

  async deleteSavedSummary(rawEmail: string, summaryId: string): Promise<SavedSummaryRecord[]> {
    const email = normalizeDbEmail(rawEmail);
    if (!email || !summaryId) return [];
    const updated = await this.saveStudentProgress(email, (cur) => ({
      ...cur,
      resumos_salvos: (cur.resumos_salvos || []).filter((item) => item.id !== summaryId)
    }));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-summaries-updated', { detail: { email } }));
    }

    return updated.resumos_salvos || [];
  },

  getPhotoCorrectionsSync(rawEmail?: string | null): PhotoCorrectionRecord[] {
    const email = normalizeDbEmail(rawEmail || this.getActiveSessionEmailSync());
    if (!email) return [];
    const progress = this.getStudentProgressSync(email);
    return Array.isArray(progress.historico_correcoes_foto)
      ? progress.historico_correcoes_foto
      : [];
  },

  async getPhotoCorrections(rawEmail: string): Promise<PhotoCorrectionRecord[]> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return [];
    const progress = await this.getStudentProgress(email);
    return Array.isArray(progress.historico_correcoes_foto)
      ? progress.historico_correcoes_foto
      : [];
  },

  async savePhotoCorrectionToStudent(
    rawEmail: string,
    record: Omit<PhotoCorrectionRecord, 'id' | 'correctedAt' | 'correctedAtIso'> & {
      id?: string;
      correctedAt?: string;
      correctedAtIso?: string;
    },
    studySecondsDelta = 90
  ): Promise<{ progress: StudentProgressRecord; savedRecord: PhotoCorrectionRecord }> {
    const email = normalizeDbEmail(rawEmail);
    const nowIso = new Date().toISOString();
    const dateKey = getLocalDateKey(nowIso);
    const savedRecord: PhotoCorrectionRecord = {
      id: record.id || `photo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      activityTitle: record.activityTitle,
      subject: record.subject,
      overallFeedback: record.overallFeedback,
      imagePreviewDataUrl: record.imagePreviewDataUrl,
      questions: Array.isArray(record.questions) ? record.questions : [],
      totalQuestions: record.totalQuestions,
      correctCount: record.correctCount,
      partialCount: record.partialCount,
      incorrectCount: record.incorrectCount,
      accuracyPct: record.accuracyPct,
      correctedAt: record.correctedAt || new Date(nowIso).toLocaleString('pt-BR'),
      correctedAtIso: record.correctedAtIso || nowIso
    };

    const updated = await this.saveStudentProgress(email, (cur) => {
      const prevStats = cur.historico_atividades?.studyStats || {};
      const prevDates = prevStats.activityDates || [];
      return {
        ...cur,
        historico_correcoes_foto: [
          savedRecord,
          ...(cur.historico_correcoes_foto || []).filter((item) => item.id !== savedRecord.id)
        ].slice(0, 30),
        historico_atividades: {
          ...cur.historico_atividades,
          studyStats: {
            ...prevStats,
            extraStudySeconds: (prevStats.extraStudySeconds || 0) + Math.max(0, studySecondsDelta),
            activityDates: dateKey
              ? Array.from(new Set([...prevDates, dateKey])).sort()
              : prevDates
          }
        }
      };
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('educatron-photo-corrections-updated', { detail: { email } })
      );
    }

    return { progress: updated, savedRecord };
  },

  async deletePhotoCorrection(
    rawEmail: string,
    correctionId: string
  ): Promise<PhotoCorrectionRecord[]> {
    const email = normalizeDbEmail(rawEmail);
    if (!email || !correctionId) return [];
    const updated = await this.saveStudentProgress(email, (cur) => ({
      ...cur,
      historico_correcoes_foto: (cur.historico_correcoes_foto || []).filter(
        (item) => item.id !== correctionId
      )
    }));

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('educatron-photo-corrections-updated', { detail: { email } })
      );
    }

    return updated.historico_correcoes_foto || [];
  },

  async saveBetronPreferences(
    rawEmail: string,
    prefs: { hidden?: boolean; position?: { x: number; y: number } | null }
  ): Promise<void> {
    const email = normalizeDbEmail(rawEmail);
    if (!email) return;
    await this.saveStudentProgress(email, (cur) => ({
      ...cur,
      historico_atividades: {
        ...cur.historico_atividades,
        studyStats: {
          ...(cur.historico_atividades?.studyStats || {}),
          ...(prefs.hidden !== undefined ? { betronHidden: prefs.hidden } : {}),
          ...(prefs.position !== undefined ? { betronPosition: prefs.position } : {})
        }
      }
    }));
  },

  // --------------------------------------------------------------------------
  // COLEÇÃO 3: configuracoes_sistema
  // --------------------------------------------------------------------------

  getSystemConfigSync(): SystemConfigRecord {
    const db = readCentralDatabaseSync();
    return normalizeSystemConfigRecord(db.configuracoes_sistema, DEFAULT_SYSTEM_CONFIG);
  },

  getDisciplinesForStudentSync(
    profile?: {
      tipo_usuario?: UserCategoryType;
      accountType?: AccountType;
      schoolOrPrep?: string;
      schoolName?: string;
      technicalCourse?: string;
      curso_tecnico?: string;
    } | null,
    overrideConfig?: SystemConfigRecord
  ): {
    general: string[];
    courseSpecific: string[];
    all: string[];
    courseName: string;
    courseColor: string;
  } {
    const cfg = overrideConfig
      ? normalizeSystemConfigRecord(overrideConfig, DEFAULT_SYSTEM_CONFIG)
      : this.getSystemConfigSync();

    const general = normalizeStringList(cfg.materias_gerais);
    const isCeti = isCetiStudentProfile(
      profile
        ? {
            tipo_usuario: profile.tipo_usuario,
            accountType: profile.accountType,
            schoolOrPrep: profile.schoolOrPrep,
            schoolName: profile.schoolName,
            technicalCourse: profile.technicalCourse || profile.curso_tecnico
          }
        : null
    );

    const rawCourse = String(profile?.technicalCourse || profile?.curso_tecnico || '').trim();
    const courseMap = cfg.materias_por_curso || {};
    let matchedCourseName = '';
    let courseSpecific: string[] = [];

    if (isCeti && rawCourse && rawCourse.toLowerCase() !== 'externo') {
      const matchedEntry = Object.entries(courseMap).find(
        ([courseKey]) => courseKey.trim().toLowerCase() === rawCourse.toLowerCase()
      );
      if (matchedEntry) {
        matchedCourseName = matchedEntry[0];
        courseSpecific = normalizeStringList(matchedEntry[1]);
      } else {
        matchedCourseName = rawCourse;
      }
    }

    const seen = new Set<string>();
    const all: string[] = [];
    for (const item of [...courseSpecific, ...general]) {
      const k = item.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      all.push(item);
    }

    const courseColor = matchedCourseName
      ? this.getCourseColorSync(matchedCourseName, cfg)
      : '';

    return {
      general,
      courseSpecific,
      all,
      courseName: matchedCourseName,
      courseColor
    };
  },

  getCourseColorSync(courseName?: string | null, overrideConfig?: SystemConfigRecord): string {
    const raw = String(courseName || '').trim();
    if (!raw || raw.toLowerCase() === 'externo') return '';

    const cfg = overrideConfig
      ? normalizeSystemConfigRecord(overrideConfig, DEFAULT_SYSTEM_CONFIG)
      : this.getSystemConfigSync();

    const colorMap = cfg.cores_cursos || {};
    const matched = Object.entries(colorMap).find(
      ([k]) => k.trim().toLowerCase() === raw.toLowerCase()
    );
    if (matched) {
      return normalizeHexColor(matched[1], COURSE_COLOR_PRESETS[0]);
    }

    const defaultMatch = Object.entries(DEFAULT_COURSE_COLORS).find(
      ([k]) => k.trim().toLowerCase() === raw.toLowerCase()
    );
    if (defaultMatch) {
      return defaultMatch[1];
    }

    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
    }
    return COURSE_COLOR_PRESETS[hash % COURSE_COLOR_PRESETS.length];
  },

  async getSystemConfig(): Promise<SystemConfigRecord> {
    const sb = getSupabase();
    if (sb) {
      try {
        const { data, error } = await sb
          .from('configuracoes_sistema')
          .select('*')
          .eq('id', 'default')
          .maybeSingle();
        if (!error && data) {
          const db = readCentralDatabaseSync();
          db.configuracoes_sistema = normalizeSystemConfigRecord(
            data as Partial<SystemConfigRecord>,
            db.configuracoes_sistema || DEFAULT_SYSTEM_CONFIG
          );
          persistCentralDatabaseSync(db);
          return db.configuracoes_sistema;
        }
      } catch {
        // fallback local
      }
    }
    return this.getSystemConfigSync();
  },

  async updateSystemConfig(patch: Partial<SystemConfigRecord>): Promise<SystemConfigRecord> {
    const db = readCentralDatabaseSync();
    const current = this.getSystemConfigSync();
    const updated = normalizeSystemConfigRecord(
      {
        ...current,
        ...patch,
        updated_at: new Date().toISOString()
      },
      current
    );

    const sb = getSupabase();
    if (sb) {
      const { error } = await sb
        .from('configuracoes_sistema')
        .upsert(updated, { onConflict: 'id' });
      if (error) {
        const errMsg = String(error.message || '').toLowerCase();
        if (
          errMsg.includes('column') ||
          errMsg.includes('schema cache') ||
          errMsg.includes('could not find')
        ) {
          const legacyPayload = {
            id: updated.id,
            aviso_geral: updated.aviso_geral,
            cursos_tecnicos: updated.cursos_tecnicos,
            texto_contato_gremio: updated.texto_contato_gremio,
            texto_assinatura_externa: updated.texto_assinatura_externa,
            updated_at: updated.updated_at
          };
          const { error: legacyErr } = await sb
            .from('configuracoes_sistema')
            .upsert(legacyPayload, { onConflict: 'id' });
          if (legacyErr) {
            throw new Error(legacyErr.message);
          }
        } else {
          throw new Error(error.message);
        }
      }
    }

    db.configuracoes_sistema = updated;
    persistCentralDatabaseSync(db);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-system-config-updated', { detail: updated }));
    }
    return updated;
  },

  async resetSystemConfigToDefaults(): Promise<SystemConfigRecord> {
    return this.updateSystemConfig({
      ...DEFAULT_SYSTEM_CONFIG,
      updated_at: new Date().toISOString()
    });
  },

  // --------------------------------------------------------------------------
  // VISÃO GERAL, GESTÃO COMPLETA DE ALUNOS & BACKUP/RESTORE (ADMIN)
  // --------------------------------------------------------------------------

  async getAdminStudentWorkspace(rawEmail: string): Promise<{
    user: AuthorizedUserRecord | null;
    progress: StudentProgressRecord;
    metrics: ComputedDiagnosticSummary;
  }> {
    const email = normalizeDbEmail(rawEmail);
    const [user, progress] = await Promise.all([
      this.getAuthorizedUserByEmail(email),
      this.getStudentProgress(email)
    ]);
    return {
      user,
      progress,
      metrics: computeStudentMetrics(progress)
    };
  },

  async adjustStudentStatsAdmin(
    rawEmail: string,
    adjustments: {
      bonusXp?: number;
      bonusStreakDays?: number;
      extraStudySeconds?: number;
    }
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    const updated = await this.saveStudentProgress(email, (cur) => {
      const prevStats = cur.historico_atividades?.studyStats || {};
      return {
        ...cur,
        historico_atividades: {
          ...cur.historico_atividades,
          studyStats: {
            ...prevStats,
            ...(adjustments.bonusXp !== undefined ? { bonusXp: Number(adjustments.bonusXp) || 0 } : {}),
            ...(adjustments.bonusStreakDays !== undefined
              ? { bonusStreakDays: Number(adjustments.bonusStreakDays) || 0 }
              : {}),
            ...(adjustments.extraStudySeconds !== undefined
              ? { extraStudySeconds: Math.max(0, Math.round(Number(adjustments.extraStudySeconds) || 0)) }
              : {})
          }
        }
      };
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-student-progress-updated', { detail: { email } }));
    }
    return updated;
  },

  async deleteStudentItemAdmin(
    rawEmail: string,
    section: 'summary' | 'trail' | 'exam' | 'attempt' | 'photo' | 'essay',
    itemId: string
  ): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    if (!email || !itemId) return createEmptyStudentProgressRecord(email);

    const updated = await this.saveStudentProgress(email, (cur) => {
      if (section === 'summary') {
        return {
          ...cur,
          resumos_salvos: (cur.resumos_salvos || []).filter((s) => s.id !== itemId)
        };
      }
      if (section === 'attempt') {
        return {
          ...cur,
          historico_simulados: (cur.historico_simulados || []).filter((a) => a.id !== itemId)
        };
      }
      if (section === 'photo') {
        return {
          ...cur,
          historico_correcoes_foto: (cur.historico_correcoes_foto || []).filter((p) => p.id !== itemId)
        };
      }
      if (section === 'essay') {
        return {
          ...cur,
          historico_redacoes: (cur.historico_redacoes || []).filter((e) => e.id !== itemId)
        };
      }
      if (section === 'exam') {
        return {
          ...cur,
          historico_atividades: {
            ...cur.historico_atividades,
            customExams: (cur.historico_atividades?.customExams || []).filter((ex) => ex.id !== itemId)
          }
        };
      }
      // section === 'trail'
      const actState = cur.historico_atividades?.activityState || createEmptyActivitiesState();
      const targetTrail = (actState.customTrails || []).find((t) => t.id === itemId);
      const removedLessonIds = new Set((targetTrail?.lessons || []).map((l) => l.id));
      const nextTrails = (actState.customTrails || []).filter((t) => t.id !== itemId);
      const nextCompletions: Record<string, any> = {};
      Object.entries(actState.lessonCompletions || {}).forEach(([k, v]) => {
        if (!removedLessonIds.has(k)) nextCompletions[k] = v;
      });
      return {
        ...cur,
        historico_atividades: {
          ...cur.historico_atividades,
          activityState: {
            ...actState,
            customTrails: nextTrails,
            selectedTrailId:
              actState.selectedTrailId === itemId ? nextTrails[0]?.id || null : actState.selectedTrailId,
            completedLessonIds: (actState.completedLessonIds || []).filter(
              (id) => !removedLessonIds.has(id)
            ),
            lessonCompletions: nextCompletions,
            pendingReviewExercises: (actState.pendingReviewExercises || []).filter(
              (r) => r.trailId !== itemId && !removedLessonIds.has(r.lessonId)
            )
          }
        }
      };
    });

    if (typeof window !== 'undefined') {
      if (section === 'summary') {
        window.dispatchEvent(new CustomEvent('educatron-summaries-updated', { detail: { email } }));
      } else if (section === 'trail') {
        window.dispatchEvent(new CustomEvent('educatron-activities-updated', { detail: { email } }));
      } else if (section === 'photo') {
        window.dispatchEvent(new CustomEvent('educatron-photo-corrections-updated', { detail: { email } }));
      } else if (section === 'essay') {
        window.dispatchEvent(new CustomEvent('educatron-essays-updated', { detail: { email } }));
      }
      window.dispatchEvent(new CustomEvent('educatron-student-progress-updated', { detail: { email } }));
    }

    return updated;
  },

  async resetStudentProgressAdmin(rawEmail: string): Promise<StudentProgressRecord> {
    const email = normalizeDbEmail(rawEmail);
    const blank = createEmptyStudentProgressRecord(email);
    const saved = await this.saveStudentProgress(email, () => blank);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('educatron-summaries-updated', { detail: { email } }));
      window.dispatchEvent(new CustomEvent('educatron-activities-updated', { detail: { email } }));
      window.dispatchEvent(new CustomEvent('educatron-photo-corrections-updated', { detail: { email } }));
      window.dispatchEvent(new CustomEvent('educatron-essays-updated', { detail: { email } }));
      window.dispatchEvent(new CustomEvent('educatron-student-progress-updated', { detail: { email } }));
    }
    return saved;
  },

  exportCentralDatabaseBackup(): {
    version: number;
    exportedAt: string;
    data: UnifiedCentralDatabase;
  } {
    const db = readCentralDatabaseSync();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: db
    };
  },

  async importCentralDatabaseBackup(rawInput: any): Promise<{
    usersCount: number;
    progressCount: number;
  }> {
    const candidate = rawInput?.data && typeof rawInput.data === 'object' ? rawInput.data : rawInput;
    if (
      !candidate ||
      typeof candidate !== 'object' ||
      (!candidate.usuarios_autorizados && !candidate.configuracoes_sistema && !candidate.progresso_alunos)
    ) {
      throw new Error('Arquivo de backup inválido. Selecione um backup JSON exportado pelo EducaTron.');
    }

    const normalized = normalizeCentralDatabase(candidate);
    persistCentralDatabaseSync(normalized);

    const sb = getSupabase();
    if (sb) {
      try {
        await sb
          .from('configuracoes_sistema')
          .upsert(normalized.configuracoes_sistema, { onConflict: 'id' });
        const userRows = Object.values(normalized.usuarios_autorizados);
        if (userRows.length > 0) {
          await sb.from('usuarios_autorizados').upsert(userRows, { onConflict: 'email' });
        }
        const progressRows = Object.values(normalized.progresso_alunos);
        if (progressRows.length > 0) {
          await sb.from('progresso_alunos').upsert(progressRows, { onConflict: 'email' });
        }
      } catch {
        // Backup local aplicado com sucesso mesmo se Supabase estiver offline
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('educatron-system-config-updated', {
          detail: normalized.configuracoes_sistema
        })
      );
      window.dispatchEvent(new CustomEvent('educatron-summaries-updated'));
      window.dispatchEvent(new CustomEvent('educatron-activities-updated'));
      window.dispatchEvent(new CustomEvent('educatron-photo-corrections-updated'));
      window.dispatchEvent(new CustomEvent('educatron-essays-updated'));
      window.dispatchEvent(new CustomEvent('educatron-student-progress-updated'));
    }

    return {
      usersCount: Object.keys(normalized.usuarios_autorizados).length,
      progressCount: Object.keys(normalized.progresso_alunos).length
    };
  },

  async getAdminOverviewStats(): Promise<{
    totalActiveStudents: number;
    totalCetiActive: number;
    totalExternalActive: number;
    totalUsers: number;
    totalSimuladosRealizados: number;
    totalRedacoesCorrigidas: number;
    totalResumosSalvos: number;
    totalTrilhasConcluidas: number;
    totalCorrecoesFoto: number;
    storageMode: 'supabase' | 'local';
    studentRows: Array<{
      email: string;
      nome: string;
      tipo_usuario: UserCategoryType;
      ativo: boolean;
      xp_total: number;
      ofensiva: number;
      simuladosCount: number;
      redacoesCount: number;
      resumosCount: number;
      trilhasConcluidasCount: number;
      fotosCount: number;
    }>;
  }> {
    const users = await this.getAuthorizedUsers();
    const db = readCentralDatabaseSync();
    let progressMap: Record<string, StudentProgressRecord> = { ...db.progresso_alunos };

    const sb = getSupabase();
    if (sb) {
      try {
        const { data } = await sb.from("progresso_alunos").select("*");
        const rawMap: Record<string, any> = {};
        if (Array.isArray(data) && data.length > 0) {
          for (const row of data as StudentProgressRecord[]) {
            const email = normalizeDbEmail(row.email);
            if (email) rawMap[email] = { ...row, email };
          }
        } else {
          const fetched = await Promise.all(users.map((u) => this.getStudentProgress(u.email)));
          for (const rec of fetched) {
            if (rec?.email) rawMap[normalizeDbEmail(rec.email)] = rec;
          }
        }
        const normalizedMap = normalizeCentralDatabase({ progresso_alunos: rawMap }).progresso_alunos;
        progressMap = { ...progressMap, ...normalizedMap };
      } catch {
        // fallback local
      }
    }

    let totalSimuladosRealizados = 0;
    let totalRedacoesCorrigidas = 0;
    let totalResumosSalvos = 0;
    let totalTrilhasConcluidas = 0;
    let totalCorrecoesFoto = 0;

    const studentRows = users.map((u) => {
      const p = progressMap[u.email];
      const simuladosCount = Array.isArray(p?.historico_simulados)
        ? p.historico_simulados.length
        : 0;
      const redacoesCount = Array.isArray(p?.historico_redacoes)
        ? p.historico_redacoes.length
        : 0;
      const resumosCount = Array.isArray(p?.resumos_salvos) ? p.resumos_salvos.length : 0;
      const fotosCount = Array.isArray(p?.historico_correcoes_foto)
        ? p.historico_correcoes_foto.length
        : 0;
      const actState = p?.historico_atividades?.activityState;
      const completedSet = new Set(actState?.completedLessonIds || []);
      const trilhasConcluidasCount = (actState?.customTrails || []).filter(
        (tr) => Array.isArray(tr.lessons) && tr.lessons.length > 0 && tr.lessons.every((l) => completedSet.has(l.id))
      ).length;

      totalSimuladosRealizados += simuladosCount;
      totalRedacoesCorrigidas += redacoesCount;
      totalResumosSalvos += resumosCount;
      totalTrilhasConcluidas += trilhasConcluidasCount;
      totalCorrecoesFoto += fotosCount;

      return {
        email: u.email,
        nome: u.nome_social || u.nome_civil || u.email,
        tipo_usuario: u.tipo_usuario,
        ativo: u.ativo,
        xp_total: p?.xp_total || 0,
        ofensiva: p?.ofensiva || 0,
        simuladosCount,
        redacoesCount,
        resumosCount,
        trilhasConcluidasCount,
        fotosCount
      };
    });

    const activeUsers = users.filter((u) => u.ativo);
    const totalCetiActive = activeUsers.filter((u) => u.tipo_usuario === 'ceti').length;
    const totalExternalActive = activeUsers.filter((u) => u.tipo_usuario === 'externo').length;

    return {
      totalActiveStudents: activeUsers.length,
      totalCetiActive,
      totalExternalActive,
      totalUsers: users.length,
      totalSimuladosRealizados,
      totalRedacoesCorrigidas,
      totalResumosSalvos,
      totalTrilhasConcluidas,
      totalCorrecoesFoto,
      storageMode: this.getStorageMode(),
      studentRows
    };
  }
};
