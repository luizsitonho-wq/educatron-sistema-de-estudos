import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FileUp,
  Images,
  Layers,
  Lightbulb,
  Loader2,
  PlayCircle,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import {
  BetronSummaryPoint,
  BetronSummaryTransfer,
  SavedSummaryRecord,
  SystemConfigRecord,
  UserProfile
} from '../types';
import { AUTO_DETECT_SUBJECT_VALUE } from '../services/topicSubjectDetector';
import {
  extractTextFromPdf,
  fileToBase64,
  inferImageMimeTypeFromFile,
  prepareImageBase64ForUpload
} from '../services/documentExtractor';
import { databaseService } from '../services/databaseService';
import { downloadNotesPdf } from '../services/betronPdfNotesGenerator';
import {
  ReadingSummaryData,
  SummaryReadingModal
} from '../components/SummaryReadingModal';
import { formatLocalDate } from '../utils/dateTime';

interface SummariesViewProps {
  userEmail: string;
  userProfile: UserProfile;
  systemConfig?: SystemConfigRecord;
  initialFiles?: File[] | null;
  onConsumeInitialFiles?: () => void;
  onSendToModule2: (transfer: BetronSummaryTransfer) => void;
  onSendToModule3?: (transfer: BetronSummaryTransfer) => void;
  onSendToModule4?: (transfer: BetronSummaryTransfer) => void;
}

interface AttachedPdfItem {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  extractedText: string;
  base64?: string;
}

interface AttachedImageItem {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

function formatFileSizeKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function toReadingData(summary: SavedSummaryRecord): ReadingSummaryData {
  return {
    summaryTitle: summary.summaryTitle,
    subject: summary.subject,
    topic: summary.topic,
    overview: summary.overview,
    keyPoints: summary.keyPoints || [],
    keyTopics: summary.keyTopics || [],
    examTip: summary.examTip,
    fullSummaryText: summary.fullSummaryText
  };
}

function toModuleTransfer(summary: SavedSummaryRecord): BetronSummaryTransfer {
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

export const SummariesView: React.FC<SummariesViewProps> = ({
  userEmail,
  userProfile,
  systemConfig,
  initialFiles,
  onConsumeInitialFiles,
  onSendToModule2,
  onSendToModule3,
  onSendToModule4
}) => {
  // Campos principais exigidos pelo Módulo 1 (apenas Disciplina, Nome do Conteúdo e anexos PDF/fotos)
  const [discipline, setDiscipline] = useState<string>(AUTO_DETECT_SUBJECT_VALUE);
  const [contentTitle, setContentTitle] = useState<string>('');
  const [liveSystemConfig, setLiveSystemConfig] = useState<SystemConfigRecord>(
    () => systemConfig || databaseService.getSystemConfigSync()
  );

  useEffect(() => {
    if (systemConfig) setLiveSystemConfig(systemConfig);
  }, [systemConfig]);

  useEffect(() => {
    const handleConfigUpdated = () => {
      setLiveSystemConfig(databaseService.getSystemConfigSync());
    };
    window.addEventListener('educatron-system-config-updated', handleConfigUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleConfigUpdated);
  }, []);

  const {
    general: generalDisciplines,
    courseSpecific: courseSpecificDisciplines,
    courseName: studentCourseName,
    courseColor: studentCourseColor
  } = useMemo(
    () => databaseService.getDisciplinesForStudentSync(userProfile, liveSystemConfig),
    [userProfile, liveSystemConfig]
  );

  // Envio obrigatório do material via múltiplos PDFs e/ou múltiplas fotos (sem limite restritivo)
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [attachedPdfs, setAttachedPdfs] = useState<AttachedPdfItem[]>([]);
  const [attachedPhotos, setAttachedPhotos] = useState<AttachedImageItem[]>([]);
  const [isExtractingAttachment, setIsExtractingAttachment] = useState(false);
  const [attachmentStatusMsg, setAttachmentStatusMsg] = useState<string>('');

  // Estado de geração e biblioteca vinculada ao e-mail
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatusMsg, setGenerationStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [savedSummaries, setSavedSummaries] = useState<SavedSummaryRecord[]>(() =>
    databaseService.getSavedSummariesSync(userEmail)
  );
  const [activeSummary, setActiveSummary] = useState<SavedSummaryRecord | null>(() => {
    const initial = databaseService.getSavedSummariesSync(userEmail);
    return initial[0] || null;
  });
  const [readingModalData, setReadingModalData] = useState<ReadingSummaryData | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (errorMsg && errorBannerRef.current) {
      errorBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [errorMsg]);

  // Hidrata e sincroniza os resumos salvos do aluno
  useEffect(() => {
    let cancelled = false;
    const loadFromDb = async () => {
      const list = await databaseService.getSavedSummaries(userEmail);
      if (cancelled) return;
      setSavedSummaries(list);
      setActiveSummary((prev) => {
        if (prev && list.some((item) => item.id === prev.id)) return prev;
        return list[0] || null;
      });
    };
    void loadFromDb();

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

  // Recebe arquivos arrastados globalmente na janela diretamente no Módulo 1
  useEffect(() => {
    if (!initialFiles || initialFiles.length === 0) return;
    void handleFilesSelected(initialFiles);
    onConsumeInitialFiles?.();
  }, [initialFiles]);

  const handleFilesSelected = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const files = Array.from(fileList);

    const pdfCandidates = files.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    const imageCandidates = files.filter(
      (f) =>
        !f.name.toLowerCase().endsWith('.pdf') &&
        f.type !== 'application/pdf' &&
        (f.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|heic|heif|bmp|tiff?|gif)$/i.test(f.name) ||
          f.type === '' ||
          f.type === 'application/octet-stream')
    );

    if (pdfCandidates.length === 0 && imageCandidates.length === 0) {
      setErrorMsg('Envie arquivos PDF ou fotos (JPG, PNG ou WEBP) do seu material de estudo.');
      return;
    }

    if (pdfCandidates.length > 0) {
      setIsExtractingAttachment(true);
      const nextPdfs: AttachedPdfItem[] = [];
      const failedPdfNames: string[] = [];

      try {
        const existingKeys = new Set(attachedPdfs.map((p) => `${p.name}::${p.sizeBytes}`));
        for (let idx = 0; idx < pdfCandidates.length; idx++) {
          const pdfFile = pdfCandidates[idx];
          const dedupeKey = `${pdfFile.name}::${pdfFile.size}`;
          if (existingKeys.has(dedupeKey)) continue;
          existingKeys.add(dedupeKey);

          setAttachmentStatusMsg(
            `Lendo PDF ${idx + 1} de ${pdfCandidates.length}: "${pdfFile.name}"...`
          );
          try {
            const extracted = (
              await extractTextFromPdf(pdfFile, (_, msg) => {
                setAttachmentStatusMsg(
                  `PDF ${idx + 1}/${pdfCandidates.length} (${pdfFile.name}): ${msg}`
                );
              })
            ).trim();

            let pdfBase64: string | undefined;
            if ((extracted.length < 500 || pdfFile.size <= 3.5 * 1024 * 1024) && pdfFile.size <= 18 * 1024 * 1024) {
              pdfBase64 = await fileToBase64(pdfFile);
            }

            nextPdfs.push({
              id: `pdf_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
              file: pdfFile,
              name: pdfFile.name,
              sizeBytes: pdfFile.size,
              extractedText: extracted,
              base64: pdfBase64
            });
          } catch {
            failedPdfNames.push(pdfFile.name);
          }
        }

        if (nextPdfs.length > 0) {
          setAttachedPdfs((prev) => [...prev, ...nextPdfs]);
          if (!contentTitle.trim()) {
            const cleanName = nextPdfs[0].name
              .replace(/\.pdf$/i, '')
              .replace(/[_-]+/g, ' ')
              .trim();
            if (cleanName) setContentTitle(cleanName);
          }
        }
        if (failedPdfNames.length > 0) {
          setErrorMsg(
            `Não foi possível ler: ${failedPdfNames.join(', ')}. Os demais arquivos válidos foram mantidos.`
          );
        }
      } finally {
        setIsExtractingAttachment(false);
        setAttachmentStatusMsg('');
      }
    }

    if (imageCandidates.length > 0) {
      setIsExtractingAttachment(true);
      setAttachmentStatusMsg(`Preparando ${imageCandidates.length} foto(s) da galeria...`);
      const nextPhotos: AttachedImageItem[] = [];
      const failedImageNames: string[] = [];
      const totalPlannedPhotos = attachedPhotos.length + imageCandidates.length;

      try {
        for (let i = 0; i < imageCandidates.length; i++) {
          const imgFile = imageCandidates[i];
          setAttachmentStatusMsg(
            `Otimizando foto ${i + 1} de ${imageCandidates.length} da galeria...`
          );

          try {
            const uploadOpts =
              totalPlannedPhotos <= 5
                ? { maxBytes: 700 * 1024, maxDimension: 2048, quality: 0.88 }
                : { maxBytes: 420 * 1024, maxDimension: 1800, quality: 0.84 };
            const prepared = await prepareImageBase64ForUpload(imgFile, uploadOpts);
            const rawMime = (prepared.mimeType || '').toLowerCase();
            const safeMime =
              rawMime === 'image/jpg'
                ? 'image/jpeg'
                : rawMime.startsWith('image/')
                ? rawMime
                : inferImageMimeTypeFromFile(imgFile);

            nextPhotos.push({
              id: `img_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
              file: imgFile,
              name: imgFile.name || `Foto_${i + 1}.jpg`,
              sizeBytes: imgFile.size || 0,
              previewUrl: `data:${safeMime};base64,${prepared.base64}`,
              base64: prepared.base64,
              mimeType: safeMime
            });
          } catch (prepErr) {
            // Fallback resiliente: tenta converter diretamente com FileReader preservando o MIME real
            try {
              const rawBase64 = await fileToBase64(imgFile);
              const fallbackMime = inferImageMimeTypeFromFile(imgFile);
              nextPhotos.push({
                id: `img_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}`,
                file: imgFile,
                name: imgFile.name || `Foto_${i + 1}.jpg`,
                sizeBytes: imgFile.size || 0,
                previewUrl: `data:${fallbackMime};base64,${rawBase64}`,
                base64: rawBase64,
                mimeType: fallbackMime
              });
            } catch (fallbackErr) {
              console.warn(`Não foi possível processar a foto ${imgFile.name}:`, prepErr, fallbackErr);
              failedImageNames.push(imgFile.name || `Foto ${i + 1}`);
            }
          }
        }

        // Anexa todas as fotos selecionadas simultaneamente sem perder nenhuma
        if (nextPhotos.length > 0) {
          setAttachedPhotos((prev) => [...prev, ...nextPhotos]);
        }

        if (failedImageNames.length > 0) {
          setErrorMsg(
            `Não foi possível processar: ${failedImageNames.join(', ')}. As demais fotos foram anexadas com sucesso.`
          );
        }
      } catch (err: any) {
        console.error('Erro ao processar lote de fotos:', err);
        setErrorMsg('Erro inesperado ao processar fotos. Tente novamente.');
      } finally {
        setIsExtractingAttachment(false);
        setAttachmentStatusMsg('');
      }
    }
  };

  const persistGeneratedSummary = async (structured: any): Promise<SavedSummaryRecord> => {
    const newRecord: SavedSummaryRecord = {
      id: `sum_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      summaryTitle:
        String(structured.summaryTitle || '').trim() ||
        contentTitle.trim() ||
        `Resumo de ${structured.subject || 'Estudos'}`,
      subject:
        discipline !== AUTO_DETECT_SUBJECT_VALUE
          ? discipline
          : String(structured.subject || 'Conhecimentos Gerais ENEM').trim(),
      topic:
        String(structured.topic || '').trim() ||
        contentTitle.trim() ||
        String(structured.subject || 'Revisão').trim(),
      overview: String(structured.overview || '').trim(),
      keyTopics: Array.isArray(structured.keyTopics) ? structured.keyTopics : [],
      keyPoints: Array.isArray(structured.keyPoints)
        ? (structured.keyPoints as BetronSummaryPoint[])
        : [],
      examTip: String(structured.examTip || '').trim(),
      fullSummaryText: String(structured.fullSummaryText || '').trim(),
      createdAt: new Date().toISOString()
    };

    const updatedProgress = await databaseService.saveSummaryToStudent(userEmail, newRecord);
    const updatedList = updatedProgress.resumos_salvos || [];
    setSavedSummaries(updatedList);
    const savedRecord = updatedList.find((item) => item.id === newRecord.id) || newRecord;
    setActiveSummary(savedRecord);
    return savedRecord;
  };

  const totalAttachedFiles = attachedPdfs.length + attachedPhotos.length;
  const hasAttachment = totalAttachedFiles > 0;

  const handleGenerateSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedbackBanner(null);

    const cleanTitle = contentTitle.trim();
    const consolidatedPdfText = attachedPdfs
      .filter((pdf) => pdf.extractedText.trim().length > 0)
      .map((pdf, idx) => `=== DOCUMENTO PDF ${idx + 1}: ${pdf.name} ===\n${pdf.extractedText.trim()}`)
      .join('\n\n');

    if (!hasAttachment) {
      setErrorMsg('Anexe pelo menos um arquivo PDF ou foto do material de estudo para gerar o resumo.');
      return;
    }

    const pdfsBinaryPayload = attachedPdfs
      .filter(
        (pdf) =>
          Boolean(pdf.base64) &&
          (pdf.extractedText.trim().length < 500 ||
            (attachedPdfs.length <= 2 && pdf.sizeBytes <= 2.5 * 1024 * 1024 && attachedPhotos.length <= 3))
      )
      .map((pdf) => ({ name: pdf.name, base64: pdf.base64! }));

    const imagePayload = attachedPhotos.map((p) => ({
      name: p.name,
      base64: p.base64,
      mimeType: p.mimeType
    }));

    const totalBinaryFiles = pdfsBinaryPayload.length + imagePayload.length;
    const totalBinaryBase64Bytes =
      pdfsBinaryPayload.reduce((acc, p) => acc + p.base64.length, 0) +
      imagePayload.reduce((acc, img) => acc + img.base64.length, 0);

    setIsGenerating(true);
    setGenerationStatusMsg(
      `Betron está analisando ${totalAttachedFiles} arquivo(s) para criar um resumo de alta precisão...`
    );

    try {
      let effectiveContent = consolidatedPdfText;
      let finalPdfsPayload = pdfsBinaryPayload;
      let finalImagesPayload = imagePayload;

      // Se houver muitos anexos ou payload grande, extrai leitura visual em lotes seguros (evita erro 413 e timeouts)
      if (totalBinaryFiles > 5 || totalBinaryBase64Bytes > 5_500_000) {
        type BinaryQueueItem =
          | { kind: 'pdf'; name: string; base64: string; size: number }
          | { kind: 'image'; name: string; base64: string; mimeType: string; size: number };

        const queue: BinaryQueueItem[] = [
          ...pdfsBinaryPayload.map((pdf) => ({
            kind: 'pdf' as const,
            name: pdf.name,
            base64: pdf.base64,
            size: pdf.base64.length
          })),
          ...imagePayload.map((img) => ({
            kind: 'image' as const,
            name: img.name,
            base64: img.base64,
            mimeType: img.mimeType,
            size: img.base64.length
          }))
        ];

        const chunks: BinaryQueueItem[][] = [];
        let currentChunk: BinaryQueueItem[] = [];
        let currentChunkSize = 0;

        for (const item of queue) {
          if (
              currentChunk.length >= 1 ||
            (currentChunk.length > 0 && currentChunkSize + item.size > 4_500_000)
          ) {
            chunks.push(currentChunk);
            currentChunk = [];
            currentChunkSize = 0;
          }
          currentChunk.push(item);
          currentChunkSize += item.size;
        }
        if (currentChunk.length > 0) {
          chunks.push(currentChunk);
        }

        const batchNotes: string[] = [];
          for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
            const chunk = chunks[cIdx];
            setGenerationStatusMsg(
              `Lendo anexo ${cIdx + 1} de ${chunks.length} com o Betron...`
            );

            let succeeded = false;
            for (let attempt = 1; attempt <= 2 && !succeeded; attempt++) {
              const chunkController = new AbortController();
              const chunkTimeoutId = setTimeout(() => chunkController.abort(), 45000);
              try {
                const chunkRes = await fetch('/api/betron', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'extract-visual-notes',
                    batchLabel: `Anexo ${cIdx + 1}/${chunks.length}`,
                    subject: discipline !== AUTO_DETECT_SUBJECT_VALUE ? discipline : undefined,
                    title: cleanTitle || undefined,
                    pdfs: chunk
                      .filter((x): x is Extract<BinaryQueueItem, { kind: 'pdf' }> => x.kind === 'pdf')
                      .map((x) => ({ name: x.name, base64: x.base64 })),
                    images: chunk
                      .filter((x): x is Extract<BinaryQueueItem, { kind: 'image' }> => x.kind === 'image')
                      .map((x) => ({ name: x.name, base64: x.base64, mimeType: x.mimeType }))
                  }),
                  signal: chunkController.signal
                });
                clearTimeout(chunkTimeoutId);

                if ((chunkRes.status === 504 || chunkRes.status === 502) && attempt < 2) {
                  setGenerationStatusMsg(`Reconectando leitura do anexo ${cIdx + 1} de ${chunks.length}...`);
                  await new Promise((r) => setTimeout(r, 1200));
                  continue;
                }

                const chunkText = await chunkRes.text();
                let chunkParsed: any = null;
                try {
                  chunkParsed = chunkText ? JSON.parse(chunkText) : null;
                } catch {
                  chunkParsed = null;
                }

                if (!chunkRes.ok || chunkParsed?.ok === false || !chunkParsed?.notes) {
                  const errMsg =
                    chunkRes.status === 413
                      ? `O anexo ${cIdx + 1} excedeu o tamanho máximo permitido.`
                      : String(
                          chunkParsed?.error ||
                            chunkParsed?.details ||
                            `Não foi possível ler o anexo ${cIdx + 1} (HTTP ${chunkRes.status}).`
                        );
                  setErrorMsg(errMsg);
                  return;
                }

                batchNotes.push(`=== CONTEÚDO DO ANEXO ${cIdx + 1}/${chunks.length} ===\n${chunkParsed.notes}`);
                succeeded = true;
              } catch (chunkErr: any) {
                clearTimeout(chunkTimeoutId);
                if (attempt < 2) {
                  await new Promise((r) => setTimeout(r, 1200));
                  continue;
                }
                setErrorMsg(
                  chunkErr?.name === 'AbortError'
                    ? `Tempo limite excedido ao ler o anexo ${cIdx + 1}. Tente novamente.`
                    : chunkErr?.message || `Falha de conexão ao enviar o anexo ${cIdx + 1}.`
                );
                return;
              }
            }
          }

        effectiveContent = [consolidatedPdfText, ...batchNotes].filter(Boolean).join('\n\n');
        finalPdfsPayload = [];
        finalImagesPayload = [];
        setGenerationStatusMsg('Sintetizando todos os lotes em um resumo de alta precisão...');
      }

      const controller = new AbortController();
      const timeoutMs = Math.min(170000, 80000 + (finalPdfsPayload.length + finalImagesPayload.length) * 8000);
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      let structuredData: any = null;
      let lastRemoteError = '';
      try {
        const res = await fetch('/api/betron', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'summary',
            title: cleanTitle || undefined,
            subject: discipline !== AUTO_DETECT_SUBJECT_VALUE ? discipline : undefined,
            message: cleanTitle
              ? `Gere um resumo completo de alta precisão sobre "${cleanTitle}"${
                  discipline !== AUTO_DETECT_SUBJECT_VALUE ? ` (${discipline})` : ''
                } integrando todos os ${totalAttachedFiles} arquivo(s) anexado(s).`
              : `Organize integralmente todo o conteúdo dos ${totalAttachedFiles} arquivo(s) anexado(s) em um resumo de alta precisão.`,
            content: effectiveContent || undefined,
            pdfs: finalPdfsPayload.length > 0 ? finalPdfsPayload : undefined,
            images: finalImagesPayload.length > 0 ? finalImagesPayload : undefined
          }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        const bodyText = await res.text();
        let parsed: any = null;
        try {
          parsed = bodyText ? JSON.parse(bodyText) : null;
        } catch {
          parsed = null;
        }
        if (res.ok && parsed?.ok !== false && parsed?.structuredData?.fullSummaryText) {
          structuredData = parsed.structuredData;
        } else if (res.status === 413) {
          lastRemoteError =
            'Os anexos excederam o tamanho máximo por envio. Tente reduzir o tamanho ou enviar menos arquivos de cada vez.';
        } else {
          lastRemoteError = String(
            parsed?.error || parsed?.details || `Não foi possível gerar o resumo (HTTP ${res.status}).`
          );
        }
      } catch (fetchErr: any) {
        clearTimeout(timeoutId);
        if (fetchErr?.name === 'AbortError') {
          lastRemoteError =
            'O tempo limite de análise foi excedido para este lote de anexos. Tente novamente ou envie em lotes menores.';
        } else {
          lastRemoteError = fetchErr?.message || 'Falha de conexão ao contatar o servidor.';
        }
      }

      if (!structuredData) {
        setErrorMsg(
          lastRemoteError ||
            'Não foi possível gerar o resumo com os arquivos enviados. Tente novamente em instantes.'
        );
        return;
      }

      try {
        const saved = await persistGeneratedSummary(structuredData);
        setFeedbackBanner(
          `Resumo de alta precisão "${saved.summaryTitle}" gerado a partir de ${totalAttachedFiles} arquivo(s), salvo no seu perfil e pronto para leitura, PDF ou envio ao Módulo 2 (Videoaula + Leitura).`
        );
      } catch (saveErr: any) {
        console.error('Erro ao salvar resumo no perfil:', saveErr);
        setErrorMsg(
          saveErr?.message ||
            'O resumo foi gerado, mas houve um erro ao salvar no seu perfil. Tente novamente.'
        );
      }
    } finally {
      setIsGenerating(false);
      setGenerationStatusMsg('');
    }
  };

  const handleDownloadPdf = async (summary: SavedSummaryRecord) => {
    setIsDownloadingPdf(true);
    try {
      const fileName = await downloadNotesPdf({
        topic: summary.summaryTitle,
        notesText: summary.fullSummaryText,
        source: 'Módulo 1 — Resumo Betron',
        subject: summary.subject,
        overview: summary.overview,
        keyPoints: summary.keyPoints,
        examTip: summary.examTip,
        keyTopics: summary.keyTopics,
        student: {
          name: userProfile.name,
          email: userProfile.email,
          avatarUrl: userProfile.avatarUrl,
          accountType: userProfile.accountType,
          tipo_usuario: userProfile.tipo_usuario,
          schoolOrPrep: userProfile.schoolOrPrep,
          targetGoal: userProfile.targetGoal,
          technicalCourse: userProfile.technicalCourse
        }
      });
      setFeedbackBanner(`PDF "${fileName}" gerado com a logo EducaTron e sua foto.`);
    } catch {
      setErrorMsg('Não foi possível baixar o PDF agora. Tente novamente.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDeleteSummary = async (summaryId: string) => {
    const remaining = await databaseService.deleteSavedSummary(userEmail, summaryId);
    setSavedSummaries(remaining);
    if (activeSummary?.id === summaryId) {
      setActiveSummary(remaining[0] || null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 font-sans">
      {/* CABEÇALHO DO MÓDULO 01 (Vermelho exato do título principal #800020) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#800020]/25 dark:border-[#ff5c5c]/30 p-4 sm:p-7 xl:p-8 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-5">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#800020] text-white flex items-center justify-center shadow-md shrink-0">
            <BookOpen className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] sm:text-xs font-mono font-bold uppercase tracking-wider text-[#800020] dark:text-[#ff5c5c]">
              MÓDULO 01 &middot; MATERIAL DE ESTUDO E RESUMOS
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              Material de Estudo &amp; Resumos
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              Selecione a disciplina, informe o nome do conteúdo e envie tudo o que tiver de material — de preferência fotos ou arquivos de livros didáticos e apostilas — para o Betron gerar um resumo mais estruturado, salvar no seu perfil e enviar ao Módulo 2 (Videoaula + Leitura).
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between xl:justify-end gap-4 shrink-0 border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 xl:hidden">
            Total salvo no perfil
          </span>
          <div className="flex items-baseline xl:block gap-1.5 text-right">
            <div className="text-lg xl:text-2xl font-black text-[#800020] dark:text-[#ff5c5c] tabular-nums">
              {savedSummaries.length}
            </div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Resumos Salvos
            </div>
          </div>
        </div>
      </div>

      {feedbackBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="p-1 rounded-lg hover:bg-emerald-200/40 cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          ref={errorBannerRef}
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 rounded-lg hover:bg-rose-200/40 cursor-pointer"
            aria-label="Fechar erro"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* FORMULÁRIO DO MÓDULO 1 */}
      <form
        onSubmit={handleGenerateSummary}
        className="bg-white dark:bg-slate-900 rounded-3xl border border-[#800020]/20 dark:border-[#ff5c5c]/25 p-4 sm:p-8 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Campo 1: Disciplina (select) */}
          <div className="space-y-1.5 md:col-span-5 lg:col-span-4">
            <label
              htmlFor="module1-discipline"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Disciplina
            </label>
            <select
              id="module1-discipline"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#800020] dark:focus:ring-[#ff5c5c]"
            >
              <option value={AUTO_DETECT_SUBJECT_VALUE}>
                Detectar automaticamente pelo conteúdo
              </option>
              {courseSpecificDisciplines.length > 0 && (
                <optgroup label={`Matérias do Curso · ${studentCourseName}`}>
                  {courseSpecificDisciplines.map((item) => (
                    <option key={`course_${item}`} value={item}>
                      {item}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Matérias Gerais do Sistema">
                {generalDisciplines.map((item) => (
                  <option key={`gen_${item}`} value={item}>
                    {item}
                  </option>
                ))}
              </optgroup>
            </select>
            {courseSpecificDisciplines.length > 0 && studentCourseColor && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold pt-0.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: studentCourseColor }}
                />
                <span style={{ color: studentCourseColor }}>
                  Curso {studentCourseName} · {courseSpecificDisciplines.length} matéria(s) do curso disponíveis
                </span>
              </div>
            )}
          </div>

          {/* Campo 2: Nome do Conteúdo (único campo de texto digitável) */}
          <div className="space-y-1.5 md:col-span-7 lg:col-span-8">
            <label
              htmlFor="module1-title"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Nome do Conteúdo
            </label>
            <input
              id="module1-title"
              type="text"
              value={contentTitle}
              onChange={(e) => setContentTitle(e.target.value)}
              placeholder="Ex: Termodinâmica e Ciclo de Carnot, Era Vargas, Funções..."
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#800020] dark:focus:ring-[#ff5c5c]"
            />
          </div>
        </div>

        {/* Envio Obrigatório do Conteúdo por Múltiplos PDFs e/ou Fotos */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Arquivos do Material (Vários PDFs e/ou Fotos) &middot; Obrigatório
            </span>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {attachedPdfs.length} PDF(s) &middot; {attachedPhotos.length} foto(s) &middot; {totalAttachedFiles} no total
              </span>
              {totalAttachedFiles > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachedPdfs([]);
                    setAttachedPhotos([]);
                  }}
                  className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Limpar todos
                </button>
              )}
            </div>
          </div>

          <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
            <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong>Indicação para resumos mais estruturados:</strong> envie tudo o que você tiver sobre o assunto (anotações, caderno, slides), <strong>preferencialmente fotos ou arquivos de livros didáticos e apostilas</strong> — materiais didáticos deixam o resumo muito mais organizado e completo.
            </p>
          </div>

          {/* Inputs ocultos especializados para seleção perfeita de fotos e documentos */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*,image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={attachmentInputRef}
            type="file"
            accept=".pdf,application/pdf,image/*,image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingFiles(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (e.currentTarget === e.target) setIsDraggingFiles(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDraggingFiles(false);
              void handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => {
              if (!isExtractingAttachment && !isGenerating) {
                galleryInputRef.current?.click();
              }
            }}
            className={`p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center space-y-4 ${
              isDraggingFiles
                ? 'border-[#800020] dark:border-[#ff1f3d] bg-rose-50/80 dark:bg-rose-950/30'
                : 'border-[#800020]/35 dark:border-[#ff1f3d]/35 bg-rose-50/30 dark:bg-rose-950/10 hover:border-[#800020] dark:hover:border-[#ff1f3d]'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#800020] text-white mx-auto flex items-center justify-center shadow-xs">
              <Images className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-black text-slate-900 dark:text-white">
                {totalAttachedFiles > 0
                  ? 'Adicionar Mais Fotos da Galeria ou PDFs'
                  : 'Selecione Várias Fotos da Galeria ou PDFs'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
                Jogue tudo o que tiver (caderno, slides ou anotações), <strong>preferencialmente fotos ou PDFs de livros didáticos e apostilas</strong>. Você pode selecionar várias fotos de uma só vez na galeria e todas são anexadas simultaneamente.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#800020] hover:bg-[#6b001b] text-white font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-98"
                title="Abrir a galeria para selecionar várias fotos de uma vez"
              >
                <Images className="w-4 h-4" />
                <span>Abrir Galeria (Várias Fotos)</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                title="Tirar foto com a câmera"
              >
                <Camera className="w-4 h-4 text-[#800020] dark:text-[#ff1f3d]" />
                <span>Tirar Foto</span>
              </button>

              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                title="Selecionar arquivos PDF"
              >
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Anexar PDFs</span>
              </button>
            </div>
          </div>

          {isExtractingAttachment && (
            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-[#800020]/25 text-xs flex items-center gap-2.5 text-[#800020] dark:text-[#ff5c5c] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{attachmentStatusMsg || 'Lendo anexos...'}</span>
            </div>
          )}

          {(attachedPdfs.length > 0 || attachedPhotos.length > 0) && (
            <div
              className={
                attachedPdfs.length > 0 && attachedPhotos.length > 0
                  ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-start'
                  : 'space-y-3'
              }
            >
              {/* Lista de PDFs anexados */}
              {attachedPdfs.length > 0 && (
                <div className="p-3.5 rounded-2xl border border-emerald-300/80 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/15 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5 tabular-nums">
                      <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{attachedPdfs.length} PDF(s) anexado(s)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedPdfs([])}
                      className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Remover PDFs
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {attachedPdfs.map((pdf) => (
                      <div
                        key={pdf.id}
                        className="p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-[#800020] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                            PDF
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {pdf.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatFileSizeKb(pdf.sizeBytes)} &middot;{' '}
                              {pdf.extractedText.length > 0
                                ? `${pdf.extractedText.length.toLocaleString()} caracteres extraídos`
                                : 'Leitura visual direta pelo Betron'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachedPdfs((prev) => prev.filter((item) => item.id !== pdf.id))
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                          aria-label={`Remover ${pdf.name}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Grid de fotos anexadas */}
              {attachedPhotos.length > 0 && (
                <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 tabular-nums">
                      <Camera className="w-3.5 h-3.5 text-[#800020] dark:text-[#ff1f3d]" />
                      <span>{attachedPhotos.length} foto(s) anexada(s)</span>
                    </span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        className="text-[11px] font-bold text-[#800020] dark:text-[#ff1f3d] hover:underline cursor-pointer flex items-center gap-1"
                        title="Adicionar mais fotos da galeria"
                      >
                        <Images className="w-3.5 h-3.5" />
                        <span>+ Mais Fotos</span>
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">&middot;</span>
                      <button
                        type="button"
                        onClick={() => setAttachedPhotos([])}
                        className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        Remover todas
                      </button>
                    </div>
                  </div>
                  <div
                    className={`grid gap-2 max-h-72 overflow-y-auto pr-1 ${
                      attachedPdfs.length > 0
                        ? 'grid-cols-4 sm:grid-cols-5 xl:grid-cols-6'
                        : 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10'
                    }`}
                  >
                    {attachedPhotos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={`Anexo ${idx + 1}: ${photo.name}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAttachedPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-950/85 text-white hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                          aria-label={`Remover foto ${idx + 1}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {hasAttachment
                ? `${totalAttachedFiles} arquivo(s) pronto(s) para síntese de alta precisão! O resumo será salvo em ${userEmail}.`
                : 'Anexe quantos PDFs ou fotos precisar para liberar a geração.'}
            </p>

            <button
              type="submit"
              disabled={!hasAttachment || isGenerating || isExtractingAttachment}
              className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#800020] hover:bg-[#9a0026] disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{generationStatusMsg || 'Gerando Resumo de Alta Precisão...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Gerar Resumo de Alta Precisão com Betron</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* VISUALIZAÇÃO DO RESUMO ATIVO COM MODO LEITURA, DOWNLOAD PDF E ENVIO PARA MÓDULO 2 */}
      {activeSummary && (
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-[#800020]/25 dark:border-[#ff5c5c]/30 p-4 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-[#800020] dark:text-[#ff5c5c]">
                <span>{activeSummary.subject}</span>
                <span className="text-slate-300 dark:text-slate-700">/</span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  Salvo em {formatLocalDate(activeSummary.createdAt)}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {activeSummary.summaryTitle}
              </h2>
              {activeSummary.keyTopics && activeSummary.keyTopics.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeSummary.keyTopics.join(' · ')}
                </p>
              )}
            </div>

            {/* AÇÕES OFICIAIS DO RESUMO */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 w-full xl:w-auto xl:justify-end">
              <button
                type="button"
                onClick={() => setReadingModalData(toReadingData(activeSummary))}
                className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Eye className="w-4 h-4 text-[#800020] dark:text-[#ff5c5c] shrink-0" />
                <span>Modo Leitura</span>
              </button>

              {liveSystemConfig.recursos_ativos?.permitir_pdf_aluno !== false && (
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={() => void handleDownloadPdf(activeSummary)}
                  className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl border border-[#800020]/30 dark:border-[#ff5c5c]/40 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/80 dark:hover:bg-rose-950/50 text-[#800020] dark:text-[#ff5c5c] font-bold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isDownloadingPdf ? 'Gerando PDF...' : 'Baixar PDF'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSendToModule2(toModuleTransfer(activeSummary))}
                className="col-span-2 sm:col-span-1 min-h-[44px] sm:min-h-[42px] px-4 sm:px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <PlayCircle className="w-4 h-4 shrink-0" />
                <span>Enviar para Módulo 2 (Videoaula)</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              {onSendToModule3 && (
                <button
                  type="button"
                  onClick={() => onSendToModule3(toModuleTransfer(activeSummary))}
                  className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Atividades (M3)</span>
                </button>
              )}

              {onSendToModule4 && (
                <button
                  type="button"
                  onClick={() => onSendToModule4(toModuleTransfer(activeSummary))}
                  className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Gerar Prova (M4)</span>
                </button>
              )}
            </div>
          </div>

          {/* Visão Geral */}
          {activeSummary.overview && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#800020] dark:text-[#ff5c5c]">
                Visão Geral Estruturada
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeSummary.overview}
              </p>
            </div>
          )}

          {/* Pontos Essenciais Organizados */}
          {activeSummary.keyPoints && activeSummary.keyPoints.length > 0 && (
            <div className="space-y-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 tabular-nums">
                Pontos Essenciais ({activeSummary.keyPoints.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 xl:gap-4">
                {activeSummary.keyPoints.map((pt, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/40 space-y-1.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-black text-[#800020] dark:text-[#ff5c5c] tabular-nums pt-0.5 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                          {pt.heading}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {pt.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dica de Prova */}
          {activeSummary.examTip && (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Dica Estratégica de Prova
                </div>
                <p className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                  {activeSummary.examTip}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* HISTÓRICO DE RESUMOS SALVOS NA CONTA DO ALUNO */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Resumos Salvos no Seu Perfil ({savedSummaries.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Disponíveis nos Módulos 2 (Videoaula), 3 (Atividades) e 4 (Provas)
          </span>
        </div>

        {savedSummaries.length === 0 ? (
          <div className="p-8 rounded-3xl border-2 border-dashed border-[#800020]/25 dark:border-[#ff5c5c]/25 bg-rose-50/20 dark:bg-rose-950/10 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-[#800020] dark:text-[#ff5c5c] mx-auto opacity-80" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Nenhum resumo salvo ainda nesta conta
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Selecione a disciplina, informe o nome do conteúdo e anexe um PDF ou fotos do material acima para gerar seu primeiro resumo estruturado.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
            {savedSummaries.map((item) => {
              const isSelected = activeSummary?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setActiveSummary(item)}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-[#800020] dark:border-[#ff5c5c] bg-rose-50/40 dark:bg-rose-950/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#800020]/50 dark:hover:border-[#ff5c5c]/50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono font-bold">
                      <span className="text-[#800020] dark:text-[#ff5c5c] truncate">
                        {item.subject}
                      </span>
                      <span className="text-slate-400 shrink-0 tabular-nums">
                        {formatLocalDate(item.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {item.summaryTitle}
                    </h3>
                    {item.overview && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.overview}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendToModule2(toModuleTransfer(item));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] transition-colors cursor-pointer"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Ir para Módulo 2</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReadingModalData(toReadingData(item));
                        }}
                        title="Abrir no Modo Leitura"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#800020] dark:hover:text-[#ff5c5c] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {liveSystemConfig.recursos_ativos?.permitir_pdf_aluno !== false && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDownloadPdf(item);
                          }}
                          title="Baixar PDF"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#800020] dark:hover:text-[#ff5c5c] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteSummary(item.id);
                        }}
                        title="Excluir resumo"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL DE MODO LEITURA */}
      <SummaryReadingModal
        summary={readingModalData}
        studentProfile={userProfile}
        onClose={() => setReadingModalData(null)}
      />
    </div>
  );
};
