import { ActivityExercise, ActivityLesson, ActivityTrail } from '../types';
import {
  CurriculumTopicModule,
  EXACT_SCIENCES_CURRICULUM_BANK
} from './curriculumBankExactSciences';
import { HUMANITIES_CURRICULUM_BANK } from './curriculumBankHumanities';
import { normalizeLookupText } from '../services/topicSubjectDetector';

const ENGLISH_MODULE: CurriculumTopicModule = {
  id: 'cur_ing_reading_grammar',
  subject: 'Inglês',
  topicTitle: 'Leitura em Inglês, Falsos Cognatos e Linking Words',
  aliases: ['ingles', 'lingua inglesa', 'english', 'falsos cognatos', 'false friends', 'linking words', 'present perfect', 'reading comprehension'],
  description: 'Estratégias de leitura ENEM (skimming/scanning), falsos cognatos críticos e conectivos em inglês.',
  lessons: [
    {
      stageTitle: 'Skimming, Scanning & Cognatos Enganosos',
      description: 'Leitura estratégica e falsos amigos mais cobrados no ENEM.',
      xpReward: 50,
      flashcard: {
        topic: 'Falsos Cognatos (False Friends)',
        question: 'O que significam na verdade as palavras "actually", "pretend", "push" e "parents" em inglês?',
        answer: '"Actually" = na verdade (não atualmente); "Pretend" = fingir (não pretender); "Push" = empurrar (não puxar — puxar é "pull"); "Parents" = pais/mãe e pai (não parentes — parentes são "relatives").',
        explanation: 'Conhecer falsos cognatos evita armadilhas de interpretação em notícias e charges do ENEM.',
        keyTakeaway: 'Actually=na verdade | Pretend=fingir | Push=empurrar | Parents=pais'
      },
      multipleChoice: {
        topic: 'Interpretação de Falso Cognato',
        question: 'Na frase "She pretended to be asleep when her parents entered the room", qual tradução está correta?',
        options: [
          'Ela pretendia dormir quando seus parentes entraram na sala.',
          'Ela fingiu estar dormindo quando seus pais entraram no quarto.',
          'Ela realmente dormiu depois que os amigos saíram.',
          'Ela empurrou a porta quando seus colegas chegaram.'
        ],
        fifthOption: 'Ela pretendeu acordar assim que seus parentes deixaram o quarto.',
        correctIndex: 1,
        explanation: '"Pretended" significa fingiu e "parents" significa pais (pai e mãe).'
      },
      match: {
        topic: 'False Friends Essenciais',
        instruction: 'Associe cada palavra em inglês ao seu significado real em português:',
          pairs: [
          { left: 'Actually', right: 'Na verdade / De fato' },
          { left: 'College', right: 'Faculdade / Ensino superior' },
          { left: 'Library', right: 'Biblioteca (livraria é bookstore)' },
          { left: 'Support', right: 'Apoiar / Sustentar (suportar é tolerate/bear)' }
        ],
        explanation: 'Sempre confirme o sentido pelo contexto da frase antes de assumir cognatos.'
      },
      discursive: {
        topic: 'Skimming vs Scanning',
        question: 'Qual a diferença entre as técnicas de leitura Skimming e Scanning em provas de língua inglesa?',
        referenceAnswer: 'Skimming é a leitura rápida global para captar a ideia geral e o assunto do texto; Scanning é a busca direcionada por informações específicas (datas, nomes, números ou palavras-chave).',
        expectedKeywords: ['ideia geral', 'informações específicas', 'rápida', 'busca'],
        explanation: 'Combine ambas as técnicas antes de responder às questões objetivas.'
      }
    },
    {
      stageTitle: 'Linking Words & Coesão Textual',
      description: 'Conectivos de oposição, causa, consequência e adição em textos acadêmicos.',
      xpReward: 65,
      flashcard: {
        topic: 'Linking Words Fundamentais',
        question: 'Quais ideias indicam os conectivos "However", "Therefore", "Although" e "Moreover"?',
        answer: '"However" / "Nevertheless" = porém/entretanto (oposição); "Therefore" / "Thus" = portanto (conclusão); "Although" / "Even though" = embora (concessão); "Moreover" / "Furthermore" = além disso (adição).',
        explanation: 'Conectivos determinam a relação lógica entre argumentos em artigos e editoriais.',
        keyTakeaway: 'However=oposição | Therefore=conclusão | Although=embora | Moreover=adição'
      },
      multipleChoice: {
        topic: 'Uso de Conectivos em Inglês',
        question: 'Complete corretamente: "The experiment failed twice; _____, the team refused to give up."',
        options: [
          'therefore',
          'nevertheless',
          'because',
          'for example'
        ],
        fifthOption: 'moreover',
        correctIndex: 1,
        explanation: 'Há ideia de contraste/adversidade entre falhar duas vezes e não desistir ("nevertheless" = contudo/apesar disso).'
      },
      match: {
        topic: 'Conectivos Lógicos',
        instruction: 'Associe cada linking word à sua relação semântica:',
        pairs: [
          { left: 'Although / Even though', right: 'Concessão ("embora", "apesar de que")' },
          { left: 'Due to / Because of', right: 'Causa ("devido a", "por causa de")' },
          { left: 'Therefore / Hence', right: 'Consequência ou conclusão ("portanto")' },
          { left: 'In addition / Furthermore', right: 'Adição de argumento ("além disso")' }
        ],
        explanation: 'Observar o conectivo logo após o ponto ou ponto-e-vírgula revela a mudança de tom do autor.'
      },
      discursive: {
        topic: 'Papel de "Unless"',
        question: 'O que expressa a conjunção condicional "unless" e como traduzi-la em "We will be late unless we leave now"?',
        referenceAnswer: '"Unless" equivale a "a menos que" ou "se não" (if not). A frase significa: "Chegaremos atrasados a menos que saiamos agora".',
        expectedKeywords: ['a menos que', 'se não', 'condicional', 'saiamos agora'],
        explanation: 'Unless já carrega negação embutida, não devendo ser seguido por outro "not".'
      }
    },
    {
      stageTitle: 'Tempos Verbais & Voz Passiva',
      description: 'Simple Past vs Present Perfect e identificação de voz passiva.',
      xpReward: 80,
      flashcard: {
        topic: 'Simple Past vs Present Perfect',
        question: 'Quando usar Simple Past e quando usar Present Perfect (have/has + particípio)?',
        answer: 'Simple Past descreve ação concluída em tempo passado definido ("I visited Recife in 2023"). Present Perfect (have/has + past participle) indica ação ocorrida em tempo indefinido, com reflexo no presente ou que começou no passado e continua até agora ("I have lived here since 2020").',
        explanation: 'Palavras como "since", "for", "already", "yet" e "ever" costumam acompanhar o Present Perfect.',
        keyTakeaway: 'Simple Past = tempo definido | Present Perfect = indefinido ou contínuo até hoje'
      },
      multipleChoice: {
        topic: 'Escolha do Tempo Verbal',
        question: 'Qual frase expressa corretamente que uma tecnologia começou no passado e continua evoluindo até o presente?',
        options: [
          'Solar panels became cheaper yesterday.',
          'Solar panels have become much cheaper over the past decade.',
          'Solar panels are becoming in 1990.',
          'Solar panels will became cheaper last year.'
        ],
        fifthOption: 'Solar panels had becoming cheaper before two months ago.',
        correctIndex: 1,
        explanation: '"Have become ... over the past decade" expressa processo contínuo até o momento atual (Present Perfect).'
      },
      match: {
        topic: 'Estruturas Gramaticais',
        instruction: 'Associe cada estrutura verbal em inglês ao seu uso:',
        pairs: [
          { left: 'Simple Past (went, did, worked)', right: 'Ação encerrada em momento específico do passado' },
          { left: 'Present Perfect (has/have + V3)', right: 'Experiência sem data fixa ou ação contínua até hoje' },
          { left: 'Passive Voice (be + past participle)', right: 'Destaca o objeto que sofre a ação ("was discovered")' },
          { left: 'Modal "Should / Must"', right: 'Expressa conselho/recomendação ou obrigação/dedução' }
        ],
        explanation: 'Textos científicos em inglês usam intensamente a voz passiva para manter impessoalidade.'
      },
      discursive: {
        topic: 'Interpretação de Voz Passiva',
        question: 'Traduza e explique quem pratica a ação na frase "New vaccines were developed by researchers last year."',
        referenceAnswer: '"Novas vacinas foram desenvolvidas por pesquisadores no ano passado." Trata-se de voz passiva no passado: quem recebe o foco é "novas vacinas", mas o agente que praticou a ação foram os "pesquisadores".',
        expectedKeywords: ['pesquisadores', 'passiva', 'foram desenvolvidas', 'agente'],
        explanation: 'Na voz passiva, a preposição "by" geralmente introduz o agente da ação.'
      }
    }
  ]
};

export const FULL_CURRICULUM_TOPIC_BANK: CurriculumTopicModule[] = [
  ...EXACT_SCIENCES_CURRICULUM_BANK,
  ...HUMANITIES_CURRICULUM_BANK,
  ENGLISH_MODULE
];

export interface CurriculumMatchResult {
  module: CurriculumTopicModule;
  score: number;
  isDirectTopicMatch: boolean;
}

function escapeRegex(value: string): string {
  return value.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
}

function matchesTerm(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  if (needle.includes(' ')) {
    return haystack.includes(needle);
  }
  return new RegExp(`\\b${escapeRegex(needle)}\\b`, 'i').test(haystack);
}

/**
 * Localiza o módulo pedagógico mais coerente com o tema digitado e a disciplina detectada.
 */
export function findBestCurriculumModule(params: {
  topic: string;
  subject: string;
  materialText?: string;
}): CurriculumMatchResult | null {
  const normTopic = normalizeLookupText(params.topic);
  const normSubject = normalizeLookupText(params.subject);
  const normMaterial = normalizeLookupText((params.materialText || '').slice(0, 6000));

  let best: CurriculumTopicModule | null = null;
  let highestScore = 0;
  let directMatch = false;

  for (const mod of FULL_CURRICULUM_TOPIC_BANK) {
    let score = 0;
    let topicHit = false;
    const modSubjectNorm = normalizeLookupText(mod.subject);
    const modTitleNorm = normalizeLookupText(mod.topicTitle);

    // 1. Correspondência de disciplina
    if (normSubject && (modSubjectNorm === normSubject || modSubjectNorm.includes(normSubject) || normSubject.includes(modSubjectNorm))) {
      score += 20;
    }

    // 2. Correspondência forte no tema digitado
    if (normTopic.length >= 2) {
      if (modTitleNorm.includes(normTopic) || normTopic.includes(modTitleNorm)) {
        score += 55;
        topicHit = true;
      }

      for (const alias of mod.aliases) {
        const aliasNorm = normalizeLookupText(alias);
        if (!aliasNorm) continue;
        if (normTopic === aliasNorm) {
          score += 75;
          topicHit = true;
        } else if (matchesTerm(normTopic, aliasNorm) || (normTopic.length >= 4 && aliasNorm.includes(normTopic))) {
          score += 48;
          topicHit = true;
        } else if (normMaterial && matchesTerm(normMaterial, aliasNorm)) {
          score += 18;
          topicHit = true;
        }
      }

      // Token overlap no título do tópico
      const topicWords = normTopic.split(' ').filter((w) => w.length >= 4);
      for (const tw of topicWords) {
        if (matchesTerm(modTitleNorm, tw)) {
          score += 16;
          topicHit = true;
        }
      }
    } else if (normMaterial) {
      for (const alias of mod.aliases) {
        const aliasNorm = normalizeLookupText(alias);
        if (aliasNorm.length >= 4 && matchesTerm(normMaterial, aliasNorm)) {
          score += 20;
          topicHit = true;
        }
      }
    }

    if (score > highestScore) {
      highestScore = score;
      best = mod;
      directMatch = topicHit;
    }
  }

  if (!best || highestScore < 18) return null;

  return {
    module: best,
    score: highestScore,
    isDirectTopicMatch: directMatch
  };
}

/**
 * Converte um módulo curado em uma trilha pronta no formato ActivityTrail.
 */
export function buildTrailFromCurriculumModule(
  mod: CurriculumTopicModule,
  options?: {
    customTopicLabel?: string;
    subjectOverride?: string;
    isDirectMatch?: boolean;
    source?: 'offline_bank' | 'betron_ai' | 'pdf_notes';
  }
): ActivityTrail {
  const trailId = `trail_${mod.id}_${Date.now().toString(36)}`;
  const effectiveSubject = options?.subjectOverride || mod.subject;
  const topicLabel = (options?.customTopicLabel || '').trim();
  const displayTitle =
    topicLabel &&
    normalizeLookupText(topicLabel) !== normalizeLookupText(mod.topicTitle) &&
    normalizeLookupText(topicLabel) !== normalizeLookupText(mod.subject)
      ? options?.isDirectMatch
        ? `${effectiveSubject}: ${topicLabel}`
        : `${mod.topicTitle}`
      : mod.topicTitle;

  const lessons: ActivityLesson[] = mod.lessons.map((tpl, idx) => {
    const lId = `${trailId}_l${idx + 1}`;
    const exercises: ActivityExercise[] = [
      {
        id: `${lId}_fc`,
        type: 'flashcard',
        topic: tpl.flashcard.topic,
        subject: effectiveSubject,
        question: tpl.flashcard.question,
        answer: tpl.flashcard.answer,
        explanation: tpl.flashcard.explanation,
        keyTakeaway: tpl.flashcard.keyTakeaway,
        sourceBadge: 'offline_bank'
      },
      {
        id: `${lId}_mc`,
        type: 'multiple_choice',
        topic: tpl.multipleChoice.topic,
        subject: effectiveSubject,
        question: tpl.multipleChoice.question,
        options: [...tpl.multipleChoice.options],
        correctIndex: tpl.multipleChoice.correctIndex,
        explanation: tpl.multipleChoice.explanation
      },
      {
        id: `${lId}_match`,
        type: 'match',
        topic: tpl.match.topic,
        subject: effectiveSubject,
        instruction: tpl.match.instruction,
        pairs: tpl.match.pairs.map((p, pIdx) => ({
          id: `${lId}_p${pIdx + 1}`,
          left: p.left,
          right: p.right
        })),
        explanation: tpl.match.explanation
      },
      {
        id: `${lId}_disc`,
        type: 'discursive',
        topic: tpl.discursive.topic,
        subject: effectiveSubject,
        question: tpl.discursive.question,
        referenceAnswer: tpl.discursive.referenceAnswer,
        expectedKeywords: [...tpl.discursive.expectedKeywords],
        explanation: tpl.discursive.explanation
      }
    ];

    // Alterna levemente a ordem inicial a partir da lição 2 para manter variedade estilo Duolingo
    const orderedExercises =
      idx % 2 === 1 ? [exercises[1], exercises[0], exercises[2], exercises[3]] : exercises;

    return {
      id: lId,
      order: idx + 1,
      title: `Etapa ${idx + 1}: ${tpl.stageTitle}`,
      description: tpl.description,
      xpReward: tpl.xpReward,
      exercises: orderedExercises
    };
  });

  return {
    id: trailId,
    title: displayTitle,
    subject: effectiveSubject,
    topic: topicLabel || mod.topicTitle,
    description: options?.isDirectMatch === false && topicLabel
      ? `Base curricular de ${effectiveSubject} selecionada automaticamente para o tema "${topicLabel}" (${mod.description})`
      : mod.description,
    source: options?.source || 'offline_bank',
    createdAt: new Date().toISOString(),
    lessons
  };
}
