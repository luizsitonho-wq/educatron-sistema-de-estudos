export interface ResolveExamYearInput {
  rawYear?: unknown;
  title?: string | null;
  sourceFileName?: string | null;
  uploadDate?: string | null;
  id?: string | null;
  institution?: string | null;
  category?: string | null;
  sourceText?: string | null;
  hasBinarySourceOnly?: boolean;
  isCustomGenerated?: boolean;
  customCommand?: string | null;
}

const MIN_EXAM_YEAR = 1995;

function stripDateStamps(text: string): string {
  return text
    .replace(/\b\d{4}[-/]\d{2}[-/]\d{2}\b/g, ' ')
    .replace(/\b\d{2}[-/]\d{2}[-/]\d{4}\b/g, ' ');
}

export function extractExplicitExamYearFromLabel(
  label?: string | null,
  maxYear = new Date().getFullYear() + 1
): number | null {
  if (!label || typeof label !== 'string') return null;
  const cleaned = stripDateStamps(label);
  const matches = Array.from(
    cleaned.matchAll(/(?:^|[^\d])(199[5-9]|20[0-3]\d)(?=$|[^\d])/g)
  );
  for (let i = matches.length - 1; i >= 0; i--) {
    const candidate = Number(matches[i][1]);
    if (Number.isInteger(candidate) && candidate >= MIN_EXAM_YEAR && candidate <= maxYear) {
      return candidate;
    }
  }
  return null;
}

export function extractExplicitExamYearFromTextHeader(
  rawText?: string | null,
  maxYear = new Date().getFullYear() + 1
): number | null {
  if (!rawText || typeof rawText !== 'string') return null;
  const headerSlice = stripDateStamps(rawText.slice(0, 2500));

  const patterns = [
    /(?:ENEM|FUVEST|UNICAMP|VUNESP|UNESP|UECE|UEMA|UESPI|UFPI|ITA|IME|OBMEP|CONCURSO|VESTIBULAR|EXAME|PROVA|CADERNO|EDI[ÇC][ÃA]O|GABARITO|SIMULADO)\s*(?:DE|DA|DO|NACIONAL)?\s*[:\-–\/]?\s*(199[5-9]|20[0-3]\d)(?=$|[^\d])/i,
    /(?:^|[^\d])(199[5-9]|20[0-3]\d)\s*[-–\/|]\s*(?:ENEM|FUVEST|UNICAMP|VUNESP|UNESP|UECE|UEMA|UESPI|UFPI|CONCURSO|VESTIBULAR|PROVA|EXAME)/i
  ];

  for (const regex of patterns) {
    const match = headerSlice.match(regex);
    if (match?.[1]) {
      const candidate = Number(match[1]);
      if (Number.isInteger(candidate) && candidate >= MIN_EXAM_YEAR && candidate <= maxYear) {
        return candidate;
      }
    }
  }
  return null;
}

export function resolveExamCreationYear(
  uploadDate?: string | null,
  id?: string | null
): number {
  const currentYear = new Date().getFullYear();
  const maxYear = currentYear + 1;

  if (typeof uploadDate === 'string' && uploadDate.trim()) {
    const isoPrefix = uploadDate.trim().match(/^(\d{4})-\d{2}-\d{2}/);
    if (isoPrefix?.[1]) {
      const y = Number(isoPrefix[1]);
      if (y >= 2020 && y <= maxYear) return y;
    }
    const brMatch = uploadDate.trim().match(/^\d{2}\/\d{2}\/(\d{4})/);
    if (brMatch?.[1]) {
      const y = Number(brMatch[1]);
      if (y >= 2020 && y <= maxYear) return y;
    }
    const parsed = new Date(uploadDate);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      if (y >= 2020 && y <= maxYear) return y;
    }
  }

  if (typeof id === 'string' && id.trim()) {
    const epochMatch = id.match(/_(1\d{12})(?:_|$)/);
    if (epochMatch?.[1]) {
      const d = new Date(Number(epochMatch[1]));
      if (!Number.isNaN(d.getTime())) {
        const y = d.getFullYear();
        if (y >= 2020 && y <= maxYear) return y;
      }
    }
  }

  return currentYear;
}

export function resolveAccurateExamYear(params: ResolveExamYearInput): number {
  const currentYear = new Date().getFullYear();
  const maxYear = currentYear + 1;
  const creationYear = resolveExamCreationYear(params.uploadDate, params.id);

  const fileYear = extractExplicitExamYearFromLabel(params.sourceFileName, maxYear);
  if (fileYear) return fileYear;

  const commandYear = extractExplicitExamYearFromLabel(params.customCommand, maxYear);
  if (commandYear) return commandYear;

  const headerYear = extractExplicitExamYearFromTextHeader(params.sourceText, maxYear);
  if (headerYear) return headerYear;

  const titleYear = extractExplicitExamYearFromLabel(params.title, maxYear);
  if (params.isCustomGenerated) {
    return creationYear;
  }

  if (titleYear) return titleYear;

  const numericRawYear =
    typeof params.rawYear === 'number' &&
    Number.isFinite(params.rawYear) &&
    params.rawYear >= MIN_EXAM_YEAR &&
    params.rawYear <= maxYear
      ? Math.trunc(params.rawYear)
      : null;

  if (params.hasBinarySourceOnly && numericRawYear) {
    return numericRawYear;
  }

  return creationYear;
}
