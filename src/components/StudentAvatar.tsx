import React, { useRef, useState } from 'react';
import { Camera, Upload, Trash2, AlertCircle } from 'lucide-react';

/**
 * Redimensiona e comprime uma foto enviada pelo estudante para armazenamento leve e nítido.
 * Mantém proporção original com lado máximo de 480px para que o enquadramento via
 * `object-cover object-center` preencha perfeitamente avatares e molduras sem distorção.
 */
export function processStudentPhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('A imagem deve ter no máximo 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo selecionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado pelo navegador.'));
      img.onload = () => {
        const maxSide = 480;
        let { width, height } = img;

        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Erro ao preparar o enquadramento da imagem.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(name: string): string {
  const parts = (name || 'AL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface StudentAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'rounded' | 'circle';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StudentAvatarProps['size']>, string> = {
  xs: 'w-8 h-8 text-xs',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-20 h-20 text-2xl',
  '2xl': 'w-24 h-24 text-2xl'
};

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  name,
  avatarUrl,
  size = 'lg',
  variant = 'rounded',
  className = ''
}) => {
  const radiusClass =
    variant === 'circle'
      ? 'rounded-full'
      : size === 'xs' || size === 'sm'
      ? 'rounded-xl'
      : 'rounded-2xl';

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center font-extrabold select-none bg-gradient-to-br from-primary-600 to-[#550015] text-white border-2 border-white dark:border-slate-800 ring-2 ring-primary-600/25 dark:ring-primary-400/30 shadow-md ${SIZE_CLASSES[size]} ${radiusClass} ${className}`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={`Foto de ${name || 'Estudante'}`}
          className="w-full h-full object-cover object-center block"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
};

interface StudentPhotoUploadFieldProps {
  value?: string;
  onChange: (avatarUrl?: string) => void;
  previewName?: string;
  label?: string;
  helperText?: string;
  accent?: 'primary' | 'emerald' | 'violet';
  compact?: boolean;
}

export const StudentPhotoUploadField: React.FC<StudentPhotoUploadFieldProps> = ({
  value,
  onChange,
  previewName = 'Estudante',
  label = 'Foto do Estudante (Opcional)',
  helperText = 'JPG, PNG ou WebP • Enquadramento automático na moldura do perfil e relatório',
  accent = 'primary',
  compact = false
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessing(true);
    try {
      const processedUrl = await processStudentPhotoFile(file);
      onChange(processedUrl);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar a foto.');
    } finally {
      setIsProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const accentBtnClass =
    accent === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
      : accent === 'violet'
      ? 'bg-violet-600 hover:bg-violet-500 text-white'
      : 'bg-primary-600 hover:bg-primary-500 text-white';

  const containerBorderClass =
    accent === 'emerald'
      ? 'border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-slate-900/90'
      : accent === 'violet'
      ? 'border-violet-200 dark:border-violet-500/30 bg-slate-50 dark:bg-slate-800/60'
      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70';

  return (
    <div className={`rounded-xl border ${containerBorderClass} ${compact ? 'p-3' : 'p-3.5'} space-y-2`}>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
        {value && (
          <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
            Foto enquadrada
          </span>
        )}
      </div>

      <div className="flex items-center gap-3.5">
        {/* Prévia com Moldura e Enquadramento Ajustado */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="relative group shrink-0 cursor-pointer focus:outline-hidden"
          title={value ? 'Alterar foto' : 'Enviar foto'}
          aria-label={value ? 'Alterar foto do estudante' : 'Enviar foto do estudante'}
        >
          <StudentAvatar
            name={previewName}
            avatarUrl={value}
            size={compact ? 'md' : 'lg'}
          />
          <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-700 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
            <Camera className="w-3 h-3" />
          </span>
        </button>

        {/* Controles do Upload */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => inputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-2xs disabled:opacity-60 ${accentBtnClass}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isProcessing ? 'Processando...' : value ? 'Alterar Foto' : 'Enviar Foto'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange(undefined);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-500/30 transition-colors cursor-pointer"
                title="Remover foto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remover</span>
              </button>
            )}
          </div>

          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
            {helperText}
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5 pt-0.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
