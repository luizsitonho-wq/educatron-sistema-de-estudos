import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Info,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap
} from 'lucide-react';
import {
  BetronSummaryTransfer,
  Exam,
  ExamAttempt,
  ExamCategory,
  SavedSummaryRecord
} from '../types';
import {
  generateCustomModule1Exam,
  simulateProcessDocument
} from '../services/ocrPdfSimulation';
import { databaseService } from '../services/databaseService';
import { buildSummaryMaterialForTrail } from '../services/betronSummaryUtils';

interface UploadViewProps {
  userEmail: string;
  exams?: Exam[];
  onExamReady: (exam: Exam) => void;
  onSelectExam?: (exam: Exam) => void;
  onDeleteExam?: (examId: string) => void;
  onOpenModule1?: () => void;
  initialRawText?: string | null;
  initialTransfer?: {
    rawText?: string;
    structuredExam?: any;
    summaryData?: BetronSummaryTransfer;
    transferId: number;
  } | null;
  activeExam?: Exam | null;
  lastAttempt?: ExamAttempt | null;
  onResumeActiveExam?: () => void;
  onViewLastResult?: () => void;
}

export const UploadView: React.FC<UploadViewProps> = ({
  userEmail,
  exams = [],
  onExamReady,
  onSelectExam,
  onDeleteExam,
  onOpenModule1,
  initialRawText,
  initialTransfer,
  activeExam,
  lastAttempt,
  onResumeActiveExam,
  onViewLastResult
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [savedSummaries, setSavedSummaries] = useState<SavedSummaryRecord[]>(() =>
    databaseService.getSavedSummariesSync(userEmail)
  );
  const [selectedSummaries, setSelectedSummaries] = useState<SavedSummaryRecord[]>([]);

  const [liveConfig, setLiveConfig] = useState(() => databaseService.getSystemConfigSync());
  const defaultQuestionCount =
    liveConfig.parametros_pedagogicos?.questoes_padrao_simulado || 10;

  const [customCommand, setCustomCommand] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(defaultQuestionCount);
  const [category, setCategory] = useState<ExamCategory>(() =>
    initialTransfer?.summaryData?.trailActivityItems?.length ? 'Simulado de Trilha' : 'ENEM'
  );

  const [includeDiscursive, setIncludeDiscursive] = useState<boolean>(true);
  const [selectedBoard, setSelectedBoard] = useState<string>("");
  const [boardMode, setBoardMode] = useState<"none" | "question" | "full_exam">("question");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [currentStepText, setCurrentStepText] = useState('');
  const [autoStartExam, setAutoStartExam] = useState(true);
  const [processedExam, setProcessedExam] = useState<Exam | null>(null);
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);

  const lastTransferIdRef = useRef<number | null>(null);

  useEffect(() => {
    const handleCfgUpdated = () => {
      const nextCfg = databaseService.getSystemConfigSync();
      setLiveConfig(nextCfg);
      const nextDefault = nextCfg.parametros_pedagogicos?.questoes_padrao_simulado;
      if (nextDefault) {
        setQuestionCount(nextDefault);
      }
    };
    window.addEventListener('educatron-system-config-updated', handleCfgUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleCfgUpdated);
  }, []);

  // Sincroniza resumos salvos do Módulo 1 (único ponto de envio de arquivos/fotos)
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

  // Processa transferências automáticas vindas do Módulo 1 ou Trilha do Módulo 3
  const processDirectTransfer = async (
    titleLabel: string,
    textInput?: string,
    structuredPayload?: any,
    summaryPayload?: BetronSummaryTransfer
  ) => {
    const effectiveCategory: ExamCategory = summaryPayload?.trailActivityItems?.length
      ? 'Simulado de Trilha'
      : category;
    setUploadError(null);
    setIsProcessing(true);
    setProgressPct(5);
    setCurrentStepText(
      summaryPayload?.trailActivityItems?.length
        ? `Gerando Simulado de Trilha com ${summaryPayload.targetQuestionCount || 10} questões (9 objetivas e 1 discursiva) sobre "${summaryPayload.topic}"...`
        : summaryPayload
        ? `Gerando simulado estruturado a partir do resumo "${summaryPayload.topic}"...`
        : 'Estruturando questões com o Betron...'
    );
    setProcessedExam(null);

    try {
      const result = await simulateProcessDocument({
        file: { name: titleLabel, type: 'pdf' },
        category: effectiveCategory,
        isPlatformTemplate: false,
        rawText: textInput,
        structuredExam: structuredPayload,
        summaryData: summaryPayload,
          includeDiscursive,
          examBoard: boardMode === "none" ? undefined : (selectedBoard || undefined),
          examBoardMode: boardMode,
        onProgress: (pct, msg) => {
          setProgressPct(pct);
          setCurrentStepText(msg);
        }
      });

      setProcessedExam(result);
      setIsProcessing(false);

      if (autoStartExam) {
        setTimeout(() => {
          onExamReady(result);
        }, 450);
      }
    } catch (err: any) {
      setUploadError(
        err?.message ||
          'Não foi possível gerar a prova a partir do resumo selecionado. Tente novamente.'
      );
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (initialTransfer && initialTransfer.transferId !== lastTransferIdRef.current) {
      lastTransferIdRef.current = initialTransfer.transferId;
      const summaryData = initialTransfer.summaryData;
      if (summaryData?.trailActivityItems?.length) {
        setCategory('Simulado de Trilha');
      }
      if (summaryData) {
        setSelectedSummaries([{
          id: `transfer_${initialTransfer.transferId}`,
          summaryTitle: summaryData.title,
          subject: summaryData.subject,
          topic: summaryData.topic,
          overview: summaryData.overview,
          keyTopics: summaryData.keyTopics,
          keyPoints: summaryData.keyPoints,
          examTip: summaryData.examTip,
          fullSummaryText: summaryData.fullSummaryText,
          createdAt: new Date().toISOString()
        }]);
      }
      const transferTitle =
        summaryData?.title ||
        initialTransfer.structuredExam?.title ||
        'Simulado Betron';
      const rawInput = initialTransfer.rawText || summaryData?.fullSummaryText || '';
      void processDirectTransfer(
        transferTitle,
        rawInput,
        initialTransfer.structuredExam,
        summaryData
      );
      return;
    }

    if (!initialTransfer && initialRawText && initialRawText.trim().length > 10) {
      void processDirectTransfer('Simulado Betron', initialRawText);
    }
  }, [initialRawText, initialTransfer]);

  const canGenerateCustomExam = !isProcessing && selectedSummaries.length > 0;

  const handleToggleSummaryForExam = (summary: SavedSummaryRecord) => {
    setSelectedSummaries((prev) =>
      prev.some((s) => s.id === summary.id)
        ? prev.filter((s) => s.id !== summary.id)
        : [...prev, summary]
    );
  };

  const handleGenerateCustomExam = async () => {
    if (selectedSummaries.length === 0 || isProcessing) return;

    const isMulti = selectedSummaries.length > 1;
    const examLabel = isMulti
      ? `${selectedSummaries.length} resumos integrados`
      : `"${selectedSummaries[0].summaryTitle}"`;

    setUploadError(null);
    setIsProcessing(true);
    setProgressPct(5);
    setCurrentStepText(`Gerando prova (${questionCount} questões · ${category}) a partir de ${examLabel}...`);
    setProcessedExam(null);

    try {
      const combinedPastedText = selectedSummaries
        .map((sum, idx) => {
          const cleanSummaryMaterial = buildSummaryMaterialForTrail(sum);
          return [
            isMulti
              ? `=== TÓPICO ${idx + 1}: ${sum.subject} | ${sum.topic || sum.summaryTitle} ===`
              : `Disciplina: ${sum.subject} | Tema: ${sum.topic}`,
            cleanSummaryMaterial
          ]
            .filter(Boolean)
            .join('\n\n');
        })
        .join('\n\n');

      const result = await generateCustomModule1Exam({
        materials: [],
        pastedText: combinedPastedText,
        customCommand,
        category,
        questionTypeMode: 'multiple_choice',
        alternativesCount: 5,
        questionCount,
        onProgress: (pct, msg) => {
          setProgressPct(pct);
          setCurrentStepText(msg);
        }
      });

      setProcessedExam(result);
      setIsProcessing(false);

      if (autoStartExam) {
        setTimeout(() => {
          onExamReady(result);
        }, 450);
      }
    } catch (err: any) {
      setUploadError(
        err?.message ||
          'Não foi possível gerar a prova com o(s) resumo(s) selecionado(s). Tente novamente ou adicione um complemento.'
      );
      setIsProcessing(false);
    }
  };

  const allowedLetters = ['A', 'B', 'C', 'D', 'E'] as const;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Cabeçalho do Módulo 4 (Índigo) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-purple-600 text-white text-xs font-bold mb-1.5 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-purple-100" />
            <span>MÓDULO 04 · GERAÇÃO DE PROVAS &amp; CORREÇÃO INTEGRADA</span>
          </div>

          {/* Banca Específica & Questões Discursivas */}
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                Banca / Vestibular Específico (opcional)
              </label>
              <select
                value={selectedBoard}
                onChange={(e) => { setSelectedBoard(e.target.value); if (e.target.value && boardMode === "none") setBoardMode("question"); }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Automática (Padrão)</option>
                <option value="ENEM">ENEM</option>
                <option value="FUVEST">FUVEST</option>
                <option value="UNICAMP">UNICAMP</option>
                <option value="UNESP">UNESP</option>
                <option value="UESPI">UESPI</option>
                <option value="UFPI">UFPI</option>
                <option value="IFPI">IFPI</option>
                <option value="VUNESP">VUNESP</option>
                <option value="CEBRASPE">CEBRASPE (CESPE)</option>
                <option value="FCC">FCC</option>
                <option value="FGV">FGV</option>
              </select>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setBoardMode("none");
                    setSelectedBoard("");
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    boardMode === "none"
                      ? "bg-slate-700 text-white border-slate-700"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600"
                  }`}
                >
                  Sem banca (inéditas)
                </button>
              </div>
              {selectedBoard && boardMode !== "none" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setBoardMode("question")}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      boardMode === "question"
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    1 questão da {selectedBoard}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardMode("full_exam")}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      boardMode === "full_exam"
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    Simulado inteiro {selectedBoard}
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Questões Discursivas
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {includeDiscursive
                    ? "Ativadas: a prova pode incluir questões abertas."
                    : "Desativadas: apenas questões objetivas (múltipla escolha)."}
                </p>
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
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Provas &amp; Simulados a partir de Resumos
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Selecione um resumo salvo do Módulo 1, informe um complemento opcional, defina a categoria e a quantidade de questões para gerar e resolver sua prova.
          </p>
        </div>
      </div>

      {/* Orientação sobre o envio exclusivo de arquivos no Módulo 1 */}
      <div className="p-4 rounded-2xl bg-purple-50/90 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-950 dark:text-purple-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Fluxo Oficial do Betron:</strong> O envio de PDFs e fotos de material é feito exclusivamente no <strong>Módulo 1 — Resumos (Vermelho)</strong>. Aqui no Módulo 4 você importa um resumo salvo para gerar provas com alta precisão!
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

      {/* Acesso integrado a Simulado Ativo e Última Correção dentro do Módulo 4 */}
      {(activeExam || lastAttempt) && (
        <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-purple-950 dark:text-purple-200 space-y-0.5">
            <div className="font-extrabold text-purple-700 dark:text-purple-300">
              Resolução e Correção Integradas ao Módulo 4
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              {activeExam
                ? `Simulado ativo: ${activeExam.title} (${activeExam.totalQuestions} questões)`
                : 'Confira o gabarito comentado e o resultado da sua última prova'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeExam && onResumeActiveExam && (
              <button
                type="button"
                onClick={onResumeActiveExam}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Resolver Simulado Atual</span>
              </button>
            )}
            {lastAttempt && onViewLastResult && (
              <button
                type="button"
                onClick={onViewLastResult}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/60 font-bold text-xs transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ver Última Correção ({lastAttempt.percentage}%)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Banner de erro inline */}
      {uploadError && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium">
            <Info className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-600 dark:text-rose-300 hover:text-rose-800 font-bold text-xs shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* GRADE PRINCIPAL DESKTOP: ESTÚDIO + PROVAS SALVAS LADO A LADO */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* ESTÚDIO DE GERAÇÃO DE PROVAS: RESUMO DO MÓDULO 1 + COMPLEMENTO + CATEGORIA + QUANTIDADE */}
      <div className={`${exams.length > 0 && !processedExam && !isProcessing ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-7 space-y-6`}>
        {/* 1. SELEÇÃO DE RESUMO DO MÓDULO 1 */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" />
              <span>
                Resumos Salvos no Módulo 1 ({savedSummaries.length})
                {selectedSummaries.length > 0 &&
                  ` · ${selectedSummaries.length} selecionado(s)`}
              </span>
            </label>
            {savedSummaries.length > 0 && (
              <div className="flex items-center gap-3">
                {selectedSummaries.length < savedSummaries.length && (
                  <button
                    type="button"
                    onClick={() => setSelectedSummaries([...savedSummaries])}
                    className="text-[11px] font-bold text-purple-700 dark:text-purple-400 hover:underline cursor-pointer"
                  >
                    Selecionar todos ({savedSummaries.length})
                  </button>
                )}
                {selectedSummaries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSummaries([])}
                    className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    Limpar seleção
                  </button>
                )}
              </div>
            )}
          </div>

          {selectedSummaries.length > 0 && (
            <div className="p-4 rounded-2xl border-2 border-purple-400/60 dark:border-purple-700 bg-purple-50/40 dark:bg-purple-950/20 flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-mono font-bold text-purple-700 dark:text-purple-300">
                  {selectedSummaries.length > 1
                    ? `SIMULADO INTEGRADO · ${selectedSummaries.length} RESUMOS UNIFICADOS`
                    : `RESUMO SELECIONADO · ${selectedSummaries[0].subject}`}
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                  {selectedSummaries.length > 1
                    ? selectedSummaries.map((s) => s.summaryTitle).join(' + ')
                    : selectedSummaries[0].summaryTitle}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {selectedSummaries.reduce((acc, s) => acc + (s.keyPoints || []).length, 0)}{" "}
                  pontos-chave prontos para virar questões
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSummaries([])}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                title="Limpar seleção"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {savedSummaries.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {savedSummaries.map((sum) => {
                const isChecked = selectedSummaries.some((s) => s.id === sum.id);
                return (
                  <button
                    key={sum.id}
                    type="button"
                    onClick={() => handleToggleSummaryForExam(sum)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isChecked
                        ? 'border-purple-600 dark:border-purple-400 bg-purple-50/70 dark:bg-purple-950/35 ring-2 ring-purple-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/40 hover:border-purple-500 dark:hover:border-purple-500'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-[10px] font-mono font-bold text-purple-600 dark:text-purple-400 truncate">
                          {sum.subject}
                        </div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2">
                          {sum.summaryTitle}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-black shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-purple-600 border-purple-600 text-white dark:bg-purple-400 dark:border-purple-400 dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                      {isChecked ? 'Incluído na Prova ✓' : 'Marcar para Prova +'}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-2xl border-2 border-dashed border-purple-200 dark:border-purple-900 bg-purple-50/30 dark:bg-purple-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">
                  Você ainda não possui resumos salvos no Módulo 1
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Envie seus arquivos PDF ou fotos do material no Módulo 1 para gerar um resumo e transformá-lo em prova aqui.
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

        {/* 2. COMPLEMENTO DA PROVA (OPCIONAL) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <MessageSquareText className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Complemento / Instruções da Prova (opcional)</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono tabular-nums">
              {customCommand.length} caracteres
            </span>
          </label>
          <input
            type="text"
            value={customCommand}
            onChange={(e) => setCustomCommand(e.target.value)}
            placeholder="Ex: Priorizar questões contextualizadas de nível difícil, focar em interpretação..."
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* 3. CATEGORIA DA PROVA & QUANTIDADE DE QUESTÕES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Categoria */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Categoria da Prova</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExamCategory)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="ENEM">ENEM</option>
              <option value="Vestibular">Vestibular (Fuvest / Unicamp)</option>
              <option value="Concurso">Concurso Público</option>
              <option value="Simulado de Trilha">Simulado de Trilha</option>
              <option value="Olimpíada">Olimpíada do Conhecimento</option>
              <option value="Outro">Outro</option>
            </select>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Adapta o estilo das questões e a contextualização à banca escolhida.
            </p>
          </div>

          {/* Quantidade de Questões */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Quantidade de Questões</span>
              </span>
              <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                {questionCount} questões
              </span>
            </label>

            <div className="grid grid-cols-5 gap-1.5">
              {Array.from(new Set([5, 10, 15, 20, 30, defaultQuestionCount]))
                .sort((a, b) => a - b)
                .map((count) => {
                const active = questionCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-purple-400'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Escolha a extensão do simulado ({defaultQuestionCount} questões é o padrão configurado).
            </p>
          </div>
        </div>

        {/* 4. BOTÕES DE AÇÃO E GERAÇÃO */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoStartExam}
                onChange={(e) => setAutoStartExam(e.target.checked)}
                className="rounded border-slate-300 text-purple-600 focus:ring-purple-500"
              />
              <span>Iniciar resolução automaticamente após geração</span>
            </label>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!canGenerateCustomExam}
              onClick={() => void handleGenerateCustomExam()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Gerar Prova ({questionCount} questões · {category})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* BARRA DE PROGRESSO DA GERAÇÃO */}
      {isProcessing && (
        <div className="xl:col-span-12 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 shadow-md space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-purple-700 dark:text-purple-400 flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-600"></span>
              </span>
              Montando Prova Personalizada com o Betron
            </span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200 tabular-nums">{progressPct}%</span>
          </div>

          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-purple-500 to-violet-600 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 flex items-center justify-between font-mono">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-500 shrink-0" />
              <span>{currentStepText}</span>
            </div>
            {progressPct === 100 && (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 font-sans">
                <CheckCircle2 className="w-3.5 h-3.5" /> Abrindo Prova...
              </span>
            )}
          </div>
        </div>
      )}

      {/* CARD DA PROVA GERADA */}
      {processedExam && !isProcessing && (
        <div className="xl:col-span-12 bg-white dark:bg-slate-900 rounded-3xl border border-purple-200 dark:border-purple-800 shadow-md p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base sm:text-lg">
                    {processedExam.title}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-bold">
                    Pronta para Resolução
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {processedExam.questions.length} questões:
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold border border-purple-100 dark:border-purple-800">
                    {processedExam.questions.filter((q) => q.type === 'multiple_choice').length} Objetiva(s)
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-bold border border-violet-100 dark:border-violet-800">
                    {processedExam.questions.filter((q) => q.type === 'discursive').length} Discursiva(s)
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onExamReady(processedExam)}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md shadow-purple-200 dark:shadow-none transition-all hover:scale-[1.02] shrink-0 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Realizar Prova Agora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Pré-visualização das Questões Geradas:</span>
              </span>
              <span className="text-slate-400 font-normal">Ordem numerada</span>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-2">
              {processedExam.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-purple-600 text-white font-bold text-xs flex items-center justify-center">
                        {q.number}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                          q.type === 'multiple_choice'
                            ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                            : 'bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800'
                        }`}
                      >
                        {q.type === 'multiple_choice' ? '✓ Múltipla Escolha' : '✎ Dissertativa / Discursiva'}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                        {q.subject} • {q.topic}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {q.difficulty}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...processedExam.questions];
                        if (q.type === 'multiple_choice') {
                          updated[idx] = { ...q, type: 'discursive', options: undefined };
                        } else {
                          updated[idx] = {
                            ...q,
                            type: 'multiple_choice',
                            options: allowedLetters.map((letter) => ({
                              id: letter,
                              text: `Opção ${letter}`
                            })),
                            correctAnswer: 'A',
                            answerVerified: true
                          };
                        }
                        setProcessedExam({ ...processedExam, questions: updated });
                      }}
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:underline cursor-pointer"
                    >
                      {q.type === 'multiple_choice'
                        ? 'Mudar para Discursiva'
                        : 'Mudar para Múltipla Escolha'}
                    </button>
                  </div>

                  {q.contextText && (
                    <div className="p-3 bg-white/80 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
                      <span className="font-bold not-italic text-slate-700 dark:text-slate-200 block text-[10px] uppercase tracking-wider mb-1">
                        Texto de Apoio:
                      </span>
                      {q.contextText}
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
                    {q.text}
                  </p>

                  {q.type === 'multiple_choice' && q.options && (
                    <div className="space-y-1.5 pt-1 pl-1">
                      {q.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const updated = [...processedExam.questions];
                            updated[idx] = {
                              ...q,
                              correctAnswer: opt.id,
                              answerVerified: true,
                              explanation: `Gabarito definido manualmente: Alternativa (${opt.id}).`
                            };
                            setProcessedExam({ ...processedExam, questions: updated });
                          }}
                          title="Clique para definir esta alternativa como gabarito"
                          className={`w-full text-left flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 p-2 rounded-xl border transition-colors cursor-pointer ${
                            opt.id === q.correctAnswer && q.answerVerified !== false
                              ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/30 dark:bg-emerald-950/30'
                              : 'border-slate-200/80 dark:border-slate-700 hover:border-purple-300'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md font-bold text-[11px] flex items-center justify-center shrink-0 ${
                              opt.id === q.correctAnswer && q.answerVerified !== false
                                ? 'bg-emerald-500 text-white'
                                : 'bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="pt-0.5 flex-1">{opt.text}</span>
                          {opt.id === q.correctAnswer && q.answerVerified !== false && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 shrink-0">
                              Gabarito
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === 'discursive' && (
                    <div className="p-3 bg-violet-50/70 dark:bg-violet-950/40 rounded-xl border border-violet-200 dark:border-violet-800 text-xs text-violet-900 dark:text-violet-200 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-[11px] text-violet-800 dark:text-violet-300">
                        <span>✎ Questão Discursiva: o aluno terá campo livre para resposta escrita</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onExamReady(processedExam)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <span>Avançar para Resolver a Prova</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROVAS & SIMULADOS SALVOS NA CONTA DO ALUNO */}
      {exams.length > 0 && (
        <section className={`${processedExam || isProcessing ? 'xl:col-span-12' : 'xl:col-span-5 xl:sticky xl:top-20'} bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Provas e Simulados Salvos ({exams.length})</span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Gerencie as provas geradas na sua conta: abra para resolver ou apague as que não precisar mais.
              </p>
            </div>
          </div>

          <div className={processedExam || isProcessing ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-3 xl:max-h-[680px] xl:overflow-y-auto xl:pr-1'}>
            {exams.map((exam) => {
              const isGlobalExam = (liveConfig.provas_globais || []).some((g) => g.id === exam.id);
              const isConfirming = !isGlobalExam && confirmDeleteExamId === exam.id;
              return (
                <div
                  key={exam.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-purple-600 dark:text-purple-400 truncate">{exam.category}</span>
                        {isGlobalExam && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-600/15 text-purple-700 dark:text-purple-300 text-[9px] font-extrabold uppercase shrink-0">
                            Oficial · ADM
                          </span>
                        )}
                      </div>
                      <span className="text-slate-400 font-mono tabular-nums shrink-0">
                        {exam.totalQuestions} questões · {exam.durationMinutes} min
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {exam.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {exam.institution}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-rose-200 dark:border-rose-900/60 text-[11px]">
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Apagar esta prova?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteExamId(null);
                            if (processedExam?.id === exam.id) {
                              setProcessedExam(null);
                            }
                            onDeleteExam?.(exam.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteExamId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      {!isGlobalExam && onDeleteExam ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteExamId(exam.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Apagar</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      {onSelectExam && (
                        <button
                          type="button"
                          onClick={() => onSelectExam(exam)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] shadow-2xs transition-colors cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Resolver</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
      </div>

      {/* Nota de Apoio */}
      <div className="p-3.5 rounded-xl border border-purple-200/70 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 text-slate-600 dark:text-slate-400 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[11px]">
          Para manter a máxima precisão, apenas o <strong>Módulo 1</strong> recebe arquivos PDF e fotos. O <strong>Módulo 4</strong> transforma seus resumos do Módulo 1 em simulados completos na categoria e quantidade de questões escolhidas.
        </p>
      </div>
    </div>
  );
};
