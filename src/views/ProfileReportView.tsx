import React, { useEffect, useState } from 'react';
import { 
  User, 
  Award, 
  TrendingUp, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Download, 
  Printer, 
  Calendar, 
  FileText, 
  GraduationCap, 
  Flame, 
  X,
  Sparkles,
  BookOpen,
  School,
  FileCheck,
  ChevronRight,
  Star,
  LogOut,
  Camera,
  Trash2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  UserProfile,
  ExamAttempt,
  EssayCorrectionResult,
  PhotoCorrectionRecord,
  SystemConfigRecord
} from '../types';
import { StudentAvatar, processStudentPhotoFile } from '../components/StudentAvatar';
import { CetiBrandMark, CetiColorBar } from '../components/CetiBrandMark';
import { databaseService } from '../services/databaseService';
import {
  getLocalEssayState,
  getLocalPhotoCorrections,
  isCetiStudentProfile
} from '../services/localStorageDb';
import {
  formatEssayCorrectedAt,
  formatLocalDate,
  formatLocalDateTime,
  formatLocalTime
} from '../utils/dateTime';
import { downloadPedagogicalReportPdf } from '../services/pedagogicalReportPdf';

interface ProfileReportViewProps {
  userProfile: UserProfile;
  attempts: ExamAttempt[];
  essayHistory?: EssayCorrectionResult[];
  photoCorrectionHistory?: PhotoCorrectionRecord[];
  onReviewAttempt: (attempt: ExamAttempt) => void;
  onDeleteAttempt?: (attemptId: string) => void;
  onDeletePhotoCorrection?: (correctionId: string) => void;
  onLogout?: () => void;
  onUpdateAvatar?: (avatarUrl?: string) => void;
}

export const ProfileReportView: React.FC<ProfileReportViewProps> = ({
  userProfile,
  attempts,
  essayHistory,
  photoCorrectionHistory,
  onReviewAttempt,
  onDeleteAttempt,
  onDeletePhotoCorrection,
  onLogout,
  onUpdateAvatar
}) => {
  const [showOfficialReportModal, setShowOfficialReportModal] = useState(false);
  const [reportIssuedAt, setReportIssuedAt] = useState<Date>(() => new Date());
  const [pdfFeedback, setPdfFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(null);
  const [expandedPhotoId, setExpandedPhotoId] = useState<string | null>(null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [liveSystemConfig, setLiveSystemConfig] = useState<SystemConfigRecord>(() =>
    databaseService.getSystemConfigSync()
  );

  useEffect(() => {
    const handleConfigUpdated = () => {
      setLiveSystemConfig(databaseService.getSystemConfigSync());
    };
    window.addEventListener('educatron-system-config-updated', handleConfigUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleConfigUpdated);
  }, []);

  const isCetiStudent = isCetiStudentProfile(userProfile);
  const showTechnicalCourse = Boolean(
    userProfile.technicalCourse && userProfile.technicalCourse.toLowerCase() !== 'externo'
  );
  const courseColor = showTechnicalCourse
    ? databaseService.getCourseColorSync(userProfile.technicalCourse, liveSystemConfig)
    : '';
  const displaySchoolOrAccess = isCetiStudent
    ? 'CETI Governador Alberto Tavares Silva'
    : userProfile.schoolOrPrep && !/ceti|alberto tavares/i.test(userProfile.schoolOrPrep)
    ? userProfile.schoolOrPrep
    : 'Estudante Externo';

  const resolvedEssays = React.useMemo(
    () => essayHistory ?? getLocalEssayState(userProfile.email)?.history ?? [],
    [essayHistory, userProfile.email]
  );

  const resolvedPhotoCorrections = React.useMemo(
    () => photoCorrectionHistory ?? getLocalPhotoCorrections(userProfile.email),
    [photoCorrectionHistory, userProfile.email]
  );

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpdateAvatar) return;
    try {
      const processedUrl = await processStudentPhotoFile(file);
      onUpdateAvatar(processedUrl);
    } catch {
      // ignora arquivo inválido
    } finally {
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  // Estatísticas agregadas calculadas dinamicamente a partir das atividades reais
  const totalExams = attempts.length;
  const totalEssays = resolvedEssays.length;
  const totalPhotoCorrections = resolvedPhotoCorrections.length;
  const totalPhotoQuestions = resolvedPhotoCorrections.reduce(
    (acc, item) => acc + (item.totalQuestions || item.questions?.length || 0),
    0
  );
  const totalPhotoCorrect = resolvedPhotoCorrections.reduce(
    (acc, item) => acc + (item.correctCount || 0),
    0
  );
  const photoAccuracyPct =
    totalPhotoQuestions > 0 ? Math.round((totalPhotoCorrect / totalPhotoQuestions) * 100) : 0;

  const totalQuestionsAnswered =
    attempts.reduce((acc, a) => acc + (a.totalQuestions || 0), 0) ||
    (userProfile.totalSolvedQuestions ?? 0);
  const totalCorrectAnswers =
    attempts.reduce((acc, a) => acc + (a.score || 0), 0) ||
    (userProfile.totalCorrectAnswers ?? 0);
  const avgScore =
    totalQuestionsAnswered > 0
      ? Math.round((totalCorrectAnswers / totalQuestionsAnswered) * 100)
      : totalExams > 0
      ? Math.round(attempts.reduce((acc, a) => acc + a.percentage, 0) / totalExams)
      : totalPhotoQuestions > 0
      ? photoAccuracyPct
      : 0;

  const examSeconds = attempts.reduce((acc, a) => acc + a.timeSpentSeconds, 0);
  const totalStudySeconds = Math.max(examSeconds, userProfile.totalStudySeconds ?? 0);
  const totalHours = (totalStudySeconds / 3600).toFixed(1);
  const avgSecPerQuestion =
    totalQuestionsAnswered > 0
      ? Math.round(examSeconds / totalQuestionsAnswered)
      : userProfile.averageTimePerQuestionSeconds || 0;
  const avgTimeFormatted = `${Math.floor(avgSecPerQuestion / 60)}m ${avgSecPerQuestion % 60}s`;
  const totalXp = userProfile.xp ?? 0;

  const evolutionDelta =
    attempts.length >= 2
      ? attempts[0].percentage - attempts[attempts.length - 1].percentage
      : 0;

  // Agrupamento geral de temas críticos de todas as tentativas
  const errorMap: Record<string, { topic: string; subject: string; errors: number; total: number }> = {};
  attempts.forEach(att => {
    att.performanceByTopic.forEach(pt => {
      if (!errorMap[pt.topic]) {
        errorMap[pt.topic] = { topic: pt.topic, subject: pt.subject, errors: 0, total: 0 };
      }
      errorMap[pt.topic].total += pt.total;
      errorMap[pt.topic].errors += (pt.total - pt.correct);
    });
  });

  const criticalTopics = Object.values(errorMap)
    .filter(t => t.total > 0)
    .map(t => ({
      ...t,
      accuracyRate: Math.round(((t.total - t.errors) / t.total) * 100),
      errorRate: Math.round((t.errors / t.total) * 100)
    }))
    .sort((a, b) => b.errorRate - a.errorRate);

  // Gera e baixa o arquivo PDF oficial do relatório pedagógico via jsPDF (funciona direto em iframe)
  const handleSaveReportPdf = async (issuedDate?: Date) => {
    const effectiveIssuedAt = issuedDate || reportIssuedAt || new Date();
    setReportIssuedAt(effectiveIssuedAt);
    try {
      const savedFileName = await downloadPedagogicalReportPdf({
        userProfile,
        attempts,
        essays: resolvedEssays,
        photoCorrections: resolvedPhotoCorrections,
        criticalTopics,
        avgScore,
        totalExams,
        totalEssays,
        totalQuestionsAnswered,
        totalCorrectAnswers,
        totalHours,
        avgTimeFormatted,
        issuedAt: effectiveIssuedAt
      });
      setPdfFeedback({
        type: 'success',
        message: `PDF salvo: ${savedFileName}`
      });
      setTimeout(() => setPdfFeedback(null), 5000);
    } catch {
      setPdfFeedback({
        type: 'error',
        message: 'Não foi possível gerar o PDF agora. Tente novamente.'
      });
    }
  };

  const handlePrintReport = () => {
    try {
      window.print();
    } catch {
      handleSaveReportPdf(new Date());
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      
      {/* Cabeçalho do Perfil com Dados Pessoais & Metas Acadêmicas (Módulo 7 - Verde) */}
      <section className="bg-white rounded-3xl border border-emerald-200/80 p-4 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-emerald-100">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider">
            <span>Módulo 07 · Diagnóstico e Relatório Pedagógico</span>
          </div>
          <span className="text-xs text-slate-500">Último módulo da trilha · Visão consolidada do estudante</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
            <div className="relative group shrink-0">
              <StudentAvatar
                name={userProfile.name}
                avatarUrl={userProfile.avatarUrl}
                size="xl"
              />
              {onUpdateAvatar && (
                <>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="no-print absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white border-2 border-white shadow-md flex items-center justify-center transition-all hover:scale-110 cursor-pointer"
                    title={userProfile.avatarUrl ? 'Alterar foto do perfil' : 'Adicionar foto do perfil'}
                    aria-label={userProfile.avatarUrl ? 'Alterar foto do perfil' : 'Adicionar foto do perfil'}
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />
                </>
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 break-words">{userProfile.name}</h1>
                <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span>{userProfile.streakDays} dias seguidos</span>
                </span>
                {isCetiStudent ? (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                    <School className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Aluno CETI Gov. Alberto Tavares Silva</span>
                  </span>
                ) : userProfile.accountType === 'paid_subscriber' ? (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-800 border border-violet-200 text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-violet-500 text-violet-600 shrink-0" />
                    <span>Assinante PRO</span>
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {displaySchoolOrAccess}
                </span>
                {showTechnicalCourse && (
                  <span
                    style={
                      courseColor
                        ? ({ '--course-color': courseColor } as React.CSSProperties)
                        : undefined
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                      courseColor
                        ? 'border-[color-mix(in_srgb,var(--course-color)_40%,transparent)] bg-[color-mix(in_srgb,var(--course-color)_12%,transparent)] text-[var(--course-color)]'
                        : 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {courseColor && (
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: courseColor }}
                      />
                    )}
                    <span>{userProfile.technicalCourse}</span>
                  </span>
                )}
                {userProfile.civilName && userProfile.socialName && userProfile.civilName !== userProfile.socialName && (
                  <span className="text-[11px] text-slate-400">
                    Registro civil: {userProfile.civilName}
                  </span>
                )}
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  Meta: {userProfile.targetGoal}
                </span>
                {userProfile.email && (
                  <span className="text-[11px] text-slate-500 break-all">
                    {userProfile.email}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Botões de Ação para Exportação em PDF, Impressão e Sair da Conta */}
          <div className="flex flex-col items-stretch lg:items-end gap-2 w-full lg:w-auto shrink-0">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              {liveSystemConfig.recursos_ativos?.permitir_pdf_aluno !== false && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setReportIssuedAt(new Date());
                      setShowOfficialReportModal(true);
                    }}
                    className="col-span-2 sm:col-span-1 min-h-[42px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-200 transition-colors cursor-pointer"
                  >
                    <FileCheck className="w-4 h-4 shrink-0" />
                    <span>Gerar Relatório em PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveReportPdf(new Date())}
                    className="min-h-[42px] flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs transition-colors cursor-pointer"
                    title="Baixar relatório em PDF diretamente"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Salvar PDF</span>
                  </button>
                </>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50/80 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                  title="Alterar e-mail autorizado ou perfil salvo neste dispositivo"
                >
                  <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Trocar Perfil</span>
                </button>
              )}
            </div>
            {pdfFeedback && !showOfficialReportModal && (
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                  pdfFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {pdfFeedback.message}
              </span>
            )}
          </div>
        </div>

        {/* Métricas Gerais de Desempenho */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mt-5 pt-5 border-t border-slate-100">
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-700 block">Simulados &amp; Redações</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 mt-1 tabular-nums leading-tight">
              {totalExams} <span className="text-xs sm:text-sm font-bold text-slate-500">/ {totalEssays} red.</span>
            </div>
            <span className="text-[11px] text-slate-500 block mt-0.5">Provas e redações concluídas</span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-pink-50/70 border border-pink-200/80">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-pink-700 block">Correções por Foto (M5)</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 mt-1 tabular-nums leading-tight">
              {totalPhotoCorrections}{' '}
              <span className="text-xs sm:text-sm font-bold text-slate-500">
                ({totalPhotoCorrect}/{totalPhotoQuestions} q.)
              </span>
            </div>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {totalPhotoQuestions > 0 ? `${photoAccuracyPct}% de acerto nas fotos` : 'Atividades do caderno/livro'}
            </span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-600 block">Questões &amp; Acertos</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 mt-1 tabular-nums leading-tight">
              {totalCorrectAnswers} <span className="text-xs sm:text-sm font-bold text-slate-500">/ {totalQuestionsAnswered} ({avgScore}%)</span>
            </div>
            <span className="text-[11px] text-slate-500 block mt-0.5">Acertos em simulados</span>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-600 block">XP &amp; Horas de Estudo</span>
            <div className="text-lg sm:text-2xl font-black text-slate-900 mt-1 tabular-nums leading-tight">
              {totalXp} XP <span className="text-xs sm:text-sm font-bold text-slate-500">· {totalHours}h</span>
            </div>
            <span className="text-[11px] text-slate-500 block mt-0.5">Tempo médio/q.: {avgTimeFormatted}</span>
          </div>
        </div>
      </section>

      {/* DIAGNÓSTICO DE DIFICULDADES EM DESTAQUE (Requisito Pedagógico Central) */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-rose-50 text-rose-700 text-xs font-bold border border-rose-100 mb-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>DIAGNÓSTICO PEDAGÓGICO DE DIFICULDADES</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Temas com Maior Índice de Erro & Pontos Fortes
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            O algoritmo pedagógico cruza todas as suas respostas para mapear lacunas conceituais e guiar seu tempo de estudo.
          </p>
        </div>

        {attempts.length === 0 &&
        userProfile.diagnosticHighlights.weaknesses.length === 0 &&
        userProfile.diagnosticHighlights.strengths.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">Nenhum simulado concluído neste e-mail ainda</p>
            <p>Finalize seu primeiro simulado para gerar o mapa automático de pontos fortes e temas prioritários de revisão.</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Painel de Pontos Críticos (Maior Índice de Erro) */}
          <div className="p-5 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-4">
            <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Prioridade Alta: Assuntos com Mais Erros</span>
            </div>

            <div className="space-y-3">
              {userProfile.diagnosticHighlights.weaknesses.length === 0 ? (
                <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-rose-100">
                  Nenhum assunto abaixo da meta até o momento.
                </p>
              ) : (
                userProfile.diagnosticHighlights.weaknesses.map((item, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-rose-200/60 shadow-2xs space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-semibold text-slate-800">
                      <span>{item.split('(')[0].trim()}</span>
                      <span className="text-rose-600 font-bold font-mono">
                        {item.includes('(') ? `(${item.split('(')[1]}` : 'Abaixo da meta'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-rose-500 h-full rounded-full"
                        style={{ width: `${item.match(/\d+%/)?.[0] || '40%'}` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-rose-100/60 rounded-xl text-xs text-rose-900 leading-relaxed">
              <strong>Orientação Pedagógica:</strong> {userProfile.diagnosticHighlights.criticalAction}
            </div>
          </div>

          {/* Painel de Pontos Fortes e Domínio */}
          <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-4">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Pontos Fortes: Conteúdos Consolidados</span>
            </div>

            <div className="space-y-3">
              {userProfile.diagnosticHighlights.strengths.length === 0 ? (
                <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-emerald-100">
                  Continue realizando simulados para consolidar seus primeiros tópicos acima de 70% de acerto.
                </p>
              ) : (
                userProfile.diagnosticHighlights.strengths.map((item, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-emerald-200/60 shadow-2xs space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-semibold text-slate-800">
                      <span>{item.split('(')[0].trim()}</span>
                      <span className="text-emerald-600 font-bold font-mono">
                        {item.includes('(') ? `(${item.split('(')[1]}` : 'Dominado'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${item.match(/\d+%/)?.[0] || '85%'}` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 bg-emerald-100/60 rounded-xl text-xs text-emerald-900 leading-relaxed">
              <strong>Estratégia de Manutenção:</strong> Mantenha revisões espaçadas a cada 15 dias nesses tópicos para preservar a memória de longo prazo sem desperdiçar tempo excessivo.
            </div>
          </div>

        </div>
        )}
      </section>

      {/* Gráfico de Evolução ao Longo do Tempo (SVG Limpo) */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Evolução do Desempenho ao Longo do Tempo</h2>
            <p className="text-xs text-slate-500">Histórico de porcentagem de acertos nos últimos simulados</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>
              {attempts.length >= 2
                ? `${evolutionDelta >= 0 ? '+' : ''}${evolutionDelta}% de evolução`
                : attempts.length === 1
                ? 'Primeiro simulado registrado'
                : 'Aguardando simulados'}
            </span>
          </div>
        </div>

        {/* SVG Chart Interativo */}
        {attempts.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">Gráfico de desempenho vazio</p>
            <p>Realize seu primeiro simulado ou redação para desbloquear suas estatísticas e acompanhar sua evolução aqui.</p>
          </div>
        ) : (
        <div className="pt-2 overflow-x-auto">
          <div className="min-w-[300px] h-48 w-full relative flex items-end justify-between gap-2 px-2 sm:px-6 pt-6 pb-2 border-b border-slate-200">
            {attempts.map((att, idx) => {
              const heightPct = Math.max(15, att.percentage);
              return (
                <div key={att.id} className="flex-1 flex flex-col items-center group relative max-w-[90px]">
                  {/* Tooltip */}
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded pointer-events-none whitespace-nowrap z-20">
                    {att.percentage}% ({att.score}/{att.totalQuestions})
                  </div>

                  <div className="w-8 sm:w-12 bg-slate-100 rounded-t-xl h-full flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        att.percentage >= 80 ? 'bg-emerald-500' :
                        att.percentage >= 60 ? 'bg-emerald-400' : 'bg-amber-500'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>

                  <div className="text-[10px] font-bold text-slate-600 mt-2 truncate max-w-full">
                    Simulado {idx + 1}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {new Date(att.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-2 px-2">
            <span>Início da Preparação</span>
            <span className="font-semibold text-emerald-700">Média Geral: {avgScore}% de acerto</span>
            <span>Simulado Mais Recente</span>
          </div>
        </div>
        )}
      </section>

      {/* Tabela / Cards do Histórico de Provas */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Histórico Completo de Provas Realizadas</h2>
            <p className="text-xs text-slate-500">Todas as tentativas registradas com data e pontuação</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{attempts.length} registros</span>
        </div>

        {/* Lista em Cards Organizados para Celular */}
        <div className="md:hidden space-y-3">
          {attempts.length === 0 ? (
            <div className="py-6 px-3 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              Nenhum simulado finalizado neste e-mail ainda.
            </div>
          ) : (
            attempts.map((att) => {
              const mins = Math.floor(att.timeSpentSeconds / 60);
              const secs = att.timeSpentSeconds % 60;
              return (
                <div
                  key={att.id}
                  className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          att.category === 'Simulado de Trilha'
                            ? 'bg-amber-100 text-amber-800'
                            : att.category === 'ENEM'
                            ? 'bg-indigo-100 text-indigo-800'
                            : att.category === 'Vestibular'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {att.category}
                      </span>
                      <p className="font-bold text-slate-900 text-sm leading-snug">{att.examTitle}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold text-[11px] shrink-0 tabular-nums ${
                        att.percentage >= 75
                          ? 'bg-emerald-100 text-emerald-800'
                          : att.percentage >= 50
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {att.percentage}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-600">
                    <div>
                      <span className="text-slate-400 block">Pontuação</span>
                      <strong className="text-slate-800 tabular-nums">{att.score}/{att.totalQuestions}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Tempo</span>
                      <strong className="text-slate-800 font-mono tabular-nums">{mins}m {secs}s</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Data</span>
                      <strong className="text-slate-800">{formatLocalDate(att.date)}</strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end gap-2">
                    {confirmDeleteAttemptId === att.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteAttemptId(null);
                            onDeleteAttempt?.(att.id);
                          }}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAttemptId(null)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <>
                        {onDeleteAttempt && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAttemptId(att.id)}
                            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200/70 font-semibold text-xs cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Apagar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onReviewAttempt(att)}
                          className="min-h-[38px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                        >
                          <span>Revisar</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tabela Completa para Tablet/Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-3">Prova / Simulado</th>
                <th className="py-3 px-3">Categoria</th>
                <th className="py-3 px-3">Data e Horário</th>
                <th className="py-3 px-3">Pontuação</th>
                <th className="py-3 px-3">Taxa</th>
                <th className="py-3 px-3">Tempo Gasto</th>
                <th className="py-3 px-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 px-3 text-center text-slate-500">
                    Nenhum simulado finalizado neste e-mail ainda.
                  </td>
                </tr>
              ) : (
                attempts.map((att) => {
                  const mins = Math.floor(att.timeSpentSeconds / 60);
                  const secs = att.timeSpentSeconds % 60;

                  return (
                    <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-3 font-semibold text-slate-900">
                        {att.examTitle}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                          att.category === 'Simulado de Trilha' ? 'bg-amber-100 text-amber-800' :
                          att.category === 'ENEM' ? 'bg-indigo-100 text-indigo-800' :
                          att.category === 'Vestibular' ? 'bg-blue-100 text-blue-800' :
                          'bg-emerald-100 text-emerald-800'
                        }`}>
                          {att.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                        {formatLocalDateTime(att.date)}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-slate-800">
                        {att.score} / {att.totalQuestions}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          att.percentage >= 75 ? 'bg-emerald-100 text-emerald-800' :
                          att.percentage >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {att.percentage}%
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 font-mono">
                        {mins}m {secs}s
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {confirmDeleteAttemptId === att.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteAttemptId(null);
                                onDeleteAttempt?.(att.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAttemptId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onReviewAttempt(att)}
                              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-semibold cursor-pointer"
                            >
                              <span>Revisar</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            {onDeleteAttempt && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAttemptId(att.id)}
                                title="Apagar prova realizada"
                                aria-label={`Apagar tentativa ${att.examTitle}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Grade Desktop lado a lado: Correções por Foto (M5) + Desempenho em Redações (M6) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
      {/* Correções Orientadas por Foto (Módulo 5 - Rosa) */}
      <section className="bg-white rounded-3xl border border-pink-200/80 p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-pink-50 text-pink-700 text-xs font-bold border border-pink-200 mb-1">
              <Camera className="w-3.5 h-3.5" />
              <span>MÓDULO 05 · CORREÇÃO ORIENTADA POR FOTO</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Atividades do Caderno, Livro e Apostila Corrigidas
            </h2>
            <p className="text-xs text-slate-500">
              Contabilizadas automaticamente na sua ofensiva, XP e índice de acertos do Diagnóstico
            </p>
          </div>
          <span className="text-xs font-semibold text-pink-700 bg-pink-50 px-3 py-1 rounded-full border border-pink-200">
            {resolvedPhotoCorrections.length} atividade(s) • {totalPhotoCorrect}/{totalPhotoQuestions} certas
          </span>
        </div>

        {resolvedPhotoCorrections.length === 0 ? (
          <div className="p-6 rounded-2xl bg-pink-50/50 border border-dashed border-pink-200 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">Nenhuma atividade corrigida por foto ainda</p>
            <p>
              Envie a foto do seu caderno ou livro no Módulo 5 (Correção por Foto) para receber a explicação passo a passo e registrar aqui no Diagnóstico.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {resolvedPhotoCorrections.map((pc) => {
              const isExpanded = expandedPhotoId === pc.id;
              const isConfirming = confirmDeletePhotoId === pc.id;
              return (
                <div
                  key={pc.id}
                  className="rounded-2xl border border-pink-200/80 bg-pink-50/40 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {pc.imagePreviewDataUrl ? (
                        <img
                          src={pc.imagePreviewDataUrl}
                          alt={pc.activityTitle}
                          className="w-12 h-12 rounded-xl object-cover border border-pink-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-pink-600 text-white flex items-center justify-center shrink-0">
                          <Camera className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-pink-700">
                            {pc.subject}
                          </span>
                          <span className="text-[11px] text-slate-400">• {pc.correctedAt}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate">{pc.activityTitle}</p>
                        <p className="text-[11px] text-slate-600">
                          {pc.correctCount} correta(s) · {pc.partialCount} parcial(is) · {pc.incorrectCount} incorreta(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${
                          pc.accuracyPct >= 70
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : pc.accuracyPct >= 50
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {pc.accuracyPct}%
                      </span>

                      <button
                        type="button"
                        onClick={() => setExpandedPhotoId(isExpanded ? null : pc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-pink-200 text-pink-700 text-xs font-bold hover:bg-pink-50 cursor-pointer"
                      >
                        <span>{isExpanded ? 'Ocultar' : 'Detalhes'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {onDeletePhotoCorrection && (
                        isConfirming ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeletePhotoId(null);
                                onDeletePhotoCorrection(pc.id);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePhotoId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePhotoId(pc.id)}
                            title="Apagar correção por foto"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-pink-200/70 space-y-2.5 text-xs">
                      <p className="text-slate-700 bg-white p-3 rounded-xl border border-pink-100">
                        <strong className="text-pink-700">Síntese:</strong> {pc.overallFeedback}
                      </p>
                      {pc.questions.map((q, qIdx) => (
                        <div
                          key={`${pc.id}_det_${qIdx}`}
                          className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              Questão {q.questionNumber || qIdx + 1}
                              {q.keyConcept ? ` · ${q.keyConcept}` : ''}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                q.status === 'Correta'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : q.status === 'Parcial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {q.status}
                            </span>
                          </div>
                          <p className="text-slate-700">
                            <strong>Enunciado:</strong> {q.identifiedQuestion}
                          </p>
                          <p className="text-slate-600 italic">
                            <strong>Resposta lida:</strong> {q.studentAnswer}
                          </p>
                          <p className="text-slate-700 whitespace-pre-line">
                            <strong>Passo a passo:</strong> {q.stepByStepExplanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Evolução e Histórico de Redações Corrigidas */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Desempenho em Redações</h2>
            <p className="text-xs text-slate-500">Notas obtidas nas 5 competências oficiais (0 a 1000)</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{resolvedEssays.length} redações</span>
        </div>

        {resolvedEssays.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">Nenhuma redação corrigida ainda</p>
            <p>Envie sua primeira redação no Módulo 6 (Redação Betron) para gerar o gráfico de notas e a evolução por competência.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="h-40 w-full flex items-end gap-4 px-4 pt-6 pb-2 border-b border-slate-200 overflow-x-auto">
              {resolvedEssays.slice(0, 8).map((essay, idx) => {
                const maxScore = essay.maxTotalScore || 1000;
                const heightPct = Math.max(12, Math.round((essay.totalScore / maxScore) * 100));
                return (
                  <div key={essay.id} className="flex-1 min-w-[64px] max-w-[96px] flex flex-col items-center group relative">
                    <div className="w-9 bg-slate-100 rounded-t-xl h-28 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          essay.totalScore >= 800
                            ? 'bg-emerald-500'
                            : essay.totalScore >= 600
                            ? 'bg-slate-700'
                            : 'bg-amber-500'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] font-bold text-slate-800 mt-1.5 font-mono">
                      {essay.totalScore}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate max-w-full">
                      Redação {idx + 1}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {resolvedEssays.map((essay) => (
                <div key={essay.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{essay.theme}</p>
                    <p className="text-[11px] text-slate-500">
                      {essay.examModel} • {formatEssayCorrectedAt(essay)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold font-mono shrink-0">
                    {essay.totalScore} / {essay.maxTotalScore || 1000}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      </div>

      {/* MODAL DO RELATÓRIO OFICIAL PARA EXPORTAÇÃO EM PDF / IMPRESSÃO */}
      {showOfficialReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            
            {/* Barra de Ações do Relatório */}
            <div className="sticky top-0 bg-white/95 backdrop-blur px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print z-10">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-600" />
                <span className="font-bold text-slate-900 text-sm">Relatório Pedagógico Formatado</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pdfFeedback && (
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                      pdfFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {pdfFeedback.message}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleSaveReportPdf()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Salvar em PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-colors cursor-pointer"
                  title="Imprimir página"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOfficialReportModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Conteúdo do Relatório Formatado para Entrega a Professores / Orientadores */}
            <div className="p-4 sm:p-8 md:p-10 space-y-6 sm:space-y-7 bg-white print:p-0">
              <CetiColorBar height="h-1.5" />

              {/* Cabeçalho Institucional Oficial com Logo EducaTron */}
              <div className="border-b-2 border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <CetiBrandMark size="md" />
                    <div>
                      <span className="font-black text-xl tracking-tight text-[#800020] block leading-none">
                        EducaTron
                      </span>
                      <span className="text-[11px] font-bold text-slate-600">
                        {isCetiStudent
                          ? 'CETI Governador Alberto Tavares Silva'
                          : 'Sistema de Estudos e Simulados'}
                      </span>
                    </div>
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 pt-1">
                    Relatório Individual de Desempenho e Diagnóstico Pedagógico
                  </h2>
                  <p className="text-xs text-slate-500">Documento Oficial para Orientação Educacional e Conselho de Aprendizagem</p>
                </div>

                <div className="text-left sm:text-right text-xs text-slate-600 font-mono bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 space-y-0.5 shrink-0">
                  <div>Data de Emissão: {formatLocalDate(reportIssuedAt)}</div>
                  <div>Horário de Emissão: {formatLocalTime(reportIssuedAt)}</div>
                  <div className="text-[11px] text-slate-400">
                    ID: #ET-{userProfile.id.toUpperCase()}-{reportIssuedAt.getFullYear()}
                  </div>
                </div>
              </div>

              {/* Dados do Aluno com Avatar/Moldura Enquadrada */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <StudentAvatar
                  name={userProfile.name}
                  avatarUrl={userProfile.avatarUrl}
                  size="xl"
                  className="border-white ring-emerald-600/30 shadow-sm print:shadow-none"
                />
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Estudante</span>
                    <div className="font-bold text-slate-900">{userProfile.name}</div>
                    {userProfile.civilName && userProfile.socialName && userProfile.civilName !== userProfile.socialName && (
                      <div className="text-[10px] text-slate-500 mt-0.5">Civil: {userProfile.civilName}</div>
                    )}
                    {showTechnicalCourse && (
                      <div
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold mt-0.5"
                        style={courseColor ? { color: courseColor } : undefined}
                      >
                        {courseColor && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: courseColor }}
                          />
                        )}
                        <span>{userProfile.technicalCourse}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[10px]">
                      {isCetiStudent ? 'Instituição' : 'Perfil de Acesso'}
                    </span>
                    <div className="font-bold text-slate-900">{displaySchoolOrAccess}</div>
                    {userProfile.email && (
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">{userProfile.email}</div>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Objetivo</span>
                    <div className="font-bold text-emerald-700">{userProfile.targetGoal}</div>
                  </div>
                  <div>
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Taxa Geral</span>
                    <div className="font-bold text-emerald-600">{avgScore}% de acerto</div>
                  </div>
                </div>
              </div>

              {/* Faixa de Resumo Quantitativo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80">
                  <div className="text-[10px] font-bold uppercase text-blue-700">Simulados &amp; Redações</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{totalExams} provas · {totalEssays} red.</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                  <div className="text-[10px] font-bold uppercase text-emerald-700">Acertos Totais</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{totalCorrectAnswers} / {totalQuestionsAnswered} ({avgScore}%)</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                  <div className="text-[10px] font-bold uppercase text-amber-700">Dedicação</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{totalXp} XP · {totalHours}h</div>
                </div>
              </div>

              {/* Parecer Pedagógico Formal */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                  1. Parecer Pedagógico Sintético
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed text-justify">
                  {attempts.length === 0
                    ? 'Perfil recém-ativado neste dispositivo. Ainda não há simulados concluídos para este e-mail; conforme as avaliações forem realizadas, este parecer apresentará o diagnóstico automático de rendimento e prioridades de estudo.'
                    : `O estudante completou ${totalExams} simulado(s) com aproveitamento médio de ${avgScore}%. ${userProfile.diagnosticHighlights.criticalAction}`}
                </p>
              </div>

              {/* Tabela de Dificuldades e Recomendações */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                  2. Matriz de Tópicos Prioritários para Revisão
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 pr-3">Conteúdo / Disciplina</th>
                        <th className="py-2 pr-3">Índice de Acerto</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Ação Recomendada pelo Orientador</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {criticalTopics.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-3 text-slate-500">
                            Nenhum tópico avaliado até o momento.
                          </td>
                        </tr>
                      ) : (
                        criticalTopics.slice(0, 6).map((item) => (
                          <tr key={`${item.subject}-${item.topic}`}>
                            <td className="py-2 pr-3 font-semibold">{item.topic} ({item.subject})</td>
                            <td className={`py-2 pr-3 font-bold ${item.accuracyRate < 50 ? 'text-rose-600' : item.accuracyRate < 70 ? 'text-amber-600' : 'text-emerald-600'}`}>
                              {item.accuracyRate}%
                            </td>
                            <td className="py-2 pr-3">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                item.accuracyRate < 50
                                  ? 'bg-rose-100 text-rose-800'
                                  : item.accuracyRate < 70
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {item.accuracyRate < 50 ? 'Crítico' : item.accuracyRate < 70 ? 'Atenção' : 'Consolidado'}
                              </span>
                            </td>
                            <td className="py-2">
                              {item.accuracyRate < 70
                                ? `Praticar ${item.topic} na Sessão de Atividades (quiz, pares, discursivas e flashcards) e refazer questões comentadas.`
                                : `Manter revisões espaçadas em ${item.topic}.`}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Registro de Provas Realizadas */}
              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
                  3. Histórico de Avaliações Submetidas
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[460px] text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2 pr-3">Simulado</th>
                        <th className="py-2 pr-3">Data e Horário</th>
                        <th className="py-2 pr-3">Pontuação</th>
                        <th className="py-2">Aproveitamento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {attempts.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-3 text-slate-500">
                            Nenhuma avaliação registrada para este e-mail.
                          </td>
                        </tr>
                      ) : (
                        attempts.map(att => (
                          <tr key={att.id}>
                            <td className="py-2 pr-3 font-semibold">{att.examTitle}</td>
                            <td className="py-2 pr-3 whitespace-nowrap">{formatLocalDateTime(att.date)}</td>
                            <td className="py-2 pr-3">{att.score} / {att.totalQuestions}</td>
                            <td className="py-2 font-bold">{att.percentage}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Campo para Assinaturas Oficiais (sem indicação de nomes abaixo das linhas) */}
              <div className="pt-12 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-8 text-center text-xs text-slate-600">
                <div>
                  <div className="border-b border-slate-400 w-4/5 mx-auto mb-2" />
                  <p className="font-bold text-slate-800">Assinatura do Aluno</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 w-4/5 mx-auto mb-2" />
                  <p className="font-bold text-slate-800">Assinatura do Coordenador Pedagógico</p>
                </div>
                <div>
                  <div className="border-b border-slate-400 w-4/5 mx-auto mb-2" />
                  <p className="font-bold text-slate-800">Assinatura do Secretário</p>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
