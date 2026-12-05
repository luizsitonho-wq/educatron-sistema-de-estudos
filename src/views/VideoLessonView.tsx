import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Loader2,
  PlayCircle,
  RefreshCw,
  Search,
  Sparkles,
  Tv,
  Type
} from 'lucide-react';
import { BetronSummaryTransfer, SavedSummaryRecord } from '../types';
import { databaseService } from '../services/databaseService';
import { formatLocalDate } from '../utils/dateTime';

interface VerifiedVideoLesson {
  videoId: string;
  title: string;
  channel: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  embeddable: boolean;
}

interface VideoLessonViewProps {
  userEmail: string;
  initialSummaryTransfer?: BetronSummaryTransfer | null;
  onOpenModule1?: () => void;
  onCompleteLessonAndGoToModule3: (transfer: BetronSummaryTransfer) => void;
}

function summaryRecordToTransfer(summary: SavedSummaryRecord): BetronSummaryTransfer {
  return {
    transferId: Date.now(),
    title: summary.summaryTitle,
    subject: summary.subject,
    topic: summary.topic,
    overview: summary.overview || '',
    keyTopics: summary.keyTopics || [],
    keyPoints: summary.keyPoints || [],
    examTip: summary.examTip,
    fullSummaryText: summary.fullSummaryText
  };
}

function transferToSummaryRecord(transfer: BetronSummaryTransfer): SavedSummaryRecord {
  return {
    id: `transfer_${transfer.transferId}`,
    summaryTitle: transfer.title,
    subject: transfer.subject,
    topic: transfer.topic,
    overview: transfer.overview,
    keyTopics: transfer.keyTopics,
    keyPoints: transfer.keyPoints,
    examTip: transfer.examTip,
    fullSummaryText: transfer.fullSummaryText,
    createdAt: new Date().toISOString()
  };
}

export const VideoLessonView: React.FC<VideoLessonViewProps> = ({
  userEmail,
  initialSummaryTransfer = null,
  onOpenModule1,
  onCompleteLessonAndGoToModule3
}) => {
  const [savedSummaries, setSavedSummaries] = useState<SavedSummaryRecord[]>(() =>
    databaseService.getSavedSummariesSync(userEmail)
  );
  const [selectedSummary, setSelectedSummary] = useState<SavedSummaryRecord | null>(() => {
    if (initialSummaryTransfer) return transferToSummaryRecord(initialSummaryTransfer);
    const list = databaseService.getSavedSummariesSync(userEmail);
    return list[0] || null;
  });

  // Estado da busca e reprodução da videoaula
  const [videos, setVideos] = useState<VerifiedVideoLesson[]>([]);
  const [activeVideoIndex, setActiveVideoIndex] = useState<number>(0);
  const [youtubeSearchUrl, setYoutubeSearchUrl] = useState<string>('');
  const [customQuery, setCustomQuery] = useState<string>('');
  const [isSearchingVideos, setIsSearchingVideos] = useState<boolean>(false);
  const [videoSearchError, setVideoSearchError] = useState<string | null>(null);
  const [showEmbedFallbackNotice, setShowEmbedFallbackNotice] = useState<boolean>(false);

  // Controles do Modo Leitura (metade direita do Split-Screen)
  const [readingFontSize, setReadingFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [showFullTranscript, setShowFullTranscript] = useState<boolean>(false);

  const lastTransferIdRef = useRef<number | null>(
    initialSummaryTransfer?.transferId ?? null
  );
  const lastFetchedKeyRef = useRef<string>('');
  const activeAbortRef = useRef<AbortController | null>(null);
  const videoCacheRef = useRef<
    Map<string, { youtubeSearchUrl: string; videos: VerifiedVideoLesson[] }>
  >(new Map());

  // Sincroniza resumos salvos do Módulo 1
  useEffect(() => {
    let cancelled = false;
    void databaseService.getSavedSummaries(userEmail).then((list) => {
      if (cancelled) return;
      setSavedSummaries(list);
      setSelectedSummary((prev) => {
        if (prev && list.some((s) => s.id === prev.id)) return prev;
        if (prev && prev.id.startsWith('transfer_')) return prev;
        return list[0] || null;
      });
    });

    const handleUpdated = () => {
      const latest = databaseService.getSavedSummariesSync(userEmail);
      setSavedSummaries(latest);
    };
    window.addEventListener('educatron-summaries-updated', handleUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-summaries-updated', handleUpdated);
    };
  }, [userEmail]);

  // Recebe transferência direta do Módulo 1
  useEffect(() => {
    if (!initialSummaryTransfer) return;
    if (lastTransferIdRef.current === initialSummaryTransfer.transferId) return;
    lastTransferIdRef.current = initialSummaryTransfer.transferId;

    const matchedSaved = savedSummaries.find(
      (s) =>
        s.summaryTitle.trim().toLowerCase() ===
          initialSummaryTransfer.title.trim().toLowerCase() &&
        s.subject.trim().toLowerCase() ===
          initialSummaryTransfer.subject.trim().toLowerCase()
    );
    const target = matchedSaved || transferToSummaryRecord(initialSummaryTransfer);
    setSelectedSummary(target);
    setCustomQuery('');
    setShowEmbedFallbackNotice(false);
  }, [initialSummaryTransfer, savedSummaries]);

  const fetchVideoLesson = async (summary: SavedSummaryRecord, queryOverride = '') => {
    const cleanOverride = queryOverride.trim();
    const cacheKey = `${summary.subject.trim().toLowerCase()}::${(summary.topic || summary.summaryTitle).trim().toLowerCase()}::${cleanOverride.toLowerCase()}`;

    const cached = videoCacheRef.current.get(cacheKey);
    if (cached && cached.videos.length > 0) {
      setYoutubeSearchUrl(cached.youtubeSearchUrl);
      setVideos(cached.videos);
      setActiveVideoIndex(0);
      setVideoSearchError(null);
      setShowEmbedFallbackNotice(false);
      setIsSearchingVideos(false);
      return;
    }

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setIsSearchingVideos(true);
    setVideoSearchError(null);
    setShowEmbedFallbackNotice(false);

    const fallbackSearchHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      cleanOverride || `${summary.subject} ${summary.topic || summary.summaryTitle} videoaula`
    )}`;
    setYoutubeSearchUrl(fallbackSearchHref);

    try {
      const timeoutId = setTimeout(() => controller.abort(), 32000);

      const res = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'video',
          title: summary.summaryTitle,
          subject: summary.subject,
          topic: summary.topic,
          keyTopics: summary.keyTopics || [],
          customQuery: cleanOverride || undefined
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);
      const resolvedSearchUrl = data?.youtubeSearchUrl || fallbackSearchHref;
      if (data?.youtubeSearchUrl) {
        setYoutubeSearchUrl(data.youtubeSearchUrl);
      }

      if (res.ok && data?.ok && Array.isArray(data.videos) && data.videos.length > 0) {
        videoCacheRef.current.set(cacheKey, {
          youtubeSearchUrl: resolvedSearchUrl,
          videos: data.videos
        });
        setVideos(data.videos);
        setActiveVideoIndex(0);
      } else {
        setVideos([]);
        setActiveVideoIndex(0);
        setVideoSearchError(
          'Nenhuma videoaula incorporável apareceu agora para essa busca. Você pode ajustar o termo abaixo ou abrir a busca direta no YouTube.'
        );
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setVideos([]);
      setVideoSearchError(
        'Não foi possível carregar videoaulas agora. Tente buscar novamente ou abra os resultados diretamente no YouTube.'
      );
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
        setIsSearchingVideos(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (activeAbortRef.current) {
        activeAbortRef.current.abort();
      }
    };
  }, []);

  // Busca automática sempre que o resumo ativo mudar
  useEffect(() => {
    if (!selectedSummary) return;
    const key = `${selectedSummary.id}::${selectedSummary.summaryTitle}::${selectedSummary.subject}`;
    if (lastFetchedKeyRef.current === key) return;
    lastFetchedKeyRef.current = key;
    void fetchVideoLesson(selectedSummary, '');
  }, [selectedSummary]);

  const activeVideo = videos[activeVideoIndex] || null;

  const handleCycleNextVideo = () => {
    setShowEmbedFallbackNotice(false);
    if (videos.length > 1) {
      setActiveVideoIndex((prev) => (prev + 1) % videos.length);
    } else if (selectedSummary) {
      void fetchVideoLesson(selectedSummary, customQuery);
    }
  };

  const handleCustomSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSummary) return;
    void fetchVideoLesson(selectedSummary, customQuery);
  };

  const handleSelectSummaryById = (id: string) => {
    const found = savedSummaries.find((s) => s.id === id);
    if (!found) return;
    setSelectedSummary(found);
    setCustomQuery('');
    setShowEmbedFallbackNotice(false);
  };

  const readingBodySizeClass =
    readingFontSize === 'sm'
      ? 'text-xs leading-relaxed'
      : readingFontSize === 'lg'
      ? 'text-base leading-relaxed'
      : 'text-sm leading-relaxed';

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 font-sans">
      {/* CABEÇALHO DO MÓDULO 02 (Azul) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-blue-200 dark:border-blue-800/70 p-4 sm:p-7 xl:p-8 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-5">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-md shrink-0">
            <PlayCircle className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-700 text-white text-[11px] sm:text-xs font-bold">
              <span>MÓDULO 02 &middot; VIDEOAULA &amp; ESTUDO GUIADO</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Videoaula + Leitura Simultânea
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              O Betron encontra uma videoaula real do YouTube alinhada ao resumo do Módulo 1 para você assistir enquanto acompanha o conteúdo estruturado ao lado.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 w-full xl:w-auto shrink-0">
          {savedSummaries.length > 0 && (
            <div className="flex flex-col gap-1 w-full sm:flex-1 xl:flex-initial sm:min-w-[240px] xl:min-w-[270px]">
              <label
                htmlFor="module2-summary-select"
                className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400"
              >
                Resumo do Módulo 1 em Estudo
              </label>
              <select
                id="module2-summary-select"
                value={selectedSummary?.id || ''}
                onChange={(e) => handleSelectSummaryById(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {selectedSummary &&
                  !savedSummaries.some((s) => s.id === selectedSummary.id) && (
                    <option value={selectedSummary.id}>
                      {selectedSummary.summaryTitle} ({selectedSummary.subject})
                    </option>
                  )}
                {savedSummaries.map((sum) => (
                  <option key={sum.id} value={sum.id}>
                    {sum.summaryTitle} — {sum.subject}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onOpenModule1 && (
            <button
              type="button"
              onClick={onOpenModule1}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              Criar Novo Resumo (M1)
            </button>
          )}
        </div>
      </div>

      {/* ESTADO VAZIO QUANDO AINDA NÃO HÁ RESUMO DO MÓDULO 1 */}
      {!selectedSummary ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-blue-200 dark:border-blue-900 p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center border border-blue-200 dark:border-blue-800">
            <Tv className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Nenhum resumo do Módulo 1 selecionado
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Crie primeiro um resumo enviando seus arquivos PDF ou fotos no Módulo 1 (Vermelho) para o Betron buscar a videoaula ideal e liberar o estudo em tela dividida.
            </p>
          </div>
          {onOpenModule1 && (
            <button
              type="button"
              onClick={onOpenModule1}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#800020] hover:bg-[#9a0026] text-white font-black text-xs shadow-sm transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Ir para Módulo 1 (Criar Resumo)</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* TELA DIVIDIDA RESPONSIVA (SPLIT-SCREEN 50% VIDEOAULA / 50% MODO LEITURA) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 items-start">
            {/* METADE ESQUERDA (6 COLUNAS): PLAYER DA VIDEOAULA + TROCA + ALTERNATIVAS */}
            <section className="lg:col-span-6 lg:sticky lg:top-20 bg-white dark:bg-slate-900 rounded-3xl border border-blue-200 dark:border-blue-800/70 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  <Tv className="w-4 h-4" />
                  <span>Player da Videoaula</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                  {selectedSummary.subject} &middot; {selectedSummary.topic}
                </span>
              </div>

              {/* Barra de refinamento opcional da busca */}
              <form onSubmit={handleCustomSearchSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    placeholder={`Buscar outro foco de aula (ex: ${selectedSummary.topic} exercícios)...`}
                    className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearchingVideos}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                >
                  {isSearchingVideos ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Buscar</span>
                </button>
              </form>

              {/* Área do Player */}
              {isSearchingVideos ? (
                <div className="aspect-video w-full rounded-2xl bg-slate-950 border border-blue-900/50 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">
                      Betron buscando videoaula recomendada...
                    </p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Pesquisando aulas públicas no YouTube sobre &ldquo;{selectedSummary.summaryTitle}&rdquo;.
                    </p>
                  </div>
                </div>
              ) : activeVideo && activeVideo.embeddable ? (
                <div className="space-y-3">
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800 shadow-sm">
                    <iframe
                      key={activeVideo.videoId}
                      src={activeVideo.embedUrl}
                      title={activeVideo.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>

                  {/* Informações e controles imediatos abaixo do player */}
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 space-y-3">
                    <div className="space-y-0.5">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {activeVideo.title}
                      </h2>
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                        Canal: {activeVideo.channel}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCycleNextVideo}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {videos.length > 1
                            ? `Trocar Vídeo (${activeVideoIndex + 1}/${videos.length})`
                            : 'Buscar Outro Vídeo'}
                        </span>
                      </button>

                      <a
                        href={activeVideo.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-700 font-bold text-xs transition-colors inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Abrir no YouTube</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setShowEmbedFallbackNotice((prev) => !prev)}
                        className="px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-300 cursor-pointer"
                      >
                        O vídeo bloqueou incorporação?
                      </button>
                    </div>

                    {showEmbedFallbackNotice && (
                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 space-y-2">
                        <p className="leading-relaxed">
                          Alguns canais do YouTube desativam a reprodução incorporada fora do YouTube. Clique em <strong>Trocar Vídeo</strong> para testar outra aula da lista ou abra esta aula direto no YouTube.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {videos.length > 1 && (
                            <button
                              type="button"
                              onClick={handleCycleNextVideo}
                              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer"
                            >
                              Testar Próximo Vídeo
                            </button>
                          )}
                          <a
                            href={activeVideo.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Assistir no YouTube</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Fallback amigável caso o vídeo bloqueie incorporação ou nenhum vídeo apareça */
                <div className="aspect-video w-full rounded-2xl bg-slate-900 border border-blue-800/60 p-6 flex flex-col items-center justify-center text-center space-y-4">
                  <AlertCircle className="w-9 h-9 text-amber-400" />
                  <div className="space-y-1 max-w-md">
                    <h3 className="text-sm font-black text-white">
                      {activeVideo && !activeVideo.embeddable
                        ? 'Este canal bloqueou a incorporação do vídeo'
                        : 'Reprodução incorporada indisponível no momento'}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeVideo && !activeVideo.embeddable
                        ? `O vídeo "${activeVideo.title}" só permite reprodução direta no YouTube. Você pode trocar para outra videoaula ou assistir no YouTube em nova guia.`
                        : videoSearchError ||
                          'Não foi possível exibir o player aqui agora. Troque a busca ou abra a videoaula diretamente no YouTube.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCycleNextVideo}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Trocar Vídeo</span>
                    </button>

                    <a
                      href={activeVideo?.watchUrl || youtubeSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir no YouTube</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Lista de opções alternativas encontradas */}
              {videos.length > 1 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span>Outras Videoaulas Encontradas ({videos.length})</span>
                    {youtubeSearchUrl && (
                      <a
                        href={youtubeSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 normal-case"
                      >
                        <span>Ver mais no YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {videos.map((vid, idx) => {
                      const isSelected = idx === activeVideoIndex;
                      return (
                        <button
                          key={vid.videoId}
                          type="button"
                          onClick={() => {
                            setActiveVideoIndex(idx);
                            setShowEmbedFallbackNotice(false);
                          }}
                          className={`w-full p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 shadow-2xs'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-blue-400'
                          }`}
                        >
                          <img
                            src={vid.thumbnailUrl}
                            alt={vid.title}
                            className="w-20 h-12 rounded-lg object-cover bg-slate-900 shrink-0"
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                              {vid.title}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="truncate">{vid.channel}</span>
                              {!vid.embeddable && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-semibold shrink-0">
                                  Só YouTube
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* METADE DIREITA (6 COLUNAS): RESUMO DO MÓDULO 1 EM MODO LEITURA LIMPO */}
            <section className="lg:col-span-6 bg-[#fffdf8] dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col overflow-hidden">
              {/* Cabeçalho limpo do Modo Leitura */}
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-blue-700 dark:text-blue-400">
                    <BookOpen className="w-3.5 h-3.5 text-[#800020] dark:text-[#ff5c5c]" />
                    <span>MODO LEITURA &middot; {selectedSummary.subject}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug truncate">
                    {selectedSummary.summaryTitle}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                    <button
                      type="button"
                      onClick={() => setReadingFontSize('sm')}
                      title="Fonte menor"
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        readingFontSize === 'sm'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingFontSize('base')}
                      title="Fonte padrão"
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        readingFontSize === 'base'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() => setReadingFontSize('lg')}
                      title="Fonte maior"
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        readingFontSize === 'lg'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      A+
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowFullTranscript((prev) => !prev)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer inline-flex items-center gap-1"
                  >
                    <Type className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{showFullTranscript ? 'Ver Estruturado' : 'Texto Integral'}</span>
                  </button>
                </div>
              </div>

              {/* Corpo rolável do Modo Leitura */}
              <div className="p-5 sm:p-6 space-y-5 lg:max-h-[calc(100vh-11rem)] xl:max-h-[760px] lg:overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  <span>Tópico: {selectedSummary.topic}</span>
                  <span>Salvo em {formatLocalDate(selectedSummary.createdAt)}</span>
                </div>

                {showFullTranscript ? (
                  <div
                    className={`p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 whitespace-pre-wrap text-slate-800 dark:text-slate-200 ${readingBodySizeClass}`}
                  >
                    {selectedSummary.fullSummaryText}
                  </div>
                ) : (
                  <>
                    {selectedSummary.overview && (
                      <div className="p-4 rounded-2xl bg-blue-50/55 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/60 space-y-1.5">
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                          Visão Geral do Conteúdo
                        </div>
                        <p className={`text-slate-800 dark:text-slate-200 ${readingBodySizeClass}`}>
                          {selectedSummary.overview}
                        </p>
                      </div>
                    )}

                    {selectedSummary.keyPoints && selectedSummary.keyPoints.length > 0 ? (
                      <div className="space-y-3">
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 tabular-nums">
                          Pontos Essenciais ({selectedSummary.keyPoints.length})
                        </div>
                        {selectedSummary.keyPoints.map((pt, idx) => (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl bg-white dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 space-y-1"
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="font-mono text-xs font-black text-[#800020] dark:text-[#ff5c5c] tabular-nums pt-0.5 shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="space-y-1">
                                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                                  {pt.heading}
                                </h3>
                                <p className={`text-slate-700 dark:text-slate-300 ${readingBodySizeClass}`}>
                                  {pt.detail}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`p-4 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 whitespace-pre-wrap text-slate-800 dark:text-slate-200 ${readingBodySizeClass}`}
                      >
                        {selectedSummary.fullSummaryText}
                      </div>
                    )}

                    {selectedSummary.examTip && (
                      <div className="p-4 rounded-2xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
                        <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            Dica Estratégica de Prova
                          </div>
                          <p className={`text-amber-950 dark:text-amber-100 ${readingBodySizeClass}`}>
                            {selectedSummary.examTip}
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>

          {/* BOTÃO DE CONCLUSÃO NO RODAPÉ: CONCLUIR AULA E IR PARA ATIVIDADES (MÓDULO 3) */}
          <footer className="bg-slate-900 dark:bg-slate-900 rounded-3xl border border-blue-500/30 p-5 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-300">
                  Próxima Etapa do Fluxo EducaTron
                </div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  Terminou a videoaula e a leitura de &ldquo;{selectedSummary.summaryTitle}&rdquo;?
                </h3>
                <p className="text-xs text-slate-300">
                  Envie este resumo diretamente para o Módulo 3 (Atividades Variadas) e pratique no estilo Duolingo.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onCompleteLessonAndGoToModule3(summaryRecordToTransfer(selectedSummary))
              }
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-md transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Concluir Aula e Ir para Atividades (Módulo 3)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </footer>
        </>
      )}
    </div>
  );
};

export default VideoLessonView;
