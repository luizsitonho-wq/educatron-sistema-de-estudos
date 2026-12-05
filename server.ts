import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import {
  detectBetronMode,
  extractRequestedQuestionCount,
  validateBetronQuestoes,
  mapQuestoesToStructuredExam,
  formatQuestoesAsCanonicalText,
  buildExamFromTrailActivityItems,
  enforceStructuredExamConstraints
} from './src/services/betronExamUtils';
import {
  sanitizeEducationalMaterial,
  detectTopicAndSubject,
  normalizeLookupText
} from './src/services/topicSubjectDetector';
import {
  cleanSummaryPromptTopic,
  normalizeSummaryPayload
} from './src/services/betronSummaryUtils';
import {
  extractExplicitExamYearFromLabel,
  extractExplicitExamYearFromTextHeader,
  resolveAccurateExamYear
} from './src/utils/examYear';

dotenv.config();

const app = express();
const PORT = 3000;

app.use((req: any, _res, next) => {
  if (typeof req.body === 'string' && req.body.trim().startsWith('{')) {
    try {
      req.body = JSON.parse(req.body);
    } catch {
      // Deixa o middleware express.json lidar se necessário
    }
  }
  if (req.body !== undefined && req._body === undefined) {
    req._body = true;
  }
  next();
});
app.use(express.json({ limit: '100mb' }));

function createAiClient(apiKey: string, timeoutMs = 45000) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

function safeParseModelJson<T = any>(rawText: string): T {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('JSON inválido retornado pelo modelo.');
  }
}

const delayMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransientGeminiError(err: any): boolean {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    /"code":\s*(?:503|429|500|502|504)/.test(msg) ||
    /\b(?:UNAVAILABLE|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|high demand|ECONNRESET|ETIMEDOUT|fetch failed)\b/i.test(msg)
  );
}

function extractGeminiErrorDetails(err: any): {
  httpStatus: number;
  userMessage: string;
  isHighDemand: boolean;
  isQuota: boolean;
  isAuthError: boolean;
  isTimeout: boolean;
} {
  const rawMsg = String(err?.message || err || '');
  const statusNum = Number(err?.status || err?.code || 0);
  const isHighDemand =
    statusNum === 503 ||
    /"code":\s*503/.test(rawMsg) ||
    /\bUNAVAILABLE\b|high demand/i.test(rawMsg);
  const isQuota =
    statusNum === 429 ||
    /"code":\s*429/.test(rawMsg) ||
    /\bRESOURCE_EXHAUSTED\b/i.test(rawMsg);
  const isAuthError =
    statusNum === 403 ||
    /"code":\s*403/.test(rawMsg) ||
    /\b(?:PERMISSION_DENIED|API_KEY_INVALID|UNAUTHENTICATED)\b|API key not valid|API key expired/i.test(rawMsg);
  const isInvalidArgument =
    !isAuthError &&
    (statusNum === 400 ||
      /"code":\s*400/.test(rawMsg) ||
      /\bINVALID_ARGUMENT\b|Unable to process input image|Request payload size exceeds/i.test(rawMsg));
  const isTimeout =
    statusNum === 504 ||
    /Tempo limite|DEADLINE_EXCEEDED|AbortError|timed out/i.test(rawMsg);

  if (isHighDemand) {
    return {
      httpStatus: 503,
      userMessage:
        'O servidor de IA está com alta demanda temporária (503). Aguarde alguns segundos e clique para tentar novamente.',
      isHighDemand: true,
      isQuota: false,
      isAuthError: false,
      isTimeout: false
    };
  }
  if (isQuota) {
    return {
      httpStatus: 429,
      userMessage:
        'Limite temporário de requisições da API de IA atingido (429). Aguarde alguns segundos e tente novamente.',
      isHighDemand: false,
      isQuota: true,
      isAuthError: false,
      isTimeout: false
    };
  }
  if (isAuthError) {
    return {
      httpStatus: 403,
      userMessage:
        'A chave da API Gemini está inválida ou sem permissão. Verifique a configuração em Settings > Secrets.',
      isHighDemand: false,
      isQuota: false,
      isAuthError: true,
      isTimeout: false
    };
  }
  if (isInvalidArgument) {
    return {
      httpStatus: 400,
      userMessage:
        'Um dos arquivos enviados tem formato incompatível ou excede o tamanho aceito. Prefira fotos JPG/PNG/WEBP ou envie em lotes menores.',
      isHighDemand: false,
      isQuota: false,
      isAuthError: false,
      isTimeout: false
    };
  }
  if (isTimeout) {
    return {
      httpStatus: 504,
      userMessage:
        'O processamento demorou mais que o esperado (tempo limite). Tente novamente ou divida materiais muito grandes em lotes menores.',
      isHighDemand: false,
      isQuota: false,
      isAuthError: false,
      isTimeout: true
    };
  }
  return {
    httpStatus: 502,
    userMessage: rawMsg || 'Não foi possível concluir a geração com o modelo de IA.',
    isHighDemand: false,
    isQuota: false,
    isAuthError: false,
    isTimeout: false
  };
}

async function generateWithFallback(
  ai: GoogleGenAI,
  contents: any,
  baseConfig: Record<string, any>,
  preferFastModel = false
) {
  const models = preferFastModel
    ? ['gemini-3.5-flash-lite', 'gemini-4-hydrogen']
    : ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

  const retiredModels = new Set<string>();
  let lastError: any = null;
  const maxRounds = 2;

  for (let round = 1; round <= maxRounds; round++) {
    const activeModels = models.filter((m) => !retiredModels.has(m));
    for (let i = 0; i < activeModels.length; i++) {
      const model = activeModels[i];
      const perModelConfig: Record<string, any> = { ...baseConfig };
      delete perModelConfig.thinkingConfig;

      try {
        return await ai.models.generateContent({
          model,
          contents,
          config: perModelConfig
        });
      } catch (err: any) {
        lastError = err;
        if (isModelPermanent404Error(err)) {
          retiredModels.add(model);
        }
        if (isModelSwitchableError(err) || isTransientGeminiError(err)) {
          const status = err?.status || err?.code || '';
          console.info(
            `Rodada ${round}/${maxRounds}: falha em ${model}${status ? ` (status ${status})` : ''}, tentando alternativa.`
          );
          continue;
        }
        throw err;
      }
    }

    if (round < maxRounds && activeModels.length > 0 && isTransientGeminiError(lastError)) {
      await delayMs(1100 * round + Math.floor(Math.random() * 450));
    } else {
      break;
    }
  }

  throw lastError || new Error('Nenhum modelo Gemini disponível.');
}

/**
 * Reconstructs readable lines from PDF.js text items, respecting line breaks (Y-axis)
 * and detecting 2-column layouts common in ENEM/vestibular exams.
 */
function reconstructPdfPageText(items: any[], pageWidth: number): string {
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

  const formatColumnLines = (colItems: typeof positioned): string => {
    if (colItems.length === 0) return '';
    // Sort top-to-bottom (Y descending), then left-to-right (X ascending)
    const sorted = [...colItems].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 4.5) return b.y - a.y;
      return a.x - b.x;
    });

    const lines: string[] = [];
    let currentLineItems: typeof positioned = [];
    let currentY = sorted[0].y;

    for (const item of sorted) {
      if (Math.abs(item.y - currentY) > 4.5) {
        currentLineItems.sort((a, b) => a.x - b.x);
        lines.push(joinLineItems(currentLineItems));
        currentLineItems = [item];
        currentY = item.y;
      } else {
        currentLineItems.push(item);
      }
    }
    if (currentLineItems.length > 0) {
      currentLineItems.sort((a, b) => a.x - b.x);
      lines.push(joinLineItems(currentLineItems));
    }

    return lines.filter(Boolean).join('\n');
  };

  if (isTwoColumn) {
    const leftText = formatColumnLines(leftItems);
    const rightText = formatColumnLines(rightItems);
    return [leftText, rightText].filter(Boolean).join('\n\n');
  }

  return formatColumnLines(positioned);
}

function joinLineItems(items: { str: string; x: number; w: number }[]): string {
  let out = '';
  let prevEnd = -1;
  for (const item of items) {
    const text = item.str.trim();
    if (!text) continue;
    if (out.length === 0) {
      out = text;
    } else if (item.x - prevEnd > 2 || (!out.endsWith('-') && !/^[,.;:!?)\]]/.test(text))) {
      out += ' ' + text;
    } else {
      out += text;
    }
    prevEnd = item.x + item.w;
  }
  return out.trim();
}

/**
 * Extracts explicit answer keys ("Gabarito") across the entire raw document
 * so long PDFs don't lose last-page answer keys when sliced.
 */
function extractAnswerKeySectionAndMap(fullText: string): {
  rawGabaritoSection: string;
  answerMap: Record<number, string>;
} {
  const answerMap: Record<number, string> = {};
  if (!fullText) return { rawGabaritoSection: '', answerMap };

  // Find trailing / dedicated Gabarito section
  const gabaritoHeadingMatch = fullText.match(
    /(?:^|\n)\s*(?:GABARITO(?:\s+OFICIAL)?|CHAVE\s+DE\s+RESPOSTAS?|RESPOSTAS?\s+OFICIAIS)\b[^\n]*([\s\S]*)$/i
  );
  const rawGabaritoSection = gabaritoHeadingMatch ? gabaritoHeadingMatch[0].trim() : '';

  if (gabaritoHeadingMatch && gabaritoHeadingMatch[1]) {
    const pairRegex = /(?:^|[\s,;|])(?:Q(?:uest[ãa]o)?\s*)?(\d{1,3})\s*(?:[-–—.:\)\/]+|\s+)\s*\(?([A-Ea-e])\)?(?=\s|$|[,;|])/gi;
    let m: RegExpExecArray | null;
    while ((m = pairRegex.exec(gabaritoHeadingMatch[1])) !== null) {
      const qNum = parseInt(m[1], 10);
      if (qNum >= 1 && qNum <= 200) {
        answerMap[qNum] = m[2].toUpperCase();
      }
    }

    const sectionLines = gabaritoHeadingMatch[1].split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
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
  }

  // Also check explicit inline per-question Gabarito markers:
  // e.g. "Questão 3 ... Gabarito: C"
  const questionSegments = fullText.split(/(?=(?:^|\n)\s*(?:QUEST[ÃA]O|ITEM)\s+\d{1,3}\b)/i);
  for (const seg of questionSegments) {
    const qNumMatch = seg.match(/^\s*(?:QUEST[ÃA]O|ITEM)\s+(\d{1,3})\b/i);
    if (!qNumMatch) continue;
    const qNum = parseInt(qNumMatch[1], 10);
    const inlineAns = seg.match(
      /(?:^|\n)\s*(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?([A-Ea-e])\)?(?=\s|$|\.|,)/i
    );
    if (inlineAns && qNum >= 1 && qNum <= 200) {
      answerMap[qNum] = inlineAns[1].toUpperCase();
    }
  }

  return { rawGabaritoSection, answerMap };
}

/**
 * Strips any leaked option prefixes or inline Gabarito annotations and ensures
 * strict consistency between question type, options, and correctAnswer.
 */
function normalizeExamPayload(
  rawExam: any,
  sourceText = '',
  fileName = 'prova.pdf',
  yearOptions?: {
    isCustomGenerated?: boolean;
    customCommand?: string;
    hasBinarySourceOnly?: boolean;
  }
) {
  const validLetters = ['A', 'B', 'C', 'D', 'E'] as const;
  const { answerMap } = extractAnswerKeySectionAndMap(sourceText);

  const cleanTitle = (fileName || 'Prova')
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]/g, ' ')
    .trim();

  const rawQuestions = Array.isArray(rawExam?.questions) ? rawExam.questions : [];
  const normalizedQuestions = rawQuestions
    .map((q: any, idx: number) => {
      const qNum = typeof q?.number === 'number' && q.number > 0 ? Math.round(q.number) : idx + 1;

      let cleanText = String(q?.text || '')
        .replace(/^(?:QUEST[ÃA]O|ITEM|\#)\s*\d{1,3}[\.\-\:\)]*\s*/i, '')
        .replace(/\n*(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?[A-Ea-e]\)?[^\n]*/gi, '')
        .trim();

      const cleanContext = q?.contextText ? String(q.contextText).trim() : undefined;

      // Normalize options if present
      const rawOpts = Array.isArray(q?.options) ? q.options : [];
      const seen = new Set<string>();
      const cleanedOpts: { id: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[] = [];

      for (let i = 0; i < rawOpts.length; i++) {
        const opt = rawOpts[i];
        const rawId = typeof opt?.id === 'string' ? opt.id.trim().toUpperCase() : validLetters[i];
        const letter = (validLetters.includes(rawId as any) ? rawId : validLetters[i]) as
          | 'A'
          | 'B'
          | 'C'
          | 'D'
          | 'E'
          | undefined;

        if (!letter || seen.has(letter)) continue;

        let optText = String(opt?.text || '')
          .replace(/^(?:[\(\[]\s*[xX*]?\s*[\)\]]\s*)?(?:[\(\[]\s*[A-Ea-e]\s*[\)\]]|[A-Ea-e]\s*(?:\(\s*[xX*]?\s*\)|\[\s*[xX*]?\s*\])|[A-Ea-e]\s*[\)\]\.\-\:])\s+/, '')
          .replace(/\n*(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?[A-Ea-e]\)?[\s\S]*$/i, '')
          .replace(/\n*(?:Justificativa|Resolu[çc][ãa]o|Explica[çc][ãa]o)\s*[:\-–][\s\S]*$/i, '')
          .trim();

        if (optText) {
          seen.add(letter);
          cleanedOpts.push({ id: letter, text: optText });
        }
      }

      cleanedOpts.sort((a, b) => a.id.localeCompare(b.id));

      const isDiscursive = q?.type === 'discursive' || cleanedOpts.length < 2;

      if (!cleanText) {
        cleanText = `Questão ${qNum}`;
      }

      let correctAnswer = String(q?.correctAnswer || '').trim();
      let answerVerified = typeof q?.answerVerified === 'boolean' ? q.answerVerified : true;

      if (!isDiscursive) {
        const mappedKey = answerMap[qNum];
        const candidateFromModel = correctAnswer.replace(/[^A-Ea-e]/g, '').slice(0, 1).toUpperCase();
        if (mappedKey && cleanedOpts.some((o) => o.id === mappedKey)) {
          correctAnswer = mappedKey;
          answerVerified = true;
        } else if (answerVerified && cleanedOpts.some((o) => o.id === candidateFromModel)) {
          correctAnswer = candidateFromModel;
        } else {
          correctAnswer = '';
          answerVerified = false;
        }
      } else {
        if (!correctAnswer || /^[A-Ea-e]$/.test(correctAnswer)) {
          correctAnswer = q?.explanation || 'Resposta dissertativa fundamentada nos conceitos centrais da questão.';
        }
      }

      const validDifficulty = ['Fácil', 'Médio', 'Difícil'].includes(q?.difficulty)
        ? q.difficulty
        : 'Médio';

      const rawSubject = String(q?.subject || '').trim();
      const isGenericSubject =
        !rawSubject ||
        /^(conhecimentos gerais|conteudo da prova|conteúdo da prova|estudo dirigido|geral)$/i.test(rawSubject);
      const resolvedSubject = isGenericSubject
        ? detectTopicAndSubject({
            topic: String(q?.topic || '').trim(),
            manualSubject: 'AUTO',
            materialText: `${cleanContext ? cleanContext + ' ' : ''}${cleanText}`
          }).resolvedSubject
        : rawSubject;

      return {
        number: qNum,
        text: cleanText,
        ...(cleanContext ? { contextText: cleanContext } : {}),
        type: isDiscursive ? 'discursive' : 'multiple_choice',
        options: isDiscursive ? [] : cleanedOpts,
        correctAnswer,
        answerVerified,
        expectedKeywords: Array.isArray(q?.expectedKeywords)
          ? q.expectedKeywords.map((k: any) => String(k).trim()).filter(Boolean)
          : [],
        subject: resolvedSubject,
        topic: String(q?.topic || `Questão ${qNum}`).trim(),
        explanation: String(
          q?.explanation ||
            (isDiscursive
              ? 'Critério de correção baseado nos conceitos fundamentais do tema.'
              : answerVerified
              ? `Alternativa correta: ${correctAnswer}.`
              : 'Gabarito oficial não localizado no documento.')
        ).trim(),
        difficulty: validDifficulty
      };
    })
    .filter((q: any) => q.text && q.text.length > 2);

  const validCategory = ['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro'].includes(rawExam?.category)
    ? rawExam.category
    : 'ENEM';

  const currentYear = new Date().getFullYear();
  let resolvedTitle = String(rawExam?.title || (cleanTitle ? `Prova: ${cleanTitle}` : 'Simulado Estruturado')).trim();
  const hasExplicitInputYear = Boolean(
    extractExplicitExamYearFromLabel(fileName) ||
      extractExplicitExamYearFromLabel(yearOptions?.customCommand) ||
      extractExplicitExamYearFromTextHeader(sourceText)
  );
  if (yearOptions?.isCustomGenerated && !hasExplicitInputYear) {
    resolvedTitle = resolvedTitle
      .replace(new RegExp(`\\b(199\\d|20[0-2]\\d)\\b`, 'g'), (match) =>
        Number(match) < currentYear ? String(currentYear) : match
      )
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  const resolvedYear = resolveAccurateExamYear({
    rawYear: rawExam?.year,
    title: resolvedTitle,
    sourceFileName: fileName,
    institution: rawExam?.institution,
    category: validCategory,
    sourceText,
    hasBinarySourceOnly: yearOptions?.hasBinarySourceOnly,
    isCustomGenerated: yearOptions?.isCustomGenerated,
    customCommand: yearOptions?.customCommand
  });

  return {
    title: resolvedTitle,
    category: validCategory,
    institution: String(rawExam?.institution || 'Exame Estruturado').trim(),
    year: resolvedYear,
    questions: normalizedQuestions
  };
}

/**
 * Formats a normalized structured exam into clean canonical text for display/copying/Module 1.
 */
function formatStructuredExamAsCanonicalText(exam: ReturnType<typeof normalizeExamPayload>): string {
  const blocks = exam.questions.map((q: any, idx: number) => {
    const num = q.number || idx + 1;
    const lines: string[] = [`Questão ${num}`];
    if (q.contextText) {
      lines.push(`Texto de Apoio: ${q.contextText}`);
    }
    lines.push(q.text);
    if (q.type === 'multiple_choice' && Array.isArray(q.options) && q.options.length > 0) {
      for (const opt of q.options) {
        lines.push(`${opt.id}) ${opt.text}`);
      }
      lines.push(`Gabarito: ${q.correctAnswer}`);
    } else {
      lines.push('Tipo: Discursiva');
      lines.push(`Espelho de Resposta: ${q.correctAnswer}`);
      if (Array.isArray(q.expectedKeywords) && q.expectedKeywords.length > 0) {
        lines.push(`Palavras-chave: ${q.expectedKeywords.join(', ')}`);
      }
    }
    if (q.explanation) {
      lines.push(`Justificativa: ${q.explanation}`);
    }
    return lines.join('\n');
  });

  const header = exam.title ? `Título: ${exam.title}\n\n` : '';
  return header + blocks.join('\n\n');
}

async function extractPdfTextFromBase64Server(
  fileBase64: string
): Promise<{ text: string; numPages: number }> {
  const cleanB64 = String(fileBase64 || '').includes(',')
    ? String(fileBase64).split(',')[1].trim()
    : String(fileBase64 || '').trim();
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const buffer = Buffer.from(cleanB64, 'base64');
  const uint8Array = new Uint8Array(buffer);

  const loadingTask = pdfjs.getDocument({
    data: uint8Array,
    useSystemFonts: true,
    disableFontFace: true
  });

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  let fullText = '';

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const pageText = reconstructPdfPageText(textContent.items as any[], viewport.width);
    if (pageText) {
      fullText += pageText + '\n\n';
    }
  }

  return { text: fullText.trim(), numPages };
}

// Rota de API de extração rápida de PDF via pdfjs legado (com preservação de quebras de linha e 2 colunas)
app.post('/api/extract-pdf', async (req, res) => {
  const { fileBase64, fileName } = req.body;

  if (!fileBase64 || typeof fileBase64 !== 'string') {
    return res.status(400).json({ error: 'Nenhum conteúdo base64 de PDF recebido.' });
  }

  try {
    const { text, numPages } = await extractPdfTextFromBase64Server(fileBase64);

    return res.json({
      success: true,
      text,
      numPages,
      fileName: fileName || 'documento.pdf'
    });
  } catch (error: any) {
    console.error('Erro na extração server-side de PDF:', error);
    return res.status(500).json({ error: 'Falha ao extrair texto do PDF: ' + error.message });
  }
});

// Rota de API para parsing inteligente de provas, PDFs escaneados, imagens e anotações com Gemini AI
app.post('/api/parse-exam', async (req, res) => {
  const { text = '', fileName = 'prova.pdf', fileBase64, mimeType, categoryHint } = req.body;

  const hasText = typeof text === 'string' && text.trim().length >= 15;
  const hasBinaryFile =
    typeof fileBase64 === 'string' &&
    fileBase64.length > 50 &&
    typeof mimeType === 'string' &&
    (mimeType.startsWith('image/') || mimeType === 'application/pdf');

  if (!hasText && !hasBinaryFile) {
    return res.status(400).json({ error: 'Texto da prova/anotações ou arquivo válido não fornecido.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    if (hasText && !hasBinaryFile) {
      const localParsed = parseExamTextLocallyServer(text);
      return res.json({
        ...localParsed.normalized,
        usedFallback: true
      });
    }
    return res.status(503).json({ error: 'GEMINI_API_KEY não configurada ou é placeholder.' });
  }

  try {
    const ai = createAiClient(apiKey, 55000);
    const { rawGabaritoSection } = hasText
      ? extractAnswerKeySectionAndMap(text)
      : { rawGabaritoSection: '' };

    const currentYear = new Date().getFullYear();
    const promptText = `Você é um professor catedrático e examinador sênior de bancas de vestibulares e concursos públicos do Brasil (ENEM, FUVEST, UNICAMP, VUNESP, CEBRASPE, FGV, FCC).
Ano atual do sistema: ${currentYear}.
Sua missão é converter com MÁXIMA PRECISÃO PEDAGÓGICA o material enviado (${fileName}${categoryHint ? ` | Categoria sugerida: ${categoryHint}` : ''}) em um exame estruturado completo para estudo interativo.
Sobre o campo "year": extraia o ano oficial da edição da prova apenas se ele estiver explicitamente informado no cabeçalho/título/nome do arquivo (${fileName}); caso seja um resumo, apostila ou prova sem ano explícito, use obrigatoriamente ${currentYear}.

IDENTIFICAÇÃO AUTOMÁTICA DO TIPO DE MATERIAL:
- CASO A (PROVA, SIMULADO, LISTA DE QUESTÕES OU TEXTO GERADO PELO BETRON):
  Se o material já contém questões (numeradas ou com alternativas A-E), EXTRAIA TODAS AS QUESTÕES PRESENTES NO MATERIAL (não omita questões se couberem; preserve fielmente a ordem e os números originais).
- CASO B (ANOTAÇÕES DE AULA, RESUMOS, ROTEIROS OU TEXTOS TEÓRICOS SEM QUESTÕES PRONTAS):
  Se o material for composto por anotações de estudo ou resumo sem questões prontas, ELABORE uma prova completa e bem dosada (entre 5 e 10 questões de alta qualidade, combinando múltipla escolha A–E e discursivas quando pertinente) cobrindo fielmente os conceitos do material enviado, com gabarito oficial rigorosamente verificado e explicação didática.

DIRETRIZES RIGOROSAS DE EXTRAÇÃO E ESTRUTURAÇÃO:

1. FILTRAGEM CIRÚRGICA DE RUÍDO:
   - Elimine cabeçalhos institucionais, avisos de fiscais de sala, códigos de barra, paginações, marcas d'água e instruções de capa ("LEIA ATENTAMENTE", "Duração da prova", "Cartão-resposta", etc.).
   - Remova linhas de "Gabarito:", "Resposta:" ou "Justificativa:" de dentro do enunciado ou da última alternativa (extraia esses dados exclusivamente para 'correctAnswer' e 'explanation').

2. SEPARAÇÃO PRECISA ENTRE TEXTO-BASE ('contextText') E ENUNCIADO ('text'):
   - Se a questão traz um texto literário, notícia, citação, tabela ou situação-problema preliminar antes do comando da pergunta, coloque esse texto motivador em 'contextText'.
   - Coloque em 'text' o enunciado/comando claro da questão, SEM repetir o número ("Questão 1:") e SEM incluir as alternativas no texto do enunciado.

3. ALTERNATIVAS ('options') E CLASSIFICAÇÃO ('type'):
   - MÚLTIPLA ESCOLHA ('multiple_choice'):
     * 'options': cada item com 'id' exatamente 'A', 'B', 'C', 'D' ou 'E'.
     * 'text' da alternativa deve ser 100% LIMPO: remova quaisquer prefixos como "A)", "(A)", "[A]", "a.", "A -", "A()", "() A", "[x]".
     * NUNCA trunque enunciados quando houver letras isoladas no meio de frases (ex: "vitamina A:", "e-mail", "(a)").
   - DISCURSIVA ('discursive'):
     * Use quando a questão for aberta (sem alternativas A–E) ou marcada como discursiva/dissertativa.
     * 'options': lista vazia ([]).
     * 'correctAnswer': espelho de correção completo e objetivo.
     * 'expectedKeywords': 4 a 6 termos conceituais essenciais.

4. GABARITO OFICIAL ('correctAnswer') E RESOLUÇÃO ('explanation'):
   - Se o documento trouxer gabarito (seja logo abaixo da questão como "Gabarito: B" ou em uma seção/tabela "GABARITO" ao final do arquivo), PRIORIZE-O COM FIDELIDADE ABSOLUTA.
   - Se o documento não trouxer gabarito, resolva a questão tecnicamente com precisão de nível superior para determinar a alternativa inquestionavelmente correta (A, B, C, D ou E) e justifique passo a passo em 'explanation'.

${rawGabaritoSection ? `\nSEÇÃO DE GABARITO LOCALIZADA NO DOCUMENTO (USE COMO REFERÊNCIA PRIORITÁRIA):\n"""\n${rawGabaritoSection.slice(0, 6000)}\n"""\n` : ''}
${hasText ? `\nConteúdo do documento:\n"""\n${text.slice(0, 48000)}\n"""` : '\nLeia atentamente todo o documento/imagem anexado e extraia ou gere as questões estruturadas com gabarito e justificativa.'}`;

    const contentsPayload = hasBinaryFile
      ? {
          parts: [
            {
              inlineData: {
                mimeType,
                data: fileBase64
              }
            },
            { text: promptText }
          ]
        }
      : promptText;

    const config = {
      systemInstruction:
        'Você é um examinador pedagógico sênior. Extraia ou estruture questões de provas, PDFs, imagens e anotações em JSON válido com máxima fidelidade nos enunciados, alternativas limpas, gabarito oficial e explicações.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          category: { type: Type.STRING, enum: ['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro'] },
          institution: { type: Type.STRING },
          year: { type: Type.INTEGER },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                text: { type: Type.STRING, description: 'Enunciado limpo da questão sem as alternativas e sem o número' },
                contextText: { type: Type.STRING, description: 'Texto motivador ou excerto de apoio, se houver' },
                type: { type: Type.STRING, enum: ['multiple_choice', 'discursive'] },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
                      text: { type: Type.STRING }
                    },
                    required: ['id', 'text']
                  }
                },
                correctAnswer: {
                  type: Type.STRING,
                  description: 'Letra correta (A-E) para múltipla escolha ou espelho de resposta para discursiva'
                },
                expectedKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Palavras-chave essenciais para correção de questão discursiva'
                },
                subject: { type: Type.STRING },
                topic: { type: Type.STRING },
                explanation: { type: Type.STRING },
                difficulty: { type: Type.STRING, enum: ['Fácil', 'Médio', 'Difícil'] }
              },
              required: ['number', 'text', 'type', 'correctAnswer', 'subject', 'topic', 'explanation', 'difficulty']
            }
          }
        },
        required: ['title', 'category', 'questions']
      }
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite excedido na resposta do Betron para análise da prova (58s)')), 58000)
    );

    const response = await Promise.race([generateWithFallback(ai, contentsPayload, config), timeoutPromise]);
    const parsedJson = safeParseModelJson(response.text || '{}');
    const normalized = normalizeExamPayload(parsedJson, hasText ? text : '', fileName, {
      hasBinarySourceOnly: hasBinaryFile && !hasText
    });
    return res.json(normalized);
  } catch (error: any) {
    const looksLikeExplicitExam =
      hasText &&
      !hasBinaryFile &&
      (/(?:^|\n)\s*(?:QUEST[ÃA]O|ITEM)\s+\d{1,3}\b/i.test(text) ||
        /(?:^|\n)\s*(?:\(?A\)|A[\.\)])\s+\S+[\s\S]{0,400}(?:^|\n)\s*(?:\(?B\)|B[\.\)])\s+\S+/i.test(text));
    if (looksLikeExplicitExam) {
      console.info('Parser determinístico acionado em /api/parse-exam para prova já formatada.');
      const localParsed = parseExamTextLocallyServer(text);
      if (localParsed?.normalized?.questions?.length > 0) {
        return res.json({
          ...localParsed.normalized,
          usedFallback: true
        });
      }
    }
    const errDetails = extractGeminiErrorDetails(error);
    console.error('Erro no parsing via Gemini:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      error: errDetails.userMessage,
      isHighDemand: errDetails.isHighDemand,
      isDeadlineExceeded: errDetails.isTimeout,
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout
    });
  }
});

// Rota dedicada do Módulo 1: geração/montagem personalizada de provas a partir de múltiplos materiais
// (apostilas, fotos, PDFs, edital, matriz de referência, anotações + comando + tipo e qtd. de alternativas)
app.post('/api/module1/generate-custom-exam', async (req, res) => {
  const {
    materials = [],
    pastedText = '',
    customCommand = '',
    category = 'ENEM',
    questionTypeMode = 'multiple_choice',
    alternativesCount = 5,
    questionCount = 'auto'
  } = req.body || {};

  const validMode: 'multiple_choice' | 'discursive' | 'mixed' =
    questionTypeMode === 'discursive' || questionTypeMode === 'mixed'
      ? questionTypeMode
      : 'multiple_choice';

  const parsedAltCount = Number(alternativesCount);
  const validAltCount: 2 | 3 | 4 | 5 =
    parsedAltCount === 2 || parsedAltCount === 3 || parsedAltCount === 4 || parsedAltCount === 5
      ? parsedAltCount
      : 5;

  const parsedQCount =
    typeof questionCount === 'number' && Number.isFinite(questionCount) && questionCount >= 1
      ? Math.min(30, Math.max(1, Math.round(questionCount)))
      : 'auto';

  const safeMaterials: Array<{
    name: string;
    role: string;
    text: string;
    fileBase64?: string;
    mimeType?: string;
  }> = Array.isArray(materials)
    ? materials.map((m: any, idx: number) => ({
        name: String(m?.name || `Material_${idx + 1}`).trim(),
        role: String(m?.role || 'study_material').trim(),
        text: typeof m?.text === 'string' ? m.text.trim() : '',
        fileBase64: typeof m?.fileBase64 === 'string' && m.fileBase64.length > 50 ? m.fileBase64 : undefined,
        mimeType:
          typeof m?.mimeType === 'string' &&
          (m.mimeType.startsWith('image/') || m.mimeType === 'application/pdf')
            ? m.mimeType
            : undefined
      }))
    : [];

  const cleanPastedText = String(pastedText || '').trim();
  const cleanCommand = String(customCommand || '').trim();

  const hasAnyText =
    cleanPastedText.length >= 10 || safeMaterials.some((m) => m.text.length >= 10);
  const binaryMaterials = safeMaterials.filter((m) => m.fileBase64 && m.mimeType);

  if (!hasAnyText && binaryMaterials.length === 0 && cleanCommand.length < 5) {
    return res.status(400).json({
      error: 'Envie ao menos um material (PDF, foto, edital, matriz ou texto) ou escreva um comando de como deseja a prova.'
    });
  }

  const roleLabels: Record<string, string> = {
    study_material: 'MATERIAL DE ESTUDO / APOSTILA',
    photo_notes: 'FOTO DE CADERNO / ANOTAÇÕES',
    edital: 'EDITAL OFICIAL DO EXAME',
    reference_matrix: 'MATRIZ DE REFERÊNCIA / COMPETÊNCIAS',
    existing_exam: 'PROVA PRONTA / QUESTÕES DE REFERÊNCIA'
  };

  // Monta blocos textuais balanceados para não cortar edital ou matriz quando há apostilas grandes
  const textEntries: Array<{ label: string; text: string }> = [];
  for (const m of safeMaterials) {
    if (m.text.length > 0) {
      textEntries.push({
        label: `${roleLabels[m.role] || 'MATERIAL'} — ${m.name}`,
        text: m.text
      });
    }
  }
  if (cleanPastedText.length > 0) {
    textEntries.push({
      label: 'TEXTO / ANOTAÇÕES COLADAS PELO ESTUDANTE',
      text: cleanPastedText
    });
  }

  const totalTextBudget = 54000;
  const perEntryBudget =
    textEntries.length > 0
      ? Math.max(4500, Math.floor(totalTextBudget / textEntries.length))
      : 0;

  const combinedMaterialSection = textEntries
    .map((entry) => {
      const sliced = entry.text.slice(0, perEntryBudget);
      return `=== [${entry.label}] ===\n${sliced}`;
    })
    .join('\n\n');

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      error: 'A chave GEMINI_API_KEY não está configurada corretamente em Settings > Secrets.',
      retryable: false
    });
  }

  try {
    const examTimeoutMs =
      parsedQCount === 'auto' ? 95000 : Math.min(180000, 60000 + parsedQCount * 3500);
    const ai = createAiClient(apiKey, examTimeoutMs);
    const allowedLetters = ['A', 'B', 'C', 'D', 'E'].slice(0, validAltCount);

    const typeInstruction =
      validMode === 'multiple_choice'
        ? `TODAS as questões devem ser do tipo 'multiple_choice', cada uma com EXATAMENTE ${validAltCount} alternativas (${allowedLetters.join(', ')}).${
            validAltCount === 2
              ? ' Como são 2 alternativas, estruture como 2 proposições contrastantes ou estilo Certo/Errado (A = Certo / proposição 1, B = Errado / proposição 2), conforme o comando do estudante.'
              : ''
          }`
        : validMode === 'discursive'
        ? `TODAS as questões devem ser do tipo 'discursive' (abertas/dissertativas), com 'options' vazio ([]), 'correctAnswer' contendo o espelho completo de resposta e 'expectedKeywords' com 4 a 6 conceitos-chave.`
        : `MODO MISTO: combine questões 'multiple_choice' (cada uma com EXATAMENTE ${validAltCount} alternativas: ${allowedLetters.join(', ')}) e questões 'discursive' (com 'options': [], 'correctAnswer' com espelho completo e 'expectedKeywords'). Salvo instrução diferente no comando, gere aproximadamente 70% objetivas e 30% discursivas.`;

    const countInstruction =
      parsedQCount !== 'auto'
        ? `QUANTIDADE EXATA DE QUESTÕES: gere EXATAMENTE ${parsedQCount} questões no array "questions".`
        : `QUANTIDADE DE QUESTÕES: se o comando do estudante especificar um número exato de questões, siga-o; se os materiais forem principalmente uma prova pronta enviada para extração sem pedido de mudança, extraia todas as questões presentes; caso contrário, elabore entre 8 e 10 questões completas e bem distribuídas pelos tópicos enviados.`;

    const currentYear = new Date().getFullYear();
    const promptText = `Você é o Betron, professor examinador sênior e arquiteto de avaliações do sistema EducaTron.
Ano atual do sistema: ${currentYear}.
O estudante reuniu seus materiais de estudo / resumo e definiu exatamente como quer que a prova seja montada.

=== COMANDO DO ESTUDANTE (COMO A PROVA DEVE SER) ===
${
  cleanCommand
    ? `"${cleanCommand}"`
    : 'Elabore uma avaliação rigorosa, contextualizada, clara e 100% fiel aos materiais/resumo enviados.'
}

=== PARÂMETROS OBRIGATÓRIOS DA AVALIAÇÃO ===
- Ano padrão da prova ("year"): ${currentYear}. NÃO invente anos anteriores (como 2023, 2024 ou 2025) no título nem no campo "year", a menos que um arquivo [PROVA PRONTA] ou o comando do estudante informe explicitamente um ano específico.
- Categoria sugerida: ${category}
- Formato das questões: ${typeInstruction}
- ${countInstruction}
- Quantidade de alternativas nas questões objetivas: EXATAMENTE ${validAltCount} (${allowedLetters.join(', ')})

=== DIRETRIZES DE PRECISÃO PEDAGÓGICA E PSICOMÉTRICA ===
1. FIDELIDADE ABSOLUTA AO MATERIAL E À DISCIPLINA:
   - Se houver [MATERIAL DE ESTUDO], [RESUMO] ou [FOTO]: cobre exclusivamente conceitos, definições, fórmulas, relações de causa/consequência e aplicações reais pertinentes ao assunto e à disciplina tratados no material. Nunca misture disciplinas ou temas alheios ao material.
   - Se houver [EDITAL] ou [MATRIZ DE REFERÊNCIA]: use seus conteúdos programáticos e competências para selecionar os temas e o nível de exigência.
   - Se houver [PROVA PRONTA]: extraia ou adapte suas questões respeitando rigorosamente o comando do estudante, o tipo de questão e a quantidade de alternativas (${validAltCount}).
2. QUALIDADE DOS ENUNCIADOS E ALTERNATIVAS:
   - Cada enunciado deve ser completo, autocontido, contextualizado no estilo da categoria (${category}) e compreensível sem precisar adivinhar trechos faltantes. NUNCA faça perguntas metalinguísticas ou sem nexo como "O que significa Visão Geral?", "Qual é o Título do Resumo?" ou "Qual afirmação define o Tópico 1?".
   - Em questões de múltipla escolha, forneça EXATAMENTE ${validAltCount} alternativas distintas, plausíveis, com estilo gramatical e extensão equilibrados entre si.
   - É PROIBIDO usar "Todas as anteriores", "Nenhuma das anteriores" ou prefixos como "A)", "(A)", "1." dentro de ` + '`text`' + ` das alternativas.
   - Distribua a letra correta (` + '`correctAnswer`' + `) de forma equilibrada entre ${allowedLetters.join(', ')} ao longo da prova.
   - NUNCA inclua "Gabarito:" dentro do enunciado ou das alternativas; informe ` + '`correctAnswer`' + ` e ` + '`explanation`' + ` (justificando por que a correta está certa e o erro dos principais distratores) nos seus campos próprios.

${
  combinedMaterialSection
    ? `=== CONTEÚDO DO MATERIAL / RESUMO ENVIADO ===\n${combinedMaterialSection}`
    : 'Analise atentamente todas as imagens e documentos PDF anexados a esta requisição para montar a prova conforme solicitado.'
}`;

    const parts: any[] = [];
    const maxBinaryParts = 8;
    for (const m of binaryMaterials.slice(0, maxBinaryParts)) {
      parts.push({
        text: `[Anexo: ${m.name} | Tipo: ${roleLabels[m.role] || 'MATERIAL'}]`
      });
      parts.push({
        inlineData: {
          mimeType: m.mimeType,
          data: m.fileBase64
        }
      });
    }
    parts.push({ text: promptText });

    const contentsPayload = binaryMaterials.length > 0 ? { parts } : promptText;

    const config = {
      systemInstruction:
        'Você é um elaborador e examinador sênior de provas educacionais. Integre edital, matriz de referência, apostilas, fotos e instruções do estudante em uma avaliação rigorosa em JSON válido, respeitando estritamente o tipo de questão e o número exato de alternativas solicitado.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Título claro e específico da prova gerada' },
          category: {
            type: Type.STRING,
            enum: ['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro']
          },
          institution: { type: Type.STRING },
          year: { type: Type.INTEGER },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                text: { type: Type.STRING, description: 'Enunciado completo sem número e sem alternativas' },
                contextText: { type: Type.STRING, description: 'Texto motivador, excerto ou situação-problema preliminar, se houver' },
                type: {
                  type: Type.STRING,
                  enum:
                    validMode === 'multiple_choice'
                      ? ['multiple_choice']
                      : validMode === 'discursive'
                      ? ['discursive']
                      : ['multiple_choice', 'discursive']
                },
                options: {
                  type: Type.ARRAY,
                  description: `Lista com exatamente ${validAltCount} alternativas para multiple_choice ou [] para discursive`,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING, enum: allowedLetters },
                      text: { type: Type.STRING }
                    },
                    required: ['id', 'text']
                  }
                },
                correctAnswer: {
                  type: Type.STRING,
                  description: `Uma letra entre ${allowedLetters.join(', ')} para multiple_choice ou espelho completo para discursive`
                },
                expectedKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                subject: { type: Type.STRING },
                topic: { type: Type.STRING },
                explanation: { type: Type.STRING },
                difficulty: { type: Type.STRING, enum: ['Fácil', 'Médio', 'Difícil'] }
              },
              required: ['number', 'text', 'type', 'correctAnswer', 'subject', 'topic', 'explanation', 'difficulty']
            }
          }
        },
        required: ['title', 'category', 'questions']
      }
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              `Tempo limite excedido na geração da prova personalizada (${Math.round(examTimeoutMs / 1000)}s)`
            )
          ),
        examTimeoutMs
      )
    );

    const response = await Promise.race([
      generateWithFallback(ai, contentsPayload, config),
      timeoutPromise
    ]);

    const parsedJson = safeParseModelJson(response.text || '{}');
    const sourceTextForKeyCheck = textEntries.map((e) => e.text).join('\n\n');
    const hasExistingExamMaterial = safeMaterials.some((m) => m.role === 'existing_exam');
    const normalized = normalizeExamPayload(
      {
        ...parsedJson,
        category: parsedJson?.category || category
      },
      sourceTextForKeyCheck,
      safeMaterials[0]?.name || 'Prova Personalizada',
      {
        isCustomGenerated: !hasExistingExamMaterial,
        customCommand: cleanCommand,
        hasBinarySourceOnly: binaryMaterials.length > 0 && !sourceTextForKeyCheck.trim()
      }
    );

    const validNormalizedQuestions = (normalized.questions || []).filter((q: any) => {
      if (!q?.text || q.text.length < 12) return false;
      if (q.type === 'multiple_choice') {
        const opts = Array.isArray(q.options) ? q.options : [];
        if (opts.length !== validAltCount) return false;
        if (!q.correctAnswer || !opts.some((o: any) => o.id === q.correctAnswer)) return false;
      }
      return true;
    });

    if (validNormalizedQuestions.length === 0) {
      throw new Error('O modelo retornou questões incompletas ou inválidas. Tente novamente.');
    }

    const constrained = enforceStructuredExamConstraints(
      {
        ...normalized,
        questions: validNormalizedQuestions
      },
      {
        questionTypeMode: validMode,
        alternativesCount: validAltCount
      }
    );

    if (!constrained.questions || constrained.questions.length === 0) {
      throw new Error('Nenhuma questão válida retornada pelo modelo.');
    }

    return res.json(constrained);
  } catch (error: any) {
    const errDetails = extractGeminiErrorDetails(error);
    console.warn('Erro na geração personalizada via Gemini:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      error: errDetails.userMessage,
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout,
      details: error?.message || 'Erro de processamento'
    });
  }
});

// Rota de API para correção pedagógica inteligente de provas com Gemini AI
app.post('/api/grade-exam', async (req, res) => {
  const { examTitle, category, questions, answers, timeSpentSeconds } = req.body;

  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: 'Lista de questões da prova não fornecida.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.json({
      ...gradeExamLocallyServer(questions, answers),
      usedFallback: true
    });
  }

  try {
    const ai = createAiClient(apiKey, 55000);

    const questionsSummary = questions.map((q: any) => {
      const studentAns = answers?.[q.id] || {};
      if (q.type === 'discursive') {
        return `[QUESTÃO DISCURSIVA #${q.number}]
ID: ${q.id}
Disciplina: ${q.subject} | Tópico: ${q.topic}
Enunciado: ${q.text}
Padrão de Resposta Esperado: ${q.correctAnswer}
Palavras-chave esperadas: ${(q.expectedKeywords || []).join(', ')}
Resposta redigida pelo aluno: """${studentAns.discursiveText || '(Em branco)'}"""
`;
      } else {
        return `[QUESTÃO MÚLTIPLA ESCOLHA #${q.number}]
ID: ${q.id}
Disciplina: ${q.subject} | Tópico: ${q.topic}
Enunciado: ${q.text}
Alternativas: ${(q.options || []).map((o: any) => `${o.id}) ${o.text}`).join(' | ')}
Gabarito Oficial: Alternativa ${q.correctAnswer}
Resolução da questão: ${q.explanation}
Opção assinalada pelo aluno: ${studentAns.selectedOption || '(Não respondeu)'}
`;
      }
    }).join('\n---\n');

    const prompt = `Você é um professor catedrático e examinador sênior de bancas de vestibulares e concursos públicos do Brasil.
Sua missão é realizar a CORREÇÃO PEDAGÓGICA RIGOROSA, HUMANIZADA E INDIVIDUALIZADA do simulado/prova concluído pelo aluno.

Informações do Exame:
Título: ${examTitle || 'Simulado'}
Categoria: ${category || 'Geral'}
Tempo gasto: ${Math.round((timeSpentSeconds || 0) / 60)} minutos

REGRAS DE AVALIAÇÃO:

1. QUESTÕES DE MÚLTIPLA ESCOLHA ('multiple_choice'):
   - Compare a opção escolhida pelo aluno com o gabarito oficial ('correctAnswer').
   - 'isCorrect': true se a opção for exatamente igual ao gabarito oficial, senão false.
   - 'scorePercentage': 100 se correto, 0 se incorreto.
   - 'feedback': Justificativa pedagógica clara. Se errou, aponte a armadilha/pegadinha da alternativa marcada pelo aluno e explique a lógica da resposta correta. Se acertou, parabenize destacando o raciocínio chave.
   - 'aiDetailedAnalysis': Comentário adicional sobre o padrão de raciocínio.

2. QUESTÕES DISCURSIVAS / DISSERTATIVAS ('discursive'):
   - Avalie o texto escrito pelo estudante ('discursiveText') comparando com o padrão de resposta da banca ('correctAnswer') e as palavras-chave esperadas ('expectedKeywords').
   - 'scorePercentage': Pontuação de 0 a 100% calculada conforme o domínio conceitual demonstrado:
     * 80 a 100%: Resposta precisa, contemplou os conceitos essenciais e usou terminologia adequada.
     * 50 a 79%: Resposta parcialmente correta, abordou parte do tema mas faltou aprofundamento ou termos fundamentais.
     * 10 a 49%: Resposta vaga, tangenciou o tema ou com erros conceituais relevantes.
     * 0%: Deixou em branco ou errou completamente o objeto da questão.
   - 'isCorrect': true se scorePercentage >= 60, senão false.
   - 'feedback': Avaliação dissertativa detalhada destacando pontos fortes e o que faltou mencionar.
   - 'aiDetailedAnalysis': Rubrica de correção com sugestão de como redigir para atingir nota máxima.

3. DIAGNÓSTICO GERAL DO ALUNO:
   - 'overallFeedback': Parecer pedagógico global sobre a prova realizada (tom motivador, profissional e construtivo).
   - 'strengths': 2 a 4 pontos fortes ou disciplinas em que o aluno se destacou.
   - 'weaknesses': 2 a 4 pontos de atenção ou conteúdos que requerem revisão imediata.
   - 'studyPlanAdvice': Orientação prática de plano de estudo para os próximos dias focando nos erros cometidos.

DADOS DAS QUESTÕES E RESPOSTAS DO ALUNO:
${questionsSummary}
`;

    const config = {
      systemInstruction: 'Você é um corretor pedagógico oficial de exames. Avalie cada questão com precisão técnica e forneça feedback construtivo e diagnóstico do aluno.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallFeedback: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
          studyPlanAdvice: { type: Type.STRING },
          evaluations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionId: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
                scorePercentage: { type: Type.INTEGER },
                feedback: { type: Type.STRING },
                aiDetailedAnalysis: { type: Type.STRING }
              },
              required: ['questionId', 'isCorrect', 'feedback']
            }
          }
        },
        required: ['overallFeedback', 'evaluations', 'strengths', 'weaknesses', 'studyPlanAdvice']
      }
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite excedido na correção do Betron (58s)')), 58000)
    );

    const response = await Promise.race([generateWithFallback(ai, prompt, config), timeoutPromise]);
    const parsedJson = safeParseModelJson(response.text || '{}');
    return res.json(parsedJson);
  } catch (error: any) {
    console.info('Fallback local acionado em /api/grade-exam por indisponibilidade remota.');
    return res.json({
      ...gradeExamLocallyServer(questions, answers),
      usedFallback: true
    });
  }
});

// Helper de contingência local para correção de redações
function getEssayLocalFallback(theme: string, essayText: string, examModel: string = 'ENEM') {
  const paragraphs = essayText
    .split(/\n+/)
    .map(p => p.trim())
    .filter(p => p.length > 20);

  const wordCount = essayText.trim().split(/\s+/).length;
  const paragraphCount = paragraphs.length;

  // Análise heurística das competências
  const grammarIssues: any[] = [];
  if (/atrav[eé]s\s+d[eo]/i.test(essayText)) {
    grammarIssues.push({
      originalExcerpt: 'através de',
      correctedExcerpt: 'por meio de / mediante',
      ruleExplanation: 'Use "por meio de" para indicar instrumento ou modo. "Através de" deve ser reservado para ideia de travessia física (ex: olhar através da janela).',
      category: 'Regência'
    });
  }
  if (/onde\b/i.test(essayText) && !/lugar\s+onde|pa[ií]s\s+onde|cidade\s+onde|espa[cç]o\s+onde/i.test(essayText)) {
    grammarIssues.push({
      originalExcerpt: 'onde',
      correctedExcerpt: 'no qual / em que / no âmbito do qual',
      ruleExplanation: 'O pronome relativo "onde" deve ser utilizado estritamente para indicar lugares físicos ou espaciais.',
      category: 'Coesão / Conectivo'
    });
  }
  if (/\b[aà]\s+(?:combater|solucionar|mitigar|promover|garantir)\b/i.test(essayText)) {
    grammarIssues.push({
      originalExcerpt: 'à + verbo',
      correctedExcerpt: 'a + verbo',
      ruleExplanation: 'Não ocorre crase antes de verbos no infinitivo.',
      category: 'Crase'
    });
  }

  const interConnectors = ['portanto', 'ademais', 'outrossim', 'nesse sentido', 'sob essa ótica', 'por conseguinte', 'em primeiro lugar', 'diante disso', 'logo'];
  const hasInterConnectors = paragraphs.slice(1).some(p => {
    const start = p.slice(0, 40).toLowerCase();
    return interConnectors.some(c => start.includes(c));
  });

  const hasRepertoire = /constitui[cç][aã]o|fil[oó]sof|soci[oó]log|bauman|habermas|kant|rousseau|cidad[aã]o|declara[cç][aã]o|século|hist[oó]ri|dados|ibge/i.test(essayText);

  const hasAgent = /governo|minist[eé]rio|sociedade|escola|fam[ií]lia|m[ií]dia|ong|poder\s+p[uú]blico/i.test(essayText);
  const hasAction = /deve|precisa|cabe|urge|criar|promover|implementar|fiscalizar|garantir/i.test(essayText);
  const hasMeans = /por\s+meio|mediante|atrav[eé]s|com\s+o\s+uso|a\s+partir\s+de/i.test(essayText);
  const hasDetailing = /com\s+o\s+fito|como\s+por\s+exemplo|especialmente|de\s+modo\s+a/i.test(essayText);
  const hasEffect = /a\s+fim\s+de|para\s+que|com\s+o\s+objetivo|visando|mitig/i.test(essayText);

  let c1Score = grammarIssues.length === 0 ? 160 : (grammarIssues.length <= 2 ? 160 : 120);
  if (wordCount < 150) c1Score = 80;

  let c2Score = hasRepertoire ? 160 : 120;
  if (paragraphCount < 3) c2Score = 80;

  let c3Score = paragraphCount >= 4 ? 160 : 120;
  let c4Score = hasInterConnectors ? 160 : 120;

  let c5Score = 0;
  const elementsCount = (hasAgent ? 1 : 0) + (hasAction ? 1 : 0) + (hasMeans ? 1 : 0) + (hasDetailing ? 1 : 0) + (hasEffect ? 1 : 0);
  if (elementsCount === 5) c5Score = 200;
  else if (elementsCount === 4) c5Score = 160;
  else if (elementsCount === 3) c5Score = 120;
  else if (elementsCount >= 1) c5Score = 80;
  else c5Score = 40;

  if (examModel !== 'ENEM') {
    c5Score = 160;
  }

  const totalScore = c1Score + c2Score + c3Score + c4Score + c5Score;

  let gradeTier: 'Excelente (900+)' | 'Muito Bom (800-880)' | 'Bom (700-760)' | 'Regular (500-680)' | 'Precisa de Atenção (<500)' = 'Bom (700-760)';
  if (totalScore >= 900) gradeTier = 'Excelente (900+)';
  else if (totalScore >= 800) gradeTier = 'Muito Bom (800-880)';
  else if (totalScore >= 700) gradeTier = 'Bom (700-760)';
  else if (totalScore >= 500) gradeTier = 'Regular (500-680)';
  else gradeTier = 'Precisa de Atenção (<500)';

  const paragraphAnalysis = paragraphs.map((p, idx) => {
    let type: any = 'Desenvolvimento 1';
    if (idx === 0) type = 'Introdução';
    else if (idx === paragraphs.length - 1) type = 'Conclusão';
    else if (idx === 1) type = 'Desenvolvimento 1';
    else if (idx === 2) type = 'Desenvolvimento 2';
    else type = 'Desenvolvimento 3';

    return {
      paragraphIndex: idx + 1,
      type,
      summary: p.slice(0, 110) + '...',
      strengths: idx === 0 
        ? 'Apresentação clara do tema com contextualização inicial.' 
        : (idx === paragraphs.length - 1 ? 'Fechamento coerente articulando as ideias abordadas.' : 'Progressão argumentativa mantendo o foco temático.'),
      pointsToImprove: idx === 0 
        ? 'Reforçar a tese explícita contendo duas problemáticas claras (D1 e D2).' 
        : (idx === paragraphs.length - 1 ? 'Certificar-se de contemplar detalhadamente os 5 elementos da intervenção.' : 'Aprofundar a relação causa-efeito e enriquecer com dados ou citações filosóficas.')
    };
  });

  return {
    id: `essay_eval_${Date.now()}`,
    theme,
    examModel,
    essayText,
    totalScore,
    maxTotalScore: 1000,
    gradeTier,
    generalComment: `Texto dissertativo-argumentativo consistente (${wordCount} palavras e ${paragraphCount} parágrafos). Demonstra boa articulação temática e repertório sociocultural aplicado à tese. Para alcançar a nota 1000, atente-se ao detalhamento minucioso da proposta de intervenção e ao emprego diversificado de operadores argumentativos interparágrafos.`,
    competencies: [
      {
        number: 1,
        name: 'Competência 1: Domínio da Norma Padrão da Língua Escrita',
        score: c1Score,
        maxScore: 200,
        level: c1Score >= 160 ? 'Bom a Excelente' : 'Mediano',
        feedback: grammarIssues.length === 0 ? 'Excelente domínio sintático e ortográfico.' : `Foram identificados ${grammarIssues.length} desvios gramaticais ou de precisão vocabular aprimoráveis.`,
        strengths: ['Vocabulário formal e adequado ao registro culto', 'Boa estruturação sintática das orações'],
        improvements: grammarIssues.map(g => `${g.category}: ${g.ruleExplanation}`)
      },
      {
        number: 2,
        name: 'Competência 2: Compreensão da Proposta e Aplicação de Áreas do Conhecimento',
        score: c2Score,
        maxScore: 200,
        level: c2Score >= 160 ? 'Bom a Excelente' : 'Mediano',
        feedback: hasRepertoire ? 'Abordagem completa do tema com repertório sociocultural legitimado.' : 'Tema abordado sem tangenciamento, mas recomenda-se repertório externo mais evidente (leis, sociologia ou história).',
        strengths: ['Sem tangenciamento do recorte temático', 'Estrutura dissertativo-argumentativa preservada'],
        improvements: ['Conectar de forma mais produtiva a referência conceitual ao problema brasileiro']
      },
      {
        number: 3,
        name: 'Competência 3: Seleção, Relação e Organização de Argumentos (Projeto de Texto)',
        score: c3Score,
        maxScore: 200,
        level: c3Score >= 160 ? 'Bom a Excelente' : 'Mediano',
        feedback: 'Projeto de texto estratégico perceptível com defesa de ponto de vista.',
        strengths: ['Divisão clara em introdução, desenvolvimentos e conclusão', 'Coerência nas linhas de raciocínio'],
        improvements: ['Evitar argumentos de senso comum explorando causas estruturais e consequências sociais']
      },
      {
        number: 4,
        name: 'Competência 4: Demonstração de Mecanismos Linguísticos (Coesão Textual)',
        score: c4Score,
        maxScore: 200,
        level: c4Score >= 160 ? 'Bom a Excelente' : 'Mediano',
        feedback: hasInterConnectors ? 'Uso adequado de conectivos interparágrafos e coesão referencial.' : 'Necessidade de iniciar os parágrafos de desenvolvimento e conclusão com conectores diversificados.',
        strengths: ['Presença de pronomes anafóricos e sinônimos evitando repetições lexicais'],
        improvements: ['Iniciar o D2 e a Conclusão com operadores argumentativos explícitos (ex: "Ademais", "Portanto")']
      },
      {
        number: 5,
        name: examModel === 'ENEM' ? 'Competência 5: Elaboração de Proposta de Intervenção com Direitos Humanos' : 'Competência 5: Conclusão e Fechamento Dissertativo Reflexivo',
        score: c5Score,
        maxScore: 200,
        level: c5Score >= 160 ? 'Bom a Excelente' : 'Mediano',
        feedback: elementsCount >= 4 ? 'Proposta de intervenção robusta e bem articulada com os problemas discutidos.' : `Foram identificados ${elementsCount} de 5 elementos da intervenção no modelo ENEM.`,
        strengths: ['Respeito integral aos Direitos Humanos', 'Articulação direta com a tese defendida'],
        improvements: elementsCount < 5 ? ['Certificar-se de incluir com clareza: Agente, Ação, Meio/Modo, Detalhamento e Efeito social'] : ['Especificar ainda mais o detalhamento da ação interventiva']
      }
    ],
    paragraphAnalysis,
    grammarIssues,
    interventionAnalysis: {
      hasAgent,
      agentDetail: hasAgent ? 'Órgãos governamentais ou instituições sociais identificados' : 'Agente ausente ou genérico ("alguém", "todos")',
      hasAction,
      actionDetail: hasAction ? 'Ação interventiva clara e viável' : 'Ação vaga',
      hasMeans,
      meansDetail: hasMeans ? 'Modo/meio de execução explicitado' : 'Faltou o meio ("por meio de...")',
      hasDetailing,
      detailingDetail: hasDetailing ? 'Detalhamento ou explicação adicional presente' : 'Faltou detalhamento de um dos termos',
      hasEffect,
      effectDetail: hasEffect ? 'Finalidade/efeito social claro ("a fim de...")' : 'Faltou indicar a finalidade',
      respectsHumanRights: true
    },
    nextStepTips: [
      'Treine a fórmula dos 5 elementos da Competência 5 em todas as redações (Quem faz + O que faz + Como faz + Detalhe + Para que faz).',
      'Inclua ao menos dois conectivos interparágrafos robustos (iniciando o 2º, 3º e 4º parágrafos).',
      'Utilize a técnica do repertório produtivo: cite o pensador e explique expressamente em seguida como ele se aplica à realidade do tema.',
      'Revise o uso de vírgulas em orações subordinadas e orações explicativas antes de passar a limpo.'
    ],
    correctedAt: new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }),
    correctedAtIso: new Date().toISOString()
  };
}

// Rota de API para correção de Redações com base nos critérios do ENEM e Vestibulares (Gemini IA)
app.post('/api/grade-essay', async (req, res) => {
  const { theme, essayText, examModel = 'ENEM' } = req.body;

  if (!essayText || typeof essayText !== 'string' || essayText.trim().length < 50) {
    return res.status(400).json({ error: 'Texto da redação não fornecido ou muito curto para correção (mínimo de 50 caracteres).' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.startsWith('MY_')) {
    const fallbackResult = getEssayLocalFallback(theme || 'Tema Livre', essayText, examModel);
    return res.json({
      ...fallbackResult,
      usedFallback: true
    });
  }

  try {
    const ai = createAiClient(apiKey, 55000);

    const isEnem = examModel === 'ENEM';

    const prompt = `Você é um avaliador e examinador oficial de redações do ${examModel} (INEP/MEC e bancas de vestibulares de elite como FUVEST, UNICAMP e VUNESP).
Sua missão é realizar uma CORREÇÃO PEDAGÓGICA RIGOROSA, TÉCNICA E MINUCIOSA da redação dissertativo-argumentativa redigida pelo estudante.

Tema Proposto: "${theme || 'Tema Aberto'}"
Modelo de Exame: ${examModel}

Texto da Redação do Estudante:
"""
${essayText.slice(0, 25000)}
"""

DIRETRIZES DE AVALIAÇÃO OFICIAIS (CRITÉRIOS DO ENEM / VESTIBULARES):

1. NOTA TOTAL:
   - No modelo ENEM, a pontuação vai de 0 a 1000 pontos, distribuída em 5 Competências de 0 a 200 pontos cada.
   - Em cada competência, atribua estritamente uma das seguintes notas oficiais: 0, 40, 80, 120, 160 ou 200.
   - A nota total DEVE ser exatamente a soma das 5 competências.

2. AS 5 COMPETÊNCIAS:
   - Competência 1 (0-200): Domínio da norma padrão da língua escrita. Avalie concordância, regência, crase, pontuação, ortografia, precisão vocabular e estrutura sintática (falhas de paralelismo, truncamento, períodos longos). Aponte trechos específicos com desvios em 'grammarIssues'.
   - Competência 2 (0-200): Compreensão da proposta temática e aplicação de conceitos de várias áreas do conhecimento (repertório sociocultural legitimado, pertinente e produtivo) dentro da estrutura dissertativo-argumentativa. Identifique se houve tangenciamento ou se o repertório foi apenas decorativo ou produtivo.
   - Competência 3 (0-200): Seleção, relação, organização e interpretação de informações, fatos, opiniões e argumentos em defesa de um ponto de vista (projeto de texto estratégico, coerência lógica, autoria e progressão temática).
   - Competência 4 (0-200): Conhecimento dos mecanismos linguísticos para construção da argumentação (coesão referencial, anáforas, elipses, e coesão sequencial, conectivos interparágrafos e intraparágrafos sem repetições monótonas).
   - Competência 5 (0-200): ${isEnem ? 'Elaboração de proposta de intervenção para a problemática que respeite os direitos humanos. Avalie detalhadamente a presença dos 5 ELEMENTOS OBRIGATÓRIOS: 1) Agente (quem executa), 2) Ação (o que fazer), 3) Meio/Modo (como fazer), 4) Detalhamento (especificação de um elemento) e 5) Efeito/Finalidade (para que fazer). Cada elemento vale 40 pontos (total 200). Avalie rigorosamente em interventionAnalysis.' : 'Conclusão e fechamento dissertativo-reflexivo coerente articulando as discussões dos desenvolvimentos com o ponto de vista geral.'}

3. ANÁLISE PARÁGRAFO A PARÁGRAFO ('paragraphAnalysis'):
   - Avalie cada parágrafo (Introdução, Desenvolvimentos 1 e 2, Conclusão) destacando síntese, pontos fortes e recomendações específicas de melhoria.

4. DESVIOS GRAMATICAIS E LINGUÍSTICOS ('grammarIssues'):
   - Isole trechos exatos do texto original que contenham desvios, forneça a versão corrigida e a explicação didática da regra.

5. PRÓXIMOS PASSOS ('nextStepTips'):
   - 3 a 5 conselhos práticos e objetivos para o aluno aplicar na próxima redação e elevar sua nota.
`;

    const config = {
      systemInstruction: 'Você é um corretor oficial de redações do ENEM e vestibulares. Seja rigoroso, preciso nas notas e altamente didático e humanizado nas orientações.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          totalScore: { type: Type.INTEGER },
          maxTotalScore: { type: Type.INTEGER },
          gradeTier: {
            type: Type.STRING,
            enum: ['Excelente (900+)', 'Muito Bom (800-880)', 'Bom (700-760)', 'Regular (500-680)', 'Precisa de Atenção (<500)']
          },
          generalComment: { type: Type.STRING },
          competencies: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                name: { type: Type.STRING },
                score: { type: Type.INTEGER },
                maxScore: { type: Type.INTEGER },
                level: { type: Type.STRING },
                feedback: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['number', 'name', 'score', 'maxScore', 'level', 'feedback', 'strengths', 'improvements']
            }
          },
          paragraphAnalysis: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                paragraphIndex: { type: Type.INTEGER },
                type: { type: Type.STRING },
                summary: { type: Type.STRING },
                strengths: { type: Type.STRING },
                pointsToImprove: { type: Type.STRING }
              },
              required: ['paragraphIndex', 'type', 'summary', 'strengths', 'pointsToImprove']
            }
          },
          grammarIssues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                originalExcerpt: { type: Type.STRING },
                correctedExcerpt: { type: Type.STRING },
                ruleExplanation: { type: Type.STRING },
                category: { type: Type.STRING, enum: ['Ortografia', 'Regência', 'Concordância', 'Crase', 'Pontuação', 'Coesão / Conectivo'] }
              },
              required: ['originalExcerpt', 'correctedExcerpt', 'ruleExplanation', 'category']
            }
          },
          interventionAnalysis: {
            type: Type.OBJECT,
            properties: {
              hasAgent: { type: Type.BOOLEAN },
              agentDetail: { type: Type.STRING },
              hasAction: { type: Type.BOOLEAN },
              actionDetail: { type: Type.STRING },
              hasMeans: { type: Type.BOOLEAN },
              meansDetail: { type: Type.STRING },
              hasDetailing: { type: Type.BOOLEAN },
              detailingDetail: { type: Type.STRING },
              hasEffect: { type: Type.BOOLEAN },
              effectDetail: { type: Type.STRING },
              respectsHumanRights: { type: Type.BOOLEAN }
            },
            required: ['hasAgent', 'agentDetail', 'hasAction', 'actionDetail', 'hasMeans', 'meansDetail', 'hasDetailing', 'detailingDetail', 'hasEffect', 'effectDetail', 'respectsHumanRights']
          },
          nextStepTips: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['totalScore', 'maxTotalScore', 'gradeTier', 'generalComment', 'competencies', 'paragraphAnalysis', 'grammarIssues', 'nextStepTips']
      }
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite na correção da redação pelo Betron (55s)')), 55000)
    );

    const response = await Promise.race([generateWithFallback(ai, prompt, config), timeoutPromise]);
    const parsedJson = safeParseModelJson(response.text || '{}');

    return res.json({
      id: `essay_ai_${Date.now()}`,
      theme,
      examModel,
      essayText,
      ...parsedJson,
      correctedAt: new Date().toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }),
      correctedAtIso: new Date().toISOString(),
      generatedWithAi: true
    });
  } catch (error: any) {
    console.warn('Gemini falhou ou deu timeout na redação, ativando motor heurístico local:', error.message || error);
    const fallbackResult = getEssayLocalFallback(theme || 'Tema Livre', essayText, examModel);
    return res.json({
      ...fallbackResult,
      usedFallback: true
    });
  }
});

// Rota de API para geração de Flashcards inteligentes baseados no conteúdo digitado ou edital lido via Gemini
app.post('/api/generate-flashcards', async (req, res) => {
  const { content, sourceType, roundNumber = 1, count = 10, topicTitle = '' } = req.body;

  if (!content || typeof content !== 'string' || content.trim().length < 5) {
    return res.status(400).json({ error: 'Conteúdo ou edital não fornecido para gerar flashcards.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.startsWith('MY_')) {
    return res.status(503).json({ error: 'GEMINI_API_KEY não configurada ou é placeholder.' });
  }

  try {
    const ai = createAiClient(apiKey, 55000);
    const sanitizedContent = sanitizeEducationalMaterial(content);
    const effectiveContent = (sanitizedContent || content).slice(0, 35000);
    const detection = detectTopicAndSubject({
      topic: String(topicTitle || '').trim(),
      manualSubject: 'AUTO',
      materialText: effectiveContent
    });

    const isEdital = sourceType === 'edital';
    const prompt = `Você é o Betron, professor catedrático e elaborador de flashcards de alta precisão técnica para o ENEM e Vestibulares no sistema EducaTron.

DISCIPLINA DETECTADA: ${detection.resolvedSubject}
TEMA PRIORITÁRIO: ${detection.cleanTopic}

Sua missão é:
1. ORGANIZAR E SINTETIZAR minuciosamente o conteúdo estudado (${effectiveContent.length} caracteres), estruturando os pilares teóricos essenciais em um resumo executivo ('materialSummary') e identificando a taxonomia clara de tópicos ('detectedTopics').
2. CRIAR exatamente ${count} atividades de flashcards coerentes com "${detection.cleanTopic}" (${detection.resolvedSubject}), completas, sem perguntas vagas e SEM NUNCA cortar ou truncar trechos do texto.

DIRETRIZES DE ALTA PRECISÃO PEDAGÓGICA:
1. Ignore cabeçalhos administrativos ou rodapés caso ainda existam no material.
2. Toda pergunta ('question') deve ser completa e contextualizada sobre ${detection.cleanTopic}.
3. Toda resposta ('answer') deve trazer o conceito completo em 2 a 4 linhas diretas.
4. Toda explicação ('explanation') deve justificar o porquê e incluir uma dica prática de prova.
5. 'keyTakeaway': frase síntese curta e completa.
6. 'subject' e 'topic': use a disciplina real (${detection.resolvedSubject}) e o subtópico específico.
${isEdital ? 'ATENÇÃO: Material de Edital/Ementa Oficial. Foque em competências cobradas por bancas examinadoras.' : ''}

MATERIAL-BASE DO ALUNO:
"""
${effectiveContent}
"""`;

    const config = {
      systemInstruction: 'Você é um professor catedrático e elaborador de flashcards de alta precisão técnica e pedagógica para vestibulares e concursos. Sintetize o material do aluno e gere flashcards em português claro, elegante e altamente didático.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          deckTitle: { type: Type.STRING, description: 'Título claro e profissional do baralho refletindo a matéria e assunto' },
          materialSummary: {
            type: Type.STRING,
            description: 'Síntese executiva e pedagógica de 2 a 3 parágrafos organizando a estrutura do material do aluno'
          },
          detectedTopics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Lista de subtópicos organizados identificados no material'
          },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING, description: 'Nome da disciplina' },
                topic: { type: Type.STRING, description: 'Subtópico específico do cartão' },
                question: { type: Type.STRING, description: 'Pergunta formulada com precisão para memorização ativa' },
                answer: { type: Type.STRING, description: 'Resposta direta e bem estruturada' },
                explanation: { type: Type.STRING, description: 'Explicação detalhada com dica de fixação ou pegadinha' },
                difficulty: { type: Type.STRING, enum: ['Fácil', 'Médio', 'Difícil'] },
                keyTakeaway: { type: Type.STRING, description: 'Frase síntese de 1 linha' }
              },
              required: ['subject', 'topic', 'question', 'answer', 'explanation', 'difficulty', 'keyTakeaway']
            }
          }
        },
        required: ['deckTitle', 'materialSummary', 'detectedTopics', 'cards']
      }
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite excedido na resposta do Betron para flashcards (65s)')), 65000)
    );

    const response = await Promise.race([generateWithFallback(ai, prompt, config), timeoutPromise]);
    const parsedJson = safeParseModelJson(response.text || '{}');
    return res.json({
      ...parsedJson,
      generatedWithAi: true
    });
  } catch (error: any) {
    const errDetails = extractGeminiErrorDetails(error);
    console.warn('Erro na geração via Gemini para flashcards:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      error: errDetails.userMessage,
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout
    });
  }
});

/**
 * Parser estruturado de fallback no servidor para textos de prova / gabarito / anotações
 * quando a API remota estiver sem chave ou indisponível.
 */
function parseExamTextLocallyServer(rawText: string) {
  const { answerMap } = extractAnswerKeySectionAndMap(rawText);
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: { number: number; lines: string[] }[] = [];
  const prefaceLines: string[] = [];
  let current: { number: number; lines: string[] } | null = null;
  const qHeaderRegex = /^(?:QUEST[ÃA]O|ITEM|\#)\s*(\d{1,3})[\.\-\:\)]*\s*(.*)$/i;
  const qNumRegex = /^(\d{1,3})\s*[\.\-\)]\s+(.+)$/;

  for (const line of lines) {
    if (/^(?:GABARITO(?:\s+OFICIAL)?|CHAVE\s+DE\s+RESPOSTAS?|RESPOSTAS?\s+OFICIAIS)\b/i.test(line)) {
      break;
    }
    if (/^T[ií]tulo\s*[:\-]/i.test(line) && blocks.length === 0 && !current) {
      continue;
    }
    const headerMatch = line.match(qHeaderRegex);
    const numMatch = headerMatch ? null : line.match(qNumRegex);

    if (headerMatch) {
      const n = parseInt(headerMatch[1], 10);
      if (n >= 1 && n <= 200) {
        if (current && current.lines.length > 0) blocks.push(current);
        current = { number: n, lines: headerMatch[2]?.trim() ? [headerMatch[2].trim()] : [] };
        continue;
      }
    } else if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      const hasOptionsInCurrent = current
        ? current.lines.filter((l) => /^\s*(?:\(?[A-Ea-e]\)|[A-Ea-e]\s*[\)\.\:\-])\s+/.test(l)).length >= 2
        : true;
      const hasEmbeddedSubOne = current
        ? current.lines.some((l) => /^\s*1\s*[\.\-\)]\s+/.test(l))
        : false;
      const isLikelySubList =
        current !== null &&
        !hasOptionsInCurrent &&
        (n !== current.number + 1 || hasEmbeddedSubOne || current.lines.length === 0);

      if (n >= 1 && n <= 200 && !isLikelySubList) {
        if (current && current.lines.length > 0) blocks.push(current);
        current = { number: n, lines: numMatch[2]?.trim() ? [numMatch[2].trim()] : [] };
        continue;
      }
    }
    if (current) {
      current.lines.push(line);
    } else {
      prefaceLines.push(line);
    }
  }
  if (current && current.lines.length > 0) blocks.push(current);

  const hasExplicitExamMarkers = blocks.some((b) =>
    b.lines.some((l) =>
      /^(?:Gabarito(?:\s+Oficial)?|Resposta(?:\s+correta)?|Alternativa\s+correta|Tipo\s*[:\-–]\s*Discursiva|Espelho\s+de\s+Resposta)\b/i.test(
        l
      ) || /^\s*(?:\(?[A-Ea-e]\)|[A-Ea-e]\s*[\)\.\:\-–])\s+/.test(l)
    )
  );
  const looksLikeBetronSummary =
    /^T[íi]tulo\s*[:\-–]\s*Resumo\b/i.test(rawText.trim()) ||
    /\n\s*Vis[ãa]o\s+Geral\s*:/i.test(rawText) ||
    (!hasExplicitExamMarkers &&
      blocks.length >= 2 &&
      blocks.every((b) => b.lines.length <= 2));

  if (looksLikeBetronSummary) {
    const titleMatch = rawText.match(/^T[íi]tulo\s*[:\-–]\s*(.+)$/im);
    const customTitle = titleMatch ? titleMatch[1].trim() : '';
    return {
      normalized: {
        title: customTitle || 'Resumo de Estudo',
        category: 'Outro',
        institution: 'EducaTron',
        questions: []
      },
      formattedExamText: ''
    };
  }

  if (blocks.length === 0 && prefaceLines.length > 0) {
    blocks.push({ number: 1, lines: prefaceLines });
  }

  const parsedQuestions = blocks.map((b, idx) => {
    const qNum = b.number || idx + 1;
    let contextText = '';
    const stemLines: string[] = [];
    const opts: { id: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }[] = [];
    let inlineAnswer = '';
    let inlineExplanation = '';
    let isExplicitDiscursive = false;
    let discursiveMirror = '';
    const expectedKeywords: string[] = [];

    for (const l of b.lines) {
      const ctxMatch = l.match(/^Texto\s+de\s+Apoio\s*[:\-–]\s*(.+)$/i);
      if (ctxMatch) {
        contextText = ctxMatch[1].trim();
        continue;
      }
      const gabMatch = l.match(/^(?:Gabarito|Resposta(?:\s+correta)?|Alternativa\s+correta)\s*[:\-–]\s*\(?([A-Ea-e])\)?\.?\s*$/i);
      if (gabMatch) {
        inlineAnswer = gabMatch[1].toUpperCase();
        continue;
      }
      const justMatch = l.match(/^(?:Justificativa|Resolu[çc][ãa]o|Explica[çc][ãa]o|Coment[áa]rio)\s*[:\-–]\s*(.+)$/i);
      if (justMatch) {
        inlineExplanation = justMatch[1].trim();
        continue;
      }
      if (/^Tipo\s*[:\-–]\s*Discursiva/i.test(l)) {
        isExplicitDiscursive = true;
        continue;
      }
      const mirrorMatch = l.match(/^Espelho\s+de\s+Resposta\s*[:\-–]\s*(.+)$/i);
      if (mirrorMatch) {
        isExplicitDiscursive = true;
        discursiveMirror = mirrorMatch[1].trim();
        continue;
      }
      const kwMatch = l.match(/^Palavras[- ]chave\s*[:\-–]\s*(.+)$/i);
      if (kwMatch) {
        kwMatch[1]
          .split(/[,;]/)
          .map((k) => k.trim())
          .filter(Boolean)
          .forEach((k) => expectedKeywords.push(k));
        continue;
      }

      const optMatch = l.match(/^(?:[\(\[]\s*([xX*])\s*[\)\]]\s*)?(?:\(([A-Ea-e])\)|\[([A-Ea-e])\]|([A-Ea-e])\s*\(\s*[xX*]?\s*\)|([A-Ea-e])\s*[\)\.\:\-])\s+(.+)$/);
      if (optMatch) {
        const isMarked = Boolean(optMatch[1]);
        const letter = (optMatch[2] || optMatch[3] || optMatch[4] || optMatch[5]).toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
        const optText = optMatch[6].trim();
        if (!opts.some((o) => o.id === letter)) {
          opts.push({ id: letter, text: optText });
          if (isMarked && !inlineAnswer) inlineAnswer = letter;
          continue;
        }
      }

      if (opts.length > 0 && !isExplicitDiscursive) {
        opts[opts.length - 1].text += ' ' + l;
      } else {
        stemLines.push(l);
      }
    }

    const isMc = !isExplicitDiscursive && opts.length >= 2;
    const explicitKey = inlineAnswer || answerMap[qNum] || answerMap[idx + 1] || '';
    const hasVerifiedKey = Boolean(explicitKey && opts.some((o) => o.id === explicitKey));
    const chosenAnswer = isMc
      ? hasVerifiedKey
        ? explicitKey
        : ''
      : discursiveMirror || inlineExplanation || 'Resposta discursiva fundamentada no conteúdo analisado.';

    const stemJoined = stemLines.join(' ').trim() || `Questão ${qNum}`;
    const qDetection = detectTopicAndSubject({
      topic: stemJoined,
      manualSubject: 'AUTO',
      materialText: `${contextText ? contextText + ' ' : ''}${stemJoined}`
    });

    return {
      number: qNum,
      text: stemJoined,
      ...(contextText ? { contextText } : {}),
      type: isMc ? 'multiple_choice' : 'discursive',
      options: isMc ? opts : [],
      correctAnswer: chosenAnswer,
      answerVerified: isMc ? hasVerifiedKey : true,
      expectedKeywords,
      subject: qDetection.resolvedSubject,
      topic: qDetection.cleanTopic || `Questão ${qNum}`,
      explanation:
        inlineExplanation ||
        (isMc
          ? hasVerifiedKey
            ? `Alternativa correta: ${chosenAnswer}.`
            : 'Gabarito oficial não localizado no documento.'
          : discursiveMirror || 'Critério de resposta baseado no conteúdo.'),
      difficulty: 'Médio'
    };
  });

  const normalized = normalizeExamPayload(
    {
      title: 'Prova Organizada pelo Betron',
      category: 'ENEM',
      institution: 'EducaTron • Betron',
      questions: parsedQuestions
    },
    rawText,
    'Prova Organizada pelo Betron'
  );

  return {
    normalized,
    formattedExamText: formatStructuredExamAsCanonicalText(normalized)
  };
}

// Helper de resposta de contingência do Betron quando a API remota estiver sem chave ou ocupada
function getBetronLocalFallback(message: string, mode: string, content: string) {
  const msgLower = (message || '').toLowerCase();

  if (
    mode === 'generate_exam' ||
    mode === 'convert_exam' ||
    msgLower.includes('formatar prova') ||
    msgLower.includes('converter prova') ||
    msgLower.includes('gerar prova') ||
    msgLower.includes('gerar simulado') ||
    msgLower.includes('criar prova') ||
    msgLower.includes('criar simulado')
  ) {
    return {
      reply:
        'Aqui no chat eu ajudo apenas com **dicas de estudo** e **dicas do sistema**. Para gerar provas e simulados a partir dos resumos do Módulo 1, acesse o **Módulo 4 — Provas & Simulados (Roxo)** no menu superior!',
      action: 'none'
    };
  }

  if (
    mode === 'generate_summary' ||
    mode === 'organize_notes' ||
    msgLower.includes('anota') ||
    msgLower.includes('resumo') ||
    msgLower.includes('resuma') ||
    msgLower.includes('sintetiz')
  ) {
    return {
      reply: 'O envio de arquivos PDF, fotos do caderno e geração de resumos é feito exclusivamente no **Módulo 1 — Resumos & Material (Vermelho)** no menu superior. Lá o Betron cria seu resumo estruturado e envia direto para o **Módulo 2 (Videoaula + Leitura)**!',
      action: 'none'
    };
  }

  if (mode === 'study_tip' || msgLower.includes('dica') || msgLower.includes('como estudar') || msgLower.includes('mnem')) {
    const tips = [
      'Técnica de Feynman: Tente explicar o conteúdo em voz alta com suas próprias palavras para uma criança de 10 anos. Onde você travar, é o ponto exato a revisar!',
      'Alerta de Pegadinha: Cuidado com termos absolutistas em provas ("sempre", "nunca", "exclusivamente"). 90% das vezes eles indicam alternativas falsas.',
      'Estudo Guiado no Módulo 2 (Azul) + Active Recall no Módulo 3 (Amarelo): Assista à videoaula acompanhando seu resumo em tela dividida no Módulo 2 e depois pratique na trilha do Módulo 3!',
      'Curva do Esquecimento de Ebbinghaus: Revise o conteúdo estudado em 24h, 7 dias e 30 dias usando os resumos salvos do Módulo 1 (Vermelho) no Modo Leitura.'
    ];
    return {
      reply: 'Aqui estão algumas técnicas pedagógicas para melhorar seu rendimento nos estudos:',
      action: 'study_tip',
      structuredData: {
        studyTips: tips
      }
    };
  }

  // Dúvidas sobre acesso autorizado por e-mail, PWA e armazenamento local
  if (
    msgLower.includes('login') ||
    msgLower.includes('entrar') ||
    msgLower.includes('cadastro') ||
    msgLower.includes('e-mail') ||
    msgLower.includes('email') ||
    msgLower.includes('whitelist') ||
    msgLower.includes('pwa') ||
    msgLower.includes('acesso') ||
    msgLower.includes('offline') ||
    msgLower.includes('ceti') ||
    msgLower.includes('local')
  ) {
    return {
      reply:
        'O **EducaTron** funciona com liberação por **Lista de Autorização por E-mail** e armazenamento 100% local (`localStorage` e `IndexedDB`), com suporte a **PWA**:\n\n1. Na tela de entrada, selecione se você é estudante escolar vinculado ou usuário externo e informe seu **e-mail autorizado**;\n2. Preencha seu cadastro local com **foto**, **nome civil**, opção de **nome social** e **objetivo de estudo**;\n3. Após a confirmação, seus dados ficam salvos no dispositivo, a instalação como **PWA** é liberada e nas próximas aberturas você entra direto.',
      action: 'none'
    };
  }

  // Dúvidas sobre os 7 módulos atuais do sistema
  if (msgLower.includes('modulo 1') || msgLower.includes('módulo 1') || msgLower.includes('resumo') || msgLower.includes('material')) {
    return {
      reply: 'O **Módulo 1 — Resumos & Material (Vermelho)** é o único lugar para enviar PDFs e fotos do caderno (com disciplina e nome do conteúdo), gerando resumos estruturados com **Modo Leitura**, **PDF com sua foto** e envio direto para o **Módulo 2 (Videoaula + Leitura)**.',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 2') || msgLower.includes('módulo 2') || msgLower.includes('video') || msgLower.includes('vídeo') || msgLower.includes('aula')) {
    return {
      reply: 'O **Módulo 2 — Videoaula + Leitura (Azul)** recebe o resumo do Módulo 1 em tela dividida: metade exibe uma videoaula educacional encontrada automaticamente sobre o tema e a outra metade exibe seu resumo em Modo Leitura, com botão para concluir e ir direto às atividades no **Módulo 3**.',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 3') || msgLower.includes('módulo 3') || msgLower.includes('atividad') || msgLower.includes('flashcard') || msgLower.includes('trilha')) {
    return {
      reply: 'O **Módulo 3 — Atividades Variadas (Amarelo)** usa os resumos salvos do Módulo 1 (ou recebidos do Módulo 2) para criar trilhas interativas estilo Duolingo (múltipla escolha, associação de pares, flashcards e discursivas).',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 4') || msgLower.includes('módulo 4') || msgLower.includes('prova') || msgLower.includes('simulado')) {
    return {
      reply: 'O **Módulo 4 — Provas & Simulados (Roxo)** transforma os resumos do Módulo 1 em simulados na categoria e quantidade de questões escolhidas, com **correção instantânea integrada**.',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 5') || msgLower.includes('módulo 5') || msgLower.includes('foto') || msgLower.includes('caderno') || msgLower.includes('apostila')) {
    return {
      reply: 'O **Módulo 5 — Correção Orientada por Foto (Rosa)** analisa fotos do seu caderno, livro ou apostila via Gemini Vision, identifica cada questão respondida e mostra passo a passo onde você acertou, onde errou e como resolver corretamente.',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 6') || msgLower.includes('módulo 6') || msgLower.includes('reda')) {
    return {
      reply: 'O **Módulo 6 — Redação Betron (Cinza Escuro)** corrige sua redação dissertativo-argumentativa no padrão oficial do **ENEM**, pontuando as **5 competências** de 0 a 1000 com apontamentos detalhados do Betron.',
      action: 'none'
    };
  }
  if (msgLower.includes('modulo 7') || msgLower.includes('módulo 7') || msgLower.includes('diagn') || msgLower.includes('relat') || msgLower.includes('pdf')) {
    return {
      reply: 'O **Módulo 7 — Diagnóstico (Verde)** concentra seu histórico de provas, atividades, correções por foto e redações, gráficos de evolução por disciplina e geração do **boletim pedagógico em PDF**.',
      action: 'none'
    };
  }

  return {
    reply: 'Olá! Eu sou o **Betron**, seu assistente de estudos no **EducaTron**. Aqui no chat ajudo com **dicas de estudo** e **dúvidas sobre os 7 módulos**. Para enviar PDFs ou fotos e gerar resumos, acesse o **Módulo 1 (Vermelho)**!',
    action: 'none'
  };
}

const BETRON_EXAM_SYSTEM_INSTRUCTION = `Você é o Betron, um gerador pedagógico objetivo de provas e simulados do sistema EducaTron.
REGRAS RÍGIDAS DE COMPORTAMENTO:
1. Quando o usuário solicitar uma prova, simulado, avaliação, lista de exercícios ou questões, gere diretamente as questões no formato JSON estruturado exigido pelo schema.
2. NUNCA desvie do assunto solicitado, NUNCA dê respostas vagas, NUNCA faça comentários introdutórios conversacionais e NUNCA apenas fale sobre a matéria em vez de gerar as questões.
3. Cada item do array "questoes" deve seguir rigorosamente o padrão ENEM/vestibular:
   - "enunciado": claro, completo e contextualizado, sem numeração inicial (não comece com "Questão 1").
   - "alternativas": array com EXATAMENTE 5 strings em texto limpo (sem prefixos como "A)", "(A)", "1." ou marcadores), com 4 distratores plausíveis e apenas 1 correta.
   - "correta": índice numérico inteiro de 0 a 4 apontando para a alternativa correta dentro de "alternativas".
   - "explicacao": justificativa curta, clara e técnica explicando por que a alternativa escolhida é a correta.
4. Se o aluno enviar um texto-base, prova colada ou anotações, extraia ou elabore questões fiéis a esse material preservando eventual gabarito explícito. Se pedir por tema ou disciplina (ex: "gere uma prova de História"), gere questões inéditas de alta qualidade sobre o tema.`;

const BETRON_CHAT_SYSTEM_INSTRUCTION = `Você é o Betrom (Betron), assistente pedagógico no EducaTron.
ESCOPO EXCLUSIVO:
- Você no chat serve APENAS para: (1) dar dicas de estudo/memorização/ENEM, e (2) tirar dúvidas e dar dicas sobre como usar os 7 módulos do EducaTron.
- O envio de arquivos PDF/fotos para gerar resumos acontece EXCLUSIVAMENTE no Módulo 1 (Vermelho); se o aluno pedir para enviar materiais ou gerar resumo aqui, oriente-o gentilmente a acessar o Módulo 1 — Resumos (Vermelho).
- Para correção orientada de foto de atividade escolar do caderno/livro/apostila, oriente o aluno a acessar o Módulo 5 — Correção Orientada por Foto (Rosa).
- Você NÃO gera provas nem simulados no assistente: se o aluno pedir uma prova ou simulado, oriente-o gentilmente a acessar o Módulo 4 — Provas & Simulados (Roxo).
REGRAS DE COMUNICAÇÃO:
- Seja objetivo, claro, didático e acolhedor em português.
- É estritamente proibido descrever sua própria aparência física, corpo, cores, olhos, circuitos, asas, antenas ou acessórios (como óculos, caderno, livro ou caneta).`;

const BETRON_CONFIGURED_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen'
] as const;

const TRAIL_GENERATION_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen'
] as const;

function isModelPermanent404Error(err: any): boolean {
  const msg = String(err?.message || err || '');
  return (
    err?.status === 404 ||
    msg.includes('"code":404') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('no longer available')
  );
}

function isModelQuotaExhaustedError(err: any): boolean {
  const msg = String(err?.message || err || '');
  return (
    err?.status === 429 ||
    msg.includes('"code":429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('limit: 0')
  );
}

function isModelSwitchableError(err: any): boolean {
  const msg = String(err?.message || err || '');
  return (
    isModelPermanent404Error(err) ||
    err?.status === 503 ||
    err?.status === 429 ||
    msg.includes('"code":503') ||
    msg.includes('"code":429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('Tempo limite')
  );
}

function buildExamModelConfig(_model: string, examSchema: Record<string, any>) {
  return {
    systemInstruction: BETRON_EXAM_SYSTEM_INSTRUCTION,
    responseMimeType: 'application/json',
    responseSchema: examSchema
  };
}

async function generateStructuredBetronExam(
  ai: GoogleGenAI,
  params: {
    userMessage: string;
    content?: string;
    maxAttempts?: number;
    targetCount?: number;
    allowDiscursive?: boolean;
    activityItems?: any[];
    subject?: string;
    topic?: string;
    title?: string;
  }
) {
  const { userMessage, content = '', maxAttempts = 2 } = params;
  const activityItems = Array.isArray(params.activityItems) ? params.activityItems : [];
  const isPostActivity = activityItems.length > 0;
  const allowDiscursive = Boolean(params.allowDiscursive || isPostActivity);
  const requestedCount = Math.min(
    15,
    Math.max(
      1,
      params.targetCount || extractRequestedQuestionCount(userMessage, isPostActivity ? 10 : 5)
    )
  );
  const trimmedContent = content.trim().slice(0, 30000);
  const trimmedMessage = userMessage.trim();

  const questionItemProperties: Record<string, any> = allowDiscursive
    ? {
        tipo: {
          type: Type.STRING,
          enum: ['multiple_choice', 'discursive'],
          description: 'Tipo da questão: multiple_choice ou discursive'
        },
        topico: {
          type: Type.STRING,
          description: 'Subtópico específico da atividade avaliado nesta questão'
        },
        enunciado: {
          type: Type.STRING,
          description: 'Enunciado completo e contextualizado, sem numeração inicial'
        },
        alternativas: {
          type: Type.ARRAY,
          description: 'Exatamente 5 alternativas distintas em texto limpo para multiple_choice; array vazio [] para discursive',
          items: { type: Type.STRING }
        },
        correta: {
          type: Type.INTEGER,
          description: 'Índice de 0 a 4 da alternativa correta para multiple_choice (use 0 para discursive)'
        },
        espelhoResposta: {
          type: Type.STRING,
          description: 'Resposta completa esperada para questões discursive (vazio para multiple_choice)'
        },
        palavrasChave: {
          type: Type.ARRAY,
          description: 'De 3 a 5 palavras-chave essenciais para correção discursiva (vazio para multiple_choice)',
          items: { type: Type.STRING }
        },
        explicacao: {
          type: Type.STRING,
          description: 'Justificativa curta e fiel ao conteúdo da atividade'
        }
      }
    : {
        enunciado: {
          type: Type.STRING,
          description: 'Enunciado completo e contextualizado no padrão ENEM/vestibular, sem numeração inicial'
        },
        alternativas: {
          type: Type.ARRAY,
          description: 'Exatamente 5 alternativas distintas em texto limpo, sem prefixos A), B), etc.',
          items: { type: Type.STRING }
        },
        correta: {
          type: Type.INTEGER,
          description: 'Índice numérico de 0 a 4 correspondente à alternativa correta em alternativas'
        },
        explicacao: {
          type: Type.STRING,
          description: 'Justificativa curta e objetiva do gabarito'
        }
      };

  const examSchema = {
    type: Type.OBJECT,
    properties: {
      titulo: {
        type: Type.STRING,
        description: 'Título curto e claro do simulado ou prova'
      },
      disciplina: {
        type: Type.STRING,
        description: 'Nome da disciplina ou área do conhecimento principal'
      },
      questoes: {
        type: Type.ARRAY,
        description: `Array contendo EXATAMENTE ${requestedCount} questões`,
        items: {
          type: Type.OBJECT,
          properties: questionItemProperties,
          required: allowDiscursive
            ? ['tipo', 'topico', 'enunciado', 'alternativas', 'correta', 'espelhoResposta', 'palavrasChave', 'explicacao']
            : ['enunciado', 'alternativas', 'correta', 'explicacao']
        }
      }
    },
    required: ['titulo', 'disciplina', 'questoes']
  };

  const activityReferenceBlock = isPostActivity
    ? activityItems
        .map((it: any, idx: number) => {
          const priority = it.isFocusLesson ? 'PRIORITÁRIA' : 'TRILHA';
          if (it.exerciseType === 'match' && Array.isArray(it.pairs)) {
            return `[Item ${idx + 1} · ${priority} · Associação · ${it.topic || ''}] Pares: ${it.pairs
              .map((p: any) => `"${p.left}" => "${p.right}"`)
              .join(' | ')}`;
          }
          if (it.exerciseType === 'multiple_choice' && Array.isArray(it.options)) {
            return `[Item ${idx + 1} · ${priority} · Múltipla Escolha · ${it.topic || ''}] Pergunta: ${it.prompt}\nResposta Correta: ${it.answer}\nAlternativas originais: ${it.options.join(' / ')}${it.explanation ? `\nExplicação: ${it.explanation}` : ''}`;
          }
          return `[Item ${idx + 1} · ${priority} · ${it.exerciseType === 'discursive' ? 'Discursiva' : 'Flashcard'} · ${it.topic || ''}] Pergunta: ${it.prompt}\nResposta Esperada: ${it.answer}${it.explanation ? `\nExplicação: ${it.explanation}` : ''}`;
        })
        .join('\n\n')
    : '';

  let lastError: any = null;
  let lastErrorMessage = 'Falha desconhecida ao gerar questões estruturadas.';
  let retryFeedback = '';
  const retiredModels = new Set<string>();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const activeModels = BETRON_CONFIGURED_MODELS.filter((m) => !retiredModels.has(m));
    for (const currentModel of activeModels) {
      try {
        const desiredDisc = allowDiscursive ? 1 : 0;
        const desiredMc = Math.max(0, requestedCount - desiredDisc);

        const prompt = isPostActivity
          ? `SOLICITAÇÃO DO ESTUDANTE (EducaTron):
"${trimmedMessage || `Gere um simulado de ${requestedCount} questões coerentes com a atividade concluída.`}"

DISCIPLINA: ${params.subject || 'Conforme atividade'}
ASSUNTO CENTRAL: ${params.topic || 'Conforme atividade'}

REGRAS ESTRITAS DE FIDELIDADE E PRECISÃO:
1. Gere EXATAMENTE ${requestedCount} questões em "questoes": ${desiredMc} questões com tipo="multiple_choice" (cada uma com exatamente 5 strings limpas em "alternativas" e "correta" de 0 a 4) e APENAS ${desiredDisc} questão com tipo="discursive" (com "alternativas": [], "correta": 0, "espelhoResposta" claro e "palavrasChave" de 3 a 5 termos).
2. COERÊNCIA ABSOLUTA COM A ATIVIDADE: TODAS as ${requestedCount} questões devem cobrar EXCLUSIVAMENTE os conceitos, definições, fórmulas, relações e respostas presentes nos itens da atividade abaixo (priorize os itens marcados como PRIORITÁRIA e complete com os demais itens da mesma trilha).
3. É PROIBIDO inventar temas fora da atividade, contradizer as respostas abaixo ou criar questões vagas. Contextualize bem no padrão ENEM e Vestibulares mantendo total fidelidade ao conteúdo praticado.

QUESTÕES E RESPOSTAS DA ATIVIDADE CONCLUÍDA:
"""
${activityReferenceBlock.slice(0, 26000)}
"""
${retryFeedback ? `\nCORREÇÃO OBRIGATÓRIA NA TENTATIVA ${attempt}: ${retryFeedback}\n` : ''}
Retorne o JSON estrito com exatamente ${requestedCount} questões (${desiredMc} objetivas e ${desiredDisc} discursiva).`
          : `SOLICITAÇÃO DO ESTUDANTE (EducaTron):
"${trimmedMessage || 'Gere um simulado objetivo com base no material abaixo.'}"

QUANTIDADE ALVO DE QUESTÕES: ${
              params.targetCount
                ? `EXATAMENTE ${requestedCount} questões.`
                : trimmedContent
                ? `Extraia todas as questões presentes no material ou gere ${requestedCount} questões inéditas caso seja um resumo/anotações.`
                : `${requestedCount} questões inéditas no padrão ENEM/vestibular.`
            }

${trimmedContent ? `MATERIAL-BASE / ANOTAÇÕES / PROVA FORNECIDA:\n"""\n${trimmedContent}\n"""\n` : ''}${retryFeedback ? `CORREÇÃO OBRIGATÓRIA NA TENTATIVA ${attempt}: ${retryFeedback}\n` : ''}
Gere agora o JSON estrito com "titulo", "disciplina" e "questoes", garantindo que cada questão objetiva tenha exatamente 5 strings em "alternativas", "correta" inteiro entre 0 e 4, e "explicacao" objetiva.`;

        const attemptPromise = ai.models.generateContent({
          model: currentModel,
          contents: prompt,
          config: buildExamModelConfig(currentModel, examSchema)
        });

        const timeoutMs = Math.min(140000, 50000 + requestedCount * 3500);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Tempo limite na geração estruturada da prova (${Math.round(timeoutMs / 1000)}s).`)), timeoutMs)
        );

        const response = await Promise.race([attemptPromise, timeoutPromise]);
        const rawText = (response.text || '').trim();
        if (!rawText) {
          throw new Error('Modelo retornou resposta vazia.');
        }

        const parsed = safeParseModelJson(rawText);
        const validation = validateBetronQuestoes(parsed, {
          allowDiscursive,
          allowFourOptions: isPostActivity
        });

        if (!validation.valid || validation.questoes.length === 0) {
          throw new Error(validation.errors.join(' | ') || 'Array questoes vazio ou malformado.');
        }

        const disciplina = String(params.subject || parsed?.disciplina || 'Conhecimentos Gerais').trim();
        const titulo = String(params.title || parsed?.titulo || `Simulado de ${disciplina}`).trim();

        let finalQuestoes = validation.questoes;
        const currentDiscCount = finalQuestoes.filter((q) => q.tipo === 'discursive').length;
        if (isPostActivity && (finalQuestoes.length !== requestedCount || currentDiscCount !== desiredDisc)) {
          const adjusted = buildExamFromTrailActivityItems({
            activityItems,
            targetCount: requestedCount,
            includeDiscursive: allowDiscursive,
            subject: disciplina,
            topic: params.topic,
            title: titulo,
            existingQuestoes: finalQuestoes
          });
          if (adjusted) {
            finalQuestoes = adjusted.questoes;
          }
        }

        const structuredExam = mapQuestoesToStructuredExam(finalQuestoes, {
          titulo,
          disciplina,
          category: isPostActivity ? 'Simulado de Trilha' : 'ENEM'
        });
        const formattedExamText = formatQuestoesAsCanonicalText(finalQuestoes, titulo);

        return {
          titulo,
          disciplina,
          questoes: finalQuestoes,
          structuredExam,
          formattedExamText,
          attempts: attempt,
          modelUsed: currentModel
        };
      } catch (err: any) {
        lastError = err;
        if (isModelPermanent404Error(err) || isModelQuotaExhaustedError(err)) {
          retiredModels.add(currentModel);
          lastErrorMessage = isModelQuotaExhaustedError(err)
            ? `Cota temporariamente indisponível em ${currentModel}.`
            : `Modelo ${currentModel} indisponível.`;
          continue;
        }
        lastErrorMessage = err?.message || String(err);
        if (isModelSwitchableError(err) || isTransientGeminiError(err)) {
          continue;
        }
        retryFeedback = `Tentativa anterior falhou. Garanta exatamente ${requestedCount} questões válidas em "questoes".`;
        break;
      }
    }

    if (attempt < maxAttempts) {
      await delayMs(1100 * attempt + Math.floor(Math.random() * 450));
    }
  }

  throw lastError || new Error(lastErrorMessage);
}

function isGeminiKeyValid(apiKey: string | undefined): apiKey is string {
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY' && !apiKey.startsWith('MY_'));
}

// Rota dedicada do Módulo 1 / Pós-Atividade: geração estrita de simulados estruturados
app.post('/api/betron/generate-exam', async (req, res) => {
  const {
    message = '',
    content = '',
    targetCount,
    allowDiscursive,
    activityItems,
    subject,
    topic,
    title
  } = req.body || {};
  const msgStr = String(message || '').trim();
  const contentStr = String(content || '').trim();
  const hasActivityItems = Array.isArray(activityItems) && activityItems.length > 0;

  if (!msgStr && !contentStr && !hasActivityItems) {
    return res.status(400).json({
      ok: false,
      action: 'exam_error',
      error: 'Informe o tema, disciplina ou cole o material para gerar o simulado.'
    });
  }

  const generationOptions = {
    targetCount: typeof targetCount === 'number' ? targetCount : undefined,
    allowDiscursive: typeof allowDiscursive === 'boolean' ? allowDiscursive : undefined,
    activityItems: hasActivityItems ? activityItems : undefined,
    subject: subject ? String(subject) : undefined,
    topic: topic ? String(topic) : undefined,
    title: title ? String(title) : undefined
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      mode: 'generate_exam',
      action: 'exam_error',
      retryable: false,
      error: 'A chave GEMINI_API_KEY não está configurada corretamente em Settings > Secrets.'
    });
  }

  try {
    const ai = createAiClient(apiKey, 145000);
    const result = await generateStructuredBetronExam(ai, {
      userMessage: msgStr,
      content: contentStr,
      maxAttempts: 2,
      ...generationOptions
    });

    return res.json({
      ok: true,
      mode: 'generate_exam',
      action: 'exam_ready',
      reply: `Simulado "${result.titulo}" gerado com ${result.questoes.length} ${result.questoes.length === 1 ? 'questão validada' : 'questões validadas'}.`,
      structuredData: {
        examTitle: result.titulo,
        disciplina: result.disciplina,
        questionCount: result.questoes.length,
        questoes: result.questoes,
        structuredExam: result.structuredExam,
        formattedExamText: result.formattedExamText
      }
    });
  } catch (error: any) {
    const errDetails = extractGeminiErrorDetails(error);
    console.warn('Erro na geração estruturada de simulado via Gemini:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      ok: false,
      mode: 'generate_exam',
      action: 'exam_error',
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout,
      error: errDetails.userMessage,
      details: error?.message || 'Erro ao gerar simulado estruturado.'
    });
  }
});

const BETRON_SUMMARY_SYSTEM_INSTRUCTION = `Você é o Betron, arquiteto pedagógico de máxima precisão acadêmica do EducaTron.
SUA MISSÃO NO MODO RESUMO:
1. Analisar com rigor científico e pedagógico absoluto TODOS os arquivos e imagens anexados (cadernos manuscritos, livros didáticos, apostilas, slides, fotos de quadro e anotações).
2. LEITURA EXAUSTIVA DE CADA PÁGINA/FOTO:
   - Se o estudante enviou múltiplas fotos ou páginas, você DEVE examinar e sintetizar cada uma das páginas enviadas, em sequência, sem focar apenas na primeira imagem.
   - Transcreva e estruture com fidelidade total conceitos centrais, definições formais, fórmulas matemáticas/físicas/químicas completas (com legendas de variáveis), datas, autores, etapas de processos biológicos/históricos/técnicos, classificações e exceções.
3. PRECISÃO DA DISCIPLINA E CONTEXTO:
   - Respeite estritamente a disciplina e o curso técnico informados pelo aluno (ex: Matemática, Física, Química, Biologia, História, Geografia, Filosofia, Sociologia, Português/Literatura, ou cursos técnicos como Enfermagem, Informática, Administração, Agropecuária, Contabilidade, Meio Ambiente).
   - Use a terminologia técnica exata da área, sem simplificações excessivas ou generalismos vagos de senso comum.
4. PADRÃO DOS PONTOS-CHAVE ("keyPoints"):
   - Crie de 4 a 16 pontos-chave proporcionais à extensão real do material, cobrindo todo o conteúdo enviado sem superficialidade e sem inventar enchimento caso o anexo seja breve.
   - Cada "heading" deve ser temático, claro e específico (ex: "Equação Fundamental da Calorimetria e Capacidade Térmica", "Mecanismo da Respiração Celular: Ciclo de Krebs", "Princípio da Separação dos Poderes em Montesquieu").
   - Cada "detail" deve ser uma explicação densa, autocontida, com 3 a 5 frases completas (ou explicação objetiva completa quando o ponto for uma fórmula/definição curta) explicando o conceito, o funcionamento, as variáveis envolvidas e a aplicação real.
5. VISÃO GERAL ("overview") E DICA DE PROVA ("examTip"):
   - "overview": síntese sólida de 3 a 6 frases conectando contexto, fundamentos teóricos, desdobramentos práticos e relevância do tema.
   - "examTip": orientação estratégica aprofundada para o ENEM, vestibulares e provas técnicas, detalhando armadilhas conceituais frequentes e formas clássicas de cobrança.
6. Retorne estritamente o JSON com base no schema definido, sem markdown decorativo e sem omissões.`;

async function extractVisualStudyNotesFromBatch(
  ai: GoogleGenAI,
  batchParts: Array<any>,
  batchLabel: string,
  subjectHint: string,
  titleHint: string
): Promise<string> {
  const prompt = `Você é o leitor óptico e pedagógico de alta precisão do EducaTron.
Analise integralmente todos os arquivos anexados neste lote (${batchLabel}) ${subjectHint ? `da disciplina ${subjectHint}` : ''} ${titleHint ? `sobre "${titleHint}"` : ''}.
Extraia e transcreva de forma organizada e fiel TODO o conteúdo relevante presente nesses arquivos:
- Títulos, subtítulos, conceitos, definições completas, datas, nomes próprios, etapas de processos, listas, fórmulas matemáticas/químicas/físicas, regras, exceções e observações de quadro/apostila.
- Não invente informações externas; registre com máxima precisão o que consta nos arquivos.
Retorne apenas texto organizado por tópicos, sem markdown decorativo excessivo.`;

  const payload = {
    parts: [{ text: prompt }, ...batchParts]
  };

  const retiredModels = new Set<string>();
  let lastBatchErr: any = null;
  const maxRounds = 2;

  for (let round = 1; round <= maxRounds; round++) {
    const activeModels = BETRON_CONFIGURED_MODELS.filter((m) => !retiredModels.has(m));
    for (const currentModel of activeModels) {
      const perModelConfig: Record<string, any> = {};
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model: currentModel,
            contents: payload,
            config: perModelConfig
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Tempo limite ao ler lote de anexos.')), 75000)
          )
        ]);
        const text = (response.text || '').trim();
        if (text.length >= 20) return text;
        throw new Error('Leitura visual retornou conteúdo insuficiente.');
      } catch (err: any) {
        lastBatchErr = err;
        if (isModelPermanent404Error(err) || isModelQuotaExhaustedError(err)) {
          retiredModels.add(currentModel);
        }
        if (isModelSwitchableError(err) || isTransientGeminiError(err)) {
          continue;
        }
        throw err;
      }
    }
    if (round < maxRounds && activeModels.length > 0 && isTransientGeminiError(lastBatchErr)) {
      await delayMs(1100 * round + Math.floor(Math.random() * 450));
    } else {
      break;
    }
  }
  throw lastBatchErr || new Error('Não foi possível extrair o conteúdo visual dos anexos.');
}

function normalizeInlineImageMime(rawMime: string): string {
  const cleaned = String(rawMime || '').trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  if (/^image\/(png|jpeg|webp|heic|heif)$/i.test(cleaned)) return cleaned;
  return 'image/jpeg';
}

async function generateStructuredBetronSummary(
  ai: GoogleGenAI,
  params: {
    userMessage: string;
    content?: string;
    subject?: string;
    title?: string;
    pdfBase64?: string;
    pdfs?: Array<{ name?: string; base64?: string }>;
    imageBase64?: string;
    mimeType?: string;
    images?: Array<{ name?: string; base64?: string; imageBase64?: string; mimeType?: string }>;
  }
) {
  const userMessage = String(params.userMessage || '').trim();
  const explicitSubject =
    params.subject && params.subject !== 'AUTO' ? String(params.subject).trim() : '';
  const explicitTitle = String(params.title || '').trim();
  let content = String(params.content || '').trim().slice(0, 150000);

  const normalizedPdfs: Array<{ name: string; base64: string }> = [];
  const rawPdfList = Array.isArray(params.pdfs) ? params.pdfs : [];
  for (let i = 0; i < rawPdfList.length; i++) {
    const item = rawPdfList[i];
    if (!item) continue;
    const rawStr = String(item.base64 || '').trim();
    const cleanB64 = rawStr.includes(',') ? rawStr.split(',')[1].trim() : rawStr;
    if (!cleanB64) continue;
    normalizedPdfs.push({
      name: String(item.name || `Documento_${i + 1}.pdf`).trim(),
      base64: cleanB64
    });
  }
  if (normalizedPdfs.length === 0 && params.pdfBase64) {
    const rawPdfBase64 = String(params.pdfBase64 || '').trim();
    const cleanPdfBase64 = rawPdfBase64.includes(',') ? rawPdfBase64.split(',')[1].trim() : rawPdfBase64;
    if (cleanPdfBase64) {
      normalizedPdfs.push({ name: 'Documento.pdf', base64: cleanPdfBase64 });
    }
  }

  // Se houver PDFs binários sem camada de texto já informada, tenta extrair texto no servidor via pdfjs
  const binaryPdfsForVision: Array<{ name: string; base64: string }> = [];
  if (normalizedPdfs.length > 0) {
    const serverExtractedPdfChunks: string[] = [];
    for (const pdf of normalizedPdfs) {
      let extractedServerText = '';
      if (content.length < 300 || pdf.base64.length > 5 * 1024 * 1024) {
        try {
          const parsedPdf = await extractPdfTextFromBase64Server(pdf.base64);
          extractedServerText = parsedPdf.text || '';
        } catch {
          extractedServerText = '';
        }
      }
      if (extractedServerText.length >= 250) {
        serverExtractedPdfChunks.push(`=== TEXTO EXTRAÍDO DO PDF (${pdf.name}) ===\n${extractedServerText}`);
      }
      if (extractedServerText.length < 600 || pdf.base64.length <= 4 * 1024 * 1024) {
        binaryPdfsForVision.push(pdf);
      }
    }
    if (serverExtractedPdfChunks.length > 0 && content.length < 300) {
      content = [content, ...serverExtractedPdfChunks].filter(Boolean).join('\n\n').slice(0, 150000);
    }
  }

  const normalizedImages: Array<{ name: string; base64: string; mimeType: string }> = [];
  const rawList = Array.isArray(params.images) ? params.images : [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item) continue;
    const rawStr = String(item.base64 || item.imageBase64 || '').trim();
    const cleanB64 = rawStr.includes(',') ? rawStr.split(',')[1].trim() : rawStr;
    if (!cleanB64) continue;
    normalizedImages.push({
      name: String(item.name || `Foto_${i + 1}`).trim(),
      base64: cleanB64,
      mimeType: normalizeInlineImageMime(String(item.mimeType || ''))
    });
  }

  if (normalizedImages.length === 0 && params.imageBase64) {
    const rawImage = String(params.imageBase64 || '').trim();
    const cleanImageBase64 = rawImage.includes(',') ? rawImage.split(',')[1].trim() : rawImage;
    if (cleanImageBase64) {
      normalizedImages.push({
        name: 'Foto_1',
        base64: cleanImageBase64,
        mimeType: normalizeInlineImageMime(String(params.mimeType || ''))
      });
    }
  }

  const hasPdfAttachment = normalizedPdfs.length > 0;
  const hasImages = normalizedImages.length > 0;
  const hasBinaryAttachment = hasImages || binaryPdfsForVision.length > 0;

  const totalBinaryBytes =
    binaryPdfsForVision.reduce((acc, p) => acc + p.base64.length, 0) +
    normalizedImages.reduce((acc, img) => acc + img.base64.length, 0);
  const totalBinaryCount = binaryPdfsForVision.length + normalizedImages.length;

  const isBoilerplateMsg =
    !explicitTitle &&
    /(arquivo\(s\)\s*anexado|resumo\s+de\s+alta\s+precis[aã]o|analise\s+integralmente|extra[ií]do\s+dos\s+arquivos)/i.test(
      userMessage
    );
  const effectiveUserHint = isBoilerplateMsg ? '' : userMessage;
  const cleanedTopic = cleanSummaryPromptTopic(explicitTitle || effectiveUserHint);
  const hasTextHint = Boolean(
    explicitTitle ||
      content ||
      (cleanedTopic && !/foto|imagem|arquivo|anexo|anota[çc][õo]es/i.test(cleanedTopic))
  );
  const detection = detectTopicAndSubject({
    topic: hasTextHint ? cleanedTopic : '',
    manualSubject: explicitSubject || 'AUTO',
    materialText: content || (hasTextHint ? cleanedTopic : '')
  });

  const resolvedDisciplineHint = explicitSubject || detection.resolvedSubject;
  const resolvedTopicHint = explicitTitle || cleanedTopic || detection.cleanTopic || resolvedDisciplineHint;

  // Se houver muitos arquivos binários (> 10 arquivos ou > 12 MB em base64), faz leitura visual em lotes paralelos (concorrência 2)
  let inlineParts: Array<any> = [];
  if (hasBinaryAttachment && (totalBinaryCount > 10 || totalBinaryBytes > 12 * 1024 * 1024)) {
    const allBinaryParts = [
      ...binaryPdfsForVision.map((pdf, idx) => ({
        label: pdf.name,
        kind: 'PDF',
        index: idx + 1,
        part: { inlineData: { mimeType: 'application/pdf', data: pdf.base64 } },
        size: pdf.base64.length
      })),
      ...normalizedImages.map((img, idx) => ({
        label: img.name,
        kind: 'FOTO/PÁGINA',
        index: idx + 1,
        part: { inlineData: { mimeType: img.mimeType, data: img.base64 } },
        size: img.base64.length
      }))
    ];

    const batches: Array<typeof allBinaryParts> = [];
    let currentBatch: typeof allBinaryParts = [];
    let currentBatchBytes = 0;

    for (const item of allBinaryParts) {
      if (
        currentBatch.length >= 5 ||
        (currentBatch.length > 0 && currentBatchBytes + item.size > 9 * 1024 * 1024)
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentBatchBytes = 0;
      }
      currentBatch.push(item);
      currentBatchBytes += item.size;
    }
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    const extractedBatches: string[] = [];
    for (let start = 0; start < batches.length; start += 2) {
      const pair = batches.slice(start, start + 2);
      const pairResults = await Promise.all(
        pair.map(async (batch, offset) => {
          const bIdx = start + offset;
          const batchLabel = batch.map((x) => x.label).join(', ');
          const labeledBatchParts: any[] = [];
          batch.forEach((x) => {
            labeledBatchParts.push({ text: `[${x.kind} ${x.index}: ${x.label}]` });
            labeledBatchParts.push(x.part);
          });
          const notes = await extractVisualStudyNotesFromBatch(
            ai,
            labeledBatchParts,
            `Lote ${bIdx + 1}/${batches.length}: ${batchLabel}`,
            explicitSubject,
            explicitTitle
          );
          return notes
            ? `=== CONTEÚDO EXTRAÍDO DO LOTE ${bIdx + 1} (${batchLabel}) ===\n${notes}`
            : '';
        })
      );
      pairResults.forEach((entry) => {
        if (entry) extractedBatches.push(entry);
      });
    }

    if (extractedBatches.length > 0) {
      content = [content, ...extractedBatches].filter(Boolean).join('\n\n').slice(0, 150000);
    } else {
      const fallbackParts: any[] = [];
      allBinaryParts.slice(0, 14).forEach((x) => {
        fallbackParts.push({ text: `[${x.kind} ${x.index}: ${x.label}]` });
        fallbackParts.push(x.part);
      });
      inlineParts = fallbackParts;
    }
  } else {
    const labeledParts: any[] = [];
    binaryPdfsForVision.forEach((pdf, idx) => {
      labeledParts.push({ text: `[DOCUMENTO PDF ${idx + 1}/${binaryPdfsForVision.length}: ${pdf.name}]` });
      labeledParts.push({ inlineData: { mimeType: 'application/pdf', data: pdf.base64 } });
    });
    normalizedImages.forEach((img, idx) => {
      labeledParts.push({ text: `[PÁGINA/FOTO DO MATERIAL ${idx + 1}/${normalizedImages.length}: ${img.name}]` });
      labeledParts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    });
    inlineParts = labeledParts;
  }

  const summarySchema = {
    type: Type.OBJECT,
    properties: {
      summaryTitle: {
        type: Type.STRING,
        description: 'Título temático fiel, técnico e abrangente para o resumo de estudos.'
      },
      subject: {
        type: Type.STRING,
        description: 'Disciplina escolar ou curso técnico exato (preservando rigorosamente a informada pelo aluno).'
      },
      topic: {
        type: Type.STRING,
        description: 'Assunto específico delimitado abordado nos materiais.'
      },
      overview: {
        type: Type.STRING,
        description: 'Síntese conceitual profunda de 4 a 6 frases completas interligando premissas, funcionamento, contexto e relevância prática.'
      },
      keyTopics: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'De 4 a 8 termos técnicos essenciais ou subtópicos cobertos.'
      },
      keyPoints: {
        type: Type.ARRAY,
        description: 'De 4 a 16 pontos essenciais proporcionais ao volume do material, cobrindo o conteúdo de ponta a ponta sem superficialidade.',
        items: {
          type: Type.OBJECT,
          properties: {
            heading: {
              type: Type.STRING,
              description: 'Conceito, fórmula ou subtópico direto e temático.'
            },
            detail: {
              type: Type.STRING,
              description: 'Explicação densa, aprofundada e autocontida (3 a 5 frases ricas em fatos reais, fórmulas explicadas, etapas e dados dos arquivos).'
            }
          },
          required: ['heading', 'detail']
        }
      },
      examTip: {
        type: Type.STRING,
        description: 'Dica estratégica analítica para o ENEM, vestibulares e provas técnicas, detalhando pegadinhas frequentes e modos de cobrança.'
      }
    },
    required: ['summaryTitle', 'subject', 'topic', 'overview', 'keyTopics', 'keyPoints', 'examTip']
  };

  const usesInlineFiles = inlineParts.length > 0;
  const attachmentSummaryLabel = [
    hasPdfAttachment ? `${normalizedPdfs.length} PDF(s)` : '',
    hasImages ? `${normalizedImages.length} foto(s)/imagem(ns)` : ''
  ]
    .filter(Boolean)
    .join(' + ');

  const prompt = usesInlineFiles || content
    ? `PEDIDO DO ESTUDANTE (EducaTron — Síntese Pedagógica de Alta Precisão):
"${userMessage || `Analise integralmente todos os materiais enviados e gere um resumo pedagógico de alta precisão.`}"
${explicitSubject ? `\nDISCIPLINA EXIGIDA PELO ALUNO: ${explicitSubject}` : ''}
${explicitTitle ? `\nTÍTULO DO CONTEÚDO INFORMADO: ${explicitTitle}` : ''}
${attachmentSummaryLabel ? `\nQUANTIDADE DE ANEXOS ENVIADOS: ${attachmentSummaryLabel}` : ''}
${content ? `\nTEXTO EXTRAÍDO DOS MATERIAIS / OCR CONSOLIDADO:\n"""\n${content}\n"""\n` : ''}
DIRETRIZES DE MÁXIMA PRECISÃO E FIDELIDADE ACADÊMICA:
1. Examine e sintetize com rigor cada uma das páginas/fotos e documentos enviados (${attachmentSummaryLabel || 'conteúdo dos anexos'}), cobrindo o conteúdo de ponta a ponta sem ignorar nenhum arquivo.
2. Transcreva com fidelidade absoluta: definições conceituais, fórmulas matemáticas/físicas/químicas completas (com legendas de variáveis), datas, autores, etapas de processos biológicos/históricos/técnicos, classificações e exceções.
3. Se o aluno indicou uma disciplina ou curso técnico ("subject"${explicitSubject ? `: manter obrigatoriamente "${explicitSubject}"` : ''}), adote toda a terminologia técnica dessa área com exatidão acadêmica.
4. Gere de 4 a 16 pontos-chave ("keyPoints") aprofundados proporcionais à extensão real do material enviado. Cada ponto deve conter "heading" específico e "detail" rico e autocontido fundamentado nos fatos reais do material.`
    : `PEDIDO DO ESTUDANTE (EducaTron):
"${userMessage || 'Organize e resuma o conteúdo de estudo abaixo com máxima precisão.'}"

DISCIPLINA: ${resolvedDisciplineHint}
TÍTULO / TEMA DO CONTEÚDO: ${resolvedTopicHint}
Elabore o resumo estruturado completo em JSON${explicitSubject ? ` mantendo "subject" igual a "${explicitSubject}"` : ''}${explicitTitle ? ` e alinhado ao título "${explicitTitle}"` : ''}, com 4 a 14 pontos-chave detalhados em "keyPoints" ("heading" temático e "detail" aprofundado com dados reais).`;

  const contentsPayload: any =
    inlineParts.length > 0
      ? {
          parts: [
            { text: prompt },
            ...inlineParts
          ]
        }
      : prompt;

  const retiredModels = new Set<string>();
  let lastError: any = null;
  let lastErrorMessage = 'Falha ao gerar resumo estruturado.';
  const timeoutMs =
    inlineParts.length > 2 || content.length > 20000
      ? 135000
      : hasPdfAttachment || normalizedImages.length > 1
      ? 105000
      : 75000;
  const maxRounds = 2;

  for (let round = 1; round <= maxRounds; round++) {
    const activeModels = BETRON_CONFIGURED_MODELS.filter((m) => !retiredModels.has(m));
    for (const currentModel of activeModels) {
      const perModelConfig: Record<string, any> = {
        systemInstruction: BETRON_SUMMARY_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: summarySchema
      };

      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model: currentModel,
            contents: contentsPayload,
            config: perModelConfig
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Tempo limite ao gerar resumo estruturado.')), timeoutMs)
          )
        ]);
        const rawText = (response.text || '').trim();
        if (!rawText) {
          throw new Error('Modelo retornou resposta vazia.');
        }
        const parsed = safeParseModelJson(rawText);
        if (explicitSubject) {
          parsed.subject = explicitSubject;
        }
        if (explicitTitle && !parsed.summaryTitle) {
          parsed.summaryTitle = explicitTitle;
        }
        const normalized = normalizeSummaryPayload(parsed, {
          prompt: explicitTitle || effectiveUserHint,
          content,
          subject: explicitSubject || (hasTextHint ? detection.resolvedSubject : undefined),
          topic: explicitTitle || (hasTextHint ? cleanedTopic || detection.cleanTopic : undefined)
        });
        if (!normalized) {
          throw new Error('Resumo retornado sem pontos-chave válidos.');
        }
        return normalized;
      } catch (err: any) {
        lastError = err;
        if (isModelPermanent404Error(err) || isModelQuotaExhaustedError(err)) {
          retiredModels.add(currentModel);
        }
        lastErrorMessage = err?.message || String(err);
        if (
          isModelSwitchableError(err) ||
          isTransientGeminiError(err) ||
          /JSON|vazia|pontos-chave/i.test(lastErrorMessage)
        ) {
          continue;
        }
        throw err;
      }
    }

    if (round < maxRounds && activeModels.length > 0 && isTransientGeminiError(lastError)) {
      await delayMs(1100 * round + Math.floor(Math.random() * 450));
    } else {
      break;
    }
  }

  throw lastError || new Error(lastErrorMessage);
}

// Rota auxiliar de leitura visual em lote para evitar payloads gigantes no resumo do Módulo 1
app.post('/api/betron/extract-visual-notes', async (req, res) => {
  const {
    batchLabel = 'Lote de anexos',
    subject = '',
    title = '',
    pdfs = [],
    images = []
  } = req.body || {};

  const subjectStr = subject && subject !== 'AUTO' ? String(subject).trim() : '';
  const titleStr = String(title || '').trim();
  const batchParts: any[] = [];
  const labelNames: string[] = [];

  if (Array.isArray(pdfs)) {
    pdfs.forEach((pdf: any, idx: number) => {
      if (!pdf?.base64) return;
      const raw = String(pdf.base64).trim();
      const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
      if (!clean) return;
      const name = String(pdf.name || `Documento_${idx + 1}.pdf`).trim();
      labelNames.push(name);
      batchParts.push({ text: `[PDF ${idx + 1}: ${name}]` });
      batchParts.push({ inlineData: { mimeType: 'application/pdf', data: clean } });
    });
  }

  if (Array.isArray(images)) {
    images.forEach((img: any, idx: number) => {
      const raw = String(img?.base64 || img?.imageBase64 || '').trim();
      const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
      if (!clean) return;
      const name = String(img.name || `Foto_${idx + 1}`).trim();
      labelNames.push(name);
      batchParts.push({ text: `[FOTO/PÁGINA ${idx + 1}: ${name}]` });
      batchParts.push({
        inlineData: {
          mimeType: normalizeInlineImageMime(String(img.mimeType || '')),
          data: clean
        }
      });
    });
  }

  if (batchParts.length === 0) {
    return res.status(400).json({
      ok: false,
      error: 'Nenhum anexo válido recebido neste lote.'
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      retryable: false,
      error: 'A chave GEMINI_API_KEY não está configurada corretamente em Settings > Secrets.'
    });
  }

  try {
    const ai = createAiClient(apiKey, 95000);
    const notes = await extractVisualStudyNotesFromBatch(
      ai,
      batchParts,
      `${batchLabel}: ${labelNames.join(', ')}`,
      subjectStr,
      titleStr
    );
    return res.json({
      ok: true,
      notes,
      fileCount: labelNames.length
    });
  } catch (error: any) {
    const errDetails = extractGeminiErrorDetails(error);
    console.warn('Erro na leitura visual de lote via Gemini:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      ok: false,
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout,
      error: errDetails.userMessage,
      details: error?.message || 'Erro ao ler lote visual.'
    });
  }
});

// Rota dedicada do Modo Resumo (Módulo 1): transforma múltiplos PDFs, fotos e textos extraídos em resumo estruturado de alta precisão
app.post('/api/betron/generate-summary', async (req, res) => {
  const {
    message = '',
    content = '',
    subject = '',
    title = '',
    pdfBase64 = '',
    pdfs = [],
    imageBase64 = '',
    mimeType = '',
    images = []
  } = req.body || {};
  const msgStr = String(message || '').trim();
  const contentStr = String(content || '').trim();
  const subjectStr = String(subject || '').trim();
  const titleStr = String(title || '').trim();
  const pdfStr = String(pdfBase64 || '').trim();
  const hasPdfsArray = Array.isArray(pdfs) && pdfs.some((p: any) => p && p.base64);
  const imageStr = String(imageBase64 || '').trim();
  const hasImagesArray = Array.isArray(images) && images.some((i: any) => i && (i.base64 || i.imageBase64));
  const hasAnyBinary = Boolean(imageStr || hasImagesArray || pdfStr || hasPdfsArray);

  if (!msgStr && !contentStr && !titleStr && !hasAnyBinary) {
    return res.status(400).json({
      ok: false,
      action: 'summary_error',
      error: 'Anexe ao menos um PDF ou foto do material de estudo para gerar o resumo.'
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      mode: 'generate_summary',
      action: 'summary_error',
      retryable: false,
      error: 'A chave GEMINI_API_KEY não está configurada corretamente em Settings > Secrets.'
    });
  }

  try {
    const ai = createAiClient(apiKey, 150000);
    const summary = await generateStructuredBetronSummary(ai, {
      userMessage: msgStr || titleStr,
      content: contentStr,
      subject: subjectStr,
      title: titleStr,
      pdfBase64: pdfStr || undefined,
      pdfs: Array.isArray(pdfs) ? pdfs : undefined,
      imageBase64: imageStr || undefined,
      mimeType: String(mimeType || ''),
      images: Array.isArray(images) ? images : undefined
    });
    return res.json({
      ok: true,
      mode: 'generate_summary',
      action: 'summary_ready',
      reply: `Gerei o resumo estruturado "${summary.summaryTitle}" com ${summary.keyPoints.length} pontos-chave. Você já pode abri-lo no Modo Leitura no aplicativo ou baixar em PDF.`,
      structuredData: summary
    });
  } catch (error: any) {
    const errDetails = extractGeminiErrorDetails(error);
    console.warn('Erro na geração estruturada de resumo via Gemini:', error?.message || error);
    return res.status(errDetails.httpStatus).json({
      ok: false,
      mode: 'generate_summary',
      action: 'summary_error',
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout,
      error: errDetails.userMessage,
      details: error?.message || 'Erro ao gerar resumo.'
    });
  }
});

// Helpers e rota dedicada do Módulo 2 (Videoaula + Leitura): busca videoaulas reais no YouTube via Google Search Grounding + verificação oEmbed
function extractYouTubeVideoIdsFromText(text: string): string[] {
  if (!text) return [];
  const ids: string[] = [];
  const seen = new Set<string>();
  const patterns = [
    /(?:youtube\.com\/watch\?(?:[^&\s"'<>]*&)*v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/gi,
    /"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/g
  ];
  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const id = match[1];
      if (id && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
  }
  return ids;
}

interface VerifiedVideoLesson {
  videoId: string;
  title: string;
  channel: string;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  embeddable: boolean;
}

async function verifyYouTubeVideoCandidate(
  videoId: string,
  fallbackTitle: string
): Promise<VerifiedVideoLesson | null> {
  const cleanId = String(videoId || '').trim();
  if (!/^[a-zA-Z0-9_-]{11}$/.test(cleanId)) return null;
  const watchUrl = `https://www.youtube.com/watch?v=${cleanId}`;
  const embedUrl = `https://www.youtube.com/embed/${cleanId}?rel=0&modestbranding=1`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'EducaTron/1.0' }
      }
    );
    clearTimeout(timer);

    if (oembedRes.ok) {
      const meta = (await oembedRes.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      return {
        videoId: cleanId,
        title: String(meta?.title || fallbackTitle || 'Videoaula Recomendada').trim(),
        channel: String(meta?.author_name || 'Canal Educacional no YouTube').trim(),
        watchUrl,
        embedUrl,
        thumbnailUrl: String(meta?.thumbnail_url || thumbnailUrl),
        embeddable: true
      };
    }

    // 401/403 no oEmbed significa que o vídeo existe, mas o canal bloqueou incorporação (embed)
    if (oembedRes.status === 401 || oembedRes.status === 403) {
      return {
        videoId: cleanId,
        title: fallbackTitle || 'Videoaula no YouTube (incorporação bloqueada pelo canal)',
        channel: 'YouTube Educacional',
        watchUrl,
        embedUrl,
        thumbnailUrl,
        embeddable: false
      };
    }

    return null;
  } catch {
    return null;
  }
}

async function searchYouTubeHtmlFallbackIds(query: string): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=pt&gl=BR`,
      {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'pt-BR,pt;q=0.9'
        }
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const html = await res.text();
    return extractYouTubeVideoIdsFromText(html).slice(0, 10);
  } catch {
    return [];
  }
}

const VIDEO_GROUNDING_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen'
] as const;

const videoLessonSearchCache = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      ok: boolean;
      searchQuery: string;
      youtubeSearchUrl: string;
      videos: VerifiedVideoLesson[];
      quotaFallbackUsed?: boolean;
    };
  }
>();

const inFlightVideoLessonSearches = new Map<
  string,
  Promise<{
    ok: boolean;
    searchQuery: string;
    youtubeSearchUrl: string;
    videos: VerifiedVideoLesson[];
    quotaFallbackUsed?: boolean;
  }>
>();

let videoGroundingQuotaCooldownUntil = 0;

app.post('/api/betron/find-video-lesson', async (req, res) => {
  const {
    title = '',
    subject = '',
    topic = '',
    keyTopics = [],
    customQuery = ''
  } = req.body || {};

  const cleanTitle = String(title || '').trim();
  const cleanSubject = String(subject || '').trim();
  const cleanTopic = String(topic || '').trim();
  const cleanCustom = String(customQuery || '').trim();
  const topicsList = Array.isArray(keyTopics)
    ? keyTopics.map((t: any) => String(t || '').trim()).filter(Boolean)
    : [];

  if (!cleanTitle && !cleanSubject && !cleanTopic && !cleanCustom) {
    return res.status(400).json({
      ok: false,
      error: 'Informe o título ou assunto do resumo para buscar a videoaula.'
    });
  }

  const primarySubject =
    cleanSubject && cleanSubject !== 'AUTO' && cleanSubject !== 'Conhecimentos Gerais ENEM'
      ? cleanSubject
      : '';
  const searchQuery = cleanCustom
    ? `${primarySubject ? primarySubject + ' ' : ''}${cleanCustom} aula youtube`
    : `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} aula resumo ENEM youtube`;

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    cleanCustom || `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} videoaula`
  )}`;

  const cacheKey = `${primarySubject.toLowerCase()}::${(cleanTopic || cleanTitle).toLowerCase()}::${cleanCustom.toLowerCase()}`;
  const cached = videoLessonSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.payload);
  }

  const existingInFlight = inFlightVideoLessonSearches.get(cacheKey);
  if (existingInFlight) {
    try {
      const payload = await existingInFlight;
      return res.json(payload);
    } catch {
      // Prossegue para nova tentativa abaixo
    }
  }

  const searchPromise = (async () => {
    const candidateIds: Array<{ id: string; titleHint: string }> = [];
    const seenIds = new Set<string>();
    const pushCandidate = (id: string, titleHint = '') => {
      const cleanId = String(id || '').trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(cleanId) || seenIds.has(cleanId)) return;
      seenIds.add(cleanId);
      candidateIds.push({ id: cleanId, titleHint });
    };

    let quotaFallbackUsed = false;
    const apiKey = process.env.GEMINI_API_KEY;
    const now = Date.now();

    if (isGeminiKeyValid(apiKey) && now >= videoGroundingQuotaCooldownUntil) {
      const ai = createAiClient(apiKey, 20000);
      const searchPrompt = `Use o Google Search para encontrar até 6 videoaulas educacionais reais e públicas no YouTube em português (ENEM / ensino médio / vestibular) sobre:
Disciplina: ${cleanSubject || 'Geral'}
Assunto/Título do resumo: ${cleanTitle || cleanTopic}
${topicsList.length > 0 ? `Subtópicos: ${topicsList.slice(0, 4).join(', ')}` : ''}
${cleanCustom ? `Foco adicional solicitado pelo aluno: ${cleanCustom}` : ''}

Busque diretamente vídeos reais no site youtube.com (ex.: Descomplica, Brasil Escola, Toda Matéria, Professor Ferretto, Professor Noslen, Biologia Total, Física Total, Química do Monstro, Khan Academy Brasil).
Liste as URLs completas no formato https://www.youtube.com/watch?v=ID junto com o título de cada videoaula.`;

      let hitQuotaAcrossModels = false;
      for (let i = 0; i < VIDEO_GROUNDING_MODELS.length; i++) {
        const model = VIDEO_GROUNDING_MODELS[i];
        try {
          const response = await Promise.race([
            ai.models.generateContent({
              model,
              contents: searchPrompt,
              config: {
                tools: [{ googleSearch: {} }]
              }
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Tempo limite na busca de videoaula.')), 18000)
            )
          ]);

          const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const chunk of chunks) {
              const uri = String(chunk?.web?.uri || '');
              const chunkTitle = String(chunk?.web?.title || '').replace(/\s*-\s*YouTube$/i, '').trim();
              for (const vid of extractYouTubeVideoIdsFromText(uri)) {
                pushCandidate(vid, chunkTitle);
              }
            }
          }

          const rawText = String(response.text || '');
          for (const vid of extractYouTubeVideoIdsFromText(rawText)) {
            pushCandidate(vid, cleanTitle || cleanTopic);
          }

          if (candidateIds.length > 0) {
            break;
          }
        } catch (searchErr: any) {
          if (isModelQuotaExhaustedError(searchErr)) {
            hitQuotaAcrossModels = true;
            quotaFallbackUsed = true;
          }
          if (isModelSwitchableError(searchErr) && i + 1 < VIDEO_GROUNDING_MODELS.length) {
            console.info(
              `Busca de videoaula alternando de ${model} para ${VIDEO_GROUNDING_MODELS[i + 1]} (contingência de modelo/cota).`
            );
            continue;
          }
          console.info(
            `Busca direta no YouTube ativada para videoaula (${isModelQuotaExhaustedError(searchErr) ? 'cota temporária atingida' : 'fallback'}).`
          );
          break;
        }
      }

      if (hitQuotaAcrossModels && candidateIds.length === 0) {
        videoGroundingQuotaCooldownUntil = Date.now() + 2 * 60 * 1000;
      }
    } else if (now < videoGroundingQuotaCooldownUntil) {
      quotaFallbackUsed = true;
    }

    // Complementa ou substitui com busca direta no YouTube + verificação oficial oEmbed
    if (candidateIds.length < 4) {
      const htmlIds = await searchYouTubeHtmlFallbackIds(
        cleanCustom || `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} aula resumo`
      );
      for (const vid of htmlIds) {
        pushCandidate(vid, cleanTitle || cleanTopic);
      }

      if (candidateIds.length < 3 && primarySubject && (cleanTopic || cleanTitle)) {
        const broadIds = await searchYouTubeHtmlFallbackIds(`${primarySubject} ${cleanTitle || cleanTopic} videoaula`);
        for (const vid of broadIds) {
          pushCandidate(vid, cleanTitle || cleanTopic);
        }
      }
    }

    const verifiedResults = await Promise.allSettled(
      candidateIds.slice(0, 10).map((c) => verifyYouTubeVideoCandidate(c.id, c.titleHint))
    );

    const validVideos: VerifiedVideoLesson[] = [];
    for (const r of verifiedResults) {
      if (r.status === 'fulfilled' && r.value) {
        validVideos.push(r.value);
      }
    }

    // Prioriza vídeos que permitem incorporação (embeddable === true)
    validVideos.sort((a, b) => Number(b.embeddable) - Number(a.embeddable));

    const payload = {
      ok: true,
      searchQuery,
      youtubeSearchUrl,
      videos: validVideos.slice(0, 6),
      quotaFallbackUsed
    };

    if (payload.videos.length > 0) {
      if (videoLessonSearchCache.size >= 60) {
        const firstKey = videoLessonSearchCache.keys().next().value;
        if (firstKey) videoLessonSearchCache.delete(firstKey);
      }
      videoLessonSearchCache.set(cacheKey, {
        expiresAt: Date.now() + 15 * 60 * 1000,
        payload
      });
    }

    return payload;
  })();

  inFlightVideoLessonSearches.set(cacheKey, searchPromise);
  try {
    const payload = await searchPromise;
    return res.json(payload);
  } finally {
    inFlightVideoLessonSearches.delete(cacheKey);
  }
});

// Rota de API do Betron restrita a Modo Chat/Dicas do App e Dicas de Estudo
app.post('/api/betron-assist', async (req, res) => {
  const { message = '', mode = 'chat', content = '', history = [] } = req.body || {};

  if (!message && !content) {
    return res.status(400).json({ error: 'Nenhuma mensagem ou conteúdo fornecido para o Betron.' });
  }

  const resolvedMode = detectBetronMode(String(message), mode, String(content));

  // O Betron não gera provas/simulados diretamente: orienta para o Módulo 4 (Roxo)
  if (resolvedMode === 'generate_exam' || (resolvedMode as string) === 'convert_exam') {
    return res.json({
      ok: true,
      mode: 'chat',
      action: 'none',
      reply:
        'Aqui no chat eu sirvo apenas para **dicas de estudo** e **orientações do sistema**. Para gerar provas e simulados a partir dos seus resumos do Módulo 1, acesse o **Módulo 4 — Provas & Simulados (Roxo)** no topo da tela!'
    });
  }

  // O envio de materiais e criação de resumos acontecem exclusivamente no Módulo 1 (Vermelho)
  if (resolvedMode === 'generate_summary' || (resolvedMode as string) === 'organize_notes') {
    return res.json({
      ok: true,
      mode: 'chat',
      action: 'open_module1',
      reply:
        'O envio de arquivos PDF, fotos e a criação de resumos agora funcionam exclusivamente no **Módulo 1 — Resumos & Material (Vermelho)**. Clique no botão abaixo para abrir o Módulo 1!'
    });
  }

  // MODO CHAT / DICAS (exclusivo para dicas de estudo, dicas do app e dúvidas gerais)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    const fallbackResponse = getBetronLocalFallback(message, resolvedMode, content);
    return res.json({
      ...fallbackResponse,
      mode: resolvedMode,
      usedFallback: true
    });
  }

  try {
    const ai = createAiClient(apiKey, 45000);

    const conversationHistory = (history || [])
      .slice(-6)
      .map((h: any) => `${h.sender === 'user' ? 'Aluno' : 'Betron'}: ${h.text}`)
      .join('\n');

    const prompt = `Você é o BETROM (Betron), assistente de estudos no EducaTron.
Suas funções exclusivas no chat são: (1) dar dicas de estudo e (2) explicar o uso do sistema EducaTron.
Você NÃO recebe arquivos/fotos nem gera resumos ou provas no chat:
- Para enviar PDFs/fotos e gerar resumos, oriente o aluno a acessar o Módulo 1 (Vermelho).
- Para gerar provas ou simulados, oriente o aluno a acessar o Módulo 4 (Roxo).
- Para correção orientada de foto de atividade escolar do caderno/livro/apostila, oriente o aluno a acessar o Módulo 5 (Rosa).

Conhecimento atualizado do sistema EducaTron (7 módulos coloridos):
- Acesso por Lista de Autorização por E-mail & Perfil Local: E-mail autorizado, Nome Civil, opção de Nome Social, Foto e Objetivo de Estudo (além de curso técnico/série quando aplicável). Dados ficam isolados por e-mail em localStorage e IndexedDB, com PWA instalável.
- Módulo 1 — Resumos e Material (Vermelho): ÚNICO módulo que recebe disciplina, nome do conteúdo e envio obrigatório de múltiplos PDFs e/ou fotos para criar resumos de alta precisão salvos no perfil do aluno, com Modo Leitura, download em PDF (com logo EducaTron e foto do aluno) e envio direto para o Módulo 2.
- Módulo 2 — Videoaula + Leitura (Azul): Recebe o resumo do Módulo 1 e exibe em tela dividida uma videoaula educacional encontrada automaticamente ao lado do resumo em Modo Leitura, concluindo com envio direto para o Módulo 3.
- Módulo 3 — Atividades Variadas estilo Duolingo (Amarelo): Usa os resumos salvos do Módulo 1 (ou recebidos do Módulo 2) para criar trilhas interativas com múltiplos formatos (múltipla escolha, associação de pares, flashcards e discursivas); os erros ficam salvos para o aluno tentar novamente até acertar, com opção de simulado no Módulo 4 ao concluir.
- Módulo 4 — Provas/Simulados e Correção (Roxo): Usa os resumos salvos do Módulo 1 (mais complemento, categoria e quantidade de questões) para gerar simulados com correção instantânea integrada.
- Módulo 5 — Correção Orientada por Foto (Rosa): Permite enviar foto ou tirar foto pela câmera de uma atividade do caderno, livro ou apostila. O Gemini Vision analisa cada questão e retorna o enunciado identificado, a resposta lida do aluno, o status (Correta, Parcial ou Incorreta) e uma explicação pedagógica passo a passo, salvando no histórico e contabilizando no Diagnóstico.
- Módulo 6 — Redação Betron (Cinza Escuro): Correção de redação no padrão oficial do ENEM (5 competências de 0 a 1000).
- Módulo 7 — Diagnóstico e Relatório (Verde): Histórico de provas/atividades/correções por foto/redações, gráficos de evolução e boletim pedagógico em PDF com foto do aluno.

AÇÕES DO MODO ATUAL (${resolvedMode}):
- Se modo = 'study_tip': defina action = 'study_tip' e preencha structuredData.studyTips com técnicas práticas.
- Se modo = 'chat': defina action = 'none' e responda à dúvida de estudo ou dica do aplicativo com clareza e objetividade.

Histórico recente:
${conversationHistory || '(Início do diálogo)'}

Mensagem do Aluno: """${message}"""
Conteúdo adicional: """${(content || '').slice(0, 30000)}"""`;

    const chatConfig = {
      systemInstruction: BETRON_CHAT_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING, description: 'Resposta clara e objetiva ao aluno' },
          action: { type: Type.STRING, enum: ['none', 'study_tip'] },
          structuredData: {
            type: Type.OBJECT,
            properties: {
              studyTips: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          }
        },
        required: ['reply', 'action']
      }
    };

    const callChatModel = async () => {
      for (let i = 0; i < BETRON_CONFIGURED_MODELS.length; i++) {
        const currentModel = BETRON_CONFIGURED_MODELS[i];
        const perModelConfig: Record<string, any> = { ...chatConfig };
        if (currentModel.startsWith('gemini-4')) {
          perModelConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        try {
          return await ai.models.generateContent({
            model: currentModel,
            contents: prompt,
            config: perModelConfig
          });
        } catch (err: any) {
          if (isModelSwitchableError(err) && i + 1 < BETRON_CONFIGURED_MODELS.length) {
            continue;
          }
          throw err;
        }
      }
      throw new Error('Nenhum modelo Gemini disponível para chat.');
    };

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tempo limite na resposta remota do Betron (45s)')), 45000)
    );

    const response = await Promise.race([callChatModel(), timeoutPromise]);
    const parsedJson = JSON.parse(response.text || '{}');

    return res.json({
      ...parsedJson,
      mode: resolvedMode
    });
  } catch (error: any) {
    console.info('Betron chat utilizando resposta local de contingência.');
    const fallbackResponse = getBetronLocalFallback(message, resolvedMode, content);
    return res.json({
      ...fallbackResponse,
      mode: resolvedMode,
      usedFallback: true
    });
  }
});

function normalizeEvalTextServer(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9/\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function evaluateDiscursiveLocallyServer(params: {
  studentAnswer: string;
  referenceAnswer: string;
  expectedKeywords: string[];
}) {
  const studentNorm = normalizeEvalTextServer(params.studentAnswer);
  const keywords = (params.expectedKeywords || []).filter((k) => k && k.trim().length > 0);
  const effectiveKeywords =
    keywords.length > 0
      ? keywords
      : normalizeEvalTextServer(params.referenceAnswer)
          .split(' ')
          .filter((w) => w.length >= 5)
          .slice(0, 5);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of effectiveKeywords) {
    const kwNorm = normalizeEvalTextServer(kw);
    if (!kwNorm) continue;
    const tokens = kwNorm.split(' ').filter((t) => t.length >= 2);
    if (studentNorm.includes(kwNorm) || (tokens.length > 0 && tokens.every((t) => studentNorm.includes(t)))) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const ratio = effectiveKeywords.length > 0 ? matchedKeywords.length / effectiveKeywords.length : 0;
  let verdict: 'completa' | 'parcial' | 'incorreta' = 'incorreta';
  let feedback = 'Sua resposta divergiu dos pontos principais. Confira o gabarito comentado abaixo.';

  if (ratio >= 0.65) {
    verdict = 'completa';
    feedback = 'Resposta completa! Você abordou os conceitos fundamentais esperados no gabarito.';
  } else if (matchedKeywords.length >= 1 || ratio >= 0.25) {
    verdict = 'parcial';
    feedback =
      missingKeywords.length > 0
        ? `Resposta parcialmente correta. Vale complementar mencionando: ${missingKeywords.slice(0, 3).join(', ')}.`
        : 'Resposta parcialmente correta. Compare os detalhes com o gabarito comentado.';
  } else if (missingKeywords.length > 0) {
    feedback = `Conceitos principais ausentes (${missingKeywords.slice(0, 3).join(', ')}). Revise o gabarito comentado abaixo.`;
  }

  const scorePct =
    verdict === 'completa'
      ? Math.max(85, Math.round(ratio * 100))
      : verdict === 'parcial'
      ? Math.max(45, Math.min(75, Math.round(ratio * 100)))
      : Math.min(30, Math.round(ratio * 100));

  return {
    verdict,
    scorePct,
    feedback,
    matchedKeywords,
    missingKeywords,
    usedOfflineFallback: true
  };
}

function gradeExamLocallyServer(questions: any[], answers: Record<string, any> = {}) {
  const evaluations: any[] = [];
  let correctCount = 0;
  let gradedCount = 0;
  const strongSubjects = new Set<string>();
  const weakTopics = new Set<string>();

  for (const q of questions) {
    const ans = answers?.[q.id] || {};
    if (q.type === 'multiple_choice') {
      if (q.answerVerified === false || !q.correctAnswer) {
        evaluations.push({
          questionId: q.id,
          isCorrect: false,
          scorePercentage: 0,
          feedback: 'Questão sem gabarito oficial no documento enviado (não contabilizada na nota).',
          aiDetailedAnalysis: ''
        });
        continue;
      }

      gradedCount += 1;
      const isCorrect = ans.selectedOption === q.correctAnswer;
      if (isCorrect) {
        correctCount += 1;
        if (q.subject) strongSubjects.add(q.subject);
      } else if (q.topic) {
        weakTopics.add(`${q.topic} (${q.subject || 'Geral'})`);
      }

      evaluations.push({
        questionId: q.id,
        isCorrect,
        scorePercentage: isCorrect ? 100 : 0,
        feedback: isCorrect
          ? `Correto! A alternativa (${q.correctAnswer}) atende ao enunciado. ${q.explanation || ''}`.trim()
          : `${ans.selectedOption ? `Você marcou (${ans.selectedOption}), mas o gabarito oficial é (${q.correctAnswer}).` : `Questão não respondida. O gabarito é (${q.correctAnswer}).`} ${q.explanation || ''}`.trim(),
        aiDetailedAnalysis: ''
      });
    } else {
      gradedCount += 1;
      const studentText = String(ans.discursiveText || '').trim();
      if (!studentText) {
        if (q.topic) weakTopics.add(`${q.topic} (${q.subject || 'Geral'})`);
        evaluations.push({
          questionId: q.id,
          isCorrect: false,
          scorePercentage: 0,
          feedback: `Questão discursiva em branco. ${q.explanation || ''}`.trim(),
          aiDetailedAnalysis: ''
        });
        continue;
      }

      const ev = evaluateDiscursiveLocallyServer({
        studentAnswer: studentText,
        referenceAnswer: String(q.correctAnswer || q.explanation || ''),
        expectedKeywords: Array.isArray(q.expectedKeywords) ? q.expectedKeywords : []
      });
      const isCorrect = ev.verdict === 'completa' || ev.scorePct >= 60;
      if (isCorrect) {
        correctCount += 1;
        if (q.subject) strongSubjects.add(q.subject);
      } else if (q.topic) {
        weakTopics.add(`${q.topic} (${q.subject || 'Geral'})`);
      }

      evaluations.push({
        questionId: q.id,
        isCorrect,
        scorePercentage: ev.scorePct,
        feedback: `${ev.feedback} ${q.explanation || ''}`.trim(),
        aiDetailedAnalysis: ev.missingKeywords.length > 0 ? `Termos para reforçar: ${ev.missingKeywords.join(', ')}.` : ''
      });
    }
  }

  const pct = gradedCount > 0 ? Math.round((correctCount / gradedCount) * 100) : 0;
  return {
    overallFeedback:
      gradedCount > 0
        ? `Correção objetiva concluída: ${correctCount} acerto(s) em ${gradedCount} questão(ões) com gabarito verificado (${pct}%).`
        : 'Prova revisada localmente. Defina os gabaritos das questões objetivas para calcular nota automática.',
    strengths:
      strongSubjects.size > 0
        ? Array.from(strongSubjects).slice(0, 4).map((s) => `Bom desempenho em ${s}`)
        : ['Prática ativa concluída para diagnóstico'],
    weaknesses:
      weakTopics.size > 0
        ? Array.from(weakTopics).slice(0, 4).map((t) => `Revisar: ${t}`)
        : ['Nenhum ponto crítico pendente nas questões verificadas'],
    studyPlanAdvice:
      weakTopics.size > 0
        ? `Priorize a revisão ativa e resolva exercícios dos tópicos com erros (${Array.from(weakTopics).slice(0, 3).join('; ')}).`
        : 'Mantenha a consistência com novos simulados no nível difícil.',
    evaluations
  };
}

// Rota Betron para gerar trilha interativa estilo Duolingo (Flashcard + Múltipla Escolha 4 opções + Pares + Discursiva)
app.post('/api/activities/generate-trail', async (req, res) => {
  const {
    topic = '',
    subject = '',
    autoDetectSubject = false,
    materialText = '',
    lessonCount = 3
  } = req.body || {};

  const rawTopic = String(topic || '').trim().slice(0, 220);
  const rawMaterial = String(materialText || '').trim().slice(0, 25000);
  const cleanMaterial = sanitizeEducationalMaterial(rawMaterial).slice(0, 20000);
  const targetLessons = Math.max(2, Math.min(4, Number(lessonCount) || 3));

  if (!rawTopic && !cleanMaterial && !rawMaterial) {
    return res.status(400).json({ ok: false, error: 'Informe o tema ou material para gerar a trilha.' });
  }

  const detection = detectTopicAndSubject({
    topic: rawTopic,
    manualSubject: autoDetectSubject ? 'AUTO' : String(subject || ''),
    materialText: cleanMaterial || rawMaterial
  });

  const cleanTopic = detection.cleanTopic;
  const resolvedSubject = detection.resolvedSubject;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      retryable: false,
      error: 'A chave GEMINI_API_KEY não está configurada corretamente em Settings > Secrets.'
    });
  }

  const trailSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subject: { type: Type.STRING },
      description: { type: Type.STRING },
      lessons: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            xpReward: { type: Type.INTEGER },
            flashcard: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                answer: { type: Type.STRING },
                explanation: { type: Type.STRING },
                keyTakeaway: { type: Type.STRING }
              },
              required: ['topic', 'question', 'answer', 'explanation']
            },
            multipleChoice: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  description: 'Exatamente 4 alternativas objetivas, completas e plausíveis em texto limpo',
                  items: { type: Type.STRING }
                },
                correctIndex: {
                  type: Type.INTEGER,
                  description: 'Índice de 0 a 3 da alternativa correta'
                },
                explanation: { type: Type.STRING }
              },
              required: ['topic', 'question', 'options', 'correctIndex', 'explanation']
            },
            match: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                instruction: { type: Type.STRING },
                pairs: {
                  type: Type.ARRAY,
                  description: 'Exatamente 4 pares distintos termo/definição completos',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      left: { type: Type.STRING },
                      right: { type: Type.STRING }
                    },
                    required: ['left', 'right']
                  }
                },
                explanation: { type: Type.STRING }
              },
              required: ['topic', 'instruction', 'pairs']
            },
            discursive: {
              type: Type.OBJECT,
              properties: {
                topic: { type: Type.STRING },
                question: { type: Type.STRING },
                referenceAnswer: { type: Type.STRING },
                expectedKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                explanation: { type: Type.STRING }
              },
              required: ['topic', 'question', 'referenceAnswer', 'expectedKeywords', 'explanation']
            }
          },
          required: ['title', 'description', 'xpReward', 'flashcard', 'multipleChoice', 'match', 'discursive']
        }
      }
    },
    required: ['title', 'subject', 'description', 'lessons']
  };

  const cleanTailEllipsis = (txt: string) =>
    String(txt || '').trim().replace(/(?:\.\.\.|…)+$/g, '').trim();
  const isPlaceholderText = (txt: string) =>
    /(alternativa complementar|conceito exclusivo de outra disciplina|regra invertida|qual [eé] o resumo em suas pr[oó]prias palavras|todas as anteriores|nenhuma das anteriores)/i.test(
      txt
    );
  const isMetaLabelText = (txt: string) =>
    /^(?:vis[ãa]o\s+geral|dica\s+de\s+prova|t[ií]tulo|disciplina|tema)\b/i.test(txt.trim());

  try {
    const ai = createAiClient(apiKey, 80000);
    const prompt = `Crie uma trilha pedagógica interativa de alta precisão estilo Duolingo em português do Brasil para estudantes no sistema EducaTron.
TEMA SOLICITADO: ${cleanTopic || resolvedSubject}
DISCIPLINA EXIGIDA: ${resolvedSubject}
QUANTIDADE DE LIÇÕES PROGRESSIVAS: ${targetLessons}
${cleanMaterial ? `CONTEÚDO DE APOIO DO ALUNO (já higienizado):\n"""\n${cleanMaterial}\n"""` : ''}

REGRAS PEDAGÓGICAS E PSICOMÉTRICAS OBRIGATÓRIAS:
1. COERÊNCIA E COBERTURA INTEGRAL SEM REPETIÇÃO:
   - Todos os exercícios das ${targetLessons} lições devem tratar diretamente de "${cleanTopic}" em "${resolvedSubject}".
   - Distribua os conceitos/fatos reais do material por TODAS as ${targetLessons} lições. Dentro da mesma lição, os 4 exercícios (flashcard, multipleChoice, match, discursive) devem explorar conceitos ou ângulos DIFERENTES, evitando repetir exatamente a mesma definição nos 4 blocos.
2. PROIBIDO PERGUNTAS META OU INCOMPLETAS:
   - NUNCA transforme rótulos estruturais como "Visão Geral", "Dica de Prova", "Título" ou "Disciplina" em perguntas/conceitos, e NUNCA escreva enunciados vagos como "Segundo o resumo..." ou "De acordo com o texto...".
   - Todas as perguntas, respostas, alternativas e pares devem ser autocontidos na matéria "${resolvedSubject}", claros e sem reticências finais ("...").
3. PROGRESSÃO DIDÁTICA REAL:
   - Etapa 1: Fundamentos e definições centrais; Etapa 2: Mecanismos, fórmulas, relações de causa/consequência e comparações; Etapa ${targetLessons}: Análise crítica, estudos de caso e aplicação típica de ENEM/vestibulares/provas técnicas.
4. RIGOR EM CADA EXERCÍCIO:
   - flashcard: pergunta objetiva específica + resposta técnica completa (2-3 frases) + explicação com dica de prova + keyTakeaway curto.
   - multipleChoice: enunciado claro e contextualizado + EXATAMENTE 4 alternativas em texto limpo (SEM prefixos como "A)", "1.") com extensão e estilo equivalentes; os 3 distratores devem ser erros conceituais plausíveis da própria disciplina (nunca absurdos ou "todas/nenhuma das anteriores"); varie "correctIndex" (0 a 3) entre as lições; + explicação justificando a correta.
   - match: 4 pares distintos e inequívocos (conceito específico à esquerda e definição/função/fórmula exata correspondente à direita).
   - discursive: pergunta aberta específica exigindo raciocínio ou aplicação sobre "${cleanTopic}" + gabarito completo em "referenceAnswer" + 3 a 5 termos técnicos exatos em "expectedKeywords" + explicação.`;

    const baseConfig: Record<string, any> = {
      systemInstruction:
        `Você é o Betrom, arquiteto pedagógico de máxima precisão do EducaTron. Gere exclusivamente JSON válido aderente ao schema, garantindo questões rigorosas, alternativas balanceadas e 100% de fidelidade à disciplina "${resolvedSubject}" e ao tema "${cleanTopic}".`,
      responseMimeType: 'application/json',
      responseSchema: trailSchema
    };

    const normalizeGeneratedTrail = (parsed: any) => {
      const rawLessons = Array.isArray(parsed?.lessons) ? parsed.lessons : [];
      if (rawLessons.length === 0) {
        throw new Error('Nenhuma lição retornada.');
      }

      const finalSubject = String(parsed?.subject || resolvedSubject).trim() || resolvedSubject;
      const trailId = `betron_trail_${Date.now().toString(36)}`;

      const normalizedLessons = rawLessons.slice(0, 5).map((ls: any, idx: number) => {
        const lId = `${trailId}_l${idx + 1}`;

        const fcQuestion = cleanTailEllipsis(String(ls?.flashcard?.question || ''));
        const fcAnswer = cleanTailEllipsis(String(ls?.flashcard?.answer || ''));
        const fcExplanation = cleanTailEllipsis(String(ls?.flashcard?.explanation || ''));
        const fcTopic = String(ls?.flashcard?.topic || cleanTopic || finalSubject).trim();
        if (
          fcQuestion.length < 10 ||
          fcAnswer.length < 8 ||
          isPlaceholderText(fcQuestion) ||
          isMetaLabelText(fcTopic) ||
          isMetaLabelText(fcQuestion)
        ) {
          throw new Error(`Flashcard inválido na lição ${idx + 1}.`);
        }

        const mcQuestion = cleanTailEllipsis(String(ls?.multipleChoice?.question || ''));
        const mcOptsRaw = Array.isArray(ls?.multipleChoice?.options)
          ? ls.multipleChoice.options
              .map((o: any) =>
                cleanTailEllipsis(String(o || ''))
                  .replace(/^(?:[A-Ea-e]|[1-4])[\)\.\-:\s]+(?=\S)/, '')
                  .trim()
              )
              .filter(Boolean)
          : [];
        const mcOptsUnique = Array.from(new Set<string>(mcOptsRaw));
        const mcTopic = String(ls?.multipleChoice?.topic || cleanTopic || finalSubject).trim();
        if (
          mcQuestion.length < 10 ||
          mcOptsUnique.length < 4 ||
          isMetaLabelText(mcTopic) ||
          isMetaLabelText(mcQuestion) ||
          mcOptsUnique.some((opt) => isPlaceholderText(opt))
        ) {
          throw new Error(`Questão de múltipla escolha incompleta na lição ${idx + 1}.`);
        }

        const rawCorrectIdx = Number(ls?.multipleChoice?.correctIndex);
        const correctOptionValue =
          Number.isInteger(rawCorrectIdx) && rawCorrectIdx >= 0 && rawCorrectIdx < mcOptsRaw.length
            ? mcOptsRaw[rawCorrectIdx]
            : mcOptsUnique[0];
        const finalMcOpts = mcOptsUnique.slice(0, 4);
        const initialCorrectIdx = Math.max(0, finalMcOpts.indexOf(correctOptionValue));

        const hasPositionalRef = finalMcOpts.some((opt) =>
          /\b(anteriores|acima|abaixo|todas as|nenhuma das)\b/i.test(opt)
        );
        let correctIndex = initialCorrectIdx;
        if (!hasPositionalRef) {
          const targetIdx = (idx + cleanTopic.length) % 4;
          if (targetIdx !== initialCorrectIdx) {
            const temp = finalMcOpts[targetIdx];
            finalMcOpts[targetIdx] = finalMcOpts[initialCorrectIdx];
            finalMcOpts[initialCorrectIdx] = temp;
            correctIndex = targetIdx;
          }
        }

        const rawPairs = Array.isArray(ls?.match?.pairs) ? ls.match.pairs : [];
        const seenLeft = new Set<string>();
        const seenRight = new Set<string>();
        const cleanPairs = rawPairs
          .filter((p: any) => p?.left && p?.right)
          .map((p: any) => ({
            left: cleanTailEllipsis(String(p.left)),
            right: cleanTailEllipsis(String(p.right))
          }))
          .filter((p: { left: string; right: string }) => {
            const leftKey = p.left.toLowerCase();
            const rightKey = p.right.toLowerCase();
            if (!p.left || !p.right || leftKey === rightKey) return false;
            if (seenLeft.has(leftKey) || seenRight.has(rightKey)) return false;
            if (isMetaLabelText(p.left) || isPlaceholderText(p.right)) return false;
            seenLeft.add(leftKey);
            seenRight.add(rightKey);
            return true;
          })
          .slice(0, 5)
          .map((p: { left: string; right: string }, pIdx: number) => ({
            id: `${lId}_pair_${pIdx + 1}`,
            left: p.left,
            right: p.right
          }));

        if (cleanPairs.length < 3) {
          throw new Error(`Pares insuficientes ou inválidos na lição ${idx + 1}.`);
        }

        const discQuestion = cleanTailEllipsis(String(ls?.discursive?.question || ''));
        const discRef = cleanTailEllipsis(String(ls?.discursive?.referenceAnswer || ''));
        const discKeywordsRaw = Array.isArray(ls?.discursive?.expectedKeywords)
          ? ls.discursive.expectedKeywords
              .map((k: any) => cleanTailEllipsis(String(k || '')))
              .filter((k: string) => k.length >= 2)
          : [];
        if (discQuestion.length < 10 || discRef.length < 12 || isPlaceholderText(discQuestion)) {
          throw new Error(`Questão discursiva inválida na lição ${idx + 1}.`);
        }

        const fallbackKeywords = discRef
          .split(/\s+/)
          .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
          .filter((w) => w.length >= 5)
          .slice(0, 4);
        const discKeywords =
          discKeywordsRaw.length > 0
            ? discKeywordsRaw
            : fallbackKeywords.length > 0
            ? fallbackKeywords
            : [cleanTopic || finalSubject];

        const exercises: any[] = [
          {
            id: `${lId}_fc`,
            type: 'flashcard',
            topic: String(ls?.flashcard?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: fcQuestion,
            answer: fcAnswer,
            explanation: fcExplanation || 'Conceito central revisado para fixação ativa.',
            keyTakeaway: ls?.flashcard?.keyTakeaway ? cleanTailEllipsis(String(ls.flashcard.keyTakeaway)) : undefined,
            sourceBadge: 'gemini_ai'
          },
          {
            id: `${lId}_mc`,
            type: 'multiple_choice',
            topic: String(ls?.multipleChoice?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: mcQuestion,
            options: finalMcOpts,
            correctIndex,
            explanation: cleanTailEllipsis(
              String(ls?.multipleChoice?.explanation || 'Alternativa respaldada pelo conteúdo.')
            )
          },
          {
            id: `${lId}_match`,
            type: 'match',
            topic: String(ls?.match?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            instruction: cleanTailEllipsis(
              String(ls?.match?.instruction || 'Associe cada conceito à sua definição correta:')
            ),
            pairs: cleanPairs,
            explanation: ls?.match?.explanation ? cleanTailEllipsis(String(ls.match.explanation)) : undefined
          },
          {
            id: `${lId}_disc`,
            type: 'discursive',
            topic: String(ls?.discursive?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: discQuestion,
            referenceAnswer: discRef,
            expectedKeywords: discKeywords,
            explanation: cleanTailEllipsis(
              String(ls?.discursive?.explanation || 'Compare os conceitos-chave com o gabarito.')
            )
          }
        ];

        const orderedExercises =
          idx % 2 === 1 ? [exercises[1], exercises[0], exercises[2], exercises[3]] : exercises;

        return {
          id: lId,
          order: idx + 1,
          title: cleanTailEllipsis(String(ls?.title || `Etapa ${idx + 1}: ${cleanTopic}`)),
          description: cleanTailEllipsis(
            String(ls?.description || 'Prática mista com memorização, múltipla escolha, pares e discursiva.')
          ),
          xpReward: Math.max(30, Math.min(120, Number(ls?.xpReward) || 50 + idx * 15)),
          exercises: orderedExercises
        };
      });

      return {
        id: trailId,
        title: cleanTailEllipsis(String(parsed?.title || `${finalSubject}: ${cleanTopic || finalSubject}`)),
        subject: finalSubject,
        topic: cleanTopic || finalSubject,
        description: cleanTailEllipsis(
          String(parsed?.description || `Trilha personalizada de ${cleanTopic || finalSubject}`)
        ),
        source: cleanMaterial ? 'pdf_notes' : 'betron_ai',
        createdAt: new Date().toISOString(),
        lessons: normalizedLessons
      };
    };

    let normalizedTrail: any = null;
    let lastTrailErr: any = null;
    const retiredModels = new Set<string>();
    const maxRounds = 2;

    for (let round = 1; round <= maxRounds && !normalizedTrail; round++) {
      const activeModels = TRAIL_GENERATION_MODELS.filter((m) => !retiredModels.has(m));
      for (const modelName of activeModels) {
        const cfg: Record<string, any> = { ...baseConfig };
        try {
          const response = await Promise.race([
            ai.models.generateContent({ model: modelName, contents: prompt, config: cfg }),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Tempo limite ao gerar trilha.')), 60000))
          ]);
          if (!response?.text) {
            throw new Error('Resposta vazia ao gerar trilha.');
          }
          const parsed = safeParseModelJson(response.text);
          normalizedTrail = normalizeGeneratedTrail(parsed);
          break;
        } catch (err: any) {
          lastTrailErr = err;
          if (isModelPermanent404Error(err) || isModelQuotaExhaustedError(err)) {
            retiredModels.add(modelName);
          }
          if (
            isModelSwitchableError(err) ||
            isTransientGeminiError(err) ||
            /JSON|inválid|incompleta|insuficiente|vazia|Nenhuma lição/i.test(String(err?.message || ''))
          ) {
            continue;
          }
          throw err;
        }
      }

      if (!normalizedTrail && round < maxRounds && activeModels.length > 0 && isTransientGeminiError(lastTrailErr)) {
        await delayMs(1100 * round + Math.floor(Math.random() * 450));
      } else if (!normalizedTrail) {
        break;
      }
    }

    if (!normalizedTrail) {
      throw lastTrailErr || new Error('Falha ao estruturar a trilha com o modelo.');
    }

    return res.json({
      ok: true,
      trail: normalizedTrail
    });
  } catch (err: any) {
    const errDetails = extractGeminiErrorDetails(err);
    console.warn('Erro na geração de trilha via Gemini:', err?.message || err);
    return res.status(errDetails.httpStatus).json({
      ok: false,
      retryable: errDetails.isHighDemand || errDetails.isQuota || errDetails.isTimeout,
      error: errDetails.userMessage,
      details: err?.message || 'Falha ao gerar trilha com o Betrom.'
    });
  }
});

// Rota Betron para avaliar resposta discursiva curta (Completa / Parcial / Incorreta)
app.post('/api/activities/evaluate-discursive', async (req, res) => {
  const {
    question = '',
    studentAnswer = '',
    referenceAnswer = '',
    expectedKeywords = []
  } = req.body || {};

  const cleanAnswer = String(studentAnswer || '').trim();
  const cleanQuestion = String(question || '').trim().slice(0, 1500);
  const cleanRef = String(referenceAnswer || '').trim().slice(0, 2000);
  const cleanKeywords = Array.isArray(expectedKeywords)
    ? expectedKeywords.map((k: any) => String(k || '').trim()).filter(Boolean).slice(0, 10)
    : [];

  if (!cleanAnswer) {
    return res.status(400).json({
      verdict: 'incorreta',
      scorePct: 0,
      feedback: 'Escreva sua resposta antes de enviar.',
      matchedKeywords: [],
      missingKeywords: cleanKeywords
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.json(
      evaluateDiscursiveLocallyServer({
        studentAnswer: cleanAnswer,
        referenceAnswer: cleanRef,
        expectedKeywords: cleanKeywords
      })
    );
  }

  try {
    const ai = createAiClient(apiKey, 20000);
    const evalSchema = {
      type: Type.OBJECT,
      properties: {
        verdict: { type: Type.STRING, enum: ['completa', 'parcial', 'incorreta'] },
        scorePct: { type: Type.INTEGER },
        feedback: { type: Type.STRING },
        matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ['verdict', 'scorePct', 'feedback', 'matchedKeywords', 'missingKeywords']
    };

    const prompt = `Avalie com rigor pedagógico e incentivo a resposta discursiva curta do aluno:
PERGUNTA: "${cleanQuestion}"
GABARITO DE REFERÊNCIA: "${cleanRef}"
CONCEITOS-CHAVE ESPERADOS: ${cleanKeywords.join(', ') || 'Conforme gabarito'}
RESPOSTA DO ALUNO: "${cleanAnswer.slice(0, 2000)}"

Classifique "verdict" estritamente como:
- "completa" (80-100): acertou o núcleo conceitual e justificou corretamente.
- "parcial" (40-79): acertou parte da ideia, mas faltou detalhe/mecanismo essencial.
- "incorreta" (0-39): respondeu de forma equivocada, vaga demais ou fora do conceito.
Forneça "feedback" curto (1-2 frases) em português explicando o acerto ou o que faltou.`;

    const response = await Promise.race([
      generateWithFallback(
        ai,
        prompt,
        {
          systemInstruction: 'Você é o Betrom, avaliador pedagógico objetivo do EducaTron. Retorne apenas JSON válido.',
          responseMimeType: 'application/json',
          responseSchema: evalSchema
        },
        true
      ),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Timeout')), 16000))
    ]);

    const parsed = safeParseModelJson(response.text || '{}');
    const verdict =
      parsed?.verdict === 'completa' || parsed?.verdict === 'parcial' || parsed?.verdict === 'incorreta'
        ? parsed.verdict
        : 'parcial';

    return res.json({
      verdict,
      scorePct: Math.max(0, Math.min(100, Number(parsed?.scorePct) || (verdict === 'completa' ? 95 : verdict === 'parcial' ? 60 : 15))),
      feedback: String(parsed?.feedback || 'Avaliação concluída. Compare sua resposta com o gabarito comentado.'),
      matchedKeywords: Array.isArray(parsed?.matchedKeywords) ? parsed.matchedKeywords : [],
      missingKeywords: Array.isArray(parsed?.missingKeywords) ? parsed.missingKeywords : []
    });
  } catch {
    return res.json(
      evaluateDiscursiveLocallyServer({
        studentAnswer: cleanAnswer,
        referenceAnswer: cleanRef,
        expectedKeywords: cleanKeywords
      })
    );
  }
});

// Rota do Módulo 5 (Rosa): Correção Orientada de Atividades Escolares via Gemini Vision
app.post('/api/photo-correction/analyze', async (req, res) => {
  const { imageBase64, mimeType, subjectHint, noteHint } = req.body || {};

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({
      ok: false,
      error: 'Envie ou capture uma imagem legível da atividade escolar.'
    });
  }

  let cleanBase64 = imageBase64.trim();
  let resolvedMime = typeof mimeType === 'string' && mimeType.trim() ? mimeType.trim() : 'image/jpeg';

  const dataUrlMatch = cleanBase64.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUrlMatch) {
    resolvedMime = dataUrlMatch[1] || resolvedMime;
    cleanBase64 = dataUrlMatch[2];
  }

  if (!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(resolvedMime)) {
    return res.status(400).json({
      ok: false,
      error: 'Formato de imagem não suportado. Utilize JPG, PNG, WEBP ou HEIC.'
    });
  }
  if (resolvedMime === 'image/jpg') {
    resolvedMime = 'image/jpeg';
  }

  if (cleanBase64.length < 100) {
    return res.status(400).json({
      ok: false,
      error: 'A imagem enviada parece vazia ou corrompida. Tente tirar outra foto com boa iluminação.'
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      error:
        'O serviço Gemini Vision não está configurado no servidor no momento. Verifique a chave de API do ambiente.'
    });
  }

  const cleanSubjectHint = typeof subjectHint === 'string' ? subjectHint.trim().slice(0, 80) : '';
  const cleanNoteHint = typeof noteHint === 'string' ? noteHint.trim().slice(0, 400) : '';

  const promptText = `Você é um professor tutor especialista e paciente do sistema EducaTron (Módulo 5 — Correção Orientada de Atividades Escolares).
Analise cuidadosamente a imagem anexada de uma atividade escolar (caderno manuscrito, livro didático, lista impressa ou apostila) feita pelo aluno.

${cleanSubjectHint ? `Dica de disciplina informada pelo aluno: "${cleanSubjectHint}".` : ''}
${cleanNoteHint ? `Observação do aluno: "${cleanNoteHint}".` : ''}

SUA TAREFA OBRIGATÓRIA:
1. Identifique todas as questões visíveis na imagem que contenham enunciado e/ou tentativa de resposta do aluno (manuscrita, marcada ou calculada).
2. Para CADA questão identificada, retorne exatamente estes campos em JSON:
   a) "questionNumber": número ou rótulo da questão conforme aparece na atividade (ex: "1", "2a", "Q3").
   b) "identifiedQuestion": transcrição fiel ou síntese clara do enunciado/comando da questão identificada na imagem (incluindo expressões matemáticas ou dados necessários).
   c) "studentAnswer": leitura fiel do que o aluno escreveu, marcou ou desenvolveu na imagem (se deixou em branco ou ilegível em algum trecho, deixe isso explícito).
   d) "status": classifique rigorosamente como "Correta", "Parcial" ou "Incorreta":
      - "Correta": resposta e desenvolvimento corretos.
      - "Parcial": raciocínio parcialmente certo, acerto incompleto, erro apenas de sinal/unidade no final ou resposta certa sem justificativa completa quando pedida.
      - "Incorreta": resposta errada, conceito trocado ou questão deixada sem resolução.
   e) "stepByStepExplanation": explicação pedagógica passo a passo, acolhedora e didática em português, mostrando:
      - Onde o aluno acertou (valorize o raciocínio correto, se houver);
      - Exatamente onde errou ou o que faltou;
      - O passo a passo lógico para resolver corretamente (sem apenas jogar a resposta seca).
   f) "keyConcept": nome curto do conceito/conteúdo principal cobrado na questão (ex: "Equação do 2º Grau", "Interpretação de Texto", "Estequiometria").
3. Preencha também "activityTitle" (título curto descrevendo a atividade), "subject" (disciplina principal detectada) e "overallFeedback" (síntese motivadora e diagnóstica sobre o desempenho geral nesta folha).
4. Se a imagem estiver completamente ilegível, borrada ou não contiver nenhuma questão escolar, retorne "questions": [] e explique o motivo com clareza em "overallFeedback".`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      activityTitle: { type: Type.STRING },
      subject: { type: Type.STRING },
      overallFeedback: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            questionNumber: { type: Type.STRING },
            identifiedQuestion: { type: Type.STRING },
            studentAnswer: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['Correta', 'Parcial', 'Incorreta'] },
            stepByStepExplanation: { type: Type.STRING },
            keyConcept: { type: Type.STRING }
          },
          required: [
            'questionNumber',
            'identifiedQuestion',
            'studentAnswer',
            'status',
            'stepByStepExplanation'
          ]
        }
      }
    },
    required: ['activityTitle', 'subject', 'overallFeedback', 'questions']
  };

  try {
    const ai = createAiClient(apiKey, 58000);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error('Tempo limite excedido na leitura da imagem pelo Gemini Vision (58s).')),
        58000
      )
    );

    const response = await Promise.race([
      generateWithFallback(
        ai,
        {
          parts: [
            {
              inlineData: {
                mimeType: resolvedMime,
                data: cleanBase64
              }
            },
            { text: promptText }
          ]
        },
        {
          responseMimeType: 'application/json',
          responseSchema
        },
        false
      ),
      timeoutPromise
    ]);

    const parsed = JSON.parse(response.text || '{}');
    const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
    const normalizedQuestions = rawQuestions
      .filter((q: any) => q && (q.identifiedQuestion || q.stepByStepExplanation))
      .map((q: any, idx: number) => {
        const rawStatus = String(q.status || '').trim();
        const status: 'Correta' | 'Parcial' | 'Incorreta' =
          rawStatus === 'Correta' || rawStatus === 'Parcial' || rawStatus === 'Incorreta'
            ? rawStatus
            : /corret/i.test(rawStatus) && !/incorret/i.test(rawStatus)
            ? 'Correta'
            : /parcial/i.test(rawStatus)
            ? 'Parcial'
            : 'Incorreta';

        return {
          questionNumber: String(q.questionNumber || idx + 1).trim(),
          identifiedQuestion: String(q.identifiedQuestion || `Questão ${idx + 1}`).trim(),
          studentAnswer: String(q.studentAnswer || '(Não foi possível ler a resposta ou deixada em branco)').trim(),
          status,
          stepByStepExplanation: String(q.stepByStepExplanation || '').trim(),
          keyConcept: q.keyConcept ? String(q.keyConcept).trim() : undefined
        };
      });

    if (normalizedQuestions.length === 0) {
      return res.status(422).json({
        ok: false,
        error:
          String(parsed?.overallFeedback || '').trim() ||
          'Não foi possível identificar questões legíveis nessa foto. Tente fotografar mais de perto e com boa iluminação.'
      });
    }

    const totalQuestions = normalizedQuestions.length;
    const correctCount = normalizedQuestions.filter((q: any) => q.status === 'Correta').length;
    const partialCount = normalizedQuestions.filter((q: any) => q.status === 'Parcial').length;
    const incorrectCount = normalizedQuestions.filter((q: any) => q.status === 'Incorreta').length;
    const accuracyPct = Math.round(((correctCount + partialCount * 0.5) / totalQuestions) * 100);

    return res.json({
      ok: true,
      activityTitle: String(parsed?.activityTitle || 'Atividade Escolar Corrigida').trim(),
      subject: String(parsed?.subject || cleanSubjectHint || 'Atividade Escolar').trim(),
      overallFeedback: String(
        parsed?.overallFeedback ||
          'Correção orientada concluída! Confira abaixo cada questão com a análise passo a passo.'
      ).trim(),
      questions: normalizedQuestions,
      totalQuestions,
      correctCount,
      partialCount,
      incorrectCount,
      accuracyPct
    });
  } catch (err: any) {
    const statusCode =
      err?.status === 429 || String(err?.message || '').includes('RESOURCE_EXHAUSTED')
        ? 429
        : 502;
    return res.status(statusCode).json({
      ok: false,
      error:
        statusCode === 429
          ? 'Limite de requisições do Gemini Vision atingido no momento. Aguarde alguns instantes e tente novamente.'
          : err?.message || 'Falha ao analisar a foto da atividade com o Gemini Vision.'
    });
  }
});

const ADMIN_CREDENTIAL_FILE = process.env.VERCEL
  ? path.resolve('/tmp', '.educatron-admin.json')
  : path.resolve(process.cwd(), '.educatron-admin.json');
const ADMIN_SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

interface StoredAdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readStoredAdminCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(ADMIN_CREDENTIAL_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_CREDENTIAL_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    if (parsed?.salt && parsed?.hash) return parsed;
    return null;
  } catch {
    return null;
  }
}

function hashAdminPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, Buffer.from(salt, 'hex'), 64);
  return { salt, hash: derived.toString('hex') };
}

function verifyPasswordConstantTime(candidate: string, expected: string): boolean {
  const bufA = crypto.createHash('sha256').update(candidate).digest();
  const bufB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminBearerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 8 * 60 * 60 * 1000,
      jti: crypto.randomBytes(12).toString('hex')
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminBearerToken(token: string): boolean {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const bufActual = Buffer.from(sigB64);
  const bufExpected = Buffer.from(expectedSig);
  if (bufActual.length !== bufExpected.length || !crypto.timingSafeEqual(bufActual, bufExpected)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

app.get('/api/admin/auth/status', (_req, res) => {
  const envConfigured = Boolean((process.env.ADMIN_PASSWORD || '').trim());
  const claimed = Boolean(readStoredAdminCredential());
  return res.json({
    ok: true,
    envConfigured,
    hasClaimedPassword: claimed,
    requiresSetup: !envConfigured && !claimed
  });
});

app.post('/api/admin/auth/claim', (req, res) => {
  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    return res.status(409).json({
      ok: false,
      error: 'A senha de administrador já está configurada nas variáveis do servidor.'
    });
  }
  if (readStoredAdminCredential()) {
    return res.status(409).json({
      ok: false,
      error: 'A senha de administrador já foi definida anteriormente.'
    });
  }

  const password = String(req.body?.password || '');
  if (password.trim().length < 6) {
    return res.status(400).json({
      ok: false,
      error: 'Escolha uma senha com pelo menos 6 caracteres.'
    });
  }

  const { salt, hash } = hashAdminPassword(password);
  const payload: StoredAdminCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString()
  };
  try {
    fs.writeFileSync(ADMIN_CREDENTIAL_FILE, JSON.stringify(payload, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx'
    });
  } catch {
    return res.status(409).json({
      ok: false,
      error: 'Não foi possível concluir a configuração inicial da senha.'
    });
  }

  return res.json({
    ok: true,
    token: signAdminBearerToken()
  });
});

app.post('/api/admin/login', (req, res) => {
  const password = String(req.body?.password || '').trim();
  const expectedPassword = (
    process.env.ADMIN_PASSWORD ||
    process.env.VITE_ADMIN_PASSWORD ||
    'Educatronadms080311*'
  ).trim();

  if (!password || !verifyPasswordConstantTime(password, expectedPassword)) {
    return res.status(401).json({ ok: false, error: 'Senha de administrador incorreta.' });
  }

  return res.status(200).json({
    ok: true,
    success: true,
    token: signAdminBearerToken()
  });
});

app.post('/api/admin/auth/login', (req, res) => {
  const password = String(req.body?.password || '');
  if (!password) {
    return res.status(400).json({ ok: false, error: 'Informe a senha de administrador.' });
  }

  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    if (!verifyPasswordConstantTime(password, envPass)) {
      return res.status(401).json({ ok: false, error: 'Senha de administrador incorreta.' });
    }
    return res.json({ ok: true, token: signAdminBearerToken() });
  }

  const stored = readStoredAdminCredential();
  if (!stored) {
    return res.status(403).json({
      ok: false,
      requiresSetup: true,
      error: 'Defina primeiro a senha de administrador.'
    });
  }

  const { hash } = hashAdminPassword(password, stored.salt);
  const bufA = Buffer.from(hash, 'hex');
  const bufB = Buffer.from(stored.hash, 'hex');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return res.status(401).json({ ok: false, error: 'Senha de administrador incorreta.' });
  }

  return res.json({ ok: true, token: signAdminBearerToken() });
});

app.post('/api/admin/auth/verify', (req, res) => {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!verifyAdminBearerToken(token)) {
    return res.status(401).json({ ok: false, error: 'Sessão administrativa expirada.' });
  }
  return res.json({ ok: true });
});

app.post('/api/admin/auth/change-password', (req, res) => {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!verifyAdminBearerToken(token)) {
    return res.status(401).json({ ok: false, error: 'Sessão administrativa expirada. Faça login novamente.' });
  }

  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    return res.status(409).json({
      ok: false,
      error: 'A senha de administrador está definida pela variável de ambiente do servidor (Secrets).'
    });
  }

  const stored = readStoredAdminCredential();
  if (!stored) {
    return res.status(404).json({
      ok: false,
      error: 'Nenhuma senha administrativa cadastrada ainda.'
    });
  }

  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!currentPassword) {
    return res.status(400).json({ ok: false, error: 'Informe a senha atual.' });
  }
  if (newPassword.trim().length < 6) {
    return res.status(400).json({
      ok: false,
      error: 'A nova senha deve ter pelo menos 6 caracteres.'
    });
  }

  const { hash: candidateHash } = hashAdminPassword(currentPassword, stored.salt);
  const bufA = Buffer.from(candidateHash, 'hex');
  const bufB = Buffer.from(stored.hash, 'hex');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return res.status(401).json({ ok: false, error: 'A senha atual está incorreta.' });
  }

  const { salt, hash } = hashAdminPassword(newPassword);
  const nextPayload: StoredAdminCredential = {
    salt,
    hash,
    claimedAt: new Date().toISOString()
  };
  try {
    const tmpFile = `${ADMIN_CREDENTIAL_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmpFile, JSON.stringify(nextPayload, null, 2), {
      encoding: 'utf8',
      mode: 0o600
    });
    fs.renameSync(tmpFile, ADMIN_CREDENTIAL_FILE);
  } catch {
    return res.status(500).json({
      ok: false,
      error: 'Não foi possível salvar a nova senha de administrador.'
    });
  }

  return res.json({
    ok: true,
    token: signAdminBearerToken()
  });
});

const BETRON_ACTION_ROUTES: Record<string, { method: 'GET' | 'POST'; path: string }> = {
  'admin-login': { method: 'POST', path: '/api/admin/login' },
  'admin-status': { method: 'GET', path: '/api/admin/auth/status' },
  'admin-claim': { method: 'POST', path: '/api/admin/auth/claim' },
  'admin-verify': { method: 'POST', path: '/api/admin/auth/verify' },
  'admin-change-password': { method: 'POST', path: '/api/admin/auth/change-password' },
  'summary': { method: 'POST', path: '/api/betron/generate-summary' },
  'extract-visual-notes': { method: 'POST', path: '/api/betron/extract-visual-notes' },
  'video': { method: 'POST', path: '/api/betron/find-video-lesson' },
  'trail': { method: 'POST', path: '/api/activities/generate-trail' },
  'evaluate-discursive': { method: 'POST', path: '/api/activities/evaluate-discursive' },
  'exam': { method: 'POST', path: '/api/betron/generate-exam' },
  'custom-exam': { method: 'POST', path: '/api/module1/generate-custom-exam' },
  'parse-exam': { method: 'POST', path: '/api/parse-exam' },
  'extract-pdf': { method: 'POST', path: '/api/extract-pdf' },
  'grade-exam': { method: 'POST', path: '/api/grade-exam' },
  'photo-correction': { method: 'POST', path: '/api/photo-correction/analyze' },
  'essay-correction': { method: 'POST', path: '/api/grade-essay' },
  'chat': { method: 'POST', path: '/api/betron-assist' }
};

app.post('/api/betron', (req: any, res, next) => {
  const action = String(req.body?.action || '').trim();
  const target = BETRON_ACTION_ROUTES[action];
  if (!target) {
    return res.status(400).json({
      ok: false,
      error: `Ação desconhecida em /api/betron: "${action}"`
    });
  }
  if (req.body?.token && !req.headers.authorization) {
    req.headers.authorization = `Bearer ${req.body.token}`;
  }
  req.method = target.method;
  req.url = target.path;
  req.originalUrl = target.path;
  return (app as any).handle(req, res, next);
});

app.all('/api/*', (req, res) => {
  return res.status(404).json({
    ok: false,
    error: `Rota de API não encontrada: ${req.method} ${req.originalUrl}`
  });
});

async function startServer() {
  const httpServer = http.createServer(app);

  // Em modo de desenvolvimento, monta o Vite como middleware do Express
  if (process.env.NODE_ENV !== 'production') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer }
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Em produção, serve os arquivos estáticos de dist
    app.use(express.static('dist'));
    app.get('*', (_req, res) => {
      res.sendFile('dist/index.html', { root: '.' });
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor EducaTron rodando em http://localhost:${PORT}`);
  });
}

const isDirectExecution =
  !process.env.VERCEL &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  /server\.(?:ts|js|mjs|cjs)$/i.test(process.argv[1]);

if (isDirectExecution) {
  void startServer();
}

export default app;
