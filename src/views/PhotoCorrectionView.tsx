import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  BookOpen,
  Trash2,
  History,
  BarChart3,
  Image as ImageIcon,
  RotateCcw,
  Loader2,
  ChevronRight,
  Lightbulb,
  FileCheck2
} from 'lucide-react';
import {
  PhotoCorrectionRecord,
  PhotoCorrectionQuestionStatus,
  SystemConfigRecord,
  UserProfile
} from '../types';
import { databaseService } from '../services/databaseService';

interface PhotoCorrectionViewProps {
  userEmail: string;
  userProfile?: UserProfile;
  systemConfig?: SystemConfigRecord;
  history?: PhotoCorrectionRecord[];
  onCorrectionCompleted?: (
    savedRecord: PhotoCorrectionRecord,
    nextHistory: PhotoCorrectionRecord[],
    studySeconds: number
  ) => void;
  onDeleteCorrection?: (correctionId: string) => void;
  onOpenDiagnostic?: () => void;
}

async function processPhotoForVisionAndThumbnail(file: File): Promise<{
  visionBase64: string;
  visionMimeType: string;
  previewDataUrl: string;
  thumbnailDataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo de imagem selecionado.'));
    reader.onload = () => {
      const originalDataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido ou arquivo corrompido.'));
      img.onload = () => {
        try {
          // 1) Redimensiona até 1600px para leitura nítida no Gemini Vision sem estourar payload
          const maxVisionDim = 1600;
          let vW = img.width;
          let vH = img.height;
          if (vW > maxVisionDim || vH > maxVisionDim) {
            const ratio = Math.min(maxVisionDim / vW, maxVisionDim / vH);
            vW = Math.round(vW * ratio);
            vH = Math.round(vH * ratio);
          }

          const visionCanvas = document.createElement('canvas');
          visionCanvas.width = vW;
          visionCanvas.height = vH;
          const vCtx = visionCanvas.getContext('2d');
          if (!vCtx) {
            reject(new Error('Falha ao preparar canvas de imagem.'));
            return;
          }
          vCtx.fillStyle = '#ffffff';
          vCtx.fillRect(0, 0, vW, vH);
          vCtx.drawImage(img, 0, 0, vW, vH);
          const visionDataUrl = visionCanvas.toDataURL('image/jpeg', 0.86);
          const visionBase64 = visionDataUrl.split(',')[1] || '';

          // 2) Miniatura leve (~420px) para persistência segura no histórico do aluno
          const maxThumbDim = 420;
          let tW = img.width;
          let tH = img.height;
          if (tW > maxThumbDim || tH > maxThumbDim) {
            const ratio = Math.min(maxThumbDim / tW, maxThumbDim / tH);
            tW = Math.round(tW * ratio);
            tH = Math.round(tH * ratio);
          }
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = tW;
          thumbCanvas.height = tH;
          const tCtx = thumbCanvas.getContext('2d');
          let thumbnailDataUrl = visionDataUrl;
          if (tCtx) {
            tCtx.fillStyle = '#ffffff';
            tCtx.fillRect(0, 0, tW, tH);
            tCtx.drawImage(img, 0, 0, tW, tH);
            thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.65);
          }

          resolve({
            visionBase64,
            visionMimeType: 'image/jpeg',
            previewDataUrl: visionDataUrl,
            thumbnailDataUrl
          });
        } catch {
          reject(new Error('Erro ao otimizar a foto da atividade.'));
        }
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function getStatusBadgeConfig(status: PhotoCorrectionQuestionStatus) {
  if (status === 'Correta') {
    return {
      label: 'Correta',
      icon: CheckCircle2,
      badgeClass:
        'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
      cardBorder: 'border-emerald-200 dark:border-emerald-800/70',
      iconColor: 'text-emerald-600 dark:text-emerald-400'
    };
  }
  if (status === 'Parcial') {
    return {
      label: 'Parcial',
      icon: AlertTriangle,
      badgeClass:
        'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700',
      cardBorder: 'border-amber-200 dark:border-amber-800/70',
      iconColor: 'text-amber-600 dark:text-amber-400'
    };
  }
  return {
    label: 'Incorreta',
    icon: XCircle,
    badgeClass:
      'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-700',
    cardBorder: 'border-rose-200 dark:border-rose-800/70',
    iconColor: 'text-rose-600 dark:text-rose-400'
  };
}

export const PhotoCorrectionView: React.FC<PhotoCorrectionViewProps> = ({
  userEmail,
  userProfile,
  systemConfig,
  history: controlledHistory,
  onCorrectionCompleted,
  onDeleteCorrection,
  onOpenDiagnostic
}) => {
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

  const resolvedUserRecord = useMemo(
    () => userProfile || databaseService.getAuthorizedUserSync(userEmail),
    [userProfile, userEmail]
  );

  const {
    general: generalDisciplines,
    courseSpecific: courseSpecificDisciplines,
    courseName: studentCourseName,
    courseColor: studentCourseColor
  } = useMemo(
    () => databaseService.getDisciplinesForStudentSync(resolvedUserRecord, liveSystemConfig),
    [resolvedUserRecord, liveSystemConfig]
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const sessionStartRef = useRef<number>(Date.now());

  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [visionPayload, setVisionPayload] = useState<{
    base64: string;
    mimeType: string;
    thumbnailDataUrl: string;
  } | null>(null);

  const [subjectHint, setSubjectHint] = useState<string>('');
  const [noteHint, setNoteHint] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [localHistory, setLocalHistory] = useState<PhotoCorrectionRecord[]>(() =>
    controlledHistory ?? databaseService.getPhotoCorrectionsSync(userEmail)
  );
  const [activeResult, setActiveResult] = useState<PhotoCorrectionRecord | null>(() => {
    const initial = controlledHistory ?? databaseService.getPhotoCorrectionsSync(userEmail);
    return initial[0] || null;
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (controlledHistory) {
      setLocalHistory(controlledHistory);
    } else {
      setLocalHistory(databaseService.getPhotoCorrectionsSync(userEmail));
    }
  }, [controlledHistory, userEmail]);

  const handleImageFileSelected = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|heic|heif)$/i.test(file.name)) {
      setErrorMessage('Por favor, envie um arquivo de imagem válido (JPG, PNG, WEBP ou foto da câmera).');
      return;
    }

    setErrorMessage(null);
    try {
      const processed = await processPhotoForVisionAndThumbnail(file);
      setSelectedFileName(file.name);
      setPreviewDataUrl(processed.previewDataUrl);
      setVisionPayload({
        base64: processed.visionBase64,
        mimeType: processed.visionMimeType,
        thumbnailDataUrl: processed.thumbnailDataUrl
      });
      sessionStartRef.current = Date.now();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Não foi possível carregar a imagem selecionada.');
    }
  };

  const handleClearImage = () => {
    setSelectedFileName('');
    setPreviewDataUrl(null);
    setVisionPayload(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleAnalyzePhoto = async () => {
    if (!visionPayload) {
      setErrorMessage('Selecione ou tire uma foto da atividade antes de iniciar a correção.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'photo-correction',
          imageBase64: visionPayload.base64,
          mimeType: visionPayload.mimeType,
          subjectHint: subjectHint.trim() || undefined,
          noteHint: noteHint.trim() || undefined
        })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error || 'Não foi possível analisar a foto da atividade neste momento.'
        );
      }

      const elapsedSeconds = Math.max(
        60,
        Math.min(1800, Math.round((Date.now() - sessionStartRef.current) / 1000))
      );

      const { progress, savedRecord } = await databaseService.savePhotoCorrectionToStudent(
        userEmail,
        {
          activityTitle: data.activityTitle,
          subject: data.subject,
          overallFeedback: data.overallFeedback,
          imagePreviewDataUrl: visionPayload.thumbnailDataUrl,
          questions: data.questions,
          totalQuestions: data.totalQuestions,
          correctCount: data.correctCount,
          partialCount: data.partialCount,
          incorrectCount: data.incorrectCount,
          accuracyPct: data.accuracyPct
        },
        elapsedSeconds
      );

      const nextHistory = Array.isArray(progress.historico_correcoes_foto)
        ? progress.historico_correcoes_foto
        : [savedRecord, ...localHistory];

      setLocalHistory(nextHistory);
      setActiveResult(savedRecord);
      onCorrectionCompleted?.(savedRecord, nextHistory, elapsedSeconds);
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Erro de comunicação ao corrigir a imagem com o Gemini Vision.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteSavedCorrection = async (id: string) => {
    const next = await databaseService.deletePhotoCorrection(userEmail, id);
    setLocalHistory(next);
    if (activeResult?.id === id) {
      setActiveResult(next[0] || null);
    }
    setConfirmDeleteId(null);
    onDeleteCorrection?.(id);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* Cabeçalho do Módulo 5 (Rosa) */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800/60 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-50 dark:bg-pink-950/50 border border-pink-200 dark:border-pink-800/60 text-pink-700 dark:text-pink-300 text-xs font-bold uppercase tracking-wider">
              <span>Módulo 05 · Correção Orientada por Foto</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-pink-600 text-white shadow-xs shrink-0">
                <Camera className="w-6 h-6" />
              </div>
              <span>Correção Orientada de Atividades Escolares</span>
            </h1>

            <p className="text-slate-600 dark:text-slate-300 text-sm max-w-3xl leading-relaxed">
              Envie uma foto ou capture diretamente pela câmera do celular uma atividade do{' '}
              <strong>caderno, livro ou apostila</strong>. O Betron analisa cada questão com{' '}
              <strong>Gemini Vision</strong>, lê sua resposta e explica passo a passo onde você
              acertou, onde errou e como resolver corretamente.
            </p>
          </div>

          {onOpenDiagnostic && (
            <button
              type="button"
              onClick={onOpenDiagnostic}
              className="self-start lg:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Ver no Diagnóstico (Módulo 7)</span>
            </button>
          )}
        </div>
      </section>

      {/* Painel Principal: Upload/Câmera + Prévia + Configurações */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Coluna Esquerda: Envio de Foto e Análise */}
        <section className="lg:col-span-7 lg:sticky lg:top-20 bg-white dark:bg-slate-900 rounded-3xl border border-pink-200/80 dark:border-pink-900/60 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-pink-600" />
                <span>Enviar ou Fotografar Atividade</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Prefira locais iluminados e enquadre a folha inteira com nitidez.
              </p>
            </div>
            {previewDataUrl && (
              <button
                type="button"
                onClick={handleClearImage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Trocar Foto</span>
              </button>
            )}
          </div>

          {/* Inputs ocultos: Arquivo e Câmera Mobile */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleImageFileSelected(e.target.files?.[0])}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => void handleImageFileSelected(e.target.files?.[0])}
            className="hidden"
          />

          {!previewDataUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleImageFileSelected(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-2xl border-2 border-dashed p-5 sm:p-8 text-center space-y-4 transition-all ${
                isDragging
                  ? 'border-pink-500 bg-pink-50 dark:bg-pink-950/40'
                  : 'border-pink-200 dark:border-pink-800/60 bg-pink-50/70 dark:bg-pink-950/25'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-pink-600 text-white mx-auto flex items-center justify-center shadow-sm">
                <Camera className="w-7 h-7" />
              </div>

              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Arraste uma foto aqui ou escolha uma opção abaixo
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Suporta fotos do caderno manuscrito, páginas de livro didático, listas impressas ou apostila (JPG, PNG, WEBP).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Tirar Foto pela Câmera</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-pink-200 dark:border-pink-800 hover:bg-pink-50 dark:hover:bg-slate-700 text-pink-700 dark:text-pink-300 font-bold text-xs transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Escolher Foto do Dispositivo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden border border-pink-200 dark:border-pink-800/70 bg-slate-100 dark:bg-slate-950">
                <img
                  src={previewDataUrl}
                  alt="Prévia da atividade enviada para correção"
                  className="w-full max-h-[380px] lg:max-h-[440px] object-contain mx-auto"
                />
                <div className="px-3 py-2.5 bg-white/95 dark:bg-slate-900/95 border-t border-pink-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-full sm:max-w-[55%]">
                    {selectedFileName || 'Foto capturada da atividade'}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="text-pink-600 dark:text-pink-400 font-bold hover:underline cursor-pointer"
                    >
                      Nova foto
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-pink-600 dark:text-pink-400 font-bold hover:underline cursor-pointer"
                    >
                      Outro arquivo
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Campos opcionais de contexto para melhorar precisão */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Disciplina (opcional)
              </label>
              <select
                value={subjectHint}
                onChange={(e) => setSubjectHint(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
              >
                <option value="">Detectar automaticamente na foto</option>
                {courseSpecificDisciplines.length > 0 && (
                  <optgroup label={`Matérias do Curso · ${studentCourseName}`}>
                    {courseSpecificDisciplines.map((subj) => (
                      <option key={`course_${subj}`} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Matérias Gerais do Sistema">
                  {generalDisciplines.map((subj) => (
                    <option key={`gen_${subj}`} value={subj}>
                      {subj}
                    </option>
                  ))}
                  <option value="Outra Disciplina">Outra Disciplina</option>
                </optgroup>
              </select>
              {courseSpecificDisciplines.length > 0 && studentCourseColor && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold pt-0.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: studentCourseColor }}
                  />
                  <span style={{ color: studentCourseColor }}>
                    Curso {studentCourseName} ({courseSpecificDisciplines.length} específicas)
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Observação ou questão específica (opcional)
              </label>
              <input
                type="text"
                value={noteHint}
                onChange={(e) => setNoteHint(e.target.value)}
                placeholder="Ex: Foco na questão 3 ou tarefa de frações"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!visionPayload || isAnalyzing}
            onClick={() => void handleAnalyzePhoto()}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm shadow-sm transition-all cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analisando questões e respostas na imagem...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Corrigir Atividade Passo a Passo (Gemini Vision)</span>
              </>
            )}
          </button>
        </section>

        {/* Coluna Direita: Histórico Salvo do Aluno */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-pink-600" />
                <span>Histórico de Correções por Foto</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Salvo na sua conta e contabilizado no Diagnóstico
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-pink-50 dark:bg-pink-950/50 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 text-xs font-bold">
              {localHistory.length}
            </span>
          </div>

          {localHistory.length === 0 ? (
            <div className="p-6 rounded-2xl bg-pink-50/50 dark:bg-pink-950/15 border border-dashed border-pink-200 dark:border-pink-800/50 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
              <FileCheck2 className="w-6 h-6 text-pink-500 mx-auto" />
              <p className="font-bold text-slate-700 dark:text-slate-200">
                Nenhuma atividade corrigida por foto ainda
              </p>
              <p>
                Envie a foto de uma página do caderno ou livro para receber a correção orientada questão por questão.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
              {localHistory.map((item) => {
                const isSelected = activeResult?.id === item.id;
                const isConfirming = confirmDeleteId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!isConfirming) setActiveResult(item);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-pink-50/80 dark:bg-pink-950/35 border-pink-400 dark:border-pink-600 shadow-xs'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-pink-300'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {item.imagePreviewDataUrl ? (
                        <img
                          src={item.imagePreviewDataUrl}
                          alt={item.activityTitle}
                          className="w-12 h-12 rounded-xl object-cover border border-pink-200 dark:border-pink-800 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-pink-100 dark:bg-pink-950 text-pink-600 flex items-center justify-center shrink-0">
                          <Camera className="w-5 h-5" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400 truncate">
                            {item.subject}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                            {item.accuracyPct}% ({item.correctCount}/{item.totalQuestions})
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {item.activityTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.correctedAt}
                        </p>
                      </div>
                    </div>

                    <div
                      className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-[11px]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          ✓ {item.correctCount}
                        </span>
                        <span className="text-amber-700 dark:text-amber-400">
                          ◐ {item.partialCount}
                        </span>
                        <span className="text-rose-700 dark:text-rose-400">
                          ✕ {item.incorrectCount}
                        </span>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteSavedCorrection(item.id)}
                            className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            Apagar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveResult(item)}
                            className="inline-flex items-center gap-0.5 text-pink-600 dark:text-pink-400 font-bold hover:underline cursor-pointer"
                          >
                            <span>Abrir</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Apagar correção do histórico"
                            aria-label={`Apagar correção ${item.activityTitle}`}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Resultado Estruturado da Correção Orientada (Questão por Questão) */}
      {activeResult && (
        <section className="space-y-5">
          {/* Card Resumo da Correção */}
          <div className="rounded-3xl bg-pink-50/70 dark:bg-pink-950/25 border border-pink-200 dark:border-pink-800/60 p-4 sm:p-7 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-pink-600 text-white text-[11px] font-bold uppercase tracking-wider">
                    {activeResult.subject}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Corrigida em {activeResult.correctedAt}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  {activeResult.activityTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold text-center tabular-nums">
                  {activeResult.correctCount} Correta(s)
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-extrabold text-center tabular-nums">
                  {activeResult.partialCount} Parcial(is)
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-extrabold text-center tabular-nums">
                  {activeResult.incorrectCount} Incorreta(s)
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-800 text-xs font-black text-center tabular-nums">
                  Nota: {activeResult.accuracyPct}%
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-pink-900/50 flex flex-col sm:flex-row gap-4 items-start">
              {activeResult.imagePreviewDataUrl && (
                <img
                  src={activeResult.imagePreviewDataUrl}
                  alt={activeResult.activityTitle}
                  className="w-24 h-24 rounded-xl object-cover border border-pink-200 dark:border-pink-800 shrink-0"
                />
              )}
              <div className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                <div className="font-bold text-pink-700 dark:text-pink-300 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Parecer Geral do Betron</span>
                </div>
                <p>{activeResult.overallFeedback}</p>
              </div>
            </div>
          </div>

          {/* Cards Individuais por Questão (a, b, c, d) */}
          <div className="space-y-4">
            {activeResult.questions.map((q, idx) => {
              const cfg = getStatusBadgeConfig(q.status);
              const StatusIcon = cfg.icon;
              return (
                <article
                  key={`${activeResult.id}_q_${idx}`}
                  className={`rounded-3xl bg-white dark:bg-slate-900 border ${cfg.cardBorder} p-5 sm:p-6 shadow-xs space-y-4`}
                >
                  {/* Cabeçalho da Questão + c) Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-pink-600 text-white font-extrabold text-xs">
                        Questão {q.questionNumber || idx + 1}
                      </span>
                      {q.keyConcept && (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-pink-600" />
                          {q.keyConcept}
                        </span>
                      )}
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${cfg.badgeClass}`}
                    >
                      <StatusIcon className={`w-4 h-4 ${cfg.iconColor}`} />
                      <span>Status: {cfg.label}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {/* a) Enunciado/Questão identificada */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        a) Enunciado / Questão Identificada
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                        {q.identifiedQuestion}
                      </p>
                    </div>

                    {/* b) Resposta do aluno lida na imagem */}
                    <div className="p-3.5 rounded-2xl bg-pink-50/60 dark:bg-pink-950/20 border border-pink-200/70 dark:border-pink-900/50 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-pink-700 dark:text-pink-300">
                        b) Resposta do Aluno Lida na Imagem
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line italic">
                        {q.studentAnswer}
                      </p>
                    </div>
                  </div>

                  {/* d) Explicação pedagógica passo a passo */}
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>d) Explicação Pedagógica Passo a Passo</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {q.stepByStepExplanation}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
