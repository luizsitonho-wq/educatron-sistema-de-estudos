-- ============================================================================
-- Schema SQL — EducaTron (Supabase / PostgreSQL)
-- Estrutura centralizada em 3 tabelas:
--   1. usuarios_autorizados
--   2. progresso_alunos
--   3. configuracoes_sistema
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.usuarios_autorizados (
  email TEXT PRIMARY KEY,
  tipo_usuario TEXT NOT NULL CHECK (tipo_usuario IN ('ceti', 'externo')),
  nome_civil TEXT NOT NULL DEFAULT '',
  nome_social TEXT,
  foto TEXT,
  curso_tecnico TEXT NOT NULL DEFAULT '',
  serie TEXT NOT NULL DEFAULT '',
  turno TEXT NOT NULL DEFAULT '',
  objetivo TEXT NOT NULL DEFAULT '',
  senha_hash TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  primeiro_acesso_concluido BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_autorizados_ativo
  ON public.usuarios_autorizados (ativo);

CREATE INDEX IF NOT EXISTS idx_usuarios_autorizados_tipo
  ON public.usuarios_autorizados (tipo_usuario);

CREATE TABLE IF NOT EXISTS public.progresso_alunos (
  email TEXT PRIMARY KEY REFERENCES public.usuarios_autorizados (email) ON DELETE CASCADE,
  ofensiva INTEGER NOT NULL DEFAULT 0,
  xp_total INTEGER NOT NULL DEFAULT 0,
  historico_simulados JSONB NOT NULL DEFAULT '[]'::jsonb,
  historico_atividades JSONB NOT NULL DEFAULT '{}'::jsonb,
  historico_redacoes JSONB NOT NULL DEFAULT '[]'::jsonb,
  historico_correcoes_foto JSONB NOT NULL DEFAULT '[]'::jsonb,
  resumos_salvos JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.configuracoes_sistema (
  id TEXT PRIMARY KEY DEFAULT 'default',
  aviso_geral TEXT NOT NULL DEFAULT '',
  cursos_tecnicos JSONB NOT NULL DEFAULT '[
    "Desenvolvimento de Sistemas",
    "Administração",
    "Guia de Turismo",
    "Marketing Digital"
  ]'::jsonb,
  texto_contato_gremio TEXT NOT NULL DEFAULT 'Caso seja aluno do CETI Governador Alberto Tavares Silva, entre em contato com o Grêmio Estudantil para liberar seu cadastro.',
  texto_assinatura_externa TEXT NOT NULL DEFAULT 'Para público externo, solicite sua assinatura para liberar o acesso à plataforma.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Registro inicial padrão das configurações do sistema
INSERT INTO public.configuracoes_sistema (
  id,
  aviso_geral,
  cursos_tecnicos,
  texto_contato_gremio,
  texto_assinatura_externa
) VALUES (
  'default',
  '',
  '[
    "Desenvolvimento de Sistemas",
    "Administração",
    "Guia de Turismo",
    "Marketing Digital"
  ]'::jsonb,
  'Caso seja aluno do CETI Governador Alberto Tavares Silva, entre em contato com o Grêmio Estudantil para liberar seu cadastro.',
  'Para público externo, solicite sua assinatura para liberar o acesso à plataforma.'
)
ON CONFLICT (id) DO NOTHING;

-- Novos estudantes e acessos externos devem ser cadastrados pelo Painel do Administrador.

-- ============================================================================
-- Políticas básicas de RLS (ajuste para produção com Supabase Auth/Edge)
-- ============================================================================
ALTER TABLE public.usuarios_autorizados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progresso_alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracoes_sistema ENABLE ROW LEVEL SECURITY;
