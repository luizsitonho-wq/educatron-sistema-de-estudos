import {
  cleanSentenceBoundary,
  detectTopicAndSubject,
  extractCleanMaterialPropositions,
  sanitizeEducationalMaterial
} from './topicSubjectDetector';
import {
  FULL_CURRICULUM_TOPIC_BANK,
  findBestCurriculumModule
} from '../data/curriculumActivityBank';
import { CurriculumTopicModule } from '../data/curriculumBankExactSciences';

import {
  ExamCategory,
  Module1AlternativesCount,
  Module1QuestionTypeMode,
  TrailActivitySourceItem
} from '../types';

export interface BetronQuestao {
  tipo?: 'multiple_choice' | 'discursive';
  enunciado: string;
  alternativas?: string[];
  correta?: number;
  espelhoResposta?: string;
  palavrasChave?: string[];
  topico?: string;
  disciplina?: string;
  explicacao: string;
}

export interface BetronExamPayload {
  titulo?: string;
  disciplina?: string;
  questoes: BetronQuestao[];
}

export type BetronMode =
  | 'chat'
  | 'generate_exam'
  | 'convert_exam'
  | 'organize_notes'
  | 'generate_summary'
  | 'study_tip';

function normalizeIntentText(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Separa explicitamente Modo Chat (tira-dúvidas), Modo Prova (simulados) e Modo Resumo (síntese de conteúdo/anotações).
 * Qualquer pedido de geração de prova aciona 'generate_exam'; pedidos de resumo/síntese acionam 'generate_summary'.
 */
export function detectBetronMode(
  message: string,
  explicitMode: BetronMode = 'chat',
  extraContent = ''
): 'generate_exam' | 'generate_summary' | 'study_tip' | 'chat' {
  if (explicitMode === 'generate_exam' || explicitMode === 'convert_exam') {
    return 'generate_exam';
  }
  if (explicitMode === 'generate_summary' || explicitMode === 'organize_notes') {
    return 'generate_summary';
  }
  if (explicitMode === 'study_tip') {
    return 'study_tip';
  }

  const normalized = normalizeIntentText(message);
  if (!normalized) {
    return extraContent.trim().length > 0 ? 'generate_summary' : 'chat';
  }

  // Perguntas sobre o funcionamento da plataforma continuam no Modo Chat
  const isPlatformQuestion =
    /^(?:como\s+(?:funciona|usar|fazer|enviar|gerar\s+o\s+relatorio|e\s+feita|tirar)|o\s+que\s+e|para\s+que\s+serve|onde\s+fica)/.test(
      normalized
    ) &&
    !/\b(?:gere|gera|gerar|crie|cria|criar|monte|monta|montar|elabore|elaborar|faca)\s+(?:uma?\s+|um\s+|\d+\s+)?(?:prova|simulado|quest|exerci|avalia|teste|resumo|sintese)/.test(
      normalized
    );

  if (isPlatformQuestion) {
    return 'chat';
  }

  // Verbos de comando + substantivo de prova/simulado/questões
  const hasExamCreationCommand =
    /\b(?:gerar|gere|gera|criar|crie|cria|fazer|faca|montar|monte|monta|elaborar|elabore|elabora|produzir|produza|preparar|prepare|quero|manda|mande|envie|me\s+de|me\s+da|converta|converter|formate|formatar|organize|organizar|cria\s+pra\s+mim|faz\s+um)\b[\s\S]{0,40}\b(?:prova|provas|simulado|simulados|questao|questoes|exercicio|exercicios|avaliacao|avaliacoes|teste|testes|perguntas|itens)\b/.test(
      normalized
    );

  // Pedidos diretos curtos como "simulado de História", "prova de biologia", "5 questões de física"
  const hasDirectExamPhrase =
    /^(?:prova|simulado|avaliacao|lista\s+de\s+exercicios|exercicios|\d+\s*quest(?:ao|oes)|quest(?:ao|oes))\s+(?:de|da|do|sobre|estilo|padrao)\b/.test(
      normalized
    );

  if (hasExamCreationCommand || hasDirectExamPhrase) {
    return 'generate_exam';
  }

  // Pedidos de resumo / síntese de conteúdo digitado ou anotações
  const hasSummaryCommand =
    /\b(?:gerar|gere|gera|criar|crie|cria|fazer|faca|montar|monte|elaborar|elabore|produzir|produza|escreva|escrever|quero|manda|organize|organizar|resuma|resumir|sintetize|sintetizar)\b[\s\S]{0,45}\b(?:resumo|resumos|sintese|sinteses|anotacao|anotacoes|fichamento|topicos|conteudo)\b/.test(
      normalized
    ) ||
    /^(?:resumo|sintese|fichamento)\s+(?:de|da|do|sobre|para)\b/.test(normalized) ||
    /^(?:resuma|resumir|sintetize|sintetizar)\b/.test(normalized);

  if (hasSummaryCommand) {
    return 'generate_summary';
  }

  return 'chat';
}

export function extractRequestedQuestionCount(message: string, fallbackCount = 5): number {
  const match = String(message || '').match(/\b(\d{1,2})\s*(?:quest(?:[õo]es|[ãa]o)|perguntas?|itens?|exerc[íi]cios?)\b/i);
  if (!match) return fallbackCount;
  const parsed = parseInt(match[1], 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallbackCount;
  return Math.min(Math.max(parsed, 1), 15);
}

export function stripAlternativePrefix(rawText: string): string {
  return String(rawText || '')
    .replace(/^(?:[([]\s*[xX*]?\s*[)\]]\s*)?(?:[([]\s*[A-Ea-e]\s*[)\]]|[A-Ea-e]\s*[)\].:-])\s+/u, '')
    .trim();
}

export interface QuestoesValidationOptions {
  allowDiscursive?: boolean;
  allowFourOptions?: boolean;
  exactOptionsCount?: Module1AlternativesCount;
  minOptions?: number;
  questionTypeMode?: Module1QuestionTypeMode;
}

export interface QuestoesValidationResult {
  valid: boolean;
  questoes: BetronQuestao[];
  errors: string[];
}

function extractActivityKeywords(text: string, topic = ''): string[] {
  const stop = new Set([
    'para', 'como', 'sobre', 'entre', 'pelo', 'pela', 'pelos', 'pelas', 'com', 'sem',
    'uma', 'uns', 'umas', 'isso', 'isto', 'essa', 'esse', 'esta', 'este', 'quando',
    'onde', 'qual', 'quais', 'porque', 'pois', 'mais', 'menos', 'muito', 'pode',
    'forma', 'meio', 'atraves', 'partir', 'apos', 'antes', 'durante', 'sendo', 'cada'
  ]);
  const combined = `${topic} ${text}`
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !stop.has(normalizeIntentText(w)));

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const w of combined) {
    const key = normalizeIntentText(w);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(w);
      if (unique.length >= 5) break;
    }
  }
  return unique;
}

/**
 * Valida rigorosamente o payload estruturado retornado pelo Gemini ou pelo gerador local:
 * - `questoes` deve ser um array não vazio
 * - múltipla escolha: `enunciado`, 5 `alternativas` (ou 4–5 se allowFourOptions), `correta` válido e `explicacao`
 * - discursiva (quando allowDiscursive=true): `enunciado`, `espelhoResposta` e `explicacao`.
 */
export function validateBetronQuestoes(
  payload: unknown,
  options: QuestoesValidationOptions = {}
): QuestoesValidationResult {
  const errors: string[] = [];
  const allowDiscursive =
    options.questionTypeMode === 'discursive' ||
    options.questionTypeMode === 'mixed' ||
    Boolean(options.allowDiscursive);
  const minOptions = options.exactOptionsCount ?? options.minOptions ?? (options.allowFourOptions ? 4 : 5);
  const maxOptions = options.exactOptionsCount ?? 5;

  if (!payload || typeof payload !== 'object') {
    return { valid: false, questoes: [], errors: ['Resposta ausente ou formato JSON inválido.'] };
  }

  const rawQuestoes = (payload as { questoes?: unknown }).questoes;
  if (!Array.isArray(rawQuestoes) || rawQuestoes.length === 0) {
    return { valid: false, questoes: [], errors: ['Nenhuma questão foi gerada no array "questoes".'] };
  }

  const validated: BetronQuestao[] = [];

  rawQuestoes.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      errors.push(`Questão ${idx + 1}: objeto inválido.`);
      return;
    }

    const q = item as Record<string, unknown>;
    const enunciado = String(q.enunciado ?? '')
      .replace(/^(?:QUEST[ÃA]O|ITEM|\#)\s*\d{1,3}[\.\-\:\)]*\s*/i, '')
      .trim();

    if (enunciado.length < 10) {
      errors.push(`Questão ${idx + 1}: enunciado vazio ou incompleto.`);
      return;
    }

    const rawTipo = String(q.tipo ?? '').toLowerCase().trim();
    const isDiscursive =
      options.questionTypeMode === 'discursive' ||
      (allowDiscursive &&
        (rawTipo === 'discursive' ||
          rawTipo === 'discursiva' ||
          (!Array.isArray(q.alternativas) && Boolean(q.espelhoResposta))));

    const explicacao = String(q.explicacao ?? '').trim();
    const topico = String(q.topico ?? '').trim();
    const disciplina = String(q.disciplina ?? '').trim();

    if (isDiscursive) {
      const espelho = String(q.espelhoResposta ?? q.respostaEsperada ?? explicacao ?? '').trim();
      if (espelho.length < 10) {
        errors.push(`Questão ${idx + 1} (discursiva): espelho de resposta ausente.`);
        return;
      }
      const rawKeywords = Array.isArray(q.palavrasChave)
        ? q.palavrasChave.map((k) => String(k ?? '').trim()).filter((k) => k.length >= 2)
        : [];
      const palavrasChave =
        rawKeywords.length > 0 ? rawKeywords.slice(0, 6) : extractActivityKeywords(espelho, topico);

      validated.push({
        tipo: 'discursive',
        enunciado,
        espelhoResposta: espelho,
        palavrasChave,
        ...(topico ? { topico } : {}),
        ...(disciplina ? { disciplina } : {}),
        explicacao: explicacao.length >= 5 ? explicacao : espelho
      });
      return;
    }

    if (!Array.isArray(q.alternativas) || q.alternativas.length < minOptions || q.alternativas.length > maxOptions) {
      errors.push(
        `Questão ${idx + 1}: esperado ${
          minOptions === maxOptions ? `exatamente ${minOptions}` : `${minOptions} a ${maxOptions}`
        } alternativas, recebido ${Array.isArray(q.alternativas) ? q.alternativas.length : 0}.`
      );
      return;
    }

    const alternativasClean = q.alternativas.map((alt) => stripAlternativePrefix(String(alt ?? '')));
    if (alternativasClean.some((alt) => alt.length === 0)) {
      errors.push(`Questão ${idx + 1}: contém alternativa vazia.`);
      return;
    }

    const corretaNum = typeof q.correta === 'number' ? q.correta : Number(q.correta);
    if (!Number.isInteger(corretaNum) || corretaNum < 0 || corretaNum >= alternativasClean.length) {
      errors.push(
        `Questão ${idx + 1}: índice "correta" inválido (${String(q.correta)}). Deve ser de 0 a ${alternativasClean.length - 1}.`
      );
      return;
    }

    if (explicacao.length < 5) {
      errors.push(`Questão ${idx + 1}: explicação do gabarito ausente.`);
      return;
    }

    validated.push({
      tipo: 'multiple_choice',
      enunciado,
      alternativas: alternativasClean,
      correta: corretaNum,
      ...(topico ? { topico } : {}),
      ...(disciplina ? { disciplina } : {}),
      explicacao
    });
  });

  if (errors.length > 0 || validated.length === 0) {
    return { valid: false, questoes: [], errors };
  }

  return { valid: true, questoes: validated, errors: [] };
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export function mapQuestoesToStructuredExam(
  questoes: BetronQuestao[],
  meta: { titulo?: string; disciplina?: string; category?: ExamCategory; institution?: string } = {}
) {
  const disciplina = String(meta.disciplina || 'Conhecimentos Gerais').trim();
  const titulo = String(meta.titulo || `Simulado de ${disciplina}`).trim();
  const category: ExamCategory = meta.category || 'ENEM';
  const institution = String(meta.institution || 'EducaTron • Simulado Inteligente').trim();

  const questions = questoes.map((q, idx) => {
    const qSubject = String(q.disciplina || disciplina).trim();
    const qTopic = String(q.topico || `${qSubject} • Questão ${idx + 1}`).trim();

    if (q.tipo === 'discursive' || !Array.isArray(q.alternativas) || q.alternativas.length < 2) {
      const mirror = String(q.espelhoResposta || q.explicacao || '').trim();
      const keywords =
        Array.isArray(q.palavrasChave) && q.palavrasChave.length > 0
          ? q.palavrasChave
          : extractActivityKeywords(mirror, qTopic);
      return {
        number: idx + 1,
        text: q.enunciado,
        type: 'discursive' as const,
        correctAnswer: mirror,
        expectedKeywords: keywords,
        subject: qSubject,
        topic: qTopic,
        explanation: q.explicacao || mirror,
        difficulty: 'Médio' as const,
        answerVerified: true
      };
    }

    const safeCorreta =
      typeof q.correta === 'number' && q.correta >= 0 && q.correta < q.alternativas.length
        ? q.correta
        : 0;
    const letter = OPTION_LETTERS[safeCorreta] || 'A';
    return {
      number: idx + 1,
      text: q.enunciado,
      type: 'multiple_choice' as const,
      options: q.alternativas.slice(0, 5).map((alt, optIdx) => ({
        id: OPTION_LETTERS[optIdx],
        text: alt
      })),
      correctAnswer: letter,
      expectedKeywords: [] as string[],
      subject: qSubject,
      topic: qTopic,
      explanation: q.explicacao,
      difficulty: 'Médio' as const,
      answerVerified: true
    };
  });

  return {
    title: titulo,
    category,
    institution,
    year: new Date().getFullYear(),
    questions
  };
}

export function formatQuestoesAsCanonicalText(
  questoes: BetronQuestao[],
  titulo = 'Simulado Gerado pelo Betron'
): string {
  const blocks = questoes.map((q, idx) => {
    if (q.tipo === 'discursive' || !Array.isArray(q.alternativas) || q.alternativas.length < 2) {
      const mirror = q.espelhoResposta || q.explicacao;
      const kwLine =
        q.palavrasChave && q.palavrasChave.length > 0
          ? `Palavras-chave: ${q.palavrasChave.join(', ')}`
          : '';
      return [
        `Questão ${idx + 1}`,
        'Tipo: Discursiva',
        q.enunciado,
        `Espelho de Resposta: ${mirror}`,
        ...(kwLine ? [kwLine] : []),
        `Justificativa: ${q.explicacao}`
      ].join('\n');
    }

    const safeCorreta =
      typeof q.correta === 'number' && q.correta >= 0 && q.correta < q.alternativas.length
        ? q.correta
        : 0;
    const letter = OPTION_LETTERS[safeCorreta] || 'A';
    const altLines = q.alternativas.slice(0, 5).map((alt, i) => `${OPTION_LETTERS[i]}) ${alt}`);
    return [
      `Questão ${idx + 1}`,
      q.enunciado,
      ...altLines,
      `Gabarito: ${letter}`,
      `Justificativa: ${q.explicacao}`
    ].join('\n');
  });

  return `Título: ${titulo}\n\n${blocks.join('\n\n')}`;
}

interface RawCandidateQuestion {
  enunciado: string;
  corretaTexto: string;
  distratores: string[];
  explicacao: string;
}

function collectQuestionsFromModule(
  mod: CurriculumTopicModule,
  sameDisciplineMcPool: string[]
): RawCandidateQuestion[] {
  const out: RawCandidateQuestion[] = [];
  const modMatchRights = mod.lessons.flatMap((l) => l.match.pairs.map((p) => p.right));

  // 1. Questões objetivas nativas com fifthOption homogênea
  for (const ls of mod.lessons) {
    const correctMc = ls.multipleChoice.options[ls.multipleChoice.correctIndex] || ls.multipleChoice.options[0];
    const baseDistractors = ls.multipleChoice.options.filter((_, i) => i !== ls.multipleChoice.correctIndex);
    const fifthOpt = (ls.multipleChoice.fifthOption || '').trim();
    const distratores = fifthOpt
      ? [...baseDistractors, fifthOpt]
      : [...baseDistractors, ...sameDisciplineMcPool];

    out.push({
      enunciado: ls.multipleChoice.question,
      corretaTexto: correctMc,
      distratores,
      explicacao: ls.multipleChoice.explanation
    });
  }

  // 2. Questões objetivas homogêneas derivadas dos pares (Match) dentro do mesmo módulo
  for (let lsIdx = 0; lsIdx < mod.lessons.length; lsIdx++) {
    const ls = mod.lessons[lsIdx];
    const pairs = ls.match.pairs;
    if (pairs.length < 4) continue;

    // Gera até 2 questões objetivas diferentes a partir de pares distintos do mesmo match
    const selectedIndices = [0, 2].filter((idx) => idx < pairs.length);
    for (const pairIdx of selectedIndices) {
      const targetPair = pairs[pairIdx];
      const sameMatchOthers = pairs.filter((_, i) => i !== pairIdx).map((p) => p.right);
      const siblingRights = modMatchRights.filter(
        (r) => r !== targetPair.right && !sameMatchOthers.includes(r)
      );

      out.push({
        enunciado: `No estudo de ${ls.match.topic} (${mod.subject}), qual característica ou definição corresponde corretamente a "${targetPair.left}"?`,
        corretaTexto: targetPair.right,
        distratores: [...sameMatchOthers, ...siblingRights],
        explicacao: `${targetPair.left}: ${targetPair.right}. ${ls.match.explanation || ''}`.trim()
      });
    }
  }

  return out;
}

/**
 * Constrói um simulado estruturado de contingência (5 alternativas A–E homogêneas, gabarito 0–4 e explicação)
 * alinhado à disciplina/tema ou às anotações coladas pelo aluno, validado por validateBetronQuestoes.
 */
export function buildFallbackBetronExam(params: {
  userMessage?: string;
  content?: string;
  alternativesCount?: Module1AlternativesCount;
  questionTypeMode?: Module1QuestionTypeMode;
  targetCount?: number;
}) {
  const userMessage = String(params.userMessage || '').trim();
  const cleanContent = sanitizeEducationalMaterial(String(params.content || ''));
  const targetCount = params.targetCount
    ? Math.min(25, Math.max(1, params.targetCount))
    : extractRequestedQuestionCount(userMessage, 5);
  const altCount: Module1AlternativesCount = params.alternativesCount || 5;
  const questionTypeMode: Module1QuestionTypeMode = params.questionTypeMode || 'multiple_choice';

  const detection = detectTopicAndSubject({
    topic: userMessage,
    manualSubject: 'AUTO',
    materialText: cleanContent
  });

  const primaryMatch = findBestCurriculumModule({
    topic: userMessage || detection.cleanTopic,
    subject: detection.resolvedSubject,
    materialText: cleanContent
  });

  // Síntese direta a partir de anotações de estudo enviadas pelo aluno (>= 120 chars com proposições reais)
  const noteCandidates: RawCandidateQuestion[] = [];
  if (cleanContent.length >= 120) {
    const props = extractCleanMaterialPropositions(cleanContent, detection.resolvedSubject);
    if (props.length >= 2) {
      const termsPool = props.map((p) => p.term);
      const defsPool = props.map((p) => cleanSentenceBoundary(p.definition, 135));

      for (let i = 0; i < props.length; i++) {
        const item = props[i];
        const askTermMode = i % 2 === 1;
        if (askTermMode) {
          noteCandidates.push({
            enunciado: `Com base no material de ${detection.resolvedSubject}, qual termo ou conceito corresponde corretamente à descrição: "${cleanSentenceBoundary(item.definition, 150)}"?`,
            corretaTexto: item.term,
            distratores: termsPool.filter((t) => t !== item.term),
            explicacao: item.explanation
          });
        } else {
          noteCandidates.push({
            enunciado: `Considerando o conteúdo estudado sobre ${detection.resolvedSubject}, o que define ou caracteriza corretamente "${item.term}"?`,
            corretaTexto: cleanSentenceBoundary(item.definition, 135),
            distratores: defsPool.filter((d) => d !== cleanSentenceBoundary(item.definition, 135)),
            explicacao: item.explanation
          });
        }
      }
    }
  }

  // Recusa honesta quando o tema não pertence a nenhuma disciplina mapeada e não há anotações suficientes
  if (!primaryMatch && detection.resolvedSubject === 'Conhecimentos Gerais ENEM' && noteCandidates.length < 2) {
    return null;
  }

  const baseModule = primaryMatch?.module || null;
  const disciplina = baseModule?.subject || detection.resolvedSubject || 'Conhecimentos Gerais';

  const sameDisciplineModules = FULL_CURRICULUM_TOPIC_BANK.filter(
    (m) => m.subject === disciplina && m.id !== baseModule?.id
  );
  const orderedModules = baseModule
    ? [baseModule, ...sameDisciplineModules]
    : sameDisciplineModules;

  const sameDisciplineMcPool = orderedModules.flatMap((m) =>
    m.lessons.flatMap((ls) => [
      ...ls.multipleChoice.options,
      ...(ls.multipleChoice.fifthOption ? [ls.multipleChoice.fifthOption] : [])
    ])
  );

  const rawStatements: RawCandidateQuestion[] = [...noteCandidates];

  for (const mod of orderedModules) {
    rawStatements.push(...collectQuestionsFromModule(mod, sameDisciplineMcPool));
    if (rawStatements.length >= targetCount + 5) break;
  }

  const questoes: BetronQuestao[] = [];
  const usedQuestions = new Set<string>();
  const neededDistractors = Math.max(1, altCount - 1);

  for (let i = 0; i < rawStatements.length && questoes.length < targetCount; i++) {
    const item = rawStatements[i];
    const cleanStem = item.enunciado.trim();
    if (!cleanStem || cleanStem.length < 10 || usedQuestions.has(cleanStem)) continue;

    const cleanCorrect = stripAlternativePrefix(item.corretaTexto);
    if (!cleanCorrect) continue;

    const shouldMakeDiscursive =
      questionTypeMode === 'discursive' ||
      (questionTypeMode === 'mixed' && questoes.length % 3 === 2);

    if (shouldMakeDiscursive) {
      questoes.push({
        tipo: 'discursive',
        enunciado: `Explique fundamentadamente: ${cleanStem.replace(/\?$/, '')}.`,
        espelhoResposta: `${cleanCorrect}. ${item.explicacao}`.trim(),
        palavrasChave: extractActivityKeywords(`${cleanCorrect} ${item.explicacao}`, disciplina),
        disciplina,
        explicacao: item.explicacao.trim() || cleanCorrect
      });
      usedQuestions.add(cleanStem);
      continue;
    }

    const uniqueDistractors: string[] = [];
    const seen = new Set<string>([cleanCorrect.toLowerCase()]);

    for (const d of item.distratores) {
      const cleaned = stripAlternativePrefix(String(d || ''));
      if (cleaned && cleaned.length >= 2 && !seen.has(cleaned.toLowerCase())) {
        seen.add(cleaned.toLowerCase());
        uniqueDistractors.push(cleaned);
        if (uniqueDistractors.length === neededDistractors) break;
      }
    }

    if (uniqueDistractors.length < neededDistractors) continue;

    const targetCorrectIndex = questoes.length % altCount;
    const alts = [...uniqueDistractors];
    alts.splice(targetCorrectIndex, 0, cleanCorrect);

    questoes.push({
      tipo: 'multiple_choice',
      enunciado: cleanStem,
      alternativas: alts.slice(0, altCount),
      correta: targetCorrectIndex,
      disciplina,
      explicacao: item.explicacao.trim() || 'Alternativa fundamentada nos conceitos essenciais da disciplina.'
    });
    usedQuestions.add(cleanStem);
  }

  const validation = validateBetronQuestoes(
    { questoes },
    {
      exactOptionsCount: questionTypeMode === 'discursive' ? undefined : altCount,
      questionTypeMode
    }
  );
  if (!validation.valid || validation.questoes.length === 0) {
    return null;
  }

  const rawTopicSuffix = baseModule?.topicTitle
    ? baseModule.topicTitle
    : detection.cleanTopic && detection.cleanTopic !== disciplina
    ? detection.cleanTopic
    : '';
  const cleanTopicSuffix = rawTopicSuffix
    ? cleanSentenceBoundary(rawTopicSuffix, 85).replace(/\s+(?:e|de|da|do|dos|das|em|para|com|ou)$/i, '').trim()
    : '';
  const topicSuffix = cleanTopicSuffix ? `: ${cleanTopicSuffix}` : '';
  const titulo = `Simulado de ${disciplina}${topicSuffix}`;
  const structuredExam = mapQuestoesToStructuredExam(validation.questoes, { titulo, disciplina });
  const formattedExamText = formatQuestoesAsCanonicalText(validation.questoes, titulo);

  return {
    titulo,
    disciplina,
    questoes: validation.questoes,
    structuredExam,
    formattedExamText,
    usedFallback: true as const
  };
}

/**
 * Gera ou completa um simulado com exatamente `targetCount` questões (padrão 10),
 * combinando múltipla escolha e discursivas 100% coerentes com as perguntas e respostas da atividade.
 */
export function buildExamFromTrailActivityItems(params: {
  activityItems: TrailActivitySourceItem[];
  targetCount?: number;
  includeDiscursive?: boolean;
  subject?: string;
  topic?: string;
  title?: string;
  existingQuestoes?: BetronQuestao[];
}) {
  const targetCount = Math.min(15, Math.max(1, params.targetCount ?? 10));
  const includeDiscursive = params.includeDiscursive ?? true;
  const items = Array.isArray(params.activityItems) ? params.activityItems : [];
  if (items.length === 0 && (!params.existingQuestoes || params.existingQuestoes.length === 0)) {
    return null;
  }

  const orderedItems = [
    ...items.filter((i) => i.isFocusLesson),
    ...items.filter((i) => !i.isFocusLesson)
  ];

  const disciplina = String(params.subject || orderedItems[0]?.subject || 'Estudo Dirigido').trim();
  const mainTopic = String(params.topic || orderedItems[0]?.topic || disciplina).trim();
  const titulo = String(params.title || `Simulado de ${disciplina}: ${mainTopic}`).trim();

  const mcPool: BetronQuestao[] = [];
  const discPool: BetronQuestao[] = [];
  const seenMcStems = new Set<string>();
  const seenDiscStems = new Set<string>();

  const pushMc = (q: BetronQuestao) => {
    const key = normalizeIntentText(q.enunciado);
    if (!key || key.length < 10 || seenMcStems.has(key)) return;
    if (!Array.isArray(q.alternativas) || q.alternativas.length < 4) return;
    seenMcStems.add(key);
    mcPool.push(q);
  };

  const pushDisc = (q: BetronQuestao) => {
    const key = normalizeIntentText(q.enunciado);
    if (!key || key.length < 10 || seenDiscStems.has(key)) return;
    seenDiscStems.add(key);
    discPool.push(q);
  };

  // Pool global de pares da mesma trilha (para enriquecer ou garantir distratores homogêneos)
  const allMatchPairs = orderedItems.flatMap((it) =>
    (it.pairs || []).map((p) => ({
      left: p.left.trim(),
      right: p.right.trim(),
      topic: it.topic || mainTopic,
      subject: it.subject || disciplina,
      explanation: it.explanation || ''
    }))
  );

  // 1. Múltipla escolha nativas da atividade + discursivas nativas + flashcards
  for (const item of orderedItems) {
    const itemSubject = item.subject || disciplina;
    const itemTopic = item.topic || mainTopic;

    if (item.exerciseType === 'multiple_choice' && Array.isArray(item.options) && item.options.length >= 4) {
      const cleanOpts = item.options.slice(0, 5).map((o) => stripAlternativePrefix(String(o || '')));
      const safeIdx =
        typeof item.correctOptionIndex === 'number' &&
        item.correctOptionIndex >= 0 &&
        item.correctOptionIndex < cleanOpts.length
          ? item.correctOptionIndex
          : 0;
      const correctText = cleanOpts[safeIdx];
      if (correctText && cleanOpts.every((o) => o.length > 0)) {
        // Rotaciona posição da correta de forma determinística mantendo exatamente as opções da atividade
        const distractors = cleanOpts.filter((_, i) => i !== safeIdx);
        const newIdx = mcPool.length % cleanOpts.length;
        const rotated = [...distractors];
        rotated.splice(newIdx, 0, correctText);
        pushMc({
          tipo: 'multiple_choice',
          enunciado: item.prompt.trim(),
          alternativas: rotated,
          correta: newIdx,
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: (item.explanation || `Resposta correta: ${correctText}.`).trim()
        });
      }
    }

    if (item.exerciseType === 'discursive') {
      const refAns = String(item.answer || '').trim();
      if (refAns.length >= 10) {
        pushDisc({
          tipo: 'discursive',
          enunciado: item.prompt.trim(),
          espelhoResposta: refAns,
          palavrasChave:
            Array.isArray(item.expectedKeywords) && item.expectedKeywords.length > 0
              ? item.expectedKeywords.slice(0, 6)
              : extractActivityKeywords(refAns, itemTopic),
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: (item.explanation || refAns).trim()
        });
      }
    }

    if (item.exerciseType === 'flashcard') {
      const ans = String(item.answer || '').trim();
      if (ans.length >= 10) {
        pushDisc({
          tipo: 'discursive',
          enunciado: item.prompt.trim(),
          espelhoResposta: ans,
          palavrasChave: extractActivityKeywords(ans, itemTopic),
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: (item.explanation || ans).trim()
        });
      }
    }
  }

  // 2. Questões de múltipla escolha diretas dos pares de associação (Match) da atividade
  for (const item of orderedItems) {
    if (item.exerciseType !== 'match' || !Array.isArray(item.pairs) || item.pairs.length < 4) continue;
    const itemSubject = item.subject || disciplina;
    const itemTopic = item.topic || mainTopic;
    const pairs = item.pairs;

    pairs.forEach((pair, pIdx) => {
      const correctRight = pair.right.trim();
      const sameMatchRights = pairs
        .filter((_, idx) => idx !== pIdx)
        .map((p) => p.right.trim())
        .filter((r) => r && normalizeIntentText(r) !== normalizeIntentText(correctRight));

      const siblingRight = allMatchPairs
        .map((p) => p.right)
        .find(
          (r) =>
            r &&
            normalizeIntentText(r) !== normalizeIntentText(correctRight) &&
            !sameMatchRights.some((s) => normalizeIntentText(s) === normalizeIntentText(r))
        );

      const distractors = [...sameMatchRights.slice(0, 3), ...(siblingRight ? [siblingRight] : [])];
      if (correctRight && distractors.length >= 3) {
        const optionCount = distractors.length >= 4 ? 5 : 4;
        const targetIdx = mcPool.length % optionCount;
        const alts = distractors.slice(0, optionCount - 1);
        alts.splice(targetIdx, 0, correctRight);
        pushMc({
          tipo: 'multiple_choice',
          enunciado: `Em relação a ${itemTopic} (${itemSubject}), qual definição ou característica corresponde corretamente a "${pair.left.trim()}"?`,
          alternativas: alts,
          correta: targetIdx,
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: `${pair.left.trim()}: ${correctRight}. ${item.explanation || ''}`.trim()
        });
      }
    });
  }

  // 3. Caso a trilha tenha poucas lições, cria questões inversas e discursivas sobre os próprios pares da atividade
  for (const item of orderedItems) {
    if (item.exerciseType !== 'match' || !Array.isArray(item.pairs) || item.pairs.length < 4) continue;
    const itemSubject = item.subject || disciplina;
    const itemTopic = item.topic || mainTopic;
    const pairs = item.pairs;

    pairs.forEach((pair, pIdx) => {
      const correctLeft = pair.left.trim();
      const sameMatchLefts = pairs
        .filter((_, idx) => idx !== pIdx)
        .map((p) => p.left.trim())
        .filter((l) => l && normalizeIntentText(l) !== normalizeIntentText(correctLeft));

      if (correctLeft && sameMatchLefts.length >= 3) {
        const targetIdx = mcPool.length % 4;
        const alts = sameMatchLefts.slice(0, 3);
        alts.splice(targetIdx, 0, correctLeft);
        pushMc({
          tipo: 'multiple_choice',
          enunciado: `No conteúdo de ${itemTopic} (${itemSubject}), qual conceito ou elemento é descrito por: "${pair.right.trim()}"?`,
          alternativas: alts,
          correta: targetIdx,
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: `"${pair.right.trim()}" refere-se a ${correctLeft}. ${item.explanation || ''}`.trim()
        });
      }

      if (includeDiscursive && pair.right.trim().length >= 12) {
        pushDisc({
          tipo: 'discursive',
          enunciado: `Com base no que foi praticado em ${itemTopic}, explique o conceito ou papel de "${correctLeft}".`,
          espelhoResposta: `${correctLeft}: ${pair.right.trim()}`,
          palavrasChave: extractActivityKeywords(`${correctLeft} ${pair.right}`, itemTopic),
          topico: itemTopic,
          disciplina: itemSubject,
          explicacao: `${correctLeft}: ${pair.right.trim()}`
        });
      }
    });
  }

  // 4. Caso ainda falte completar 9 objetivas, converte flashcards da mesma trilha em múltipla escolha usando respostas irmãs como distratores
  const trailAnswerPool = orderedItems
    .filter((it) => it.exerciseType === 'flashcard' || it.exerciseType === 'multiple_choice')
    .map((it) => String(it.answer || '').trim())
    .filter((a) => a.length >= 6);

  for (const item of orderedItems) {
    if (mcPool.length >= targetCount) break;
    if (item.exerciseType !== 'flashcard') continue;
    const correctAns = cleanSentenceBoundary(String(item.answer || '').trim(), 160);
    if (!correctAns) continue;

    const distractors = [
      ...trailAnswerPool,
      ...allMatchPairs.map((p) => `${p.left}: ${p.right}`)
    ]
      .map((cand) => cleanSentenceBoundary(cand, 160))
      .filter((cand) => cand.length >= 6 && normalizeIntentText(cand) !== normalizeIntentText(correctAns));

    const uniqueDistractors: string[] = [];
    const seenDist = new Set<string>([normalizeIntentText(correctAns)]);
    for (const d of distractors) {
      const k = normalizeIntentText(d);
      if (!seenDist.has(k)) {
        seenDist.add(k);
        uniqueDistractors.push(d);
        if (uniqueDistractors.length === 3) break;
      }
    }

    if (uniqueDistractors.length === 3) {
      const targetIdx = mcPool.length % 4;
      const alts = [...uniqueDistractors];
      alts.splice(targetIdx, 0, correctAns);
      pushMc({
        tipo: 'multiple_choice',
        enunciado: item.prompt.trim(),
        alternativas: alts,
        correta: targetIdx,
        topico: item.topic || mainTopic,
        disciplina: item.subject || disciplina,
        explicacao: (item.explanation || correctAns).trim()
      });
    }
  }

  // 5. Complementa discursivas com aprofundamento das questões objetivas da atividade se necessário
  if (includeDiscursive) {
    for (const item of orderedItems) {
      if (item.exerciseType === 'multiple_choice' && item.answer.trim().length >= 10) {
        pushDisc({
          tipo: 'discursive',
          enunciado: `Justifique com suas palavras a resposta correta para a questão da atividade: "${item.prompt.trim()}"`,
          espelhoResposta: `${item.answer.trim()}${item.explanation ? `. ${item.explanation.trim()}` : ''}`,
          palavrasChave: extractActivityKeywords(`${item.answer} ${item.explanation || ''}`, item.topic || mainTopic),
          topico: item.topic || mainTopic,
          disciplina: item.subject || disciplina,
          explicacao: (item.explanation || item.answer).trim()
        });
      }
    }
  }

  // Monta exatamente `targetCount` questões com EXATAMENTE 1 discursiva e as demais 9 objetivas
  const finalQuestoes: BetronQuestao[] = [];
  const usedStems = new Set<string>();

  const desiredDiscCount = includeDiscursive ? 1 : 0;
  const desiredMcCount = Math.max(0, targetCount - desiredDiscCount);
  let currentMc = 0;
  let currentDisc = 0;

  const tryPushRespectingRatio = (q: BetronQuestao, enforceRatio = true): boolean => {
    const stemKey = normalizeIntentText(q.enunciado);
    if (!stemKey || usedStems.has(stemKey)) return false;
    const isDisc = q.tipo === 'discursive';
    if (enforceRatio) {
      if (isDisc && currentDisc >= desiredDiscCount) return false;
      if (!isDisc && currentMc >= desiredMcCount) return false;
    }
    usedStems.add(stemKey);
    finalQuestoes.push(q);
    if (isDisc) currentDisc++;
    else currentMc++;
    return true;
  };

  if (Array.isArray(params.existingQuestoes)) {
    for (const eq of params.existingQuestoes) {
      if (finalQuestoes.length >= targetCount) break;
      tryPushRespectingRatio(eq, true);
    }
  }

  for (const mc of mcPool) {
    if (finalQuestoes.length >= targetCount || currentMc >= desiredMcCount) break;
    tryPushRespectingRatio(mc, true);
  }

  if (includeDiscursive && currentDisc < desiredDiscCount) {
    for (const disc of discPool) {
      if (finalQuestoes.length >= targetCount || currentDisc >= desiredDiscCount) break;
      tryPushRespectingRatio(disc, true);
    }
  }

  // Completa qualquer vaga restante até atingir `targetCount` (10), priorizando objetivas
  for (const mc of mcPool) {
    if (finalQuestoes.length >= targetCount) break;
    tryPushRespectingRatio(mc, false);
  }
  if (includeDiscursive) {
    for (const disc of discPool) {
      if (finalQuestoes.length >= targetCount) break;
      tryPushRespectingRatio(disc, false);
    }
  }

  // Ordena deixando as objetivas primeiro e a questão discursiva ao final
  const orderedFinal = [
    ...finalQuestoes.filter((q) => q.tipo !== 'discursive'),
    ...finalQuestoes.filter((q) => q.tipo === 'discursive')
  ].slice(0, targetCount);

  const validation = validateBetronQuestoes(
    { questoes: orderedFinal },
    { allowDiscursive: includeDiscursive, allowFourOptions: true }
  );

  if (!validation.valid || validation.questoes.length === 0) {
    return null;
  }

  const structuredExam = mapQuestoesToStructuredExam(validation.questoes, {
    titulo,
    disciplina,
    category: 'Simulado de Trilha'
  });
  const formattedExamText = formatQuestoesAsCanonicalText(validation.questoes, titulo);

  return {
    titulo,
    disciplina,
    questoes: validation.questoes,
    structuredExam,
    formattedExamText,
    usedFallback: true as const
  };
}

/**
 * Garante em qualquer exame normalizado o cumprimento exato da quantidade de alternativas (2 a 5)
 * e do modo de questões escolhido pelo estudante no Módulo 1 (objetivas, discursivas ou misto).
 */
export function enforceStructuredExamConstraints<
  T extends {
    questions: Array<{
      number: number;
      text: string;
      contextText?: string;
      type: 'multiple_choice' | 'discursive';
      options?: Array<{ id: 'A' | 'B' | 'C' | 'D' | 'E'; text: string }>;
      correctAnswer: string;
      answerVerified?: boolean;
      expectedKeywords?: string[];
      subject: string;
      topic: string;
      explanation: string;
      difficulty: 'Fácil' | 'Médio' | 'Difícil';
    }>;
  }
>(
  exam: T,
  config: {
    questionTypeMode?: Module1QuestionTypeMode;
    alternativesCount?: Module1AlternativesCount;
  }
): T {
  const mode = config.questionTypeMode;
  const altCount = config.alternativesCount;
  if (!exam || !Array.isArray(exam.questions) || exam.questions.length === 0) {
    return exam;
  }

  const letters = ['A', 'B', 'C', 'D', 'E'] as const;
  const targetAltCount: Module1AlternativesCount = altCount || 5;

  const globalAnswerPool = exam.questions
    .flatMap((q) => {
      if (q.type === 'multiple_choice' && Array.isArray(q.options)) {
        return q.options.map((o) => o.text.trim()).filter((t) => t.length >= 2);
      }
      if (q.correctAnswer && q.correctAnswer.trim().length >= 4) {
        return [cleanSentenceBoundary(q.correctAnswer.trim(), 120)];
      }
      return [];
    })
    .filter((v, idx, arr) => arr.findIndex((x) => normalizeIntentText(x) === normalizeIntentText(v)) === idx);

  const toDiscursive = (q: T['questions'][number]) => {
    const chosenOpt =
      q.type === 'multiple_choice' && Array.isArray(q.options)
        ? q.options.find((o) => o.id === q.correctAnswer) || q.options[0]
        : undefined;
    const mirror = chosenOpt
      ? `${chosenOpt.text}${q.explanation ? ` — ${q.explanation}` : ''}`
      : q.correctAnswer && !/^[A-E]$/i.test(q.correctAnswer.trim())
      ? q.correctAnswer
      : q.explanation || 'Resposta fundamentada nos conceitos essenciais do conteúdo.';
    const kw =
      Array.isArray(q.expectedKeywords) && q.expectedKeywords.length > 0
        ? q.expectedKeywords
        : extractActivityKeywords(`${mirror} ${q.topic}`, q.subject);

    return {
      ...q,
      type: 'discursive' as const,
      options: undefined,
      correctAnswer: mirror,
      answerVerified: true,
      expectedKeywords: kw
    };
  };

  const normalizeMcOptions = (q: T['questions'][number], qIndex: number) => {
    const rawOpts = Array.isArray(q.options) ? q.options : [];
    if (rawOpts.length === 0) {
      const correctStr = cleanSentenceBoundary(
        q.correctAnswer && !/^[A-E]$/i.test(q.correctAnswer.trim())
          ? q.correctAnswer
          : q.explanation || `Conceito central de ${q.topic}`,
        120
      );
      const distractors = globalAnswerPool
        .filter((cand) => normalizeIntentText(cand) !== normalizeIntentText(correctStr))
        .slice(0, targetAltCount - 1);
      if (distractors.length < targetAltCount - 1) {
        return q;
      }
      const targetIdx = qIndex % targetAltCount;
      const texts = [...distractors];
      texts.splice(targetIdx, 0, correctStr);
      return {
        ...q,
        type: 'multiple_choice' as const,
        options: texts.slice(0, targetAltCount).map((text, i) => ({ id: letters[i], text })),
        correctAnswer: letters[targetIdx],
        answerVerified: true
      };
    }

    const correctOpt = rawOpts.find((o) => o.id === q.correctAnswer);
    let selectedOpts = [...rawOpts];

    if (selectedOpts.length > targetAltCount) {
      if (correctOpt) {
        const others = selectedOpts.filter((o) => o.id !== correctOpt.id).slice(0, targetAltCount - 1);
        const origIdx = Math.min(targetAltCount - 1, Math.max(0, rawOpts.indexOf(correctOpt)));
        selectedOpts = [...others];
        selectedOpts.splice(origIdx, 0, correctOpt);
      } else {
        selectedOpts = selectedOpts.slice(0, targetAltCount);
      }
    }

    let newCorrectLetter = '';
    const relettered = selectedOpts.slice(0, targetAltCount).map((o, i) => {
      const id = letters[i];
      if (correctOpt && o === correctOpt) {
        newCorrectLetter = id;
      }
      return { id, text: o.text };
    });

    if (!newCorrectLetter && q.answerVerified !== false && q.correctAnswer) {
      const fallbackIdx = rawOpts.findIndex((o) => o.id === q.correctAnswer);
      if (fallbackIdx >= 0 && fallbackIdx < relettered.length) {
        newCorrectLetter = relettered[fallbackIdx].id;
      }
    }

    return {
      ...q,
      type: 'multiple_choice' as const,
      options: relettered,
      correctAnswer: newCorrectLetter || (q.answerVerified === false ? '' : relettered[0]?.id || ''),
      answerVerified: Boolean(newCorrectLetter) && q.answerVerified !== false
    };
  };

  let transformed = exam.questions.map((q, idx) => {
    if (mode === 'discursive') {
      return toDiscursive(q);
    }
    if (mode === 'multiple_choice') {
      return normalizeMcOptions(q, idx);
    }
    // mode === 'mixed' ou indefinido
    if (q.type === 'multiple_choice' && altCount) {
      return normalizeMcOptions(q, idx);
    }
    return q;
  });

  if (mode === 'mixed' && transformed.length >= 2) {
    const hasMc = transformed.some((q) => q.type === 'multiple_choice');
    const hasDisc = transformed.some((q) => q.type === 'discursive');
    if (hasMc && !hasDisc) {
      // Converte aproximadamente 1 em cada 3 questões (ao menos a última) para discursiva
      transformed = transformed.map((q, idx) => {
        const shouldConvert = idx === transformed.length - 1 || (transformed.length >= 6 && idx % 3 === 2);
        return shouldConvert ? toDiscursive(q) : q;
      });
    } else if (!hasMc && hasDisc && globalAnswerPool.length >= targetAltCount) {
      transformed = transformed.map((q, idx) =>
        idx % 3 !== 2 ? normalizeMcOptions(q, idx) : q
      );
    }
  }

  return {
    ...exam,
    questions: transformed.map((q, idx) => ({ ...q, number: idx + 1 }))
  };
}
