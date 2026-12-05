import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  BookOpen,
  FileText,
  Sun,
  Moon,
  BookMarked,
  Minus,
  Plus,
  Lightbulb
} from 'lucide-react';
import { BetronSummaryPoint, UserProfile } from '../types';
import { downloadNotesPdf } from '../services/betronPdfNotesGenerator';
import { CetiBrandMark, CetiColorBar } from './CetiBrandMark';
import { StudentAvatar } from './StudentAvatar';
import { getStoredLocalProfile, getStoredStudentAvatar, isCetiStudentProfile } from '../services/localStorageDb';
import { formatLocalDate, formatLocalTime } from '../utils/dateTime';

export interface ReadingSummaryData {
  summaryTitle: string;
  subject: string;
  topic: string;
  overview?: string;
  keyPoints: BetronSummaryPoint[];
  keyTopics?: string[];
  examTip?: string;
  fullSummaryText: string;
}

interface SummaryReadingModalProps {
  summary: ReadingSummaryData | null;
  studentProfile?: Partial<UserProfile>;
  onClose: () => void;
}

type ReadingTheme = 'light' | 'sepia' | 'dark';
type ReadingFontScale = 'sm' | 'md' | 'lg';

export function downloadSummaryAsTxt(summary: {
  summaryTitle: string;
  subject?: string;
  overview?: string;
  keyPoints?: BetronSummaryPoint[];
  examTip?: string;
  keyTopics?: string[];
  fullSummaryText: string;
  student?: Partial<UserProfile> | null;
}) {
  const safeSlug = (summary.summaryTitle || 'resumo-betron')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  const now = new Date();
  const profile = summary.student || getStoredLocalProfile();
  const isCetiStudent = isCetiStudentProfile(profile);
  const headerLines = [
    '========================================================================',
    isCetiStudent
      ? 'EDUCATRON · CETI GOVERNADOR ALBERTO TAVARES SILVA'
      : 'EDUCATRON · SISTEMA DE ESTUDOS',
    'Resumo Estruturado de Estudos',
    '========================================================================',
    `Título: ${summary.summaryTitle}`,
    ...(summary.subject ? [`Disciplina: ${summary.subject}`] : []),
    ...(profile?.name ? [`Estudante: ${profile.name}`] : []),
    ...(profile?.targetGoal ? [`Objetivo: ${profile.targetGoal}`] : []),
    `Emitido em: ${formatLocalDate(now)} às ${formatLocalTime(now)}`,
    '------------------------------------------------------------------------',
    ''
  ];

  const bodyLines: string[] = [];
  if (summary.overview) {
    bodyLines.push('VISÃO GERAL', summary.overview, '');
  }
  if (summary.keyPoints && summary.keyPoints.length > 0) {
    bodyLines.push('PONTOS ESSENCIAIS DO CONTEÚDO');
    summary.keyPoints.forEach((pt, idx) => {
      bodyLines.push(`${String(idx + 1).padStart(2, '0')}. ${pt.heading}`);
      if (pt.detail) bodyLines.push(`    ${pt.detail}`);
      bodyLines.push('');
    });
  } else {
    bodyLines.push(summary.fullSummaryText, '');
  }
  if (summary.examTip) {
    bodyLines.push('DICA DE ESTUDO E PROVA', summary.examTip, '');
  }
  if (summary.keyTopics && summary.keyTopics.length > 0) {
    bodyLines.push(`Palavras-chave: ${summary.keyTopics.join(' · ')}`, '');
  }

  const content = [...headerLines, ...bodyLines].join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug || 'resumo-educatron'}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SummaryReadingModal: React.FC<SummaryReadingModalProps> = ({
  summary,
  studentProfile,
  onClose
}) => {
  const [theme, setTheme] = useState<ReadingTheme>('light');
  const [fontScale, setFontScale] = useState<ReadingFontScale>('md');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!summary) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [summary, onClose]);

  if (!summary) return null;

  const storedProfile = getStoredLocalProfile();
  const resolvedStudent = studentProfile?.name ? studentProfile : storedProfile;
  const isCetiStudent = isCetiStudentProfile(resolvedStudent);
  const studentName = resolvedStudent?.name || (isCetiStudent ? 'Estudante CETI' : 'Estudante');
  const studentAvatar =
    resolvedStudent?.avatarUrl || getStoredStudentAvatar(resolvedStudent?.email);
  const studentSchool = isCetiStudent
    ? resolvedStudent?.schoolOrPrep || 'CETI Governador Alberto Tavares Silva'
    : 'Sistema de Estudos';
  const studentGoal = resolvedStudent?.targetGoal || 'ENEM & Vestibulares';

  const wordsCount = summary.fullSummaryText.trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordsCount / 180));

  const themeClasses: Record<
    ReadingTheme,
    {
      backdrop: string;
      surface: string;
      header: string;
      title: string;
      meta: string;
      body: string;
      heading: string;
      divider: string;
      card: string;
      callout: string;
      calloutTitle: string;
      secondaryBtn: string;
    }
  > = {
    light: {
      backdrop: 'bg-slate-900/60',
      surface: 'bg-slate-50 text-slate-900',
      header: 'bg-white/95 border-slate-200',
      title: 'text-slate-900',
      meta: 'text-slate-500',
      body: 'text-slate-700',
      heading: 'text-slate-900',
      divider: 'border-slate-200',
      card: 'bg-white border-slate-200/90 shadow-xs',
      callout: 'bg-amber-50/70 border-amber-200 text-slate-800',
      calloutTitle: 'text-amber-800',
      secondaryBtn: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
    },
    sepia: {
      backdrop: 'bg-stone-950/65',
      surface: 'bg-[#f4ebd8] text-[#2b2118]',
      header: 'bg-[#f7f1e3]/95 border-[#e2d6bd]',
      title: 'text-[#1f1710]',
      meta: 'text-[#74614d]',
      body: 'text-[#3a2d20]',
      heading: 'text-[#1f1710]',
      divider: 'border-[#e2d6bd]',
      card: 'bg-[#fbf6ea] border-[#e2d6bd] shadow-xs',
      callout: 'bg-[#efe6d2] border-[#dac9a6] text-[#2b2118]',
      calloutTitle: 'text-[#047857]',
      secondaryBtn: 'bg-[#ebe0c9] hover:bg-[#e1d2b4] text-[#2b2118] border-[#d6c5a3]'
    },
    dark: {
      backdrop: 'bg-black/80',
      surface: 'bg-slate-950 text-slate-100',
      header: 'bg-slate-950/95 border-slate-800',
      title: 'text-white',
      meta: 'text-slate-400',
      body: 'text-slate-300',
      heading: 'text-slate-100',
      divider: 'border-slate-800',
      card: 'bg-slate-900/90 border-slate-800',
      callout: 'bg-slate-900 border-slate-800 text-slate-200',
      calloutTitle: 'text-emerald-400',
      secondaryBtn: 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
    }
  };

  const currentTheme = themeClasses[theme];

  const bodySizeClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-[1.75]'
      : fontScale === 'lg'
      ? 'text-[19px] leading-[1.85]'
      : 'text-[17px] leading-[1.8]';

  const handleCopy = () => {
    navigator.clipboard.writeText(summary.fullSummaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleDownloadPdf = () => {
    void downloadNotesPdf({
      topic: summary.summaryTitle,
      notesText: summary.fullSummaryText,
      source: 'Resumo Betron',
      subject: summary.subject,
      overview: summary.overview,
      keyPoints: summary.keyPoints,
      examTip: summary.examTip,
      keyTopics: summary.keyTopics,
      student: resolvedStudent
        ? {
            name: studentName,
            email: resolvedStudent.email,
            avatarUrl: studentAvatar,
            schoolOrPrep: studentSchool,
            targetGoal: studentGoal,
            technicalCourse: resolvedStudent.technicalCourse,
            accountType: resolvedStudent.accountType
          }
        : undefined
    });
  };

  const handleDownloadTxt = () => {
    downloadSummaryAsTxt({
      ...summary,
      student: resolvedStudent || undefined
    });
  };

  return (
    <div
      className={`fixed inset-0 z-[10050] flex flex-col ${currentTheme.surface} transition-colors duration-200 overflow-hidden`}
      role="dialog"
      aria-modal="true"
      aria-label={`Modo Leitura: ${summary.summaryTitle}`}
    >
      {/* Barra Superior de Leitura */}
      <header
        className={`sticky top-0 z-20 border-b backdrop-blur-md px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 ${currentTheme.header}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${currentTheme.secondaryBtn}`}
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Fechar Leitura</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs font-medium min-w-0">
            <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className={`truncate ${currentTheme.meta}`}>
              Modo Leitura · {summary.subject}
            </span>
          </div>
        </div>

        {/* Controles de Tipografia, Tema e Download */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center p-1 rounded-xl border ${currentTheme.divider}`}
            role="group"
            aria-label="Tema do Modo Leitura"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              title="Papel Claro"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-emerald-600 text-white'
                  : `${currentTheme.meta} hover:opacity-80`
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Claro</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('sepia')}
              title="Papel Sépia"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                theme === 'sepia'
                  ? 'bg-amber-700 text-white'
                  : `${currentTheme.meta} hover:opacity-80`
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sépia</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              title="Modo Noturno"
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-emerald-600 text-white'
                  : `${currentTheme.meta} hover:opacity-80`
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Noturno</span>
            </button>
          </div>

          <div
            className={`inline-flex items-center p-1 rounded-xl border ${currentTheme.divider}`}
            role="group"
            aria-label="Tamanho da fonte"
          >
            <button
              type="button"
              onClick={() => setFontScale((prev) => (prev === 'lg' ? 'md' : 'sm'))}
              disabled={fontScale === 'sm'}
              title="Diminuir letra"
              aria-label="Diminuir tamanho da fonte"
              className={`min-h-[34px] px-2 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${currentTheme.meta}`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className={`px-1.5 text-xs font-semibold tabular-nums ${currentTheme.meta}`}>
              {fontScale === 'sm' ? 'P' : fontScale === 'md' ? 'M' : 'G'}
            </span>
            <button
              type="button"
              onClick={() => setFontScale((prev) => (prev === 'sm' ? 'md' : 'lg'))}
              disabled={fontScale === 'lg'}
              title="Aumentar letra"
              aria-label="Aumentar tamanho da fonte"
              className={`min-h-[34px] px-2 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${currentTheme.meta}`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${currentTheme.secondaryBtn}`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Copiar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${currentTheme.secondaryBtn}`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Baixar TXT</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar PDF</span>
          </button>
        </div>
      </header>

      {/* Área de Leitura Editorial em Folha Organizada */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-10">
        <article className={`max-w-3xl mx-auto rounded-3xl border p-6 sm:p-10 space-y-8 ${currentTheme.card}`}>
          {/* Cabeçalho Institucional EducaTron + Foto do Estudante */}
          <div className={`pb-6 border-b space-y-5 ${currentTheme.divider}`}>
            <CetiColorBar height="h-1" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CetiBrandMark size="md" />
                <div>
                  <div className="font-black text-lg tracking-tight text-[#800020] dark:text-[#ff1f3d] dark:drop-shadow-[0_0_12px_rgba(255,31,61,0.7)] educatron-brand-title leading-none transition-all">
                    EducaTron
                  </div>
                  <div className={`text-[11px] font-semibold mt-1 ${currentTheme.meta}`}>
                    {isCetiStudent
                      ? `${studentSchool} · Resumo Estruturado de Estudos`
                      : 'Resumo Estruturado de Estudos'}
                  </div>
                </div>
              </div>

              {/* Cartão com a Foto e Identificação do Estudante */}
              <div className={`flex items-center gap-3 px-3.5 py-2 rounded-2xl border ${currentTheme.divider}`}>
                <StudentAvatar
                  name={studentName}
                  avatarUrl={studentAvatar}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${currentTheme.heading}`}>
                    {studentName}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate max-w-[180px]">
                    Objetivo: {studentGoal}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className={`flex flex-wrap items-center gap-2 text-xs font-medium ${currentTheme.meta}`}>
                <span className="uppercase tracking-wider font-bold text-emerald-700 dark:text-emerald-400">
                  {summary.subject}
                </span>
                <span aria-hidden="true">·</span>
                <span>{summary.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{readingMinutes} min de leitura</span>
                <span aria-hidden="true">·</span>
                <span>{summary.keyPoints.length} tópicos</span>
              </div>

              <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight ${currentTheme.title}`}>
                {summary.summaryTitle}
              </h1>
            </div>
          </div>

          {/* Visão Geral */}
          {summary.overview && (
            <section className={`p-5 rounded-2xl border-l-4 border-l-blue-600 border space-y-2 ${currentTheme.callout}`}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Visão Geral do Conteúdo
              </h2>
              <p className={`${bodySizeClass} ${currentTheme.body}`}>
                {summary.overview}
              </p>
            </section>
          )}

          {/* Pontos-Chave Estruturados em Cartões Numerados */}
          {summary.keyPoints.length > 0 && (
            <section className="space-y-4">
              <h2 className={`text-xs font-bold uppercase tracking-wider ${currentTheme.meta}`}>
                Pontos Essenciais do Conteúdo
              </h2>

              <ol className="space-y-3.5">
                {summary.keyPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className={`p-4 sm:p-5 rounded-2xl border space-y-1.5 ${currentTheme.divider}`}
                  >
                    <h3 className={`text-base sm:text-lg font-bold leading-snug flex items-start gap-2.5 ${currentTheme.heading}`}>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-extrabold shrink-0 mt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{pt.heading}</span>
                    </h3>
                    <p className={`${bodySizeClass} pl-9 ${currentTheme.body}`}>
                      {pt.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Dica de Prova */}
          {summary.examTip && (
            <section className={`p-5 sm:p-6 rounded-2xl border-l-4 border-l-amber-500 border space-y-2 ${currentTheme.callout}`}>
              <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${currentTheme.calloutTitle}`}>
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>Dica de Estudo e Prova</span>
              </div>
              <p className={`${bodySizeClass}`}>{summary.examTip}</p>
            </section>
          )}

          {/* Rodapé com Palavras-chave e Botões */}
          <footer className={`pt-6 border-t space-y-5 ${currentTheme.divider}`}>
            {summary.keyTopics && summary.keyTopics.length > 0 && (
              <p className={`text-xs ${currentTheme.meta}`}>
                <strong className={currentTheme.heading}>Palavras-chave:</strong>{' '}
                {summary.keyTopics.join(' · ')}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Resumo em PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${currentTheme.secondaryBtn}`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Baixar TXT</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${currentTheme.secondaryBtn}`}
              >
                Voltar ao Aplicativo
              </button>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
};
