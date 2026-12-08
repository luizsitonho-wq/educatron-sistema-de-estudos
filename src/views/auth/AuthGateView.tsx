import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  HardDrive,
  Sparkles,
  BookOpen,
  ShieldCheck,
  Loader2,
  Megaphone,
  Shield,
  Eye,
  EyeOff,
  Wrench
} from 'lucide-react';
import {
  StudentSession,
  SystemConfigRecord,
  UserProfile
} from '../../types';
import {
  databaseService,
  buildStudentSessionFromUser,
  buildUserProfileFromRecords,
  DEFAULT_SYSTEM_CONFIG
} from '../../services/databaseService';
import { ThemeToggle } from '../../context/ThemeContext';
import { CetiBrandMark, CetiColorBar } from '../../components/CetiBrandMark';
import { PWAInstallButton } from '../../components/PWAInstallButton';

interface AuthGateViewProps {
  onStudentLoginSuccess: (session: StudentSession, profileUpdates?: Partial<UserProfile>) => void;
  onOpenAdmin: () => void;
  configRefreshKey?: number;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  onStudentLoginSuccess,
  onOpenAdmin,
  configRefreshKey = 0
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [systemConfig, setSystemConfig] = useState<SystemConfigRecord>(() =>
    databaseService.getSystemConfigSync()
  );

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [blockedAccess, setBlockedAccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    databaseService
      .initialize()
      .then(() => databaseService.getSystemConfig())
      .then((cfg) => {
        if (!cancelled) {
          setSystemConfig(cfg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSystemConfig(DEFAULT_SYSTEM_CONFIG);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [configRefreshKey]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoggingIn) return;
    setFormError(null);
    setBlockedAccess(false);

    if (!email.trim() || !password) {
      setFormError('Informe seu e-mail e a senha fornecida pelo Grêmio Estudantil ou Administração.');
      return;
    }

    setIsLoggingIn(true);
    try {
      await databaseService.initialize();
      const result = await databaseService.validateLoginCredentials(email, password);

      if (!result.authorized || !result.user || !result.progress) {
        setBlockedAccess(true);
        setFormError(result.errorReason || 'Não foi possível validar suas credenciais.');
        return;
      }

      const session = buildStudentSessionFromUser(result.user);
      const profile = buildUserProfileFromRecords(result.user, result.progress);
      onStudentLoginSuccess(session, profile);
    } catch {
      setFormError('Não foi possível validar seu acesso no momento. Tente novamente.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const systemName = systemConfig.nome_sistema?.trim() || 'EducaTron';
  const systemSubtitle = systemConfig.subtitulo_sistema?.trim() || 'Sistema de Estudos Inteligente';
  const footerTags = systemConfig.rodape_tags?.trim() || 'ENEM · Vestibulares · Concursos';
  const showGlobalNotice = systemConfig.aviso_ativo !== false && Boolean(systemConfig.aviso_geral?.trim());
  const allowExternalUsers = systemConfig.recursos_ativos?.permitir_externos !== false;

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col justify-between selection:bg-primary-600 selection:text-white relative overflow-hidden transition-colors duration-200">
      {/* Glows suaves de fundo */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Cabeçalho Institucional Limpo */}
      <header className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/60 z-10">
        <div className="flex items-center gap-3">
          <CetiBrandMark size="md" />
          <span className="font-black text-xl text-[#800020] dark:text-[#ff1f3d] dark:drop-shadow-[0_0_16px_rgba(255,31,61,0.75)] educatron-brand-title tracking-tight whitespace-nowrap shrink-0 transition-all">
            {systemName}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <PWAInstallButton isAuthorized={true} compact />
          <ThemeToggle showLabel={false} />
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-10 lg:py-12 z-10 flex flex-col justify-center">
        {systemConfig.modo_manutencao && (
          <div className="mb-5 p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-300/80 dark:border-rose-700/60 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold text-rose-900 dark:text-rose-200 uppercase tracking-wide text-[11px]">
                Sistema em Manutenção Programada
              </div>
              <p className="text-rose-900/90 dark:text-rose-100/90 leading-relaxed whitespace-pre-line">
                {systemConfig.mensagem_manutencao ||
                  'O sistema está passando por manutenção administrativa no momento.'}
              </p>
            </div>
          </div>
        )}

        {/* Aviso / Comunicado Geral configurado no Painel ADM */}
        {showGlobalNotice && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/60 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-400/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-extrabold text-amber-900 dark:text-amber-200 uppercase tracking-wide text-[11px]">
                Comunicado
              </div>
              <p className="text-amber-900/90 dark:text-amber-100/90 leading-relaxed whitespace-pre-line">
                {systemConfig.aviso_geral}
              </p>
            </div>
          </div>
        )}

        {/* Faixa Superior */}
        <div className="hidden sm:block mb-6 lg:mb-8 bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <CetiColorBar height="h-1" className="mb-3.5 opacity-90" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  {systemName} · {systemSubtitle}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Entre com o e-mail e a senha fornecidos pelo Grêmio Estudantil ou Administração
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 xl:gap-12 items-center">
          {/* Coluna Esquerda: Orientações */}
          <div className="order-2 lg:order-1 lg:col-span-5 space-y-3.5 sm:space-y-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Acesso Autorizado · Simulados &amp; Betron</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight text-balance">
                <span className="text-[#800020] dark:text-[#ff1f3d] dark:drop-shadow-[0_0_12px_rgba(255,31,61,0.7)] educatron-brand-title">{systemName}:</span> Acesse sua conta de estudos
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Digite seu e-mail cadastrado e a senha entregue pelo Grêmio Estudantil ou pela Administração do sistema para acessar todos os módulos imediatamente.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 min-h-[152px] flex flex-col justify-center space-y-2.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                <span>Não possui e-mail e senha ainda?</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {systemConfig.texto_contato_gremio}
              </p>
              {allowExternalUsers && (
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {systemConfig.texto_assinatura_externa}
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 min-h-[152px] flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
              <HardDrive className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
              <div className="space-y-1 leading-relaxed">
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  Progresso exclusivo por conta
                </div>
                <p>
                  Seus simulados, trilhas de atividades, redações corrigidas, ofensiva, XP e resumos do Betron ficam vinculados exclusivamente ao seu e-mail.
                </p>
              </div>
            </div>
          </div>

          {/* Coluna Direita: Login em Etapa Única (E-mail + Senha) */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <form
              onSubmit={handleLoginSubmit}
              className="bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xs text-slate-900 dark:text-white space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  <span>Entrar no {systemName}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Informe seu e-mail e sua senha fornecida pelo Grêmio Estudantil ou Administração.
                </p>
              </div>

              {formError && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs space-y-2">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <p className="font-bold leading-relaxed">{formError}</p>
                  </div>
                  {blockedAccess && (
                    <div className="pl-6 space-y-1.5 text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                      <p>{systemConfig.texto_contato_gremio}</p>
                      {allowExternalUsers && <p>{systemConfig.texto_assinatura_externa}</p>}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  E-mail *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formError) setFormError(null);
                      if (blockedAccess) setBlockedAccess(false);
                    }}
                    placeholder="seuemail@exemplo.com"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-primary-600 focus:ring-1 focus:ring-primary-600 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Senha de Acesso *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (formError) setFormError(null);
                      if (blockedAccess) setBlockedAccess(false);
                    }}
                    placeholder="Digite a senha recebida"
                    className="w-full pl-10 pr-11 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-primary-600 focus:ring-1 focus:ring-primary-600 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Mostrar ou ocultar senha"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Validando acesso...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar no {systemName}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Rodapé Discreto com Link para Administração */}
      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-4 border-t border-slate-200 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-2 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 z-10">
        <div className="flex items-center gap-2">
          <CetiBrandMark size="xs" />
          <span>{systemName} · {systemSubtitle}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-4 gap-y-0.5">
          <span>{footerTags}</span>
          <span>•</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer font-medium"
          >
            <Shield className="w-3 h-3" />
            <span>Administração</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
