import React, { useState, useRef, useEffect } from 'react';
import {
  PenTool,
  Sparkles,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  RotateCcw,
  Printer,
  ChevronDown,
  ChevronUp,
  Info,
  Check,
  X,
  Award,
  Zap,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  FileCheck
} from 'lucide-react';
import {
  EssayCorrectionResult,
  EssayExamModel,
  EssayThemePrompt
} from '../types';
import { officialEssayThemes } from '../data/essayThemes';
import { extractTextFromPdf, extractTextFromImage } from '../services/documentExtractor';
import { databaseService, DEFAULT_ESSAY_BANCAS } from '../services/databaseService';
import {
  getLocalEssayState,
  saveLocalEssayState,
  hydrateEssayStateFromIdb
} from '../services/localStorageDb';
import { formatEssayCorrectedAt, formatLocalDateTime } from '../utils/dateTime';

interface EssayCorrectionViewProps {
  userEmail: string;
  onBackToHome?: () => void;
  onAskBetronForTips?: (themeTitle: string) => void;
  onEssayCompleted?: (result: EssayCorrectionResult, updatedHistory: EssayCorrectionResult[], studySeconds: number) => void;
}

export const EssayCorrectionView: React.FC<EssayCorrectionViewProps> = ({
  userEmail,
  onBackToHome,
  onAskBetronForTips,
  onEssayCompleted
}) => {
  const initialStoredEssay = React.useMemo(() => getLocalEssayState(userEmail), [userEmail]);
  const sessionStartRef = React.useRef<number>(Date.now());

  const [bancasInstituicoes, setBancasInstituicoes] = useState<string[]>(() => {
    const cfg = databaseService.getSystemConfigSync();
    return Array.isArray(cfg.bancas_instituicoes) && cfg.bancas_instituicoes.length > 0
      ? cfg.bancas_instituicoes
      : DEFAULT_ESSAY_BANCAS;
  });

  const [essayThemes, setEssayThemes] = useState<EssayThemePrompt[]>(() => {
    const cfg = databaseService.getSystemConfigSync();
    return Array.isArray(cfg.bancas_redacao) && cfg.bancas_redacao.length > 0
      ? cfg.bancas_redacao
      : officialEssayThemes;
  });

  useEffect(() => {
    const handleConfigUpdated = () => {
      const cfg = databaseService.getSystemConfigSync();
      if (Array.isArray(cfg.bancas_redacao) && cfg.bancas_redacao.length > 0) {
        setEssayThemes(cfg.bancas_redacao);
      }
      if (Array.isArray(cfg.bancas_instituicoes) && cfg.bancas_instituicoes.length > 0) {
        setBancasInstituicoes(cfg.bancas_instituicoes);
      }
    };
    window.addEventListener('educatron-system-config-updated', handleConfigUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleConfigUpdated);
  }, []);

  // Modelo de banca selecionado
  const [examModel, setExamModel] = useState<EssayExamModel>(() => {
    if (initialStoredEssay?.examModel) return initialStoredEssay.examModel;
    const cfg = databaseService.getSystemConfigSync();
    return cfg.parametros_pedagogicos?.banca_padrao_redacao || 'ENEM';
  });

  // Tema selecionado
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    () => initialStoredEssay?.selectedThemeId || 'theme_enem_2024'
  );
  const [isCustomTheme, setIsCustomTheme] = useState<boolean>(
    () => initialStoredEssay?.isCustomTheme || false
  );
  const [customThemeTitle, setCustomThemeTitle] = useState<string>(
    () => initialStoredEssay?.customThemeTitle || ''
  );

  // Texto da Redação (inicia zerado para novos e-mails ou restaura rascunho exclusivo do usuário)
  const [essayText, setEssayText] = useState<string>(() => initialStoredEssay?.draftText ?? '');

  // Exibição dos Textos Motivadores
  const [showMotivatingTexts, setShowMotivatingTexts] = useState<boolean>(false);

  // Upload de arquivo de redação (PDF / Imagem)
  const [isExtractingFile, setIsExtractingFile] = useState<boolean>(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados da Correção via IA e histórico isolado por e-mail
  const [isGrading, setIsGrading] = useState<boolean>(false);
  const [gradingProgressMsg, setGradingProgressMsg] = useState<string>('');
  const [correctionResult, setCorrectionResult] = useState<EssayCorrectionResult | null>(
    () => initialStoredEssay?.lastCorrectionResult || null
  );
  const [essayHistory, setEssayHistory] = useState<EssayCorrectionResult[]>(
    () => initialStoredEssay?.history || []
  );

  // Hidrata do IndexedDB se necessário ao abrir a aba para este e-mail
  useEffect(() => {
    let cancelled = false;
    hydrateEssayStateFromIdb(userEmail).then((idbState) => {
      if (cancelled || !idbState) return;
      setEssayText((prev) => (prev ? prev : idbState.draftText || ''));
      setExamModel(idbState.examModel || 'ENEM');
      setSelectedThemeId(idbState.selectedThemeId || 'theme_enem_2024');
      setIsCustomTheme(Boolean(idbState.isCustomTheme));
      setCustomThemeTitle(idbState.customThemeTitle || '');
      setCorrectionResult((prev) => prev || idbState.lastCorrectionResult || null);
      setEssayHistory((prev) => (prev.length > 0 ? prev : idbState.history || []));
    });
    return () => {
      cancelled = true;
    };
  }, [userEmail]);

  // Persiste continuamente estado da redação isolado por e-mail
  useEffect(() => {
    saveLocalEssayState(userEmail, {
      draftText: essayText,
      examModel,
      selectedThemeId,
      isCustomTheme,
      customThemeTitle,
      lastCorrectionResult: correctionResult,
      history: essayHistory
    });
  }, [
    userEmail,
    essayText,
    examModel,
    selectedThemeId,
    isCustomTheme,
    customThemeTitle,
    correctionResult,
    essayHistory
  ]);

  // Estatísticas em tempo real
  const currentLines = essayText.split('\n').filter(l => l.trim().length > 0).length;
  const currentWords = essayText.trim().length > 0 ? essayText.trim().split(/\s+/).length : 0;
  const currentChars = essayText.length;
  const currentParagraphs = essayText.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;

  const currentTheme = essayThemes.find(t => t.id === selectedThemeId) || essayThemes[0] || officialEssayThemes[0];
  const activeThemeTitle = isCustomTheme ? (customThemeTitle || 'Tema Personalizado') : currentTheme.title;

  // Envio da Redação para Correção com Gemini IA
  const handleGradeEssay = async () => {
    if (!essayText.trim() || essayText.trim().length < 50) {
      setExtractError('Por favor, escreva ou envie uma redação com ao menos 50 caracteres para ser corrigida.');
      return;
    }
    setExtractError(null);

    setIsGrading(true);
    setGradingProgressMsg('✨ Betron: lendo a estrutura dissertativo-argumentativa e tema...');
    setCorrectionResult(null);

    const stepTimer1 = setTimeout(() => {
      setGradingProgressMsg('✨ Avaliando as 5 competências oficiais da banca do ENEM / Vestibular...');
    }, 1800);

    const stepTimer2 = setTimeout(() => {
      setGradingProgressMsg('✨ Identificando desvios gramaticais, repertório sociocultural e proposta de intervenção...');
    }, 4000);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 58000);

      const response = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'essay-correction',
          theme: activeThemeTitle,
          essayText,
          examModel
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const rawData: EssayCorrectionResult = await response.json();
        const resolvedMoment = rawData.correctedAtIso ? new Date(rawData.correctedAtIso) : new Date();
        const validMoment = Number.isNaN(resolvedMoment.getTime()) ? new Date() : resolvedMoment;
        const data: EssayCorrectionResult = {
          ...rawData,
          correctedAtIso: validMoment.toISOString(),
          correctedAt: formatLocalDateTime(validMoment)
        };
        const nextHistory = [data, ...essayHistory.filter((item) => item.id !== data.id)].slice(0, 20);
        setCorrectionResult(data);
        setEssayHistory(nextHistory);
        const elapsedSeconds = Math.max(
          60,
          Math.min(7200, Math.round((Date.now() - sessionStartRef.current) / 1000))
        );
        sessionStartRef.current = Date.now();
        onEssayCompleted?.(data, nextHistory, elapsedSeconds);
      } else {
        throw new Error('Falha na resposta da rota de correção');
      }
    } catch (err: any) {
      console.warn('Correção remota indisponível:', err.message || err);
      setExtractError('Não foi possível conectar ao serviço de correção agora. Seu rascunho continua salvo localmente neste e-mail.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsGrading(false);
      window.scrollTo({ top: 380, behavior: 'smooth' });
    }
  };

  // Upload de arquivo escaneado ou PDF de redação
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtractingFile(true);
    setExtractError(null);

    try {
      let extracted = '';
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        extracted = await extractTextFromPdf(file);
      } else if (file.type.startsWith('image/')) {
        extracted = await extractTextFromImage(file);
      } else {
        extracted = await file.text();
      }

      if (extracted.trim().length > 30) {
        setEssayText(extracted.trim());
      } else {
        setExtractError('Não conseguimos ler texto suficiente no arquivo. Tente colar diretamente.');
      }
    } catch {
      setExtractError('Falha ao processar o arquivo. Tente colar o texto da redação.');
    } finally {
      setIsExtractingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* CABEÇALHO DO MÓDULO */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 sm:p-8 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Módulo 06 · Redação Betron Oficial
              </span>
              <span className="text-slate-300 hidden sm:inline">·</span>
              <span className="text-xs text-slate-500">Correção Pedagógica pelo Betron</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow-xs shrink-0">
                <PenTool className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span>Correção Pedagógica de Redações</span>
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm max-w-3xl leading-relaxed">
              Avaliação detalhada com as <strong>5 competências oficiais do ENEM</strong> (0 a 1000 pontos) e vestibulares de elite (FUVEST, UNICAMP, VUNESP). Receba notas individuais, diagnóstico parágrafo por parágrafo, auditoria da proposta de intervenção e correção linha por linha de desvios gramaticais.
            </p>
          </div>

          {/* SELETOR DE MODELO DE BANCA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 w-full xl:w-auto shrink-0 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-600 px-1 sm:px-2 whitespace-nowrap">Banca / Universidade:</span>
            <div className="flex flex-wrap items-center gap-1">
              {bancasInstituicoes.map((m) => (
                <button
                  key={m}
                  onClick={() => setExamModel(m)}
                  className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer text-center whitespace-nowrap ${
                    examModel.toUpperCase() === m.toUpperCase()
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ÁREA DE SELEÇÃO DE TEMA E TEXTOS MOTIVADORES */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            <h2 className="font-bold text-slate-900 text-base">Proposta de Redação</h2>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 text-xs w-full sm:w-auto">
            <button
              onClick={() => setIsCustomTheme(false)}
              className={`px-3 py-2 sm:py-1.5 rounded-lg font-medium transition-colors cursor-pointer text-center ${
                !isCustomTheme ? 'bg-slate-800 text-white font-semibold shadow-2xs' : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
              }`}
            >
              Temas Oficiais
            </button>
            <button
              onClick={() => setIsCustomTheme(true)}
              className={`px-3 py-2 sm:py-1.5 rounded-lg font-medium transition-colors cursor-pointer text-center ${
                isCustomTheme ? 'bg-slate-800 text-white font-semibold shadow-2xs' : 'text-slate-600 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
              }`}
            >
              Tema Próprio
            </button>
          </div>
        </div>

        {!isCustomTheme ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {essayThemes.map((thm) => (
                <div
                  key={thm.id}
                  onClick={() => {
                    setSelectedThemeId(thm.id);
                    if (thm.exam) {
                      setExamModel(thm.exam);
                    }
                  }}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                    selectedThemeId === thm.id
                      ? 'bg-slate-100 dark:bg-slate-800/80 border-slate-700 dark:border-slate-500 shadow-xs ring-1 ring-slate-600/30'
                      : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{thm.exam} {thm.year}</span>
                    <span>{thm.category}</span>
                  </div>
                  <h3 className="font-bold text-xs text-slate-800 leading-snug line-clamp-2">
                    {thm.title}
                  </h3>
                </div>
              ))}
            </div>

            {/* BOTÃO PARA EXPANDIR TEXTOS MOTIVADORES */}
            <div className="pt-2">
              <button
                onClick={() => setShowMotivatingTexts(!showMotivatingTexts)}
                className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <span>{showMotivatingTexts ? 'Recolher Textos Motivadores' : 'Ver Coletânea e Textos Motivadores da Proposta'}</span>
                {showMotivatingTexts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showMotivatingTexts && (
                <div className="mt-3 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs text-slate-700 animate-in fade-in-50">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 text-slate-800 font-medium leading-relaxed">
                    <strong>Comando da Proposta:</strong> {currentTheme.guidingQuestion}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {currentTheme.contextTexts.map((ctx, idx) => (
                      <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 space-y-1.5">
                        <span className="font-bold text-slate-900 block">{ctx.title}</span>
                        <p className="text-slate-600 leading-relaxed text-[11px]">{ctx.content}</p>
                        <span className="text-[10px] text-slate-400 block italic">Fonte: {ctx.source}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <input
              type="text"
              value={customThemeTitle}
              onChange={(e) => setCustomThemeTitle(e.target.value)}
              placeholder="Digite aqui o tema da sua redação (ex: Os impactos do uso excessivo de redes sociais no bem-estar juvenil)..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-700 focus:bg-white transition-colors"
            />
          </div>
        )}
      </div>

      {/* ÁREA DE REDAÇÃO DO ALUNO (SIMULANDO FOLHA OFICIAL DO ENEM) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Barra superior de ferramentas da folha */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <span>Folha de Redação Definitiva</span>
            </span>

            {/* Contador de Linhas e Palavras */}
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1 font-mono">
                <span className={`font-bold ${currentLines >= 7 && currentLines <= 30 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {currentLines}
                </span>
                <span>/ 30 linhas</span>
              </span>
              <span>·</span>
              <span className="font-mono">{currentWords} palavras</span>
              <span>·</span>
              <span>{currentParagraphs} parágrafos</span>
            </div>
          </div>

          {/* Ações Rápidas (Upload de PDF/Foto ou Carregar Modelo) */}
          <div className="flex items-center gap-2 text-xs">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pdf,image/*,.txt"
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtractingFile}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded-lg border border-slate-200 transition-colors flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>{isExtractingFile ? 'Lendo PDF/Foto...' : 'Subir PDF / Foto'}</span>
            </button>

            <button
              onClick={() => setEssayText('')}
              className="px-3 py-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1"
              title="Limpar texto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        {extractError && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{extractError}</span>
          </div>
        )}

        {/* Campo de Escrita / Textarea Pautada */}
        <div className="p-6">
          <div className="relative font-serif">
            <textarea
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              placeholder="Comece a redigir sua dissertação-argumentativa aqui com introdução, dois desenvolvimentos e proposta de intervenção..."
              rows={16}
              className="w-full p-4 rounded-xl border border-slate-300 text-slate-900 leading-relaxed text-sm sm:text-base focus:outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-300 transition-all font-sans placeholder:text-slate-400 bg-white shadow-inner resize-y"
              style={{
                lineHeight: '28px',
                backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e2e8f0 27px, #e2e8f0 28px)',
                backgroundAttachment: 'local'
              }}
            />
          </div>

          {/* Orientações Pedagógicas Rápidas de Extensão */}
          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-slate-700 dark:text-slate-300 flex-shrink-0" />
              <span>
                No ENEM, redações com <strong>menos de 7 linhas</strong> recebem nota zero por insuficiência textual. A extensão ideal situa-se entre <strong>25 e 30 linhas</strong> bem distribuídas em 4 parágrafos.
              </span>
            </div>

            {/* BOTÃO PRINCIPAL DE CORREÇÃO COM IA */}
            <button
              onClick={handleGradeEssay}
              disabled={isGrading || essayText.trim().length < 50}
              className="w-full sm:w-auto px-6 py-3 bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 flex-shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGrading ? 'Betron corrigindo...' : 'Corrigir Redação com o Betron'}</span>
            </button>
          </div>
        </div>

        {/* FEEDBACK DE PROGRESSO EM TEMPO REAL */}
        {isGrading && (
          <div className="p-6 bg-slate-100 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center gap-3 text-sm text-slate-800 dark:text-slate-200 animate-pulse">
            <div className="w-5 h-5 rounded-full border-2 border-slate-700 dark:border-slate-300 border-t-transparent animate-spin flex-shrink-0" />
            <span className="font-semibold">{gradingProgressMsg}</span>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* EXIBIÇÃO DO LAUDO DE CORREÇÃO PEDAGÓGICA (RESULTADO) */}
      {/* ========================================================================= */}
      {correctionResult && (
        <div id="essay-result-report" className="space-y-6 animate-in fade-in-50 duration-500">
          
          {/* HERO CARD DE NOTA TOTAL E DIAGNÓSTICO */}
          <div className="bg-gradient-to-br from-slate-900 via-zinc-900 to-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
            {/* Efeito luminoso de fundo */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-slate-400/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold uppercase tracking-wider">
                  <span>Parecer Oficial · Módulo 06</span>
                  <span>·</span>
                  <span>{correctionResult.examModel}</span>
                  <span>·</span>
                  <span>{formatEssayCorrectedAt(correctionResult)}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-100 max-w-2xl">
                  {correctionResult.theme}
                </h3>
              </div>

              {/* PLACAR DE NOTA */}
              <div className="flex items-center gap-4 bg-slate-800/90 p-4 rounded-2xl border border-slate-600/70 shadow-lg">
                <div className="text-right">
                  <span className="text-xs text-slate-400 block font-medium">Nota Final</span>
                  <span className="text-xs text-emerald-400 font-semibold block">{correctionResult.gradeTier}</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 font-mono">
                    {correctionResult.totalScore}
                  </span>
                  <span className="text-slate-400 text-sm font-mono">/ 1000</span>
                </div>
              </div>
            </div>

            {/* COMENTÁRIO GERAL DO EXAMINADOR */}
            <div className="relative z-10 pt-6 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Comentário Geral da Banca Examinadora:
              </span>
              <p className="text-sm text-slate-200 leading-relaxed max-w-4xl">
                {correctionResult.generalComment}
              </p>
            </div>

            {/* Botões de Ação do Parecer */}
            <div className="no-print relative z-10 pt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs rounded-xl border border-slate-700 transition-colors flex items-center gap-2"
              >
                <Printer className="w-3.5 h-3.5 text-slate-400" />
                <span>Imprimir Parecer / Salvar PDF</span>
              </button>

              {onAskBetronForTips && (
                <button
                  onClick={() => onAskBetronForTips(correctionResult.theme)}
                  className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-medium text-xs rounded-xl border border-emerald-500/40 transition-colors flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Pedir Dicas de Redação ao Betron</span>
                </button>
              )}
            </div>
          </div>

          {/* GRADE DAS 5 COMPETÊNCIAS OFICIAIS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Desempenho por Competência Oficial</h3>
                <p className="text-xs text-slate-500">Cada competência é pontuada em intervalos de 40 pontos: 0, 40, 80, 120, 160 e 200.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {correctionResult.competencies.map((comp) => {
                const pct = Math.round((comp.score / comp.maxScore) * 100);
                const isHigh = comp.score >= 160;
                const isMedium = comp.score === 120;

                return (
                  <div
                    key={comp.number}
                    className={`${comp.number === 5 ? 'lg:col-span-2' : ''} p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-slate-800 text-white font-bold text-xs flex items-center justify-center">
                            C{comp.number}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900">{comp.name}</h4>
                        </div>
                        <span className="text-xs text-slate-500 font-medium pl-8 block">Nível: {comp.level}</span>
                      </div>

                      <div className="flex items-baseline gap-1 pl-8 sm:pl-0">
                        <span className={`text-2xl font-black font-mono ${isHigh ? 'text-emerald-600' : isMedium ? 'text-amber-600' : 'text-rose-600'}`}>
                          {comp.score}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">/ 200</span>
                      </div>
                    </div>

                    {/* Barra de Progresso da Competência */}
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-700 ${
                          isHigh ? 'bg-emerald-500' : isMedium ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Justificativa e Feedback */}
                    <p className="text-xs text-slate-700 leading-relaxed pt-1">
                      {comp.feedback}
                    </p>

                    {/* Pontos fortes e Melhorias */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
                      {comp.strengths && comp.strengths.length > 0 && (
                        <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-200/80 text-emerald-900 space-y-1">
                          <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Pontos Fortes:</span>
                          </span>
                          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-emerald-800/90 pl-1">
                            {comp.strengths.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {comp.improvements && comp.improvements.length > 0 && (
                        <div className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-200/80 text-amber-900 space-y-1">
                          <span className="font-semibold text-amber-800 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                            <span>O que aprimorar:</span>
                          </span>
                          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-800/90 pl-1">
                            {comp.improvements.map((imp, i) => (
                              <li key={i}>{imp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AUDITORIA DA PROPOSTA DE INTERVENÇÃO (COMPETÊNCIA 5 DO ENEM) */}
          {correctionResult.examModel === 'ENEM' && correctionResult.interventionAnalysis && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-slate-800 text-white rounded-xl border border-slate-700">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Auditoria dos 5 Elementos da Proposta de Intervenção</h3>
                  <p className="text-xs text-slate-500">Cada elemento obrigatório garante 40 pontos na Competência 5 do ENEM.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                {/* 1. Agente */}
                <div className={`p-3.5 rounded-xl border ${correctionResult.interventionAnalysis.hasAgent ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900">1. Agente</span>
                    {correctionResult.interventionAnalysis.hasAgent ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mb-1">Quem executará a ação?</span>
                  <p className="text-[11px] text-slate-700 leading-snug">
                    {correctionResult.interventionAnalysis.agentDetail}
                  </p>
                </div>

                {/* 2. Ação */}
                <div className={`p-3.5 rounded-xl border ${correctionResult.interventionAnalysis.hasAction ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900">2. Ação</span>
                    {correctionResult.interventionAnalysis.hasAction ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mb-1">O que deve ser feito?</span>
                  <p className="text-[11px] text-slate-700 leading-snug">
                    {correctionResult.interventionAnalysis.actionDetail}
                  </p>
                </div>

                {/* 3. Meio / Modo */}
                <div className={`p-3.5 rounded-xl border ${correctionResult.interventionAnalysis.hasMeans ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900">3. Meio / Modo</span>
                    {correctionResult.interventionAnalysis.hasMeans ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mb-1">Como será executado?</span>
                  <p className="text-[11px] text-slate-700 leading-snug">
                    {correctionResult.interventionAnalysis.meansDetail}
                  </p>
                </div>

                {/* 4. Detalhamento */}
                <div className={`p-3.5 rounded-xl border ${correctionResult.interventionAnalysis.hasDetailing ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900">4. Detalhe</span>
                    {correctionResult.interventionAnalysis.hasDetailing ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mb-1">Especificação adicional</span>
                  <p className="text-[11px] text-slate-700 leading-snug">
                    {correctionResult.interventionAnalysis.detailingDetail}
                  </p>
                </div>

                {/* 5. Efeito / Finalidade */}
                <div className={`p-3.5 rounded-xl border ${correctionResult.interventionAnalysis.hasEffect ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900">5. Efeito</span>
                    {correctionResult.interventionAnalysis.hasEffect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 block mb-1">Para que serve?</span>
                  <p className="text-[11px] text-slate-700 leading-snug">
                    {correctionResult.interventionAnalysis.effectDetail}
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>
                  <strong>Direitos Humanos:</strong> A proposta respeitou integralmente os direitos humanos e princípios de cidadania vigentes no edital do ENEM.
                </span>
              </div>
            </div>
          )}

          {/* INSPEÇÃO DE DESVIOS GRAMATICAIS E SINTÁTICOS (COMPETÊNCIA 1) */}
          {correctionResult.grammarIssues && correctionResult.grammarIssues.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                <h3 className="font-bold text-slate-900 text-base">Desvios Gramaticais e Linguísticos Identificados</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {correctionResult.grammarIssues.map((issue, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700 dark:text-slate-200 uppercase">{issue.category}</span>
                      <span className="text-slate-400">Desvio #{idx + 1}</span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="p-2 bg-red-50 text-red-900 rounded border border-red-200 line-through">
                        {issue.originalExcerpt}
                      </div>
                      <div className="p-2 bg-emerald-50 text-emerald-900 font-semibold rounded border border-emerald-200">
                        {issue.correctedExcerpt}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed italic">
                      Regra: {issue.ruleExplanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANÁLISE PARÁGRAFO POR PARÁGRAFO */}
          {correctionResult.paragraphAnalysis && correctionResult.paragraphAnalysis.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                <h3 className="font-bold text-slate-900 text-base">Análise Estrutural por Parágrafo</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {correctionResult.paragraphAnalysis.map((par) => (
                  <div key={par.paragraphIndex} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                        Parágrafo {par.paragraphIndex}: {par.type}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 font-serif italic border-l-2 border-slate-400 pl-2">
                      "{par.summary}"
                    </p>

                    <div className="text-xs space-y-1 pt-1">
                      <p className="text-emerald-800">
                        <strong>Destaque:</strong> {par.strengths}
                      </p>
                      <p className="text-slate-700">
                        <strong>Ajuste recomendado:</strong> {par.pointsToImprove}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PLANO DE AÇÃO PARA A PRÓXIMA REDAÇÃO */}
          {correctionResult.nextStepTips && correctionResult.nextStepTips.length > 0 && (
            <div className="bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-300 dark:border-slate-700 p-6 sm:p-8 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Zap className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                <h3 className="font-bold text-base">Checklist para Alcançar a Nota 1000 na Próxima Redação</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {correctionResult.nextStepTips.map((tip, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-slate-200 shadow-xs flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-slate-800 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
};
