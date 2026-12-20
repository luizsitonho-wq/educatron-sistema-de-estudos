import {
  ActivityExercise,
  ActivityLesson,
  ActivityTrail,
  DiscursiveEvaluationResult,
  DiscursiveVerdict
} from '../types';
import {
  ExtractionProgressCallback,
  extractTextFromImage,
  extractTextFromPdf
} from './documentExtractor';
import {
  cleanSentenceBoundary,
  detectTopicAndSubject,
  extractCleanMaterialPropositions,
  sanitizeEducationalMaterial
} from './topicSubjectDetector';
import {
  buildTrailFromCurriculumModule,
  findBestCurriculumModule
} from '../data/curriculumActivityBank';

export const OFFLINE_ACTIVITY_BANK: ActivityTrail[] = [];

export type LessonUnlockStatus = 'completed' | 'current' | 'locked';

export function getLessonUnlockStatus(
  trail: ActivityTrail,
  lessonIndex: number,
  completedLessonIds: string[]
): LessonUnlockStatus {
  const lesson = trail.lessons[lessonIndex];
  if (!lesson) return 'locked';
  if (completedLessonIds.includes(lesson.id)) return 'completed';
  if (lessonIndex === 0) return 'current';
  const prevLesson = trail.lessons[lessonIndex - 1];
  if (prevLesson && completedLessonIds.includes(prevLesson.id)) {
    return 'current';
  }
  return 'locked';
}

function normalizeComparisonText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9/\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateDiscursiveLocally(params: {
  question: string;
  studentAnswer: string;
  referenceAnswer: string;
  expectedKeywords: string[];
}): DiscursiveEvaluationResult {
  const studentNorm = normalizeComparisonText(params.studentAnswer);
  if (!studentNorm || studentNorm.length < 3) {
    return {
      verdict: 'incorreta',
      scorePct: 0,
      feedback: 'Digite uma resposta objetiva antes de enviar para avaliação.',
      matchedKeywords: [],
      missingKeywords: params.expectedKeywords || [],
      usedOfflineFallback: true
    };
  }

  const keywords = (params.expectedKeywords || []).filter((k) => k && k.trim().length > 0);
  const effectiveKeywords =
    keywords.length > 0
      ? keywords
      : normalizeComparisonText(params.referenceAnswer)
          .split(' ')
          .filter((w) => w.length >= 5)
          .slice(0, 5);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of effectiveKeywords) {
    const kwNorm = normalizeComparisonText(kw);
    if (!kwNorm) continue;
    const kwTokens = kwNorm.split(' ').filter((t) => t.length >= 2);
    const hasExact = studentNorm.includes(kwNorm);
    const hasAllTokens =
      kwTokens.length > 0 && kwTokens.every((tok) => studentNorm.includes(tok));
    if (hasExact || hasAllTokens) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  // Também compara overlap lexical com a resposta de referência
  const refTokens = Array.from(
    new Set(
      normalizeComparisonText(params.referenceAnswer)
        .split(' ')
        .filter((w) => w.length >= 4)
    )
  );
  const studentTokens = new Set(studentNorm.split(' '));
  const refMatches = refTokens.filter((t) => studentTokens.has(t)).length;
  const refRatio = refTokens.length > 0 ? refMatches / Math.min(8, refTokens.length) : 0;

  const kwRatio = effectiveKeywords.length > 0 ? matchedKeywords.length / effectiveKeywords.length : 0;
  const combinedRatio = Math.min(1, kwRatio * 0.72 + Math.min(1, refRatio) * 0.28);
  const scorePct = Math.round(combinedRatio * 100);

  let verdict: DiscursiveVerdict = 'incorreta';
  let feedback = '';

  if (kwRatio >= 0.65 || (matchedKeywords.length >= 2 && scorePct >= 65)) {
    verdict = 'completa';
    feedback =
      'Excelente resposta! Você contemplou os conceitos centrais esperados no gabarito comentado.';
  } else if (matchedKeywords.length >= 1 || scorePct >= 30 || studentNorm.split(' ').length >= 8 && refRatio >= 0.35) {
    verdict = 'parcial';
    feedback =
      missingKeywords.length > 0
        ? `Resposta parcialmente correta. Para deixá-la completa, inclua também ideias ligadas a: ${missingKeywords.slice(0, 3).join(', ')}.`
        : 'Resposta parcialmente correta. Compare com o gabarito comentado para refinar a justificativa.';
  } else {
    verdict = 'incorreta';
    feedback =
      missingKeywords.length > 0
        ? `Sua resposta ainda não atingiu os conceitos-chave (${missingKeywords.slice(0, 3).join(', ')}). Leia o gabarito comentado abaixo para revisar.`
        : 'Sua resposta divergiu do esperado. Confira o gabarito comentado abaixo para consolidar o conceito.';
  }

  return {
    verdict,
    scorePct: verdict === 'completa' ? Math.max(80, scorePct) : verdict === 'parcial' ? Math.max(45, Math.min(79, scorePct)) : Math.min(35, scorePct),
    feedback,
    matchedKeywords,
    missingKeywords,
    usedOfflineFallback: true
  };
}

export async function evaluateDiscursiveResponse(params: {
  question: string;
  studentAnswer: string;
  referenceAnswer: string;
  expectedKeywords: string[];
}): Promise<DiscursiveEvaluationResult> {
  try {
    const timer = setTimeout(() => controller.abort(), 15000);
    const response = await fetch('/api/betron', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'evaluate-discursive',
        ...params
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && (data.verdict === 'completa' || data.verdict === 'parcial' || data.verdict === 'incorreta')) {
        return {
          verdict: data.verdict,
          scorePct: typeof data.scorePct === 'number' ? data.scorePct : 50,
          feedback: String(data.feedback || ''),
          matchedKeywords: Array.isArray(data.matchedKeywords) ? data.matchedKeywords : [],
          missingKeywords: Array.isArray(data.missingKeywords) ? data.missingKeywords : [],
          usedOfflineFallback: Boolean(data.usedOfflineFallback)
        };
      }
    }
  } catch {
    // Fallback offline automático
  }

  return evaluateDiscursiveLocally(params);
}

const PT_STOPWORDS = new Set([
  'para', 'como', 'sobre', 'entre', 'com', 'sem', 'pelo', 'pela', 'pelos', 'pelas',
  'isso', 'esse', 'essa', 'este', 'esta', 'aquele', 'aquela', 'quando', 'onde',
  'porque', 'pois', 'assim', 'tambem', 'muito', 'mais', 'menos', 'todo', 'toda',
  'todos', 'todas', 'cada', 'outro', 'outra', 'outros', 'outras', 'pode', 'podem',
  'deve', 'devem', 'sendo', 'sido', 'forma', 'modo', 'meio', 'parte', 'base',
  'estudo', 'material', 'conceito', 'resumo', 'texto', 'pagina', 'exemplo', 'casos'
]);

function extractDomainKeywords(text: string, fallbackTerm: string): string[] {
  const tokens = normalizeComparisonText(text)
    .split(' ')
    .filter((w) => w.length >= 4 && !PT_STOPWORDS.has(w) && !/^\d+$/.test(w));
  const unique = Array.from(new Set(tokens));
  if (unique.length >= 3) {
    return unique.slice(0, 4);
  }
  const termTokens = normalizeComparisonText(fallbackTerm)
    .split(' ')
    .filter((w) => w.length >= 3 && !PT_STOPWORDS.has(w));
  return Array.from(new Set([...termTokens, ...unique])).slice(0, 4);
}

function isRemoteTrailValid(trail: any): trail is ActivityTrail {
  if (!trail || !Array.isArray(trail.lessons) || trail.lessons.length === 0) return false;
  for (const lesson of trail.lessons) {
    if (!lesson || !Array.isArray(lesson.exercises) || lesson.exercises.length < 3) return false;
    for (const ex of lesson.exercises) {
      if (!ex || !ex.type) return false;
      if (ex.type === 'multiple_choice') {
        if (!Array.isArray(ex.options) || ex.options.length !== 4) return false;
        const cleanOpts = ex.options.map((o: any) => String(o || '').trim()).filter(Boolean);
        if (cleanOpts.length !== 4 || new Set(cleanOpts.map((o: string) => o.toLowerCase())).size < 4) {
          return false;
        }
        if (cleanOpts.some((o: string) => /alternativa complementar/i.test(o))) {
          return false;
        }
      }
      if (ex.type === 'match') {
        if (!Array.isArray(ex.pairs) || ex.pairs.length < 3) return false;
      }
      if (ex.type === 'flashcard' && (!ex.question?.trim() || !ex.answer?.trim())) {
        return false;
      }
      if (ex.type === 'discursive' && (!ex.question?.trim() || !ex.referenceAnswer?.trim())) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Motor pedagógico offline coerente:
 * 1) Higieniza cabeçalhos do Betron/PDF;
 * 2) Detecta automaticamente a matéria e o tema real;
 * 3) Usa proposições íntegras do material enviado (quando rico e bem estruturado)
 *    OU seleciona o módulo completo correspondente no Banco Curricular ENEM/CETI.
 * Nunca trunca palavras no meio nem gera alternativas artificiais genéricas.
 */
export async function buildOfflineActivityTrail(params: {
  topic: string;
  subject?: string;
  materialText?: string;
  sourceType?: 'manual' | 'edital';
  notesFile?: File | null;
  editalFile?: File | null;
  onProgress?: ExtractionProgressCallback;
}): Promise<ActivityTrail> {
  let rawMaterial = (params.materialText || '').trim();
  const activeFile = params.notesFile || params.editalFile || null;

  if (!rawMaterial && activeFile) {
    params.onProgress?.(25, `Extraindo texto de "${activeFile.name}"...`);
    try {
      const isPdf = activeFile.type === 'application/pdf' || activeFile.name.toLowerCase().endsWith('.pdf');
      const isImage = activeFile.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(activeFile.name);
      if (isPdf) {
        rawMaterial = (await extractTextFromPdf(activeFile, params.onProgress)).trim();
      } else if (isImage) {
        rawMaterial = (await extractTextFromImage(activeFile, params.onProgress)).trim();
      } else {
        rawMaterial = (await activeFile.text()).trim();
      }
    } catch {
      rawMaterial = '';
    }
  }

  const cleanMaterial = sanitizeEducationalMaterial(rawMaterial);
  const detection = detectTopicAndSubject({
    topic: params.topic,
    manualSubject: params.subject,
    materialText: cleanMaterial
  });

  const cleanTopic = detection.cleanTopic;
  const resolvedSubject = detection.resolvedSubject;

  params.onProgress?.(50, `Identificando assunto (${resolvedSubject}: "${cleanTopic}")...`);

  const extractedProps = extractCleanMaterialPropositions(cleanMaterial, resolvedSubject);
  const curriculumMatch = findBestCurriculumModule({
    topic: cleanTopic,
    subject: resolvedSubject,
    materialText: cleanMaterial
  });

  // Se o aluno enviou um PDF/resumo/material denso (>= 4 conceitos completos distintos extraídos),
  // constrói 3 lições diretamente a partir dos conceitos reais do documento, sem truncar nem inventar distratores falsos.
  if (activeFile || cleanMaterial.length >= 160) {
    if (extractedProps.length >= 4) {
      params.onProgress?.(80, `Montando 3 lições coerentes a partir do material de ${resolvedSubject}...`);
      const trailId = `trail_doc_${Date.now().toString(36)}`;
      const stageNames = ['Fundamentos do Material', 'Relações e Conceitos', 'Aplicação e Síntese'];
      const lessons: ActivityLesson[] = [];

      for (let lIdx = 0; lIdx < 3; lIdx++) {
        const len = extractedProps.length;
        const baseOffset = lIdx * 2;
        const c1 = extractedProps[baseOffset % len];
        const c2 = extractedProps[(baseOffset + 1) % len];
        const c3 = extractedProps[(baseOffset + 2) % len];
        const c4 = extractedProps[(baseOffset + 3) % len];
        const otherProps = extractedProps.filter((p) => p.term !== c2.term);

        // Alterna entre perguntar a definição (4 definições reais do material) e perguntar o termo (4 termos reais do material)
        const askTermMode = lIdx % 2 === 1;
        const mcQuestion = askTermMode
          ? `Em ${resolvedSubject} (${cleanTopic}), qual conceito corresponde corretamente à descrição: "${cleanSentenceBoundary(c2.definition, 150)}"?`
          : `No contexto de ${cleanTopic} (${resolvedSubject}), o que caracteriza corretamente "${c2.term}"?`;

        const mcPool = [c2, ...otherProps];
        const correctValue = askTermMode ? c2.term : cleanSentenceBoundary(c2.definition, 220);
        const rawCandidates = mcPool.map((item) =>
          askTermMode ? item.term : cleanSentenceBoundary(item.definition, 220)
        );
        const uniqueOpts = Array.from(new Set(rawCandidates));

        // Se ainda faltar opção distinta, busca termos/definições da mesma matéria no banco curricular
        if (uniqueOpts.length < 4 && curriculumMatch) {
          for (const ls of curriculumMatch.module.lessons) {
            const extra = askTermMode
              ? ls.flashcard.topic
              : cleanSentenceBoundary(ls.flashcard.answer, 220);
            if (!uniqueOpts.includes(extra)) uniqueOpts.push(extra);
            if (uniqueOpts.length >= 4) break;
          }
        }

        if (uniqueOpts.length >= 4) {
          const finalOpts = uniqueOpts.slice(0, 4);
          const rotIdx = (lIdx + 1) % 4;
          const swapped = [...finalOpts];
          const currIdx = swapped.indexOf(correctValue);
          if (currIdx !== -1 && currIdx !== rotIdx) {
            [swapped[currIdx], swapped[rotIdx]] = [swapped[rotIdx], swapped[currIdx]];
          }
          const finalCorrectIdx = Math.max(0, swapped.indexOf(correctValue));

          const pairSource = [c1, c2, c3, c4];
          const seenLeft = new Set<string>();
          const pairs: Array<{ id: string; left: string; right: string }> = [];
          pairSource.forEach((p, pIdx) => {
            const left = cleanSentenceBoundary(p.term, 60);
            const right = cleanSentenceBoundary(p.definition, 160);
            if (!seenLeft.has(left.toLowerCase()) && left && right) {
              seenLeft.add(left.toLowerCase());
              pairs.push({
                id: `${trailId}_l${lIdx + 1}_p${pIdx + 1}`,
                left,
                right
              });
            }
          });

          const refConcept = c3 || c1;
          const exercises: ActivityExercise[] = [
            {
              id: `${trailId}_l${lIdx + 1}_fc`,
              type: 'flashcard',
              topic: c1.term,
              subject: resolvedSubject,
              question: `Em ${cleanTopic}, qual é a definição ou função de "${c1.term}"?`,
              answer: c1.definition,
              explanation: c1.explanation,
              keyTakeaway: c1.keyTakeaway,
              sourceBadge: 'aluno'
            },
            {
              id: `${trailId}_l${lIdx + 1}_mc`,
              type: 'multiple_choice',
              topic: c2.term,
              subject: resolvedSubject,
              question: mcQuestion,
              options: swapped,
              correctIndex: finalCorrectIdx,
              explanation: `${c2.term}: ${cleanSentenceBoundary(c2.definition, 170)}`
            }
          ];

          if (pairs.length >= 3) {
            exercises.push({
              id: `${trailId}_l${lIdx + 1}_match`,
              type: 'match',
              topic: cleanTopic,
              subject: resolvedSubject,
              instruction: `Associe cada conceito de ${cleanTopic} à sua definição correspondente:`,
              pairs,
              explanation: 'Relacionar termos e definições reforça a retenção dos tópicos centrais do documento.'
            });
          }

          exercises.push({
            id: `${trailId}_l${lIdx + 1}_disc`,
            type: 'discursive',
            topic: refConcept.term,
            subject: resolvedSubject,
            question: `Com base no estudo de ${cleanTopic}, explique objetivamente o significado ou funcionamento de "${refConcept.term}".`,
            referenceAnswer: refConcept.definition,
            expectedKeywords: extractDomainKeywords(
              `${refConcept.term} ${refConcept.definition}`,
              refConcept.term
            ),
            explanation: refConcept.explanation
          });

          lessons.push({
            id: `${trailId}_lesson_${lIdx + 1}`,
            order: lIdx + 1,
            title: `Etapa ${lIdx + 1}: ${stageNames[lIdx]}`,
            description: `${c1.term} · ${c2.term} (${resolvedSubject}).`,
            xpReward: 50 + lIdx * 15,
            exercises:
              lIdx % 2 === 1 && exercises.length >= 4
                ? [exercises[1], exercises[0], exercises[2], exercises[3]]
                : exercises
          });
        }
      }

      if (lessons.length === 3 && lessons.every((l) => l.exercises.length >= 4)) {
        params.onProgress?.(100, `Trilha de ${resolvedSubject} pronta!`);
        return {
          id: trailId,
          title: `${resolvedSubject}: ${cleanTopic}`,
          subject: resolvedSubject,
          topic: cleanTopic,
          description: `Trilha gerada diretamente dos conceitos estruturados do seu material de ${resolvedSubject}.`,
          source: 'pdf_notes',
          createdAt: new Date().toISOString(),
          lessons
        };
      }
    }
  }

  // Caso padrão quando o aluno digitou um tema (ou enviou um resumo curto do Betron):
  // seleciona o módulo pedagógico completo correspondente ao tema e à disciplina detectada.
  if (curriculumMatch) {
    params.onProgress?.(100, `Trilha de ${curriculumMatch.module.subject} estruturada com sucesso!`);
    return buildTrailFromCurriculumModule(curriculumMatch.module, {
      customTopicLabel: cleanTopic,
      subjectOverride: curriculumMatch.module.subject,
      isDirectMatch: curriculumMatch.isDirectTopicMatch,
      source: activeFile ? 'pdf_notes' : 'offline_bank'
    });
  }

  // Último recurso honesto: não inventar ou servir matéria aleatória (ex: Matemática) sob nome falso
  throw new Error(
    `Não foi possível localizar o tema "${cleanTopic}" no banco offline nem gerar remotamente neste momento. Selecione a disciplina na caixa acima ou anexe/cole suas anotações com conceitos sobre o assunto para criar uma trilha fiel.`
  );
}

export async function generateBetronActivityTrail(params: {
  topic: string;
  subject?: string;
  materialText?: string;
  sourceType?: 'manual' | 'edital';
  notesFile?: File | null;
  editalFile?: File | null;
  onProgress?: ExtractionProgressCallback;
  includeDiscursive?: boolean;
}): Promise<{
  trail: ActivityTrail;
  usedOfflineFallback: boolean;
  detectedSubject: string;
}> {
  const cleanMaterial = sanitizeEducationalMaterial(params.materialText || '');
  const detection = detectTopicAndSubject({
    topic: params.topic,
    manualSubject: params.subject,
    materialText: cleanMaterial
  });

  const cleanTopic = detection.cleanTopic || 'Revisão ENEM';
  const resolvedSubject = detection.resolvedSubject;

  params.onProgress?.(
    18,
    `Analisando "${cleanTopic}" (${resolvedSubject}) com o Betrom...`
  );

  let rawMaterial = cleanMaterial;
  const activeFile = params.notesFile || params.editalFile || null;

  if (!rawMaterial && activeFile) {
    params.onProgress?.(12, `Extraindo texto de "${activeFile.name}"...`);
    try {
      const isPdf = activeFile.type === 'application/pdf' || activeFile.name.toLowerCase().endsWith('.pdf');
      const isImage = activeFile.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(activeFile.name);
      if (isPdf) {
        rawMaterial = sanitizeEducationalMaterial((await extractTextFromPdf(activeFile, params.onProgress)).trim());
      } else if (isImage) {
        rawMaterial = sanitizeEducationalMaterial((await extractTextFromImage(activeFile, params.onProgress)).trim());
      } else {
        rawMaterial = sanitizeEducationalMaterial((await activeFile.text()).trim());
      }
    } catch {
      rawMaterial = '';
    }
  }

  const fullText = (rawMaterial || cleanMaterial || "").trim();
  const rawChunks = fullText
    .split(/\n{2,}|(?=^#{1,3}\s)|(?=^\d+[\.)]\s)|(?=^[-*•]\s)/m)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const charLen = fullText.length;
  const blockCount =
    charLen < 750 && rawChunks.length <= 2
      ? 1
      : charLen < 1800 && rawChunks.length <= 4
        ? 2
        : 3;

  const sliceMaterialForBlock = (idx: number, total: number): string => {
    if (total === 1) return fullText.slice(0, 7500);
    if (rawChunks.length >= total) {
      const perBlock = Math.ceil(rawChunks.length / total);
      const slice = rawChunks.slice(idx * perBlock, (idx + 1) * perBlock).join("\n\n");
      if (slice.trim().length >= 80) return slice.slice(0, 4500);
    }
    const partSize = Math.ceil(fullText.length / total);
    return fullText.slice(idx * partSize, (idx + 1) * partSize).slice(0, 4500);
  };

  const getStageFocus = (idx: number, total: number): string => {
    if (total === 1) {
      return "Cubra de forma completa e objetiva todos os conceitos deste resumo breve";
    }
    if (idx === total - 1) {
      return `Cubra exclusivamente os tópicos finais deste trecho do resumo com nível estilo simulado (sem repetir conceitos anteriores)`;
    }
    return `Cubra exclusivamente os conceitos e mecanismos específicos deste trecho do resumo (sem repetir assuntos de outros trechos)`;
  };

  params.onProgress?.(
    45,
    blockCount === 1
      ? "Gerando bloco único completo sobre o resumo com o Betrom..."
      : `Gerando ${blockCount} blocos distintos cobrindo cada parte do resumo...`
  );

  const fetchSingleLesson = async (lessonIdx: number): Promise<any> => {
    const blockMaterial = sliceMaterialForBlock(lessonIdx, blockCount);
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetch('/api/betron', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'trail',
            topic: `${cleanTopic} — ${getStageFocus(lessonIdx, blockCount)}`,
            subject: resolvedSubject,
            autoDetectSubject: detection.wasAutoDetected,
            materialText: blockMaterial,
            lessonCount: 1,
            includeDiscursive: params.includeDiscursive !== false
          })
        });
        const data = await response.json().catch(() => null);
        if (response.ok && data?.ok && Array.isArray(data?.trail?.lessons) && data.trail.lessons.length > 0) {
          return { trail: data.trail, lesson: data.trail.lessons[0] };
        }
        if (attempt === 2) {
          throw new Error(String(data?.error || data?.details || `Falha no Bloco ${lessonIdx + 1} (HTTP ${response.status})`));
        }
      } catch (err: any) {
        if (attempt === 2) throw err;
        await new Promise((r) => setTimeout(r, 900));
      }
    }
  };

  const indices = Array.from({ length: blockCount }, (_, i) => i);
  const results = await Promise.all(indices.map((idx) => fetchSingleLesson(idx)));
  const firstValid = results[0];
  const finalLessons = results.map((r, idx) => ({
    ...r.lesson,
    order: idx + 1,
    title: (() => {
      const rawTitle = String(r.lesson.title || "").replace(/^(?:li[çc][ãa]o|bloco|etapa)\s+[úu]nic[ao]\s*[:\-–]\s*/i, "").trim();
      if (blockCount === 1) return rawTitle || cleanTopic;
      const stripped = rawTitle.replace(/^(?:li[çc][ãa]o|bloco|etapa|parte)\s*(?:\d+|um|dois|tr[êe]s|quatro|cinco)(?:\s+de\s+\d+)?\s*[:\-–]?\s*/i, "").trim();
      return stripped || cleanTopic;
    })()
  }));

  const filteredFinalLessons = params.includeDiscursive === false
    ? finalLessons.map((ls: any) => ({
        ...ls,
        exercises: Array.isArray(ls.exercises) ? ls.exercises.filter((ex: any) => ex?.type !== 'discursive') : []
      }))
    : finalLessons;
  const assembledTrail: ActivityTrail = {
    id: `betron_trail_${Date.now().toString(36)}`,
    title: String(firstValid?.trail?.title || cleanTopic || resolvedSubject).trim(),
    subject: String(firstValid?.trail?.subject || resolvedSubject).trim(),
    description: String(firstValid?.trail?.description || `Trilha sobre ${cleanTopic || resolvedSubject}`).trim(),
    lessons: finalLessons
  };

  if (!isRemoteTrailValid(assembledTrail)) {
    throw new Error('A trilha retornada estava incompleta. Tente gerar novamente.');
  }

  params.onProgress?.(
    100,
    blockCount === 1
      ? `Bloco único de ${assembledTrail.subject || resolvedSubject} gerado pelo Betrom!`
      : `Trilha de ${assembledTrail.subject || resolvedSubject} com ${blockCount} blocos distintos pronta!`
  );
  return {
    trail: assembledTrail,
    usedOfflineFallback: false,
    detectedSubject: assembledTrail.subject || resolvedSubject
  };
}
