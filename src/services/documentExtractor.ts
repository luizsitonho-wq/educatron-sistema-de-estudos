import * as pdfjsLib from 'pdfjs-dist';
import Tesseract from 'tesseract.js';
import { Exam, ExamCategory, Question, QuestionOption } from '../types';
import {
  detectTopicAndSubject,
  extractCleanMaterialPropositions,
  sanitizeEducationalMaterial
} from './topicSubjectDetector';
import { resolveAccurateExamYear } from '../utils/examYear';

// Configuração defensiva do worker do PDF.js
if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '4.0.379'}/pdf.worker.min.mjs`;
  } catch {
    // Fallback silencioso
  }
}

export interface ExtractionProgressCallback {
  (progressPercent: number, message: string): void;
}

export interface ParseDocumentExtraOptions {
  fileBase64?: string;
  mimeType?: string;
  categoryHint?: ExamCategory;
}

/**
 * Converte um arquivo File em string base64
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export function inferImageMimeTypeFromFile(file: File): string {
  const raw = String(file.type || '').trim().toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (raw.startsWith('image/')) return raw;

  const name = String(file.name || '').toLowerCase();
  if (/\.png$/.test(name)) return 'image/png';
  if (/\.webp$/.test(name)) return 'image/webp';
  if (/\.heic$/.test(name)) return 'image/heic';
  if (/\.heif$/.test(name)) return 'image/heif';
  if (/\.gif$/.test(name)) return 'image/gif';
  if (/\.bmp$/.test(name)) return 'image/bmp';
  if (/\.tiff?$/.test(name)) return 'image/tiff';
  if (/\.avif$/.test(name)) return 'image/avif';
  return 'image/jpeg';
}

const GEMINI_DIRECT_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif'
]);

/**
 * Prepara imagem para envio multimodal, convertendo formatos não suportados para JPEG
 * e redimensionando fotos maiores que maxBytes.
 */
export async function prepareImageBase64ForUpload(
  file: File,
  options?: { maxBytes?: number; maxDimension?: number; quality?: number }
): Promise<{ base64: string; mimeType: string }> {
  const rawMime = inferImageMimeTypeFromFile(file);
  const maxBytes = options?.maxBytes ?? 2.2 * 1024 * 1024;
  const needsTranscode = !GEMINI_DIRECT_IMAGE_MIMES.has(rawMime);

  if ((!needsTranscode && file.size <= maxBytes) || typeof document === 'undefined') {
    return {
      base64: await fileToBase64(file),
      mimeType: rawMime
    };
  }

  let objectUrl = '';
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = objectUrl;
    });

    const maxDim = options?.maxDimension ?? 1600;
    const quality = options?.quality ?? 0.84;
    const naturalW = img.naturalWidth || img.width || maxDim;
    const naturalH = img.naturalHeight || img.height || maxDim;
    const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { base64: await fileToBase64(file), mimeType: rawMime };
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let encoded = dataUrl.split(',')[1] || '';
    if (encoded.length * 0.75 > maxBytes && quality > 0.68) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      encoded = dataUrl.split(',')[1] || encoded;
    }
    if (!encoded) {
      return { base64: await fileToBase64(file), mimeType: rawMime };
    }
    return {
      base64: encoded,
      mimeType: 'image/jpeg'
    };
  } catch {
    return {
      base64: await fileToBase64(file),
      mimeType: rawMime
    };
  } finally {
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }
  }
}

function reconstructBrowserPdfPageText(items: any[], pageWidth: number): string {
  const positioned = items
    .filter((item) => item && typeof item.str === 'string' && item.str.trim().length > 0 && Array.isArray(item.transform))
    .map((item) => ({
      str: item.str,
      x: Number(item.transform[4]) || 0,
      y: Number(item.transform[5]) || 0,
      w: Number(item.width) || item.str.length * 4
    }));

  if (positioned.length === 0) return '';

  const midX = (pageWidth || 595) * 0.5;
  const leftItems = positioned.filter((i) => i.x + i.w * 0.5 < midX - 8);
  const rightItems = positioned.filter((i) => i.x >= midX - 8);
  const crossingCenter = positioned.filter((i) => i.x < midX - 18 && i.x + i.w > midX + 18);

  const isTwoColumn =
    leftItems.length >= 8 &&
    rightItems.length >= 8 &&
    crossingCenter.length <= Math.max(2, Math.floor(positioned.length * 0.05));

  const formatCol = (colItems: typeof positioned): string => {
    if (colItems.length === 0) return '';
    const sorted = [...colItems].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 4.5) return b.y - a.y;
      return a.x - b.x;
    });

    const lines: string[] = [];
    let currentLine: typeof positioned = [];
    let currentY = sorted[0].y;

    const flushLine = () => {
      if (currentLine.length === 0) return;
      currentLine.sort((a, b) => a.x - b.x);
      let lineStr = '';
      let prevEnd = -1;
      for (const it of currentLine) {
        const t = it.str.trim();
        if (!t) continue;
        if (!lineStr) {
          lineStr = t;
        } else if (it.x - prevEnd > 2 || (!lineStr.endsWith('-') && !/^[,.;:!?)\]]/.test(t))) {
          lineStr += ' ' + t;
        } else {
          lineStr += t;
        }
        prevEnd = it.x + it.w;
      }
      if (lineStr.trim()) lines.push(lineStr.trim());
    };

    for (const item of sorted) {
      if (Math.abs(item.y - currentY) > 4.5) {
        flushLine();
        currentLine = [item];
        currentY = item.y;
      } else {
        currentLine.push(item);
      }
    }
    flushLine();
    return lines.join('\n');
  };

  if (isTwoColumn) {
    return [formatCol(leftItems), formatCol(rightItems)].filter(Boolean).join('\n\n');
  }
  return formatCol(positioned);
}

/**
 * Extrator binário direto de fluxos e strings de texto em PDF (sem worker)
 */
function extractRawTextFromPdfArrayBuffer(buffer: ArrayBuffer): string {
  try {
    const bytes = new Uint8Array(buffer);
    let binaryString = '';
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binaryString += String.fromCharCode.apply(null, chunk as unknown as number[]);
    }

    const matches: string[] = [];

    const tjRegex = /\(([^)]+)\)\s*(?:Tj|'|")/g;
    let match: RegExpExecArray | null;
    while ((match = tjRegex.exec(binaryString)) !== null) {
      const clean = match[1].replace(/\\([()\\])/g, '$1').trim();
      if (clean.length > 1) {
        matches.push(clean);
      }
    }

    const tjArrayRegex = /\[([^\]]+)\]\s*TJ/g;
    while ((match = tjArrayRegex.exec(binaryString)) !== null) {
      const inner = match[1];
      const itemRegex = /\(([^)]+)\)/g;
      let itemMatch: RegExpExecArray | null;
      let line = '';
      while ((itemMatch = itemRegex.exec(inner)) !== null) {
        line += itemMatch[1].replace(/\\([()\\])/g, '$1') + ' ';
      }
      if (line.trim().length > 1) {
        matches.push(line.trim());
      }
    }

    return matches.join('\n');
  } catch (rawErr) {
    console.warn('Falha no extrator binário direto de PDF:', rawErr);
    return '';
  }
}

/**
 * Extrai texto completo de um arquivo PDF preservando quebras de linha e 2 colunas.
 */
export async function extractTextFromPdf(
  file: File,
  onProgress?: ExtractionProgressCallback
): Promise<string> {
  onProgress?.(15, `Iniciando leitura do PDF: ${file.name}...`);

  // NÍVEL 1: Endpoint rápido do backend com reconstrução de layout/colunas
  try {
    onProgress?.(25, 'Processando camadas de texto e colunas do PDF...');
    const base64Data = await fileToBase64(file);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch('/api/betron', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'extract-pdf',
        fileBase64: base64Data,
        fileName: file.name
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.text && typeof data.text === 'string' && data.text.trim().length > 20) {
        onProgress?.(75, `Texto extraído com sucesso (${data.numPages || 1} páginas)!`);
        return data.text.trim();
      }
    }
  } catch (apiErr) {
    console.warn('API /api/extract-pdf indisponível ou timeout, ativando leitor local de PDF:', apiErr);
  }

  // NÍVEL 2: Leitor PDF.js local no navegador com reconstrução de colunas
  const arrayBuffer = await file.arrayBuffer();
  let fullText = '';

  try {
    onProgress?.(35, 'Inicializando motor local de PDF...');
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      useSystemFonts: true,
      disableFontFace: true
    });

    const pdfDoc = await loadingTask.promise;
    const numPages = pdfDoc.numPages;

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const pageProgress = Math.round(35 + (pageNum / numPages) * 40);
      onProgress?.(pageProgress, `Lendo página ${pageNum} de ${numPages} do PDF...`);

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const pageText = reconstructBrowserPdfPageText(textContent.items as any[], viewport.width);
      if (pageText) {
        fullText += pageText + '\n\n';
      }
    }

    if (fullText.trim().length > 20) {
      onProgress?.(75, 'Texto do PDF lido com sucesso!');
      return fullText.trim();
    }
  } catch (pdfJsErr) {
    console.warn('PDF.js local falhou, ativando extrator binário direto de texto:', pdfJsErr);
  }

  // NÍVEL 3: Extrator binário direto de strings do PDF
  onProgress?.(65, 'Decodificando fluxos de texto diretamente do arquivo...');
  const directText = extractRawTextFromPdfArrayBuffer(arrayBuffer);
  if (directText.trim().length > 30) {
    onProgress?.(75, 'Texto extraído diretamente dos fluxos do documento!');
    return directText.trim();
  }

  return fullText.trim() || directText.trim();
}

/**
 * Executa OCR local via Tesseract em PDF escaneado (contingência quando multimodal remoto falhar)
 */
export async function extractOcrFromScannedPdf(
  file: File,
  onProgress?: ExtractionProgressCallback
): Promise<string> {
  if (typeof document === 'undefined') return '';
  try {
    onProgress?.(60, 'PDF escaneado. Executando reconhecimento OCR local...');
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDoc = await loadingTask.promise;
    const maxPagesToOcr = Math.min(pdfDoc.numPages, 4);
    let ocrCombinedText = '';

    for (let p = 1; p <= maxPagesToOcr; p++) {
      onProgress?.(
        Math.round(60 + (p / maxPagesToOcr) * 25),
        `Reconhecendo texto OCR na página ${p} de ${maxPagesToOcr}...`
      );
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const ocrResult = await Tesseract.recognize(canvas, 'por+eng');
        ocrCombinedText += ocrResult.data.text + '\n\n';
      }
    }
    return ocrCombinedText.trim();
  } catch (ocrErr) {
    console.warn('Falha no OCR das páginas do PDF:', ocrErr);
    return '';
  }
}

/**
 * Extrai texto de imagem usando OCR (Tesseract) como contingência local
 */
export async function extractTextFromImage(
  file: File,
  onProgress?: ExtractionProgressCallback
): Promise<string> {
  onProgress?.(25, 'Iniciando reconhecimento óptico (OCR) da imagem...');

  const result = await Tesseract.recognize(
    file,
    'por+eng',
    {
      logger: (m) => {
        if (m.status === 'recognizing text' && m.progress) {
          const pct = Math.round(25 + m.progress * 45);
          onProgress?.(pct, `OCR reconhecendo texto: ${Math.round(m.progress * 100)}%...`);
        }
      }
    }
  );

  return result.data.text.trim();
}

/**
 * Normaliza um objeto Exam (vindo do Gemini, do Betron ou do parser local)
 * garantindo limpeza de enunciados, opções A-E e validade do gabarito.
 */
export function normalizeClientExam(
  rawData: any,
  fileName: string,
  sourceType: 'pdf' | 'image',
  categoryHint?: ExamCategory,
  yearOptions?: {
    sourceText?: string;
    isCustomGenerated?: boolean;
    customCommand?: string;
    hasBinarySourceOnly?: boolean;
  }
): Exam {
  const cleanTitle = (fileName || 'Prova')
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]/g, ' ')
    .trim();

  const examId = `exam_${Date.now()}`;
  const validLetters = ['A', 'B', 'C', 'D', 'E'] as const;

  const rawQuestions = Array.isArray(rawData?.questions) ? rawData.questions : [];
  const questions: Question[] = rawQuestions.map((q: any, idx: number) => {
    const qNum = typeof q?.number === 'number' && q.number > 0 ? Math.round(q.number) : idx + 1;
    const rawOptions = Array.isArray(q?.options) ? q.options : [];

    const seen = new Set<string>();
    const validOptions: QuestionOption[] = [];

    for (let optIdx = 0; optIdx < rawOptions.length; optIdx++) {
      const opt = rawOptions[optIdx];
      const rawId = typeof opt?.id === 'string' ? opt.id.trim().toUpperCase() : validLetters[optIdx];
      const letterId = (validLetters.includes(rawId as any) ? rawId : validLetters[optIdx]) as
        | 'A'
        | 'B'
        | 'C'
        | 'D'
        | 'E'
        | undefined;
      if (!letterId || seen.has(letterId)) continue;

      const cleanOptText = String(opt?.text || '')
        .replace(/^(?:[\(\[]\s*[xX*]?\s*[\)\]]\s*)?(?:[\(\[]\s*[A-Ea-e]\s*[\)\]]|[A-Ea-e]\s*(?:\(\s*[xX*]?\s*\)|\[\s*[xX*]?\s*\])|[A-Ea-e]\s*[\)\]\.\-\:])\s+/, '')
        .replace(/\n*(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?[A-Ea-e]\)?[\s\S]*$/i, '')
        .replace(/\n*(?:Justificativa|Resolu[çc][ãa]o|Explica[çc][ãa]o)\s*[:\-–][\s\S]*$/i, '')
        .trim();

      if (cleanOptText) {
        seen.add(letterId);
        validOptions.push({ id: letterId, text: cleanOptText });
      }
    }

    validOptions.sort((a, b) => a.id.localeCompare(b.id));

    const isDiscursive = q?.type === 'discursive' || validOptions.length < 2;
    const validDifficulty = (['Fácil', 'Médio', 'Difícil'].includes(q?.difficulty)
      ? q.difficulty
      : 'Médio') as 'Fácil' | 'Médio' | 'Difícil';

    const cleanStem = String(q?.text || `Questão ${qNum}`)
      .replace(/^(?:QUEST[ÃA]O|ITEM|\#)\s*\d{1,3}[\.\-\:\)]*\s*/i, '')
      .replace(/\n*(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?[A-Ea-e]\)?[^\n]*/gi, '')
      .trim();

    let resolvedCorrectAnswer = String(q?.correctAnswer || '').trim();
    let answerVerified = typeof q?.answerVerified === 'boolean' ? q.answerVerified : true;

    if (!isDiscursive) {
      const candidate = resolvedCorrectAnswer.replace(/[^A-Ea-e]/g, '').slice(0, 1).toUpperCase();
      if (answerVerified && validOptions.some((o) => o.id === candidate)) {
        resolvedCorrectAnswer = candidate;
      } else {
        resolvedCorrectAnswer = '';
        answerVerified = false;
      }
    } else if (!resolvedCorrectAnswer || /^[A-Ea-e]$/.test(resolvedCorrectAnswer)) {
      resolvedCorrectAnswer = q?.explanation || 'Resposta fundamentada nos conceitos principais do conteúdo.';
    }

    const rawSubject = String(q?.subject || '').trim();
    const isGenericSubject =
      !rawSubject ||
      /^(conhecimentos gerais|conteudo da prova|conteúdo da prova|estudo dirigido|geral)$/i.test(rawSubject);
    const cleanContext = q?.contextText ? String(q.contextText).trim() : undefined;
    const resolvedSubject = isGenericSubject
      ? detectTopicAndSubject({
          topic: String(q?.topic || '').trim(),
          manualSubject: 'AUTO',
          materialText: `${cleanContext ? cleanContext + ' ' : ''}${cleanStem}`
        }).resolvedSubject
      : rawSubject;

    return {
      id: `${examId}_q${idx + 1}`,
      number: idx + 1,
      text: cleanStem || `Questão ${idx + 1}`,
      contextText: cleanContext,
      subject: resolvedSubject,
      topic: String(q?.topic || `Questão ${idx + 1}`).trim(),
      type: isDiscursive ? 'discursive' : 'multiple_choice',
      options: isDiscursive ? undefined : validOptions,
      correctAnswer: resolvedCorrectAnswer,
      answerVerified,
      expectedKeywords: Array.isArray(q?.expectedKeywords) ? q.expectedKeywords : [],
      explanation: String(
        q?.explanation ||
          (isDiscursive
            ? 'Critério de correção baseado nos conceitos centrais da questão.'
            : answerVerified
            ? `Alternativa correta: ${resolvedCorrectAnswer}.`
            : 'Gabarito oficial não localizado no documento.')
      ).trim(),
      difficulty: validDifficulty
    };
  });

  const resolvedCategory: ExamCategory =
    categoryHint && categoryHint !== 'Outro'
      ? categoryHint
      : (['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro'].includes(rawData?.category)
          ? rawData.category
          : 'ENEM');

  const resolvedTitle = String(rawData?.title || cleanTitle || 'Prova Interativa').trim();
  const uploadDate = new Date().toISOString().split('T')[0];

  return {
    id: examId,
    title: resolvedTitle,
    category: resolvedCategory,
    year: resolveAccurateExamYear({
      rawYear: rawData?.year,
      title: resolvedTitle,
      sourceFileName: fileName,
      uploadDate,
      id: examId,
      institution: String(rawData?.institution || 'Exame Estruturado').trim(),
      category: resolvedCategory,
      sourceText: yearOptions?.sourceText,
      isCustomGenerated: yearOptions?.isCustomGenerated,
      customCommand: yearOptions?.customCommand,
      hasBinarySourceOnly: yearOptions?.hasBinarySourceOnly
    }),
    institution: String(rawData?.institution || 'Exame Estruturado').trim(),
    totalQuestions: questions.length,
    durationMinutes: Math.max(30, questions.length * 3),
    questions,
    uploadDate,
    sourceFileName: fileName,
    sourceFileType: sourceType,
    parsedWithOCR: sourceType === 'image',
    status: 'pronto'
  };
}

/**
 * Processador principal de extração de questões do documento:
 * Conecta ao Gemini AI (/api/parse-exam) enviando texto ou arquivo multimodal (imagem/PDF escaneado)
 * para extrair/estruturar enunciados, alternativas A-E, discursivas e gabarito com alta precisão.
 */
export async function parseDocumentQuestions(
  rawText: string,
  fileName: string,
  sourceType: 'pdf' | 'image',
  onProgress?: ExtractionProgressCallback,
  extra?: ParseDocumentExtraOptions
): Promise<Exam> {
  onProgress?.(72, 'Conectando ao Betron para análise estruturada do conteúdo...');

  let lastRemoteError = '';
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 85000);

  try {
    onProgress?.(82, '✨ Betron estruturando enunciados, alternativas e gabarito...');

    const response = await fetch('/api/betron', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'parse-exam',
        text: rawText || '',
        fileName: fileName || 'prova.pdf',
        fileBase64: extra?.fileBase64,
        mimeType: extra?.mimeType,
        categoryHint: extra?.categoryHint
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);
    if (response.ok) {
      if (data && Array.isArray(data.questions) && data.questions.length > 0) {
        onProgress?.(95, `✨ Betron estruturou ${data.questions.length} questões com gabarito e justificativas!`);
        return normalizeClientExam(data, fileName, sourceType, extra?.categoryHint, {
          sourceText: rawText,
          hasBinarySourceOnly: Boolean(extra?.fileBase64) && (!rawText || rawText.trim().length < 25)
        });
      }
      lastRemoteError = 'O servidor não retornou questões válidas para este arquivo.';
    } else {
      lastRemoteError = String(
        data?.error || data?.details || `Não foi possível processar o arquivo (HTTP ${response.status}).`
      );
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    lastRemoteError =
      err?.name === 'AbortError'
        ? 'Tempo limite excedido ao processar a prova com o Betron.'
        : String(err?.message || 'Erro de conexão ao processar a prova.');
  }

  const hasExplicitExamShape =
    /(?:^|\n)\s*(?:QUEST[ÃA]O|ITEM)\s+\d{1,3}\b/i.test(rawText || '') &&
    /(?:^|\n)\s*(?:\(?A\)|A[\.\)])\s+\S+[\s\S]{0,600}(?:^|\n)\s*(?:\(?B\)|B[\.\)])\s+\S+/i.test(
      rawText || ''
    );

  if (hasExplicitExamShape && rawText.trim().length > 40) {
    onProgress?.(88, 'Segmentando questões e gabarito localmente...');
    const localExam = parseExtractedTextLocally(rawText, fileName, sourceType);
    if (extra?.categoryHint && extra.categoryHint !== 'Outro') {
      localExam.category = extra.categoryHint;
    }
    return localExam;
  }

  throw new Error(
    lastRemoteError || 'Não foi possível estruturar a prova com o Betron no momento. Tente novamente.'
  );
}

const INSTRUCTION_KEYWORDS = [
  'leia atentamente',
  'instruções seguintes',
  'instruções gerais',
  'instruções aos candidatos',
  'folha de respostas',
  'cartão-resposta',
  'caneta esferográfica',
  'tinta preta',
  'tinta azul',
  'fiscal de sala',
  'tempo de permanência',
  'tempo mínimo',
  'sob pena de eliminação',
  'este caderno contém',
  'transcreva a frase',
  'verifique se este caderno',
  'não dobre, não amasse',
  'não rasure',
  'rasure a folha',
  'preencha o cartão'
];

function isInstructionBlock(text: string): boolean {
  const lower = text.toLowerCase();
  return INSTRUCTION_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Extrai pares válidos de gabarito ao final do documento (ex: "1-B 2. C 03) D").
 * Exige separação explícita para evitar falsos positivos como "15 anos" -> "15-A".
 */
function extractTrailingGabaritoMap(text: string): {
  bodyText: string;
  answerMap: Record<number, string>;
} {
  const answerMap: Record<number, string> = {};
  const gabaritoMatch = text.match(
    /(?:^|\n)\s*(?:GABARITO(?:\s+OFICIAL)?|CHAVE\s+DE\s+RESPOSTAS?|RESPOSTAS?\s+OFICIAIS)\b[^\n]*([\s\S]*)$/i
  );

  if (!gabaritoMatch || gabaritoMatch.index === undefined) {
    return { bodyText: text, answerMap };
  }

  const bodyText = text.slice(0, gabaritoMatch.index).trim();
  const section = gabaritoMatch[1] || '';

  const pairRegex = /(?:^|[\s,;|])(?:Q(?:uest[ãa]o)?\s*)?(\d{1,3})\s*(?:[-–—.:\)\/]+|\s+)\s*\(?([A-Ea-e])\)?(?=\s|$|[,;|])/gi;
  let m: RegExpExecArray | null;
  while ((m = pairRegex.exec(section)) !== null) {
    const qNum = parseInt(m[1], 10);
    if (qNum >= 1 && qNum <= 200) {
      answerMap[qNum] = m[2].toUpperCase();
    }
  }

  // Suporta tabelas horizontais de gabarito (linha com números seguida de linha com letras A-E)
  const sectionLines = section.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < sectionLines.length - 1; i++) {
    const nums = sectionLines[i].match(/\b\d{1,3}\b/g);
    const lets = sectionLines[i + 1].match(/\b[A-Ea-e]\b/g);
    if (nums && lets && nums.length >= 2 && nums.length === lets.length) {
      for (let k = 0; k < nums.length; k++) {
        const qNum = parseInt(nums[k], 10);
        if (qNum >= 1 && qNum <= 200 && !answerMap[qNum]) {
          answerMap[qNum] = lets[k].toUpperCase();
        }
      }
    }
  }

  return { bodyText, answerMap };
}

/**
 * Identifica e extrai alternativas A-E de um bloco de questão validando a sequência a partir de 'A',
 * evitando truncamento de enunciado por letras soltas em frases (ex: "Vitamina A:", "e-mail", "(a)").
 */
function extractValidatedOptions(blockLines: string[]): {
  stemText: string;
  options: QuestionOption[];
  markedCorrect?: string;
} {
  interface CandidateMarker {
    lineIdx: number;
    charIdx: number;
    markerEndCharIdx: number;
    letter: 'A' | 'B' | 'C' | 'D' | 'E';
    isMarked: boolean;
    isLineStart: boolean;
  }

  const lineStartMarkerRegex = /^\s*(?:[\(\[]\s*([xX*✓✔])\s*[\)\]]\s*)?(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])\s*[\(\[]\s*([_xX*✓✔\s]*)\s*[\)\]]|[\(\[]\s*([_xX*✓✔\s]*)\s*[\)\]]\s*([A-Ea-e])|([A-Ea-e])\s*[\)\.\:\-–])\s+(.+)$/;
  const inlineMarkerRegex = /(?:^|\s)(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])\s*\(\s*\)|([A-Ea-e])\s*[\)])\s+(?=\S)/g;

  const fullText = blockLines.join('\n');
  const candidates: CandidateMarker[] = [];

  // 1. Coleta marcadores no início de linha (prioridade máxima)
  let offset = 0;
  for (let i = 0; i < blockLines.length; i++) {
    const line = blockLines[i];
    const lm = line.match(lineStartMarkerRegex);
    if (lm) {
      const letter = (lm[2] || lm[3] || lm[4] || lm[7] || lm[8]).toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
      const innerMark = (lm[1] || lm[5] || lm[6] || '').trim();
      const isMarked = /[xX*✓✔]/.test(innerMark);
      const restText = lm[9];
      const markerLen = line.length - restText.length;
      candidates.push({
        lineIdx: i,
        charIdx: offset,
        markerEndCharIdx: offset + markerLen,
        letter,
        isMarked,
        isLineStart: true
      });
    } else {
      // 2. Verifica múltiplos marcadores inline na mesma linha (ex: "A) sim   B) não   C) talvez")
      let im: RegExpExecArray | null;
      inlineMarkerRegex.lastIndex = 0;
      const lineCandidates: CandidateMarker[] = [];
      while ((im = inlineMarkerRegex.exec(line)) !== null) {
        const leadingSpaces = im[0].match(/^\s*/)?.[0].length || 0;
        const letter = (im[1] || im[2] || im[3] || im[4]).toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
        lineCandidates.push({
          lineIdx: i,
          charIdx: offset + im.index + leadingSpaces,
          markerEndCharIdx: offset + im.index + im[0].length,
          letter,
          isMarked: false,
          isLineStart: im.index + leadingSpaces === 0
        });
      }
      if (lineCandidates.length >= 2) {
        candidates.push(...lineCandidates);
      }
    }
    offset += line.length + 1;
  }

  if (candidates.length === 0) {
    return { stemText: fullText.trim(), options: [] };
  }

  // Encontra a melhor sequência válida começando em 'A' e progredindo ('A' -> 'B' -> ...)
  const expectedOrder = ['A', 'B', 'C', 'D', 'E'] as const;
  let bestSequence: CandidateMarker[] = [];

  for (let startIdx = 0; startIdx < candidates.length; startIdx++) {
    if (candidates[startIdx].letter !== 'A') continue;
    const seq: CandidateMarker[] = [candidates[startIdx]];
    let nextExpectedIdx = 1;

    for (let j = startIdx + 1; j < candidates.length && nextExpectedIdx < expectedOrder.length; j++) {
      if (candidates[j].letter === expectedOrder[nextExpectedIdx]) {
        seq.push(candidates[j]);
        nextExpectedIdx++;
      }
    }

    // Prefere sequências maiores (ou mais próximas do fim caso haja falso 'A' no enunciado)
    if (seq.length >= 2 && seq.length >= bestSequence.length) {
      bestSequence = seq;
    }
  }

  if (bestSequence.length < 2) {
    return { stemText: fullText.trim(), options: [] };
  }

  const firstMarker = bestSequence[0];
  const stemText = fullText.slice(0, firstMarker.charIdx).trim();
  const options: QuestionOption[] = [];
  let markedCorrect: string | undefined;

  for (let i = 0; i < bestSequence.length; i++) {
    const cur = bestSequence[i];
    const next = bestSequence[i + 1];
    const endIdx = next ? next.charIdx : fullText.length;
    const optText = fullText
      .slice(cur.markerEndCharIdx, endIdx)
      .replace(/\s*\n+\s*/g, ' ')
      .trim();

    options.push({
      id: cur.letter,
      text: optText || `Alternativa ${cur.letter}`
    });
    if (cur.isMarked && !markedCorrect) {
      markedCorrect = cur.letter;
    }
  }

  return { stemText, options, markedCorrect };
}

/**
 * Parser sintático educacional de alta precisão (local / fallback):
 * 1. Preserva todas as questões sem truncar por reinício de numeração
 * 2. Extrai Gabarito inline ou no final sem vazar para a última alternativa
 * 3. Valida sequência A->B->C->D->E para nunca quebrar enunciados com letras isoladas
 * 4. Converte anotações sem questões numeradas em questões estruturadas
 */
export function parseExtractedTextLocally(
  rawText: string,
  fileName: string,
  sourceType: 'pdf' | 'image'
): Exam {
  const cleanTitle = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]/g, ' ')
    .trim();

  const generatedId = `parsed_exam_${Date.now()}`;
  const { bodyText, answerMap } = extractTrailingGabaritoMap(rawText || '');

  const allLines = bodyText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Remove cabeçalho de título e instruções somente ANTES da primeira questão explícita
  let startIndex = 0;
  let customTitle = '';
  const qWordRegex = /^(?:QUEST[ÃA]O|ITEM|\#)\s*(\d{1,3})[\.\-\:\)]*\s*(.*)$/i;
  const qNumRegex = /^(\d{1,3})\s*[\.\-\)]\s+(.+)$/;

  for (let i = 0; i < Math.min(allLines.length, 25); i++) {
    const titleLine = allLines[i].match(/^T[íi]tulo\s*[:\-–]\s*(.+)$/i);
    if (titleLine) {
      customTitle = titleLine[1].trim();
      startIndex = i + 1;
      continue;
    }
    if (qWordRegex.test(allLines[i])) {
      startIndex = i;
      break;
    }
    if (isInstructionBlock(allLines[i])) {
      startIndex = i + 1;
    }
  }

  const lines = allLines.slice(startIndex);

  const rawBlocks: { number: number; lines: string[] }[] = [];
  let currentBlock: { number: number; lines: string[] } | null = null;

  for (const line of lines) {
    if (
      /^(?:P[áa]gina|P[áa]g\.?|\d+\s*\/\s*\d+)\b/i.test(line) ||
      /^(?:CADERNO\s+[A-Z0-9]+|PROVA\s+[A-Z0-9]+)$/i.test(line)
    ) {
      continue;
    }

    const headerMatch = line.match(qWordRegex);
    const numMatch = headerMatch ? null : line.match(qNumRegex);

    if (headerMatch) {
      const parsedNum = parseInt(headerMatch[1], 10);
      const restOfLine = headerMatch[2]?.trim() || '';
      if (parsedNum >= 1 && parsedNum <= 200) {
        if (currentBlock && currentBlock.lines.length > 0) {
          rawBlocks.push(currentBlock);
        }
        currentBlock = {
          number: parsedNum,
          lines: restOfLine ? [restOfLine] : []
        };
        continue;
      }
    } else if (numMatch) {
      const parsedNum = parseInt(numMatch[1], 10);
      const restOfLine = numMatch[2]?.trim() || '';
      const hasOptionsInCurrent = currentBlock
        ? currentBlock.lines.filter((l) => /^\s*(?:\(?[A-Ea-e]\)|[A-Ea-e]\s*[\)\.\:\-])\s+/.test(l)).length >= 2
        : true;
      const hasEmbeddedSubOne = currentBlock
        ? currentBlock.lines.some((l) => /^\s*1\s*[\.\-\)]\s+/.test(l))
        : false;
      const isLikelySubList =
        currentBlock !== null &&
        !hasOptionsInCurrent &&
        (parsedNum !== currentBlock.number + 1 || hasEmbeddedSubOne || currentBlock.lines.length === 0);

      if (parsedNum >= 1 && parsedNum <= 200 && !isLikelySubList) {
        if (currentBlock && currentBlock.lines.length > 0) {
          rawBlocks.push(currentBlock);
        }
        currentBlock = {
          number: parsedNum,
          lines: restOfLine ? [restOfLine] : []
        };
        continue;
      }
    }

    if (currentBlock) {
      currentBlock.lines.push(line);
    }
  }

  if (currentBlock && currentBlock.lines.length > 0) {
    rawBlocks.push(currentBlock);
  }

  const hasExplicitExamMarkers = rawBlocks.some((block) =>
    block.lines.some((l) =>
      /^(?:Gabarito(?:\s+Oficial)?|Resposta(?:\s+correta)?|Alternativa\s+correta|Tipo\s*[:\-–]\s*Discursiva|Espelho\s+de\s+Resposta)\b/i.test(
        l
      ) || /^\s*(?:\(?[A-Ea-e]\)|[A-Ea-e]\s*[\)\.\:\-–])\s+/.test(l)
    )
  );
  const looksLikeBetronSummary =
    /^T[íi]tulo\s*[:\-–]\s*Resumo\b/i.test(rawText.trim()) ||
    /\n\s*Vis[ãa]o\s+Geral\s*:/i.test(rawText) ||
    (!hasExplicitExamMarkers && rawBlocks.every((b) => !qWordRegex.test(b.lines[0] || '') && b.lines.length <= 2));

  const validQuestionBlocks = looksLikeBetronSummary
    ? []
    : rawBlocks.filter(
        (block) => block.lines.length > 0 && !isInstructionBlock(block.lines.join(' '))
      );

  if (validQuestionBlocks.length === 0) {
    throw new Error(
      'O conteúdo informado não possui questões estruturadas identificáveis. Tente novamente quando o Betron estiver disponível.'
    );
  }

  const questions: Question[] = validQuestionBlocks.map((block, idx) => {
    const originalNum = block.number || idx + 1;
    const finalNumber = idx + 1;

    let contextText = '';
    let inlineAnswer = '';
    let inlineExplanation = '';
    let isExplicitDiscursive = false;
    let discursiveMirror = '';
    const expectedKeywords: string[] = [];
    const contentLines: string[] = [];

    for (const line of block.lines) {
      const ctxMatch = line.match(/^(?:Texto\s+(?:de\s+Apoio|Base)|Texto\s+Motivador)\s*[:\-–]\s*(.+)$/i);
      if (ctxMatch) {
        contextText = ctxMatch[1].trim();
        continue;
      }
      const gabMatch = line.match(/^(?:Gabarito(?:\s+Oficial)?|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?([A-Ea-e])\)?\.?\s*$/i);
      if (gabMatch) {
        inlineAnswer = gabMatch[1].toUpperCase();
        continue;
      }
      const justMatch = line.match(/^(?:Justificativa|Resolu[çc][ãa]o|Explica[çc][ãa]o|Coment[áa]rio)\s*[:\-–]\s*(.+)$/i);
      if (justMatch) {
        inlineExplanation = justMatch[1].trim();
        continue;
      }
      if (/^Tipo\s*[:\-–]\s*Discursiva/i.test(line)) {
        isExplicitDiscursive = true;
        continue;
      }
      const mirrorMatch = line.match(/^(?:Espelho\s+de\s+Resposta|Padr[ãa]o\s+de\s+Resposta)\s*[:\-–]\s*(.+)$/i);
      if (mirrorMatch) {
        isExplicitDiscursive = true;
        discursiveMirror = mirrorMatch[1].trim();
        continue;
      }
      const kwMatch = line.match(/^Palavras[- ]chave\s*[:\-–]\s*(.+)$/i);
      if (kwMatch) {
        kwMatch[1]
          .split(/[,;]/)
          .map((k) => k.trim())
          .filter(Boolean)
          .forEach((k) => expectedKeywords.push(k));
        continue;
      }
      contentLines.push(line);
    }

    const { stemText, options, markedCorrect } = isExplicitDiscursive
      ? { stemText: contentLines.join('\n').trim(), options: [], markedCorrect: undefined }
      : extractValidatedOptions(contentLines);

    const isMultipleChoice = !isExplicitDiscursive && options.length >= 2;
    let cleanStem = stemText.replace(/^(?:QUEST[ÃA]O|ITEM|\#)?\s*\d{1,3}[\.\-\:\)]*\s*/i, '').trim();
    if (!cleanStem || cleanStem.length < 3) {
      cleanStem = `Questão ${finalNumber}: Analise as alternativas e assinale a opção correta.`;
    }

    const explicitLetter =
      inlineAnswer || markedCorrect || answerMap[originalNum] || answerMap[finalNumber] || '';
    const hasVerifiedKey = Boolean(explicitLetter && options.some((o) => o.id === explicitLetter));
    const validChosen = hasVerifiedKey ? explicitLetter : '';
    const subjectDetect = detectTopicAndSubject({
      topic: cleanStem,
      manualSubject: 'AUTO',
      materialText: `${contextText ? contextText + ' ' : ''}${cleanStem}`
    });

    return {
      id: `${generatedId}_q${finalNumber}`,
      number: finalNumber,
      text: cleanStem,
      ...(contextText ? { contextText } : {}),
      type: isMultipleChoice ? 'multiple_choice' : 'discursive',
      options: isMultipleChoice ? options : undefined,
      correctAnswer: isMultipleChoice
        ? validChosen
        : discursiveMirror || inlineExplanation || 'Resposta discursiva a ser avaliada por palavras-chave.',
      answerVerified: isMultipleChoice ? hasVerifiedKey : true,
      expectedKeywords,
      subject: subjectDetect.resolvedSubject,
      topic: subjectDetect.cleanTopic || `Questão ${finalNumber}`,
      explanation:
        inlineExplanation ||
        (isMultipleChoice
          ? hasVerifiedKey
            ? `Gabarito identificado: Alternativa (${validChosen}).`
            : 'Gabarito oficial não localizado no documento.'
          : discursiveMirror || 'Critério de correção discursiva baseado no padrão de resposta.'),
      difficulty: 'Médio'
    };
  });

  const localTitle = customTitle || (cleanTitle ? `Prova: ${cleanTitle}` : 'Prova Extraída do Documento');
  const localUploadDate = new Date().toISOString().split('T')[0];

  return {
    id: generatedId,
    title: localTitle,
    category: 'Outro',
    year: resolveAccurateExamYear({
      title: localTitle,
      sourceFileName: fileName,
      uploadDate: localUploadDate,
      id: generatedId,
      institution: 'Arquivo Pessoal',
      category: 'Outro',
      sourceText: rawText
    }),
    institution: 'Arquivo Pessoal',
    totalQuestions: questions.length,
    durationMinutes: Math.max(15, questions.length * 4),
    uploadDate: localUploadDate,
    sourceFileName: fileName,
    sourceFileType: sourceType,
    parsedWithOCR: sourceType === 'image',
    status: 'pronto',
    questions
  };
}
