export interface EssayTimestampSource {
  id?: string;
  correctedAt?: string;
  correctedAtIso?: string;
}

/**
 * Converte Date, string ISO ou timestamp numérico em Date válido no fuso local do navegador.
 */
export function parseValidDate(input: Date | string | number = new Date()): Date | null {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  if (typeof input === 'number') {
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;

    // Formato brasileiro "dd/MM/yyyy" ou "dd/MM/yyyy, HH:mm" / "dd/MM/yyyy às HH:mm"
    const brMatch = trimmed.match(
      /^(\d{2})\/(\d{2})\/(\d{4})(?:[,\s]+(?:às\s*)?(\d{2}):(\d{2})(?::(\d{2}))?)?$/i
    );
    if (brMatch) {
      const day = Number(brMatch[1]);
      const month = Number(brMatch[2]) - 1;
      const year = Number(brMatch[3]);
      const hour = brMatch[4] ? Number(brMatch[4]) : 0;
      const minute = brMatch[5] ? Number(brMatch[5]) : 0;
      const second = brMatch[6] ? Number(brMatch[6]) : 0;
      const d = new Date(year, month, day, hour, minute, second);
      return Number.isNaN(d.getTime()) ? null : d;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

/**
 * Formata apenas a data no padrão brasileiro (dd/MM/aaaa) usando o fuso horário local do navegador.
 */
export function formatLocalDate(input: Date | string | number = new Date()): string {
  const date = parseValidDate(input);
  if (!date) return typeof input === 'string' ? input : '';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formata apenas o horário em 24h (HH:mm) usando o fuso horário local do navegador.
 */
export function formatLocalTime(input: Date | string | number = new Date()): string {
  const date = parseValidDate(input);
  if (!date) return '';
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

/**
 * Formata data e horário locais completos (dd/MM/aaaa às HH:mm) no fuso do navegador.
 */
export function formatLocalDateTime(input: Date | string | number = new Date()): string {
  const date = parseValidDate(input);
  if (!date) return typeof input === 'string' ? input : '';
  return `${formatLocalDate(date)} às ${formatLocalTime(date)}`;
}

/**
 * Resolve o instante real (em Date UTC/local) de uma redação corrigida,
 * priorizando `correctedAtIso` ou o timestamp em milissegundos presente no ID (`essay_ai_17...` / `essay_eval_17...`),
 * corrigindo automaticamente registros antigos cujo texto veio formatado no fuso UTC do servidor.
 */
export function resolveEssayTimestamp(essay: EssayTimestampSource): Date | null {
  if (essay.correctedAtIso) {
    const isoDate = parseValidDate(essay.correctedAtIso);
    if (isoDate) return isoDate;
  }

  if (essay.id) {
    const idEpochMatch = essay.id.match(/_(\d{13})$/);
    if (idEpochMatch) {
      const epochMs = Number(idEpochMatch[1]);
      if (Number.isFinite(epochMs) && epochMs >= 1600000000000 && epochMs <= 4102444800000) {
        const d = new Date(epochMs);
        if (!Number.isNaN(d.getTime())) return d;
      }
    }
  }

  if (essay.correctedAt) {
    return parseValidDate(essay.correctedAt);
  }

  return null;
}

/**
 * Formata data e horário reais de correção de uma redação no fuso local do estudante.
 */
export function formatEssayCorrectedAt(essay: EssayTimestampSource): string {
  const resolved = resolveEssayTimestamp(essay);
  if (resolved) {
    return formatLocalDateTime(resolved);
  }
  return essay.correctedAt || '';
}
