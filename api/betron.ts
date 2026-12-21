import crypto from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const CONFIGURED_MODELS = [PRIMARY_MODEL, 'gemini-3-flash-preview'] as const;

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

function createAiClient(apiKey: string, timeoutMs = 9000) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function isGeminiKeyValid(apiKey: string | undefined): apiKey is string {
  return Boolean(
    apiKey &&
      apiKey.trim().length > 10 &&
      apiKey !== 'MY_GEMINI_API_KEY' &&
      !apiKey.startsWith('MY_')
  );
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

function normalizeLookupText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s/+.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanTailEllipsis(txt: string): string {
  return String(txt || '').trim().replace(/(?:\.\.\.|…)+$/g, '').trim();
}

function normalizeInlineImageMime(rawMime: string): string {
  const cleaned = String(rawMime || '').trim().toLowerCase();
  if (cleaned === 'image/jpg') return 'image/jpeg';
  if (/^image\/(png|jpeg|webp|heic|heif)$/i.test(cleaned)) return cleaned;
  return 'image/jpeg';
}

function isModelPermanent404Error(err: any): boolean {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  return status === 404 || /"code":\s*404|\bNOT_FOUND\b|not found for API version|no longer available/i.test(msg);
}

function isModelSwitchableError(err: any): boolean {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 404 ||
    status === 429 ||
    status === 503 ||
    /"code":\s*(?:404|429|503)/.test(msg) ||
    /\b(?:NOT_FOUND|RESOURCE_EXHAUSTED|UNAVAILABLE)\b/i.test(msg)
  );
}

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

function extractGeminiErrorDetails(err: any) {
  const rawMsg = String(err?.message || err || '');
  const statusNum = Number(err?.status || err?.code || 0);
  const isHighDemand = statusNum === 503 || /"code":\s*503|\bUNAVAILABLE\b|high demand/i.test(rawMsg);
  const isQuota = statusNum === 429 || /"code":\s*429|\bRESOURCE_EXHAUSTED\b/i.test(rawMsg);
  const isAuthError =
    statusNum === 403 ||
    /"code":\s*403|\b(?:PERMISSION_DENIED|API_KEY_INVALID|UNAUTHENTICATED)\b|API key not valid|API key expired/i.test(
      rawMsg
    );
  const isInvalidArgument =
    !isAuthError &&
    (statusNum === 400 || /"code":\s*400|\bINVALID_ARGUMENT\b|Unable to process input image|Request payload size exceeds/i.test(rawMsg));
  const isTimeout = statusNum === 504 || /Tempo limite|DEADLINE_EXCEEDED|AbortError|timed out/i.test(rawMsg);

  if (isHighDemand) {
    return {
      httpStatus: 503,
      userMessage: 'O servidor de IA está com alta demanda temporária (503). Aguarde alguns segundos e tente novamente.',
      retryable: true
    };
  }
  if (isQuota) {
    return {
      httpStatus: 429,
      userMessage: 'Limite temporário de requisições da API de IA atingido (429). Aguarde alguns segundos e tente novamente.',
      retryable: true
    };
  }
  if (isAuthError) {
    return {
      httpStatus: 403,
      userMessage: 'A chave da API Gemini está inválida ou sem permissão. Verifique GEMINI_API_KEY nas variáveis de ambiente.',
      retryable: false
    };
  }
  if (isInvalidArgument) {
    return {
      httpStatus: 400,
      userMessage: 'Um dos arquivos enviados tem formato incompatível ou excede o tamanho aceito. Tente lotes menores.',
      retryable: false
    };
  }
  if (isTimeout) {
    return {
      httpStatus: 504,
      userMessage: 'O processamento demorou mais que o esperado. Tente novamente ou divida em lotes menores.',
      retryable: true
    };
  }
  return {
    httpStatus: 502,
    userMessage: rawMsg || 'Não foi possível concluir a geração com o modelo de IA.',
    retryable: true
  };
}

const delayMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithFallback(
  ai: GoogleGenAI,
  contents: any,
  baseConfig: Record<string, any>
) {
  const retired = new Set<string>();
  let lastError: any = null;

  for (let round = 1; round <= 2; round++) {
    const active = CONFIGURED_MODELS.filter((m) => !retired.has(m));
    for (const model of active) {
      const cfg: Record<string, any> = { ...baseConfig };
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config: cfg
        });
      } catch (err: any) {
        lastError = err;
        if (isModelPermanent404Error(err)) retired.add(model);
        if (isModelSwitchableError(err) || isTransientGeminiError(err)) {
          continue;
        }
        throw err;
      }
    }
    if (round < 2 && active.length > 0 && isTransientGeminiError(lastError)) {
      await delayMs(800);
    } else {
      break;
    }
  }
  throw lastError || new Error('Nenhum modelo Gemini disponível.');
}

async function parseRequestBody(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return {};
    }
  }
  return await new Promise<Record<string, any>>((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function getExpectedAdminPassword(): string {
  return (
    process.env.ADMIN_PASSWORD ||
    process.env.VITE_ADMIN_PASSWORD ||
    'Educatronadms080311*'
  ).trim();
}

function getSessionSecret(): string {
  const configured = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (configured) return configured;
  return crypto
    .createHash('sha256')
    .update(`${getExpectedAdminPassword()}:educatron-admin-session`)
    .digest('hex');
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
    .createHmac('sha256', getSessionSecret())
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
    .createHmac('sha256', getSessionSecret())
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

function stripAlternativePrefix(rawText: string): string {
  return String(rawText || '')
    .replace(/^(?:[([]\s*[xX*]?\s*[)\]]\s*)?(?:[([]\s*[A-Ea-e]\s*[)\]]|[A-Ea-e]\s*[)\].:-])\s+/u, '')
    .trim();
}

function extractKeywords(text: string, fallback = ''): string[] {
  const combined = `${fallback} ${text}`
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4);
  return Array.from(new Set(combined)).slice(0, 5);
}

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

async function verifyYouTubeVideoCandidate(videoId: string, fallbackTitle: string) {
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
      const meta = (await oembedRes.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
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

function formatSummaryCanonical(data: {
  summaryTitle: string;
  subject: string;
  topic: string;
  overview: string;
  keyPoints: Array<{ heading: string; detail: string }>;
  examTip?: string;
}): string {
  const lines: string[] = [
    `Título: ${data.summaryTitle}`,
    `Disciplina: ${data.subject}`,
    `Tema: ${data.topic}`,
    '',
    `Visão Geral: ${data.overview}`,
    ''
  ];
  data.keyPoints.forEach((pt, idx) => {
    const heading = pt.heading.replace(/[:\-–\s]+$/g, '').trim();
    const detail = pt.detail.trim();
    if (heading && detail) {
      lines.push(`${idx + 1}. ${heading}: ${detail}`);
    }
  });
  if (data.examTip && data.examTip.trim()) {
    lines.push('');
    lines.push(`Dica de Prova: ${data.examTip.trim()}`);
  }
  return lines.join('\n').trim();
}

function normalizeExamPayload(rawExam: any, fallbackTitle = 'Simulado Estruturado', fallbackCategory = 'ENEM') {
  const rawQuestions = Array.isArray(rawExam?.questions) ? rawExam.questions : [];
  const normalizedQuestions = rawQuestions
    .map((q: any, idx: number) => {
      const qNum = typeof q?.number === 'number' && q.number > 0 ? Math.round(q.number) : idx + 1;
      const cleanText = String(q?.text || '')
        .replace(/^(?:QUEST[ÃA]O|ITEM|#)\s*\d{1,3}[.\-:)]*\s*/i, '')
        .trim();
      const cleanContext = q?.contextText ? String(q.contextText).trim() : undefined;

      const rawOpts = Array.isArray(q?.options) ? q.options : [];
      const seen = new Set<string>();
      const cleanedOpts: Array<{ id: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }> = [];

      for (let i = 0; i < rawOpts.length; i++) {
        const opt = rawOpts[i];
        const rawId = typeof opt?.id === 'string' ? opt.id.trim().toUpperCase() : OPTION_LETTERS[i];
        const letter = (OPTION_LETTERS.includes(rawId as any) ? rawId : OPTION_LETTERS[i]) as
          | 'A'
          | 'B'
          | 'C'
          | 'D'
          | 'E'
          | undefined;
        if (!letter || seen.has(letter)) continue;
        const optText = stripAlternativePrefix(String(opt?.text || ''));
        if (optText) {
          seen.add(letter);
          cleanedOpts.push({ id: letter, text: optText });
        }
      }

      cleanedOpts.sort((a, b) => a.id.localeCompare(b.id));
      const isDiscursive = q?.type === 'discursive' || cleanedOpts.length < 2;
      let correctAnswer = String(q?.correctAnswer || '').trim();
      let answerVerified = true;

      if (!isDiscursive) {
        const cand = correctAnswer.replace(/[^A-Ea-e]/g, '').slice(0, 1).toUpperCase();
        if (cleanedOpts.some((o) => o.id === cand)) {
          correctAnswer = cand;
        } else {
          correctAnswer = cleanedOpts[0]?.id || 'A';
          answerVerified = Boolean(cand);
        }
      } else if (!correctAnswer || /^[A-Ea-e]$/.test(correctAnswer)) {
        correctAnswer = String(q?.explanation || 'Resposta dissertativa fundamentada nos conceitos centrais.');
      }

      const validDiff = ['Fácil', 'Médio', 'Difícil'].includes(q?.difficulty) ? q.difficulty : 'Médio';
      return {
        number: qNum,
        text: cleanText || `Questão ${qNum}`,
        ...(cleanContext ? { contextText: cleanContext } : {}),
        type: isDiscursive ? ('discursive' as const) : ('multiple_choice' as const),
        options: isDiscursive ? [] : cleanedOpts,
        correctAnswer,
        answerVerified,
        expectedKeywords: Array.isArray(q?.expectedKeywords)
          ? q.expectedKeywords.map((k: any) => String(k).trim()).filter(Boolean)
          : [],
        subject: String(q?.subject || 'Conhecimentos Gerais').trim(),
        topic: String(q?.topic || `Questão ${qNum}`).trim(),
        explanation: String(
          q?.explanation ||
            (isDiscursive
              ? 'Critério de correção baseado nos conceitos centrais do tema.'
              : `Alternativa correta: ${correctAnswer}.`)
        ).trim(),
        difficulty: validDiff
      };
    })
    .filter((q: any) => q.text && q.text.length > 2);

  const validCategory = ['ENEM', 'Vestibular', 'Concurso', 'Olimpíada', 'Simulado de Trilha', 'Outro'].includes(
    rawExam?.category
  )
    ? rawExam.category
    : fallbackCategory;

  const currentYear = new Date().getFullYear();
  const rawYear = Number(rawExam?.year);
  const resolvedYear =
    Number.isInteger(rawYear) && rawYear >= 1995 && rawYear <= currentYear + 1 ? rawYear : currentYear;

  return {
    title: String(rawExam?.title || fallbackTitle).trim(),
    category: validCategory,
    institution: String(rawExam?.institution || 'Exame Estruturado').trim(),
    year: resolvedYear,
    questions: normalizedQuestions
  };
}

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Método não permitido. Use POST /api/betron.' });
  }

  const body = await parseRequestBody(req);
  const { action, ...data } = body || {};
  const resolvedAction = String(action || '').trim();

  if (!resolvedAction) {
    return res.status(400).json({ ok: false, error: 'Campo "action" é obrigatório em /api/betron.' });
  }

  // =========================================================================
  // 1. AUTENTICAÇÃO ADMINISTRATIVA (admin-login / status / verify / claim)
  // =========================================================================
  if (resolvedAction === 'admin-status') {
    return res.status(200).json({
      ok: true,
      envConfigured: Boolean((process.env.ADMIN_PASSWORD || '').trim()),
      hasClaimedPassword: true,
      requiresSetup: false
    });
  }

  if (resolvedAction === 'admin-verify') {
    const authHeader = String(req.headers?.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = bearer || String(data.token || '').trim();
    if (!verifyAdminBearerToken(token)) {
      return res.status(401).json({ ok: false, error: 'Sessão administrativa expirada.' });
    }
    return res.status(200).json({ ok: true });
  }

  if (resolvedAction === 'admin-login' || resolvedAction === 'admin-claim') {
    const password = String(data.password || '').trim();
    const expected = getExpectedAdminPassword();
    if (!password || !verifyPasswordConstantTime(password, expected)) {
      return res.status(401).json({ ok: false, error: 'Senha de administrador incorreta.' });
    }
    return res.status(200).json({
      ok: true,
      success: true,
      token: signAdminBearerToken()
    });
  }

  if (resolvedAction === 'admin-change-password') {
    return res.status(409).json({
      ok: false,
      error: 'Na Vercel, altere a variável de ambiente ADMIN_PASSWORD nas configurações do projeto.'
    });
  }

  // =========================================================================
  // 2. VERIFICAÇÃO DE CHAVE GEMINI PARA AÇÕES DE IA
  // =========================================================================
  const apiKey = process.env.GEMINI_API_KEY;

  if (resolvedAction === 'extract-pdf') {
    const { fileBase64, fileName } = data;
    if (!fileBase64 || typeof fileBase64 !== 'string') {
      return res.status(400).json({ error: 'Nenhum conteúdo base64 de PDF recebido.' });
    }
    try {
      const cleanB64 = fileBase64.includes(',') ? fileBase64.split(',')[1].trim() : fileBase64.trim();
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const uint8 = new Uint8Array(Buffer.from(cleanB64, 'base64'));
      const pdfDoc = await pdfjs.getDocument({ data: uint8, useSystemFonts: true, disableFontFace: true }).promise;
      let fullText = '';
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const pageText = (content.items as any[]).map((it) => it?.str || '').join(' ');
        if (pageText.trim()) fullText += pageText.trim() + '\n\n';
      }
      return res.status(200).json({
        success: true,
        text: fullText.trim(),
        numPages: pdfDoc.numPages,
        fileName: fileName || 'documento.pdf'
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'Falha ao extrair texto do PDF: ' + (err?.message || 'erro') });
    }
  }

  if (!isGeminiKeyValid(apiKey)) {
    return res.status(503).json({
      ok: false,
      retryable: false,
      error: 'GEMINI_API_KEY não configurada no servidor da Vercel.'
    });
  }

  const ai = createAiClient(apiKey, 55000);

  // =========================================================================
  // 3. EXTRACT VISUAL NOTES (Lotes de fotos/PDFs do Módulo 1)
  // =========================================================================
  if (resolvedAction === 'extract-visual-notes') {
    const { batchLabel = 'Lote de anexos', subject = '', title = '', pdfs = [], images = [] } = data;
    const parts: any[] = [];
    const names: string[] = [];

    if (Array.isArray(pdfs)) {
      pdfs.forEach((pdf: any, idx: number) => {
        const raw = String(pdf?.base64 || '').trim();
        const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
        if (!clean) return;
        const name = String(pdf?.name || `Documento_${idx + 1}.pdf`).trim();
        names.push(name);
        parts.push({ text: `[PDF ${idx + 1}: ${name}]` });
        parts.push({ inlineData: { mimeType: 'application/pdf', data: clean } });
      });
    }
      if (Array.isArray(images)) {
        images.forEach((img: any, idx: number) => {
          const raw = String(img?.base64 || img?.imageBase64 || '').trim();
          const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
          if (!clean) return;
          const name = String(img?.name || `Foto_${idx + 1}`).trim();
          names.push(name);
          const detectedMime = clean.startsWith('/9j/') ? 'image/jpeg' : clean.startsWith('iVBOR') ? 'image/png' : clean.startsWith('UklGR') ? 'image/webp' : normalizeInlineImageMime(String(img?.mimeType || ''));
          parts.push({ text: `[FOTO ${idx + 1}: ${name}]` });
          parts.push({
            inlineData: {
              mimeType: detectedMime,
              data: clean
            }
          });
        });
      }

      if (parts.length === 0) {
        return res.status(400).json({ ok: false, error: 'Nenhum anexo válido recebido neste lote.' });
      }

      try {
        const prompt = `Você é o tutor pedagógico do EducaTron.
Analise o conteúdo educacional exibido nas imagens/documentos deste lote (${batchLabel}) ${subject ? `da disciplina ${subject}` : ''} ${title ? `sobre "${title}"` : ''}.
Extraia e explique com suas próprias palavras (em tópicos objetivos de estudo, sem copiar trechos literais extensos) todos os conceitos, definições, classificações, datas, fórmulas, processos e observações mostrados no material.
Garanta que nenhuma informação técnica ou conceitual das imagens fique de fora.`;
        const userContent = [{ role: 'user', parts: [{ text: prompt }, ...parts] }];
        let notes = '';
        let lastFinishReason = '';
        for (let attempt = 1; attempt <= 2; attempt++) {
          const response: any = await generateWithFallback(ai, userContent, {
            temperature: 0.1,
            maxOutputTokens: 8192
          });
          const cand = response?.candidates?.[0];
          lastFinishReason = String(cand?.finishReason || '');
          const partText = Array.isArray(cand?.content?.parts)
            ? cand.content.parts.filter((p: any) => !p?.thought && typeof p?.text === 'string').map((p: any) => p.text).join('\n').trim()
            : '';
          notes = String(response?.text || partText || '').trim();
          if (notes.length >= 15) break;
        }
        if (notes.length < 15) {
          return res.status(502).json({ ok: false, error: `Falha na leitura do anexo (${lastFinishReason || 'sem texto retornado'}). Tente enviar em lotes menores.` });
        }
        return res.status(200).json({ ok: true, notes, fileCount: names.length });
      } catch (err: any) {
        const details = extractGeminiErrorDetails(err);
        return res.status(details.httpStatus).json({ ok: false, error: details.userMessage, retryable: details.retryable });
      }
    }

  // =========================================================================
  // 4. SUMMARY (Geração de Resumo Estruturado - Módulo 1)
  // =========================================================================
  if (resolvedAction === 'summary') {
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
    } = data;

    const explicitSubject = subject && subject !== 'AUTO' ? String(subject).trim() : '';
    const explicitTitle = String(title || '').trim();
    const contentStr = String(content || '').trim().slice(0, 120000);
    const msgStr = String(message || '').trim();

    const inlineParts: any[] = [];
    if (Array.isArray(pdfs)) {
      pdfs.forEach((p: any, idx: number) => {
        const raw = String(p?.base64 || '').trim();
        const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
        if (!clean) return;
        inlineParts.push({ text: `[DOCUMENTO PDF ${idx + 1}: ${p?.name || `Doc_${idx + 1}.pdf`}]` });
        inlineParts.push({ inlineData: { mimeType: 'application/pdf', data: clean } });
      });
    } else if (pdfBase64) {
      const clean = String(pdfBase64).includes(',') ? String(pdfBase64).split(',')[1].trim() : String(pdfBase64).trim();
      if (clean) {
        inlineParts.push({ inlineData: { mimeType: 'application/pdf', data: clean } });
      }
    }

    if (Array.isArray(images)) {
      images.forEach((img: any, idx: number) => {
        const raw = String(img?.base64 || img?.imageBase64 || '').trim();
        const clean = raw.includes(',') ? raw.split(',')[1].trim() : raw;
        if (!clean) return;
        inlineParts.push({ text: `[FOTO ${idx + 1}: ${img?.name || `Foto_${idx + 1}`}]` });
        inlineParts.push({
          inlineData: {
            mimeType: normalizeInlineImageMime(String(img?.mimeType || '')),
            data: clean
          }
        });
      });
    } else if (imageBase64) {
      const clean = String(imageBase64).includes(',')
        ? String(imageBase64).split(',')[1].trim()
        : String(imageBase64).trim();
      if (clean) {
        inlineParts.push({
          inlineData: { mimeType: normalizeInlineImageMime(String(mimeType || '')), data: clean }
        });
      }
    }

    if (!msgStr && !contentStr && !explicitTitle && inlineParts.length === 0) {
      return res.status(400).json({
        ok: false,
        action: 'summary_error',
        error: 'Anexe ao menos um PDF, foto ou texto para gerar o resumo.'
      });
    }

    const promptText = `Você é o Betron, arquiteto pedagógico de máxima precisão do EducaTron.
${explicitSubject ? `DISCIPLINA OBRIGATÓRIA: ${explicitSubject}` : ''}
${explicitTitle ? `TÍTULO DO CONTEÚDO: ${explicitTitle}` : ''}
PEDIDO: "${msgStr || explicitTitle || 'Organize integralmente todo o conteúdo enviado em um resumo pedagógico estruturado.'}"
${contentStr ? `\nCONTEÚDO EXTRAÍDO DOS MATERIAIS:\n"""\n${contentStr}\n"""\n` : ''}
DIRETRIZES:
1. Analise todos os anexos e textos de ponta a ponta sem omissões.
2. Prescreva conceitos reais, definições, fórmulas (com legendas), datas, autores, etapas e aplicações.
3. Gere de 4 a 14 pontos-chave aprofundados ("heading" específico e "detail" com 3 a 5 frases completas).
4. Inclua "overview" (visão geral sólida) e "examTip" (dica estratégica para ENEM/vestibulares/provas técnicas).`;

    const contentsPayload =
      inlineParts.length > 0 ? { parts: [{ text: promptText }, ...inlineParts] } : promptText;

    const summarySchema = {
      type: Type.OBJECT,
      properties: {
        summaryTitle: { type: Type.STRING },
        subject: { type: Type.STRING },
        topic: { type: Type.STRING },
        overview: { type: Type.STRING },
        keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyPoints: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              heading: { type: Type.STRING },
              detail: { type: Type.STRING }
            },
            required: ['heading', 'detail']
          }
        },
        examTip: { type: Type.STRING }
      },
      required: ['summaryTitle', 'subject', 'topic', 'overview', 'keyTopics', 'keyPoints', 'examTip']
    };

    try {
      const response = await generateWithFallback(ai, contentsPayload, {
        systemInstruction:
          'Você é um professor sênior do EducaTron. Retorne exclusivamente JSON válido aderente ao schema em português do Brasil.',
        responseMimeType: 'application/json',
        responseSchema: summarySchema
      });
      const parsed = safeParseModelJson(response.text || '{}');
      const finalSubject = explicitSubject || String(parsed?.subject || 'Estudo Dirigido').trim();
      const finalTopic = explicitTitle || String(parsed?.topic || parsed?.summaryTitle || 'Resumo de Estudo').trim();
      const summaryTitle = String(parsed?.summaryTitle || explicitTitle || `Resumo: ${finalTopic}`).trim();
      const overview = cleanTailEllipsis(String(parsed?.overview || `Síntese estruturada sobre ${finalTopic}.`));
      const keyPoints = (Array.isArray(parsed?.keyPoints) ? parsed.keyPoints : [])
        .map((pt: any) => ({
          heading: cleanTailEllipsis(String(pt?.heading || '').replace(/^[\d]+[.)]\s*/, '').replace(/[:\-–\s]+$/g, '')),
          detail: cleanTailEllipsis(String(pt?.detail || ''))
        }))
        .filter((pt: any) => pt.heading.length >= 2 && pt.detail.length >= 10);

      if (keyPoints.length === 0) {
        return res.status(502).json({
          ok: false,
          action: 'summary_error',
          error: 'O modelo retornou o resumo sem pontos-chave válidos. Tente novamente.'
        });
      }

      const keyTopics = Array.isArray(parsed?.keyTopics) && parsed.keyTopics.length > 0
        ? parsed.keyTopics.map((t: any) => String(t || '').trim()).filter(Boolean)
        : keyPoints.map((pt: any) => pt.heading).slice(0, 6);
      const examTip = cleanTailEllipsis(
        String(parsed?.examTip || 'Revise os conceitos centrais e pratique com questões de aplicação.')
      );
      const fullSummaryText = formatSummaryCanonical({
        summaryTitle,
        subject: finalSubject,
        topic: finalTopic,
        overview,
        keyPoints,
        examTip
      });

      return res.status(200).json({
        ok: true,
        mode: 'generate_summary',
        action: 'summary_ready',
        reply: `Gerei o resumo estruturado "${summaryTitle}" com ${keyPoints.length} pontos-chave.`,
        structuredData: {
          summaryTitle,
          subject: finalSubject,
          topic: finalTopic,
          overview,
          keyTopics,
          keyPoints,
          examTip,
          fullSummaryText,
          materialSummary: overview,
          detectedTopics: keyTopics,
          notesCleanText: contentStr
        }
      });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({
        ok: false,
        mode: 'generate_summary',
        action: 'summary_error',
        retryable: details.retryable,
        error: details.userMessage
      });
    }
  }

  // =========================================================================
  // 5. VIDEO (Busca de Videoaulas Educacionais - Módulo 2)
  // =========================================================================
  if (resolvedAction === 'video') {
    const { title = '', subject = '', topic = '', keyTopics = [], customQuery = '' } = data;
    const cleanTitle = String(title || '').trim();
    const cleanSubject = String(subject || '').trim();
    const cleanTopic = String(topic || '').trim();
    const cleanCustom = String(customQuery || '').trim();
    const topicsList = Array.isArray(keyTopics) ? keyTopics.map((t: any) => String(t || '').trim()).filter(Boolean) : [];

    if (!cleanTitle && !cleanSubject && !cleanTopic && !cleanCustom) {
      return res.status(400).json({ ok: false, error: 'Informe o título ou assunto para buscar videoaulas.' });
    }

    const primarySubject =
      cleanSubject && cleanSubject !== 'AUTO' && cleanSubject !== 'Conhecimentos Gerais ENEM' ? cleanSubject : '';
    const searchQuery = cleanCustom
      ? `${primarySubject ? primarySubject + ' ' : ''}${cleanCustom} aula youtube`
      : `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} aula resumo ENEM youtube`;
    const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
      cleanCustom || `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} videoaula`
    )}`;

    const candidateIds: Array<{ id: string; titleHint: string }> = [];
    const seenIds = new Set<string>();
    const pushCandidate = (id: string, titleHint = '') => {
      const cid = String(id || '').trim();
      if (!/^[a-zA-Z0-9_-]{11}$/.test(cid) || seenIds.has(cid)) return;
      seenIds.add(cid);
      candidateIds.push({ id: cid, titleHint });
    };

    try {
      const searchPrompt = `Use o Google Search para encontrar até 6 videoaulas educacionais reais no YouTube em português sobre:
Disciplina: ${cleanSubject || 'Geral'}
Assunto: ${cleanTitle || cleanTopic}
${topicsList.length > 0 ? `Subtópicos: ${topicsList.slice(0, 4).join(', ')}` : ''}
${cleanCustom ? `Foco: ${cleanCustom}` : ''}
Liste as URLs completas no formato https://www.youtube.com/watch?v=ID junto com o título.`;

      for (const model of CONFIGURED_MODELS) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: searchPrompt,
            config: { tools: [{ googleSearch: {} }] }
          });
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
          for (const vid of extractYouTubeVideoIdsFromText(String(response.text || ''))) {
            pushCandidate(vid, cleanTitle || cleanTopic);
          }
          if (candidateIds.length > 0) break;
        } catch {
          continue;
        }
      }
    } catch {
      // Fallback para busca HTML direta abaixo
    }

    if (candidateIds.length < 4) {
      const htmlIds = await searchYouTubeHtmlFallbackIds(
        cleanCustom || `${primarySubject ? primarySubject + ' ' : ''}${cleanTopic || cleanTitle} aula resumo`
      );
      htmlIds.forEach((vid) => pushCandidate(vid, cleanTitle || cleanTopic));
    }

    const verified = await Promise.allSettled(
      candidateIds.slice(0, 8).map((c) => verifyYouTubeVideoCandidate(c.id, c.titleHint))
    );
    const videos = verified
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && Boolean(r.value))
      .map((r) => r.value)
      .sort((a, b) => Number(b.embeddable) - Number(a.embeddable))
      .slice(0, 6);

    return res.status(200).json({
      ok: true,
      searchQuery,
      youtubeSearchUrl,
      videos
    });
  }

  // =========================================================================
  // 6. TRAIL & EVALUATE-DISCURSIVE (Módulo 3 - Atividades estilo Duolingo)
  // =========================================================================
  if (resolvedAction === 'trail') {
    const { topic = '', subject = '', materialText = '', lessonCount = 3 } = data;
    const cleanTopic = String(topic || '').trim().slice(0, 220);
    const resolvedSubject = String(subject && subject !== 'AUTO' ? subject : 'Conhecimentos Gerais').trim();
    const cleanMaterial = String(materialText || '').trim().slice(0, 8000);
    const targetLessons = Math.max(1, Math.min(4, Number(lessonCount) || 1));

    if (!cleanTopic && !cleanMaterial) {
      return res.status(400).json({ ok: false, error: 'Informe o tema ou material para gerar a trilha.' });
    }

        const includeDiscursive = data?.includeDiscursive !== false && data?.includeDiscursive !== 'false';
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
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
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
                  expectedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  explanation: { type: Type.STRING }
                },
                required: ['topic', 'question', 'referenceAnswer', 'expectedKeywords', 'explanation']
              }
            },
            required: includeDiscursive ? ['title', 'description', 'xpReward', 'flashcard', 'multipleChoice', 'match', 'discursive'] : ['title', 'description', 'xpReward', 'flashcard', 'multipleChoice', 'match']
          }
        }
      },
      required: ['title', 'subject', 'description', 'lessons']
    };

    const prompt = `Crie uma trilha pedagógica interativa estilo Duolingo em português do Brasil no EducaTron.
TEMA: ${cleanTopic || resolvedSubject}
DISCIPLINA: ${resolvedSubject}
QUANTIDADE DE LIÇÕES: ${targetLessons}
${cleanMaterial ? `MATERIAL DE APOIO:\n"""\n${cleanMaterial}\n"""` : ''}
REGRAS:
- Cada lição tem ${includeDiscursive ? "4 exercícios distintos e objetivos: flashcard, multipleChoice (4 opções limpas sem A)/1.), match (4 pares left/right) e discursive" : "3 exercícios distintos e objetivos: flashcard, multipleChoice (4 opções limpas sem A)/1.) e match (4 pares left/right). NÃO inclua questão discursiva"}.
- Retorne EXCLUSIVAMENTE um JSON válido neste formato exato:
{"title":"...","subject":"...","description":"...","lessons":[{"title":"...","description":"...","xpReward":50,"flashcard":{"topic":"...","question":"...","answer":"...","explanation":"..."},"multipleChoice":{"topic":"...","question":"...","options":["...","...","...","..."],"correctIndex":2,"explanation":"..."},"match":{"topic":"...","instruction":"Associe os conceitos:","pairs":[{"left":"...","right":"..."}],"explanation":"..."},"discursive":{"topic":"...","question":"...","referenceAnswer":"...","expectedKeywords":["...","..."],"explanation":"..."}}]}
- Nunca crie perguntas genéricas como "O que é Visão Geral?" ou "Todas as anteriores".
- O campo title de cada lição DEVE ser um nome curto e específico sobre o conteúdo do resumo (ex.: "Fotossíntese e Respiração"). NUNCA use prefixos como "Bloco 1", "Parte 1", "Lição 1" ou "Etapa 1".
- IMPORTANTE: Nunca use aspas duplas (") dentro dos textos dos campos JSON (use aspas simples ' se precisar) e mantenha cada explicação objetiva (máximo 2 frases) para garantir JSON 100% íntegro.`;

    try {
      const response = await generateWithFallback(ai, prompt, {
        systemInstruction: 'Você é o Betrom, arquiteto pedagógico do EducaTron. Retorne exclusivamente JSON válido.',
        responseMimeType: 'application/json',
        maxOutputTokens: 2400
      });
      const parsed = safeParseModelJson(response.text || '{}');
      const rawLessons = Array.isArray(parsed?.lessons) ? parsed.lessons : [];
      if (rawLessons.length === 0) {
        return res.status(502).json({ ok: false, error: 'Nenhuma lição retornada pela IA.' });
      }

      const trailId = `betron_trail_${Date.now().toString(36)}`;
      const finalSubject = String(parsed?.subject || resolvedSubject).trim();
      const lessons = rawLessons.slice(0, 5).map((ls: any, idx: number) => {
        const lId = `${trailId}_l${idx + 1}`;
        const mcOpts = (Array.isArray(ls?.multipleChoice?.options) ? ls.multipleChoice.options : [])
          .map((o: any) => stripAlternativePrefix(String(o || '')))
          .filter(Boolean)
          .slice(0, 4);
        const rawIdx = Number(ls?.multipleChoice?.correctIndex);
        const safeIdx = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < mcOpts.length ? rawIdx : 0;
        const indexedMc = mcOpts.map((text: string, i: number) => ({ text, isCorrect: i === safeIdx }));
        for (let i = indexedMc.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indexedMc[i], indexedMc[j]] = [indexedMc[j], indexedMc[i]];
        }
        const shuffledMcOpts = indexedMc.map((x: any) => x.text);
        const correctIndex = Math.max(0, indexedMc.findIndex((x: any) => x.isCorrect));

        const cleanPairs = (Array.isArray(ls?.match?.pairs) ? ls.match.pairs : [])
          .filter((p: any) => p?.left && p?.right)
          .slice(0, 5)
          .map((p: any, pIdx: number) => ({
            id: `${lId}_pair_${pIdx + 1}`,
            left: cleanTailEllipsis(String(p.left)),
            right: cleanTailEllipsis(String(p.right))
          }));

        const exercises = [
          {
            id: `${lId}_fc`,
            type: 'flashcard',
            topic: String(ls?.flashcard?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: cleanTailEllipsis(String(ls?.flashcard?.question || '')),
            answer: cleanTailEllipsis(String(ls?.flashcard?.answer || '')),
            explanation: cleanTailEllipsis(String(ls?.flashcard?.explanation || 'Conceito central revisado.')),
            keyTakeaway: ls?.flashcard?.keyTakeaway ? cleanTailEllipsis(String(ls.flashcard.keyTakeaway)) : undefined,
            sourceBadge: 'gemini_ai'
          },
          {
            id: `${lId}_mc`,
            type: 'multiple_choice',
            topic: String(ls?.multipleChoice?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: cleanTailEllipsis(String(ls?.multipleChoice?.question || '')),
            options: shuffledMcOpts,
            correctIndex,
            explanation: cleanTailEllipsis(String(ls?.multipleChoice?.explanation || 'Alternativa respaldada pelo conteúdo.'))
          },
          {
            id: `${lId}_match`,
            type: 'match',
            topic: String(ls?.match?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            instruction: cleanTailEllipsis(String(ls?.match?.instruction || 'Associe cada conceito à sua definição:')),
            pairs: cleanPairs,
            explanation: ls?.match?.explanation ? cleanTailEllipsis(String(ls.match.explanation)) : undefined
          },
          ...(includeDiscursive ? [{
            id: `${lId}_disc`,
            type: 'discursive',
            topic: String(ls?.discursive?.topic || cleanTopic || finalSubject).trim(),
            subject: finalSubject,
            question: cleanTailEllipsis(String(ls?.discursive?.question || '')),
            referenceAnswer: cleanTailEllipsis(String(ls?.discursive?.referenceAnswer || '')),
            expectedKeywords: Array.isArray(ls?.discursive?.expectedKeywords)
              ? ls.discursive.expectedKeywords.map((k: any) => String(k || '').trim()).filter(Boolean)
              : extractKeywords(String(ls?.discursive?.referenceAnswer || ''), cleanTopic),
            explanation: cleanTailEllipsis(String(ls?.discursive?.explanation || 'Compare sua resposta com o gabarito.'))
          }] : [])
        ];

        return {
          id: lId,
          order: idx + 1,
          title: cleanTailEllipsis(String(ls?.title || `Etapa ${idx + 1}: ${cleanTopic}`)),
          description: cleanTailEllipsis(String(ls?.description || 'Prática progressiva.')),
          xpReward: Math.max(30, Math.min(120, Number(ls?.xpReward) || 50 + idx * 15)),
          exercises: idx % 2 === 1 ? [exercises[1], exercises[0], exercises[2], ...(exercises[3] ? [exercises[3]] : [])] : exercises
        };
      });

      return res.status(200).json({
        ok: true,
        trail: {
          id: trailId,
          title: cleanTailEllipsis(String(parsed?.title || `${finalSubject}: ${cleanTopic || finalSubject}`)),
          subject: finalSubject,
          topic: cleanTopic || finalSubject,
          description: cleanTailEllipsis(String(parsed?.description || `Trilha personalizada de ${cleanTopic || finalSubject}`)),
          source: cleanMaterial ? 'pdf_notes' : 'betron_ai',
          createdAt: new Date().toISOString(),
          lessons
        }
      });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ ok: false, error: details.userMessage, retryable: details.retryable });
    }
  }

  if (resolvedAction === 'evaluate-discursive') {
    const { question = '', studentAnswer = '', referenceAnswer = '', expectedKeywords = [] } = data;
    const cleanAnswer = String(studentAnswer || '').trim();
    if (!cleanAnswer) {
      return res.status(400).json({
        verdict: 'incorreta',
        scorePct: 0,
        feedback: 'Escreva sua resposta antes de enviar.',
        matchedKeywords: [],
        missingKeywords: Array.isArray(expectedKeywords) ? expectedKeywords : []
      });
    }

    try {
      const response = await generateWithFallback(
        ai,
        `Avalie a resposta discursiva curta:
PERGUNTA: "${String(question).slice(0, 1500)}"
GABARITO: "${String(referenceAnswer).slice(0, 2000)}"
CONCEITOS ESPERADOS: ${Array.isArray(expectedKeywords) ? expectedKeywords.join(', ') : ''}
RESPOSTA DO ALUNO: "${cleanAnswer.slice(0, 2000)}"`,
        {
          systemInstruction: 'Você é o Betrom. Avalie e retorne apenas JSON válido.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING, enum: ['completa', 'parcial', 'incorreta'] },
              scorePct: { type: Type.INTEGER },
              feedback: { type: Type.STRING },
              matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['verdict', 'scorePct', 'feedback', 'matchedKeywords', 'missingKeywords']
          }
        }
      );
      const parsed = safeParseModelJson(response.text || '{}');
      const verdict =
        parsed?.verdict === 'completa' || parsed?.verdict === 'parcial' || parsed?.verdict === 'incorreta'
          ? parsed.verdict
          : 'parcial';
      return res.status(200).json({
        verdict,
        scorePct: Math.max(0, Math.min(100, Number(parsed?.scorePct) || 60)),
        feedback: String(parsed?.feedback || 'Avaliação concluída.'),
        matchedKeywords: Array.isArray(parsed?.matchedKeywords) ? parsed.matchedKeywords : [],
        missingKeywords: Array.isArray(parsed?.missingKeywords) ? parsed.missingKeywords : []
      });
    } catch {
      const normStudent = normalizeLookupText(cleanAnswer);
      const kws = Array.isArray(expectedKeywords) ? expectedKeywords.map(String).filter(Boolean) : [];
      const matched = kws.filter((k) => normStudent.includes(normalizeLookupText(k)));
      const missing = kws.filter((k) => !matched.includes(k));
      const ratio = kws.length > 0 ? matched.length / kws.length : 0.5;
      const verdict = ratio >= 0.65 ? 'completa' : ratio >= 0.25 ? 'parcial' : 'incorreta';
      return res.status(200).json({
        verdict,
        scorePct: Math.round(ratio * 100),
        feedback: verdict === 'completa' ? 'Resposta completa!' : 'Compare os detalhes com o gabarito comentado.',
        matchedKeywords: matched,
        missingKeywords: missing,
        usedOfflineFallback: true
      });
    }
  }

  // =========================================================================
  // 7. EXAM / CUSTOM-EXAM / PARSE-EXAM / GRADE-EXAM (Módulo 4)
  // =========================================================================
  if (resolvedAction === 'exam') {
    const examIncludeDiscursive = data?.includeDiscursive !== false;
    const examBoard = String(data?.examBoard || data?.board || "").trim();
    const examBoardMode = String(data?.examBoardMode || "question").trim();
    const extraDiscursiveRule = examIncludeDiscursive
      ? ""
      : "\nREGRA OBRIGATÓRIA DE FORMATO: NÃO inclua nenhuma questão discursiva. TODAS as questões devem ser exclusivamente de múltipla escolha (type: \"multiple_choice\").";
    const extraBoardRule = examBoardMode === "none"
      ? "\nREGRA OBRIGATÓRIA DE BANCA: NÃO inclua nenhuma questão de banca externa (não use ENEM, FUVEST, UNICAMP, etc.). Crie apenas questões inéditas baseadas no conteúdo."
      : examBoard
        ? examBoardMode === "full_exam"
          ? `\nREGRA DE BANCA ESPECÍFICA (SIMULADO COMPLETO): Adapte TODO o simulado ao estilo, nível de rigor, linguagem e estrutura de cobrança da banca ${examBoard}. Identifique as questões com "(${examBoard}) " no início do enunciado.`
          : `\nREGRA DE BANCA ESPECÍFICA: Entre as questões objetivas, inclua pelo menos 1 questão autêntica ou fielmente adaptada no estilo oficial da banca ${examBoard}, iniciando o enunciado com "(${examBoard}) ".`
        : "";
    const {
      message = '',
      content = '',
      targetCount = 5,
      allowDiscursive = false,
      activityItems = [],
      subject = '',
      topic = '',
      title = ''
    } = data;

    const qCount = Math.min(15, Math.max(1, Number(targetCount) || 5));
    const hasActivity = Array.isArray(activityItems) && activityItems.length > 0;
    const activityContext = hasActivity
      ? `\nITENS PRATICADOS NA TRILHA:\n${JSON.stringify(activityItems.slice(0, 12)).slice(0, 14000)}`
      : '';

    const prompt = `Gere exatamente ${qCount} questões no padrão ENEM/vestibular em JSON válido.
DISCIPLINA: ${subject || 'Conhecimentos Gerais'}
TEMA: ${topic || title || 'Conteúdo de Estudo'}
INSTRUÇÃO: ${message || 'Elabore questões contextualizadas, claras e com gabarito verificado.'}
${allowDiscursive ? 'Inclua EXATAMENTE 1 questão discursiva ("tipo": "discursive") e as demais de múltipla escolha ("tipo": "multiple_choice") com 5 alternativas cada.' : 'TODAS as questões devem ser "multiple_choice" com EXATAMENTE 5 alternativas cada.'}
${content ? `\nMATERIAL DE APOIO:\n"""\n${String(content).slice(0, 28000)}\n"""` : ''}${activityContext}${(() => {
  const isTrailExam = Boolean(activityContext) || String(title || '').toLowerCase().includes('trilha') || String(title || '').toLowerCase().includes('pós-atividade') || String(data?.category || '').toLowerCase().includes('trilha');
  if (!isTrailExam || examBoard || examBoardMode === "none") return '';
  const boards = ['FUVEST', 'UNICAMP', 'UNESP', 'UERJ', 'UFPI', 'UESPI', 'IFPI', 'UFMG', 'UFRGS', 'UECE'];
  const picked = boards[Math.floor(Math.random() * boards.length)];
  return `\nREGRA OBRIGATÓRIA DE BANCA (SIMULADO DE TRILHA): A ÚLTIMA questão de múltipla escolha DEVE ser no estilo da banca ${picked}, começando OBRIGATORIAMENTE o enunciado com "(${picked}) ". Não ignore esta regra.`;
})()}${extraDiscursiveRule}${extraBoardRule}`; 

    const schema = {
      type: Type.OBJECT,
      properties: {
        titulo: { type: Type.STRING },
        disciplina: { type: Type.STRING },
        questoes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              tipo: { type: Type.STRING, enum: ['multiple_choice', 'discursive'] },
              enunciado: { type: Type.STRING },
              alternativas: { type: Type.ARRAY, items: { type: Type.STRING } },
              correta: { type: Type.INTEGER },
              espelhoResposta: { type: Type.STRING },
              palavrasChave: { type: Type.ARRAY, items: { type: Type.STRING } },
              topico: { type: Type.STRING },
              disciplina: { type: Type.STRING },
              explicacao: { type: Type.STRING }
            },
            required: ['tipo', 'enunciado', 'explicacao']
          }
        }
      },
      required: ['titulo', 'disciplina', 'questoes']
    };

    try {
      const response = await generateWithFallback(ai, prompt, {
        systemInstruction: 'Você é o Betron, elaborador sênior de simulados do EducaTron. Retorne exclusivamente JSON válido.',
        responseMimeType: 'application/json',
        responseSchema: schema
      });
      const parsed = safeParseModelJson(response.text || '{}');
      const rawQuestoes = Array.isArray(parsed?.questoes) ? parsed.questoes : [];
      const disciplina = String(parsed?.disciplina || subject || 'Conhecimentos Gerais').trim();
      const titulo = String(parsed?.titulo || title || `Simulado de ${disciplina}`).trim();

      const questoes = rawQuestoes
        .map((q: any) => {
          const isDisc = q?.tipo === 'discursive' || !Array.isArray(q?.alternativas) || q.alternativas.length < 4;
          if (isDisc && allowDiscursive) {
            const mirror = String(q?.espelhoResposta || q?.explicacao || '').trim();
            return {
              tipo: 'discursive' as const,
              enunciado: String(q?.enunciado || '').trim(),
              espelhoResposta: mirror,
              palavrasChave: Array.isArray(q?.palavrasChave) ? q.palavrasChave : extractKeywords(mirror, topic),
              topico: String(q?.topico || topic || disciplina).trim(),
              disciplina: String(q?.disciplina || disciplina).trim(),
              explicacao: String(q?.explicacao || mirror).trim()
            };
          }
          const rawAlts = (Array.isArray(q?.alternativas) ? q.alternativas : [])
            .map((a: any) => stripAlternativePrefix(String(a || '')))
            .filter(Boolean)
            .slice(0, 5);
          if (alts.length < 4) return null;
          const correta =
            typeof q?.correta === 'number' && q.correta >= 0 && q.correta < alts.length ? q.correta : 0;
          return {
            tipo: 'multiple_choice' as const,
            enunciado: String(q?.enunciado || '').trim(),
            ...(() => {
              const indexed = alts.map((text: string, i: number) => ({ text, isCorrect: i === correta }));
              for (let i = indexed.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
              }
              return {
                alternativas: indexed.map((x: any) => x.text),
                correta: Math.max(0, indexed.findIndex((x: any) => x.isCorrect))
              };
            })(),
            // correta embaralhada acima //
            topico: String(q?.topico || topic || disciplina).trim(),
            disciplina: String(q?.disciplina || disciplina).trim(),
            explicacao: String(q?.explicacao || `Alternativa correta: ${OPTION_LETTERS[correta]}.`).trim()
          };
        })
        .filter((q: any) => q && q.enunciado.length >= 10);

      if (questoes.length === 0) {
        return res.status(502).json({ ok: false, action: 'exam_error', error: 'Nenhuma questão válida gerada.' });
      }

      const questions = questoes.map((q: any, idx: number) => {
        if (q.tipo === 'discursive') {
          return {
            number: idx + 1,
            text: q.enunciado,
            type: 'discursive' as const,
            correctAnswer: q.espelhoResposta,
            expectedKeywords: q.palavrasChave,
            subject: q.disciplina,
            topic: q.topico,
            explanation: q.explicacao,
            difficulty: 'Médio' as const,
            answerVerified: true
          };
        }
        return {
          number: idx + 1,
          text: q.enunciado,
          type: 'multiple_choice' as const,
          options: q.alternativas.map((alt: string, optIdx: number) => ({
            id: OPTION_LETTERS[optIdx],
            text: alt
          })),
          correctAnswer: OPTION_LETTERS[q.correta] || 'A',
          expectedKeywords: [] as string[],
          subject: q.disciplina,
          topic: q.topico,
          explanation: q.explicacao,
          difficulty: 'Médio' as const,
          answerVerified: true
        };
      });

      const structuredExam = {
        title: titulo,
        category: hasActivity ? 'Simulado de Trilha' : 'ENEM',
        institution: 'EducaTron • Simulado Inteligente',
        year: new Date().getFullYear(),
        questions
      };

      const formattedExamText =
        `Título: ${titulo}\n\n` +
        questions
          .map((q: any) =>
            q.type === 'discursive'
              ? `Questão ${q.number}\nTipo: Discursiva\n${q.text}\nEspelho de Resposta: ${q.correctAnswer}\nJustificativa: ${q.explanation}`
              : `Questão ${q.number}\n${q.text}\n${q.options.map((o: any) => `${o.id}) ${o.text}`).join('\n')}\nGabarito: ${q.correctAnswer}\nJustificativa: ${q.explanation}`
          )
          .join('\n\n');

      return res.status(200).json({
        ok: true,
        mode: 'generate_exam',
        action: 'exam_ready',
        reply: `Simulado "${titulo}" gerado com ${questoes.length} questões validadas.`,
        structuredData: {
          examTitle: titulo,
          disciplina,
          questionCount: questoes.length,
          questoes,
          structuredExam,
          formattedExamText
        }
      });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ ok: false, action: 'exam_error', error: details.userMessage });
    }
  }

  if (resolvedAction === 'custom-exam') {
    const {
      materials = [],
      pastedText = '',
      customCommand = '',
      category = 'ENEM',
      questionTypeMode = 'multiple_choice',
      alternativesCount = 5,
      questionCount = 'auto'
    } = data;

    const validAltCount = [2, 3, 4, 5].includes(Number(alternativesCount)) ? Number(alternativesCount) : 5;
    const allowedLetters = OPTION_LETTERS.slice(0, validAltCount);
    const parsedQCount =
      typeof questionCount === 'number' && Number.isFinite(questionCount) && questionCount >= 1
        ? Math.min(30, Math.max(1, Math.round(questionCount)))
        : 'auto';

    const parts: any[] = [];
    const textBlocks: string[] = [];
    if (Array.isArray(materials)) {
      for (const m of materials) {
        if (m?.text) textBlocks.push(`=== [${m.role || 'MATERIAL'} — ${m.name || 'Arquivo'}] ===\n${String(m.text).slice(0, 18000)}`);
        if (m?.fileBase64 && m?.mimeType) {
          parts.push({ text: `[Anexo: ${m.name || 'Arquivo'}]` });
          parts.push({ inlineData: { mimeType: m.mimeType, data: String(m.fileBase64).includes(',') ? String(m.fileBase64).split(',')[1] : m.fileBase64 } });
        }
      }
    }
    if (pastedText) textBlocks.push(`=== [TEXTO DO ESTUDANTE] ===\n${String(pastedText).slice(0, 20000)}`);

    const promptText = `Você é o Betron, arquiteto de avaliações do EducaTron. Ano: ${new Date().getFullYear()}.
COMANDO: ${customCommand || 'Elabore uma prova rigorosa e fiel aos materiais enviados.'}
CATEGORIA: ${category}
TIPO: ${questionTypeMode} (${validAltCount} alternativas: ${allowedLetters.join(', ')})
QUANTIDADE DE QUESTÕES: ${parsedQCount === 'auto' ? '8 a 10 questões (ou todas se for prova pronta)' : parsedQCount}
${textBlocks.join('\n\n')}`;

    parts.push({ text: promptText });
    const contents = parts.length > 1 ? { parts } : promptText;

    try {
      const response = await generateWithFallback(ai, contents, {
        systemInstruction: 'Você é um examinador sênior. Retorne JSON válido conforme o schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            institution: { type: Type.STRING },
            year: { type: Type.INTEGER },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  contextText: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['multiple_choice', 'discursive'] },
                  options: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        text: { type: Type.STRING }
                      },
                      required: ['id', 'text']
                    }
                  },
                  correctAnswer: { type: Type.STRING },
                  expectedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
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
      });
      const parsed = safeParseModelJson(response.text || '{}');
      return res.status(200).json(normalizeExamPayload(parsed, 'Prova Personalizada', String(category)));
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ error: details.userMessage, retryable: details.retryable });
    }
  }

  if (resolvedAction === 'parse-exam') {
    const { text = '', fileName = 'prova.pdf', fileBase64, mimeType, categoryHint } = data;
    const hasBinary = Boolean(fileBase64 && mimeType);
    const promptText = `Converta o material (${fileName}) em um exame estruturado em JSON válido com enunciados limpos, alternativas A-E sem prefixos, gabarito oficial e justificativa.
${text ? `\nCONTEÚDO:\n"""\n${String(text).slice(0, 45000)}\n"""` : ''}`;
    const contents = hasBinary
      ? {
          parts: [
            { inlineData: { mimeType, data: String(fileBase64).includes(',') ? String(fileBase64).split(',')[1] : fileBase64 } },
            { text: promptText }
          ]
        }
      : promptText;

    try {
      const response = await generateWithFallback(ai, contents, {
        systemInstruction: 'Você é um examinador pedagógico sênior. Retorne JSON válido.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            institution: { type: Type.STRING },
            year: { type: Type.INTEGER },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  number: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  contextText: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['multiple_choice', 'discursive'] },
                  options: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: { id: { type: Type.STRING }, text: { type: Type.STRING } },
                      required: ['id', 'text']
                    }
                  },
                  correctAnswer: { type: Type.STRING },
                  expectedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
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
      });
      const parsed = safeParseModelJson(response.text || '{}');
      return res.status(200).json(normalizeExamPayload(parsed, fileName, categoryHint || 'ENEM'));
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ error: details.userMessage, retryable: details.retryable });
    }
  }

  if (resolvedAction === 'grade-exam') {
    const { examTitle, category, questions = [], answers = {}, timeSpentSeconds = 0 } = data;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Lista de questões não fornecida.' });
    }
    const summary = questions
      .map((q: any) => {
        const a = answers?.[q.id] || {};
        return q.type === 'discursive'
          ? `[DISCURSIVA #${q.number}] ID=${q.id} | Enunciado: ${q.text} | Gabarito: ${q.correctAnswer} | Aluno: ${a.discursiveText || '(Em branco)'}`
          : `[OBJETIVA #${q.number}] ID=${q.id} | Enunciado: ${q.text} | Gabarito: ${q.correctAnswer} | Aluno: ${a.selectedOption || '(Em branco)'}`;
      })
      .join('\n');

    try {
      const response = await generateWithFallback(
        ai,
        `Corrija o simulado "${examTitle || 'Simulado'}" (${category || 'ENEM'}, ${Math.round(timeSpentSeconds / 60)} min):\n${summary}`,
        {
          systemInstruction: 'Você é um corretor oficial de exames. Retorne JSON válido.',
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
        }
      );
      return res.status(200).json(safeParseModelJson(response.text || '{}'));
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ error: details.userMessage });
    }
  }

  // =========================================================================
  // 8. PHOTO CORRECTION (Módulo 5 - Correção Orientada por Foto)
  // =========================================================================
  if (resolvedAction === 'photo-correction') {
    const { imageBase64, mimeType, subjectHint, noteHint } = data;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ ok: false, error: 'Envie ou capture uma imagem legível da atividade escolar.' });
    }

    let cleanBase64 = imageBase64.trim();
    let resolvedMime = typeof mimeType === 'string' && mimeType.trim() ? mimeType.trim() : 'image/jpeg';
    const match = cleanBase64.match(/^data:([^;]+);base64,(.+)$/i);
    if (match) {
      resolvedMime = match[1] || resolvedMime;
      cleanBase64 = match[2];
    }
    resolvedMime = normalizeInlineImageMime(resolvedMime);

    const prompt = `Você é um professor tutor especialista do EducaTron (Módulo 5 — Correção Orientada por Foto).
Analise a foto da atividade escolar (caderno, livro ou apostila).
${subjectHint ? `Dica de disciplina: "${subjectHint}".` : ''}
${noteHint ? `Observação do aluno: "${noteHint}".` : ''}
Identifique TODAS as questões visíveis, transcreva o enunciado e a resposta do aluno, classifique como "Correta", "Parcial" ou "Incorreta" e explique passo a passo como resolver.`;

    try {
      const response = await generateWithFallback(
        ai,
        {
          parts: [
            { inlineData: { mimeType: resolvedMime, data: cleanBase64 } },
            { text: prompt }
          ]
        },
        {
          responseMimeType: 'application/json',
          responseSchema: {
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
                  required: ['questionNumber', 'identifiedQuestion', 'studentAnswer', 'status', 'stepByStepExplanation']
                }
              }
            },
            required: ['activityTitle', 'subject', 'overallFeedback', 'questions']
          }
        }
      );
      const parsed = safeParseModelJson(response.text || '{}');
      const normalizedQuestions = (Array.isArray(parsed?.questions) ? parsed.questions : [])
        .filter((q: any) => q && (q.identifiedQuestion || q.stepByStepExplanation))
        .map((q: any, idx: number) => ({
          questionNumber: String(q.questionNumber || idx + 1).trim(),
          identifiedQuestion: String(q.identifiedQuestion || `Questão ${idx + 1}`).trim(),
          studentAnswer: String(q.studentAnswer || '(Não identificado ou em branco)').trim(),
          status:
            q.status === 'Correta' || q.status === 'Parcial' || q.status === 'Incorreta'
              ? q.status
              : 'Incorreta',
          stepByStepExplanation: String(q.stepByStepExplanation || '').trim(),
          keyConcept: q.keyConcept ? String(q.keyConcept).trim() : undefined
        }));

      if (normalizedQuestions.length === 0) {
        return res.status(422).json({
          ok: false,
          error:
            String(parsed?.overallFeedback || '').trim() ||
            'Não foi possível identificar questões legíveis na foto.'
        });
      }

      const totalQuestions = normalizedQuestions.length;
      const correctCount = normalizedQuestions.filter((q: any) => q.status === 'Correta').length;
      const partialCount = normalizedQuestions.filter((q: any) => q.status === 'Parcial').length;
      const incorrectCount = normalizedQuestions.filter((q: any) => q.status === 'Incorreta').length;
      const accuracyPct = Math.round(((correctCount + partialCount * 0.5) / totalQuestions) * 100);

      return res.status(200).json({
        ok: true,
        activityTitle: String(parsed?.activityTitle || 'Atividade Escolar Corrigida').trim(),
        subject: String(parsed?.subject || subjectHint || 'Atividade Escolar').trim(),
        overallFeedback: String(parsed?.overallFeedback || 'Correção orientada concluída!').trim(),
        questions: normalizedQuestions,
        totalQuestions,
        correctCount,
        partialCount,
        incorrectCount,
        accuracyPct
      });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ ok: false, error: details.userMessage });
    }
  }

  // =========================================================================
  // 9. ESSAY CORRECTION (Módulo 6 - Redação Betron / ENEM)
  // =========================================================================
  if (resolvedAction === 'essay-correction') {
    const { theme = 'Tema Livre', essayText = '', examModel = 'ENEM' } = data;
    if (!essayText || typeof essayText !== 'string' || essayText.trim().length < 50) {
      return res.status(400).json({
        error: 'Texto da redação não fornecido ou muito curto (mínimo de 50 caracteres).'
      });
    }

    const prompt = `Avalie rigorosamente esta redação no modelo ${examModel}.
Tema: "${theme}"
Redação:
"""
${essayText.slice(0, 25000)}
"""
Atribua notas oficiais nas 5 competências (0, 40, 80, 120, 160 ou 200), analise parágrafo a parágrafo, desvios gramaticais e os 5 elementos da proposta de intervenção.`;

    try {
      const response = await generateWithFallback(ai, prompt, {
        systemInstruction: 'Você é um corretor oficial de redações do ENEM e vestibulares. Retorne JSON válido.',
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
                  category: { type: Type.STRING }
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
              required: [
                'hasAgent', 'agentDetail', 'hasAction', 'actionDetail',
                'hasMeans', 'meansDetail', 'hasDetailing', 'detailingDetail',
                'hasEffect', 'effectDetail', 'respectsHumanRights'
              ]
            },
            nextStepTips: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['totalScore', 'maxTotalScore', 'gradeTier', 'generalComment', 'competencies', 'paragraphAnalysis', 'grammarIssues', 'nextStepTips']
        }
      });
      const parsed = safeParseModelJson(response.text || '{}');
      return res.status(200).json({
        id: `essay_ai_${Date.now()}`,
        theme,
        examModel,
        essayText,
        ...parsed,
        correctedAt: new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
        correctedAtIso: new Date().toISOString(),
        generatedWithAi: true
      });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ error: details.userMessage });
    }
  }

  // =========================================================================
  // 10. CHAT (Assistente Betron)
  // =========================================================================
  if (resolvedAction === 'chat') {
    const { message = '', mode = 'chat', content = '', history = [] } = data;
    if (!message && !content) {
      return res.status(400).json({ error: 'Nenhuma mensagem fornecida para o Betron.' });
    }

    const conversationHistory = Array.isArray(history)
      ? history.slice(-6).map((h: any) => `${h.sender === 'user' ? 'Aluno' : 'Betron'}: ${h.text}`).join('\n')
      : '';

    const prompt = `Você é o BETROM (Betron), assistente de estudos no EducaTron (7 módulos: 1 Resumos, 2 Videoaula+Leitura, 3 Atividades, 4 Provas/Simulados, 5 Correção por Foto, 6 Redação, 7 Diagnóstico).
Responda em português com clareza e objetividade.
Modo: ${mode === 'study_tip' ? 'study_tip' : 'chat'}
Histórico:
${conversationHistory || '(Início do diálogo)'}
Mensagem do Aluno: """${message}"""
${content ? `Conteúdo adicional: """${String(content).slice(0, 15000)}"""` : ''}`;

    try {
      const response = await generateWithFallback(ai, prompt, {
        systemInstruction: 'Você é o assistente educacional Betron do EducaTron. Retorne JSON válido.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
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
      });
      const parsed = safeParseModelJson(response.text || '{}');
      return res.status(200).json({ ...parsed, mode });
    } catch (err: any) {
      const details = extractGeminiErrorDetails(err);
      return res.status(details.httpStatus).json({ error: details.userMessage });
    }
  }

  return res.status(400).json({
    ok: false,
    error: `Ação desconhecida em /api/betron: "${resolvedAction}"`
  });
}
