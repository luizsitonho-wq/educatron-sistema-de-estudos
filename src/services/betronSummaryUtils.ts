import {
  ActivityLesson,
  ActivityTrail,
  BetronSummaryPoint,
  BetronSummaryTransfer,
  TrailActivitySourceItem
} from '../types';
import {
  cleanSentenceBoundary,
  detectTopicAndSubject,
  extractCleanMaterialPropositions,
  normalizeLookupText,
  sanitizeEducationalMaterial
} from './topicSubjectDetector';
import { findBestCurriculumModule } from '../data/curriculumActivityBank';

export interface BetronStructuredSummary {
  summaryTitle: string;
  subject: string;
  topic: string;
  overview: string;
  keyTopics: string[];
  keyPoints: BetronSummaryPoint[];
  examTip: string;
  fullSummaryText: string;
  // Campos compatíveis para fluxo e cards existentes
  materialSummary: string;
  detectedTopics: string[];
  notesCleanText: string;
}

const STOP_WORDS = new Set([
  'sobre', 'resumo', 'resuma', 'resumir', 'anotacoes', 'anotacao', 'flashcard', 'flashcards',
  'betron', 'betrom', 'estudo', 'estudos', 'conteudo', 'material', 'tema', 'texto',
  'para', 'fazer', 'faca', 'crie', 'criar', 'gere', 'gerar', 'quero', 'organizar',
  'organize', 'sintese', 'sintetize', 'sintetizar', 'atividade', 'atividades', 'prova',
  'provas', 'simulado', 'simulados', 'modulo', 'modulos', 'partir', 'digitado', 'minhas',
  'meus', 'esse', 'essa', 'este', 'esta', 'esses', 'essas'
]);

export function cleanSummaryPromptTopic(rawPrompt: string): string {
  return String(rawPrompt || '')
    .replace(/^(?:betro[nm]\s*,?\s*)?(?:por favor\s*,?\s*)?(?:gere|gera|gerar|crie|cria|criar|faca|faz|faça|elabore|produza|monte|escreva|organize|resuma|resumir|sintetize|sintetizar)\s+(?:um\s+|uma\s+)?(?:resumo|s[ií]ntese|fichamento|anota[çc][õo]es)?\s*(?:sobre|de|da|do|dos|das|para|com\s+base\s+em|a\s+partir\s+de)?\s*/i, '')
    .replace(/^[:\-–\s]+|[:\-–\s.?!]+$/g, '')
    .trim();
}

export function formatSummaryAsCanonicalText(data: {
  summaryTitle: string;
  subject: string;
  topic: string;
  overview: string;
  keyTopics: string[];
  keyPoints: BetronSummaryPoint[];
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

export function normalizeSummaryPayload(
  raw: any,
  fallbackMeta: { prompt?: string; content?: string; subject?: string; topic?: string } = {}
): BetronStructuredSummary | null {
  if (!raw || typeof raw !== 'object') return null;

  const cleanTailEllipsis = (txt: string) =>
    String(txt || '').trim().replace(/(?:\.\.\.|…)+$/g, '').trim();
  const isMetaHeading = (txt: string) =>
    /^(?:vis[ãa]o\s+geral|dica\s+de\s+prova|t[ií]tulo|disciplina|tema|resumo)\b/i.test(txt.trim());

  const overview = cleanTailEllipsis(String(raw.overview || raw.materialSummary || '').trim());
  const rawPoints = Array.isArray(raw.keyPoints) ? raw.keyPoints : [];
  const seenHeadings = new Set<string>();
  const keyPoints: BetronSummaryPoint[] = [];

  for (const pt of rawPoints) {
    if (!pt || typeof pt !== 'object') continue;
    const heading = cleanTailEllipsis(
      String(pt.heading || pt.title || pt.term || '')
        .replace(/^[\d]+[\.\)]\s*/, '')
        .replace(/[:\-–\s]+$/g, '')
        .trim()
    );
    const rawDetail = String(pt.detail || pt.explanation || pt.definition || pt.description || '').trim();
    const detail = cleanTailEllipsis(rawDetail);
    const norm = normalizeLookupText(heading);
    if (
      !heading ||
      heading.length < 2 ||
      isMetaHeading(heading) ||
      !detail ||
      detail.length < 10 ||
      seenHeadings.has(norm)
    ) {
      continue;
    }
    seenHeadings.add(norm);
    keyPoints.push({
      heading: cleanSentenceBoundary(heading, 160),
      detail: cleanSentenceBoundary(detail, 1200)
    });
  }

  if (overview.length < 12 || keyPoints.length < 2) {
    return null;
  }

  const subject = String(raw.subject || fallbackMeta.subject || 'Conhecimentos Gerais ENEM').trim();
  const topic = String(raw.topic || fallbackMeta.topic || subject).trim();
  const summaryTitle = String(raw.summaryTitle || `Resumo de ${subject}: ${topic}`).trim();
  const rawTopics = Array.isArray(raw.keyTopics) ? raw.keyTopics : [];
  const keyTopics = Array.from(
    new Set(
      [
        ...rawTopics.map((t: any) => cleanTailEllipsis(String(t || '').trim())),
        ...keyPoints.slice(0, 4).map((p) => p.heading)
      ].filter((t) => t.length >= 2 && !isMetaHeading(t))
    )
  ).slice(0, 8);

  const examTip = cleanTailEllipsis(
    String(
      raw.examTip ||
        `Revise os ${keyPoints.length} conceitos centrais de ${topic} relacionando causa, consequência e aplicação em questões de ${subject}.`
    ).trim()
  );

  const fullSummaryText = formatSummaryAsCanonicalText({
    summaryTitle,
    subject,
    topic,
    overview,
    keyTopics,
    keyPoints,
    examTip
  });

  return {
    summaryTitle,
    subject,
    topic,
    overview,
    keyTopics,
    keyPoints,
    examTip,
    fullSummaryText,
    materialSummary: overview,
    detectedTopics: keyTopics,
    notesCleanText: fullSummaryText
  };
}

function buildHeadingFromSentence(sentence: string, fallbackIndex: number, fallbackSubject: string): string {
  const words = sentence
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(normalizeLookupText(w)));

  if (words.length >= 2) {
    const picked = words.slice(0, 3).map((w) => w.charAt(0).toUpperCase() + w.slice(1));
    return picked.join(' ');
  }
  return `Ponto-Chave ${fallbackIndex} (${fallbackSubject})`;
}

/**
 * Constrói um resumo estruturado pedagógico no modo local/offline a partir do conteúdo digitado,
 * anotações coladas ou tema curricular solicitado.
 */
export function buildFallbackBetronSummary(params: {
  userPrompt?: string;
  content?: string;
  subject?: string;
  title?: string;
}): BetronStructuredSummary | null {
  const rawPrompt = String(params.userPrompt || '').trim();
  const explicitTitle = String(params.title || '').trim();
  const explicitSubject =
    params.subject && params.subject !== 'AUTO' ? String(params.subject).trim() : '';
  const cleanedPromptTopic = cleanSummaryPromptTopic(explicitTitle || rawPrompt);
  const rawContent = String(params.content || '').trim();
  const effectiveNotes = sanitizeEducationalMaterial(rawContent || cleanedPromptTopic || rawPrompt);

  if (!effectiveNotes && !cleanedPromptTopic) {
    return null;
  }

  const detection = detectTopicAndSubject({
    topic: cleanedPromptTopic,
    manualSubject: explicitSubject || 'AUTO',
    materialText: effectiveNotes
  });

  const matchedModule =
    findBestCurriculumModule({
      topic: cleanedPromptTopic || effectiveNotes,
      subject: explicitSubject || detection.resolvedSubject,
      materialText: effectiveNotes
    })?.module || null;

  const subject = explicitSubject || matchedModule?.subject || detection.resolvedSubject;
  const meaningfulWords = (cleanedPromptTopic || effectiveNotes)
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(normalizeLookupText(w)));

  const topic =
    explicitTitle ||
    (matchedModule && (cleanedPromptTopic.length < 40 || !rawContent)
      ? matchedModule.topicTitle
      : cleanedPromptTopic && cleanedPromptTopic.length <= 72 && rawContent
      ? cleanedPromptTopic
      : meaningfulWords.length > 0
      ? meaningfulWords.slice(0, 4).join(' ')
      : subject);

  const keyPoints: BetronSummaryPoint[] = [];
  const seenHeadings = new Set<string>();

  const pushPoint = (heading: string, detail: string) => {
    const cleanHeading = heading
      .replace(/^[\d]+[\.\)]\s*/, '')
      .replace(/[:\-–\s]+$/g, '')
      .trim();
    const cleanDetail = cleanSentenceBoundary(detail, 850);
    const norm = normalizeLookupText(cleanHeading);
    if (
      cleanHeading.length < 3 ||
      cleanDetail.length < 18 ||
      seenHeadings.has(norm)
    ) {
      return;
    }
    seenHeadings.add(norm);
    keyPoints.push({
      heading: cleanSentenceBoundary(cleanHeading, 120),
      detail: cleanDetail
    });
  };

  // 1. Prioriza conceitos extraídos diretamente do conteúdo dos arquivos anexados
  if (effectiveNotes.length >= 40) {
    const extractedProps = extractCleanMaterialPropositions(effectiveNotes, subject);
    for (const prop of extractedProps) {
      pushPoint(prop.term, prop.definition);
      if (keyPoints.length >= 14) break;
    }

    // Se o texto extraído for em prosa sem formato "Termo: definição", extrai sentenças completas
    if (keyPoints.length < 10) {
      const sentences = effectiveNotes
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.replace(/^[\-•\*\d\.\)]+\s*/, '').trim())
        .filter((s) => s.length >= 32);

      sentences.forEach((sentence, idx) => {
        if (keyPoints.length >= 14) return;
        const colonSplit = sentence.match(/^([^:]{3,65}):\s+(.+)$/);
        if (colonSplit) {
          pushPoint(colonSplit[1], colonSplit[2]);
        } else {
          const heading = buildHeadingFromSentence(sentence, idx + 1, subject);
          pushPoint(heading, sentence);
        }
      });
    }
  }

  // 2. Complementa com pontos estruturados do módulo curricular quando o conteúdo extraído for curto
  if (matchedModule && (keyPoints.length < 6 || !rawContent)) {
    for (const ls of matchedModule.lessons) {
      if (keyPoints.length >= 12) break;
      pushPoint(ls.flashcard.topic, ls.flashcard.answer);
      for (const pair of ls.match.pairs) {
        if (keyPoints.length >= 12) break;
        pushPoint(pair.left, pair.right);
      }
    }
  }

  if (keyPoints.length < 2) {
    return null;
  }

  const overview =
    effectiveNotes.length >= 80 && keyPoints.length >= 3 && rawContent
      ? `Resumo estruturado de ${subject} (${topic}) sintetizando ${keyPoints.length} conceitos essenciais diretamente a partir dos arquivos enviados, organizado para estudo com videoaula no Módulo 2, prática interativa no Módulo 3 e geração de questões no Módulo 4.`
      : matchedModule
      ? `${matchedModule.description} Abaixo estão reunidos os ${keyPoints.length} pilares essenciais de ${subject} para fixação rápida e resolução de questões.`
      : `Síntese objetiva dos principais conceitos de ${topic} em ${subject}, estruturada em ${keyPoints.length} tópicos-chave para revisão ativa e simulados.`;

  const keyTopics = Array.from(
    new Set([
      topic,
      subject,
      ...keyPoints.slice(0, 5).map((p) => p.heading)
    ].filter(Boolean))
  ).slice(0, 8);

  const examTip =
    matchedModule?.lessons?.[0]?.flashcard?.explanation ||
    `Ao revisar ${topic} (${subject}), conecte cada definição à sua aplicação prática para reconhecer distratores em provas objetivas e usar o vocabulário correto em questões discursivas.`;

  const summaryTitle = explicitTitle
    ? explicitTitle
    : `Resumo de ${subject}: ${cleanSentenceBoundary(topic, 70)}`;

  const fullSummaryText = formatSummaryAsCanonicalText({
    summaryTitle,
    subject,
    topic,
    overview,
    keyTopics,
    keyPoints,
    examTip
  });

  return {
    summaryTitle,
    subject,
    topic,
    overview,
    keyTopics,
    keyPoints,
    examTip,
    fullSummaryText,
    materialSummary: overview,
    detectedTopics: keyTopics,
    notesCleanText: fullSummaryText
  };
}

/**
 * Converte uma trilha de atividades concluída (ou uma lição recém-finalizada)
 * em um pacote estruturado completo com todas as questões, alternativas, pares e respostas
 * para gerar um simulado de 10 questões (múltipla escolha e discursivas) no Módulo 3.
 */
export function buildSummaryTransferFromTrail(
  trail: ActivityTrail,
  focusLesson?: ActivityLesson
): BetronSummaryTransfer {
  const orderedLessons = focusLesson
    ? [focusLesson, ...trail.lessons.filter((l) => l.id !== focusLesson.id)]
    : trail.lessons;

  const keyPoints: BetronSummaryPoint[] = [];
  const seenHeadings = new Set<string>();
  const keyTopicsSet = new Set<string>([trail.topic, trail.subject]);
  const trailActivityItems: TrailActivitySourceItem[] = [];
  let firstExplanation = '';

  const pushPoint = (heading: string, detail: string) => {
    const cleanHeading = String(heading || '')
      .replace(/^[\d]+[\.\)]\s*/, '')
      .replace(/[:\-–\s]+$/g, '')
      .trim();
    const cleanDetail = cleanSentenceBoundary(String(detail || '').trim(), 240);
    const norm = normalizeLookupText(cleanHeading);
    if (cleanHeading.length < 2 || cleanDetail.length < 15 || seenHeadings.has(norm)) {
      return;
    }
    seenHeadings.add(norm);
    keyPoints.push({
      heading: cleanSentenceBoundary(cleanHeading, 60),
      detail: cleanDetail
    });
  };

  for (const ls of orderedLessons) {
    const isFocusLesson = Boolean(focusLesson && ls.id === focusLesson.id);
    for (const ex of ls.exercises) {
      if (ex.topic) keyTopicsSet.add(ex.topic);

      if (ex.type === 'flashcard') {
        if (!firstExplanation && ex.explanation) firstExplanation = ex.explanation;
        trailActivityItems.push({
          lessonTitle: ls.title,
          isFocusLesson,
          exerciseType: 'flashcard',
          subject: ex.subject || trail.subject,
          topic: ex.topic || trail.topic,
          prompt: ex.question,
          answer: ex.answer,
          explanation: ex.explanation || ex.keyTakeaway || ex.answer
        });
        if (keyPoints.length < 14) {
          pushPoint(ex.topic || trail.topic, ex.answer);
        }
      } else if (ex.type === 'match') {
        if (!firstExplanation && ex.explanation) firstExplanation = ex.explanation;
        trailActivityItems.push({
          lessonTitle: ls.title,
          isFocusLesson,
          exerciseType: 'match',
          subject: ex.subject || trail.subject,
          topic: ex.topic || trail.topic,
          prompt: ex.instruction,
          answer: ex.pairs.map((p) => `${p.left}: ${p.right}`).join(' | '),
          explanation: ex.explanation,
          pairs: ex.pairs.map((p) => ({ left: p.left, right: p.right }))
        });
        for (const pair of ex.pairs) {
          if (keyPoints.length >= 14) break;
          pushPoint(pair.left, pair.right);
        }
      } else if (ex.type === 'discursive') {
        if (!firstExplanation && ex.explanation) firstExplanation = ex.explanation;
        trailActivityItems.push({
          lessonTitle: ls.title,
          isFocusLesson,
          exerciseType: 'discursive',
          subject: ex.subject || trail.subject,
          topic: ex.topic || trail.topic,
          prompt: ex.question,
          answer: ex.referenceAnswer,
          expectedKeywords: ex.expectedKeywords || [],
          explanation: ex.explanation
        });
        if (keyPoints.length < 14) {
          pushPoint(ex.topic || `${trail.topic} (Aplicação)`, ex.referenceAnswer);
        }
      } else if (ex.type === 'multiple_choice') {
        if (!firstExplanation && ex.explanation) firstExplanation = ex.explanation;
        const correctOpt = ex.options[ex.correctIndex] || ex.options[0] || '';
        trailActivityItems.push({
          lessonTitle: ls.title,
          isFocusLesson,
          exerciseType: 'multiple_choice',
          subject: ex.subject || trail.subject,
          topic: ex.topic || trail.topic,
          prompt: ex.question,
          answer: correctOpt,
          options: [...ex.options],
          correctOptionIndex: ex.correctIndex,
          explanation: ex.explanation
        });
        if (correctOpt && keyPoints.length < 14) {
          pushPoint(ex.topic || trail.topic, `${correctOpt}. ${ex.explanation || ''}`.trim());
        }
      }
    }
  }

  const title = focusLesson
    ? `Simulado pós-atividade: ${trail.topic} (${focusLesson.title})`
    : `Simulado da Trilha: ${trail.title}`;
  const overview =
    trail.description ||
    `Avaliação com 10 questões (9 de múltipla escolha e 1 discursiva) coerentes com as atividades praticadas em ${trail.topic} (${trail.subject}).`;
  const keyTopics = Array.from(keyTopicsSet).filter(Boolean).slice(0, 5);
  const examTip =
    firstExplanation ||
      `Aplique os conceitos e respostas praticados em ${trail.topic} para resolver as 9 questões objetivas e a questão discursiva. OBRIGATÓRIO: entre as 9 questões objetivas, inclua exatamente 1 questão real ou fielmente adaptada de banca oficial brasileira (ex.: ENEM, FUVEST, UNICAMP, UNESP, UERJ, UFPI, UESPI, Institutos Federais/IFs ou outras bancas universitárias do Brasil) sobre o tema, iniciando o enunciado com a identificação da banca entre parênteses, ex.: (ENEM), (UFPI), (FUVEST) ou (IFPI).`;

  const baseSummaryText = formatSummaryAsCanonicalText({
    summaryTitle: title,
    subject: trail.subject,
    topic: trail.topic,
    overview,
    keyTopics,
    keyPoints,
    examTip
  });

  const qaSectionLines = trailActivityItems.map((item, idx) => {
    const tag = item.isFocusLesson ? 'PRIORITÁRIA' : 'TRILHA';
    if (item.exerciseType === 'match' && item.pairs?.length) {
      return `[${idx + 1} · ${tag} · Associação · ${item.topic}] ${item.prompt}\nPares: ${item.pairs
        .map((p) => `${p.left} = ${p.right}`)
        .join(' ; ')}`;
    }
    if (item.exerciseType === 'multiple_choice' && item.options?.length) {
      return `[${idx + 1} · ${tag} · Múltipla Escolha · ${item.topic}] Pergunta: ${item.prompt}\nResposta Correta: ${item.answer}\nAlternativas da atividade: ${item.options.join(' | ')}${item.explanation ? `\nExplicação: ${item.explanation}` : ''}`;
    }
    return `[${idx + 1} · ${tag} · ${item.exerciseType === 'discursive' ? 'Discursiva' : 'Flashcard'} · ${item.topic}] Pergunta: ${item.prompt}\nResposta Esperada: ${item.answer}${item.explanation ? `\nExplicação: ${item.explanation}` : ''}`;
  });

  const fullSummaryText = [
    baseSummaryText,
    '',
    'QUESTÕES E RESPOSTAS PRATICADAS NA ATIVIDADE:',
    ...qaSectionLines
  ]
    .join('\n')
    .trim();

  return {
    transferId: Date.now(),
    title,
    subject: trail.subject,
    topic: trail.topic,
    overview,
    keyTopics,
    keyPoints,
    examTip,
    fullSummaryText,
    targetQuestionCount: 10,
    includeDiscursive: true,
    trailActivityItems
  };
}

/**
 * Formata um resumo do Módulo 1 em texto limpo focado em conceitos e aplicações reais
 * (sem cabeçalhos meta como "Visão Geral:" / "Dica de Prova:" virarem cards de perguntas).
 */
export function buildSummaryMaterialForTrail(summary: {
  summaryTitle?: string;
  subject?: string;
  topic?: string;
  overview?: string;
  keyPoints?: BetronSummaryPoint[];
  examTip?: string;
  fullSummaryText?: string;
}): string {
  const points = Array.isArray(summary.keyPoints)
    ? summary.keyPoints.filter((p) => p?.heading?.trim() && p?.detail?.trim())
    : [];

  if (points.length === 0) {
    return String(summary.fullSummaryText || '').trim();
  }

  const lines: string[] = [];
  if (summary.overview?.trim()) {
    lines.push(summary.overview.trim());
    lines.push('');
  }
  points.forEach((pt, idx) => {
    const heading = pt.heading.replace(/[:\-–\s]+$/g, '').trim();
    const detail = pt.detail.trim();
    lines.push(`${idx + 1}. ${heading}: ${detail}`);
  });
  if (summary.examTip?.trim()) {
    lines.push('');
    lines.push(`Aplicação e pontos de atenção em provas: ${summary.examTip.trim()}`);
  }
  return lines.join('\n').trim();
}
