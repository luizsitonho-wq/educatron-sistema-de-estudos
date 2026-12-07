import {
  BetronSummaryTransfer,
  Exam,
  ExamCategory,
  Module1AlternativesCount,
  Module1MaterialInput,
  Module1QuestionTypeMode,
  Question
} from '../types';
import {
  extractTextFromPdf,
  extractOcrFromScannedPdf,
  extractTextFromImage,
  parseDocumentQuestions,
  normalizeClientExam,
  fileToBase64,
  prepareImageBase64ForUpload
} from './documentExtractor';
import {
  buildExamFromTrailActivityItems,
  enforceStructuredExamConstraints,
  validateBetronQuestoes
} from './betronExamUtils';
import { resolveAccurateExamYear } from '../utils/examYear';

export interface ExtractionProgressStep {
  step: number;
  label: string;
  detail: string;
  completed: boolean;
}

export interface ProcessDocumentOptions {
  file: File | { name: string; type: 'pdf' | 'image' | string; size?: number | string };
  category?: ExamCategory;
  rawText?: string;
  structuredExam?: any;
  summaryData?: BetronSummaryTransfer | null;
  isPlatformTemplate?: boolean;
  onProgress?: (progress: number, stepText: string) => void;
}

export interface GenerateCustomModule1ExamOptions {
  materials: Module1MaterialInput[];
  pastedText?: string;
  customCommand?: string;
  category?: ExamCategory;
  questionTypeMode: Module1QuestionTypeMode;
  alternativesCount: Module1AlternativesCount;
  questionCount?: number | 'auto';
  onProgress?: (progress: number, stepText: string) => void;
}

/**
 * Motor do Estúdio do Módulo 1:
 * Recebe múltiplos materiais (apostilas, fotos, PDFs, edital, matriz de referência, provas prontas + texto colado),
 * o comando do estudante e as configurações de tipo/alternativas, gerando ou adaptando a prova via Gemini multimodal
 * com contingência automática de OCR local caso necessário.
 */
export async function generateCustomModule1Exam({
  materials,
  pastedText = '',
  customCommand = '',
  category = 'ENEM',
  questionTypeMode,
  alternativesCount,
  questionCount = 'auto',
  onProgress
}: GenerateCustomModule1ExamOptions): Promise<Exam> {
  const cleanPasted = pastedText.trim();
  const cleanCommand = customCommand.trim();

  if (materials.length === 0 && cleanPasted.length < 10 && cleanCommand.length < 5) {
    throw new Error('Envie pelo menos um material de estudo, texto ou comando de prova.');
  }

  onProgress?.(8, `Preparando ${materials.length || 1} material(is) para análise integrada...`);

  const preparedMaterials: Array<{
    name: string;
    role: Module1MaterialInput['role'];
    kind: Module1MaterialInput['kind'];
    text: string;
    fileBase64?: string;
    mimeType?: string;
    sourceFile?: File;
  }> = [];

  for (let i = 0; i < materials.length; i++) {
    const item = materials[i];
    const basePct = 10 + Math.round(((i + 1) / Math.max(1, materials.length)) * 35);
    let extractedText = (item.extractedText || '').trim();
    let fileBase64 = item.fileBase64;
    let mimeType = item.mimeType;

    if (item.file) {
      if (item.kind === 'image') {
        onProgress?.(basePct, `Otimizando imagem "${item.name}" para leitura multimodal...`);
        const preparedImg = await prepareImageBase64ForUpload(item.file);
        fileBase64 = preparedImg.base64;
        mimeType = preparedImg.mimeType;
      } else if (item.kind === 'pdf') {
        onProgress?.(basePct, `Extraindo camadas de texto de "${item.name}"...`);
        try {
          extractedText = (await extractTextFromPdf(item.file)).trim();
        } catch {
          extractedText = '';
        }
        // Se for PDF escaneado / com pouco texto selecionável, anexa binário para leitura multimodal
        if (extractedText.length < 80) {
          try {
            const pdfB64 = await fileToBase64(item.file);
            if (pdfB64 && pdfB64.length < 16 * 1024 * 1024) {
              fileBase64 = pdfB64;
              mimeType = 'application/pdf';
            }
          } catch {
            // Segue sem binário se leitura falhar
          }
        }
      } else {
        onProgress?.(basePct, `Lendo anotações de "${item.name}"...`);
        try {
          extractedText = (await item.file.text()).trim();
        } catch {
          extractedText = '';
        }
      }
    }

    preparedMaterials.push({
      name: item.name,
      role: item.role,
      kind: item.kind,
      text: extractedText,
      fileBase64,
      mimeType,
      sourceFile: item.file
    });
  }

  onProgress?.(55, 'Enviando materiais, edital/matriz e comando ao Betron...');

  const clientTimeoutMs =
    typeof questionCount === 'number'
      ? Math.min(1130000, 65000 + questionCount * 3500)
      : 100000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), clientTimeoutMs);

  try {
    const response = await fetch('/api/betron', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'custom-exam',
        materials: preparedMaterials.map((m) => ({
          name: m.name,
          role: m.role,
          text: m.text,
          fileBase64: m.fileBase64,
          mimeType: m.mimeType
        })),
        pastedText: cleanPasted,
        customCommand: cleanCommand,
        category,
        questionTypeMode,
        alternativesCount,
        questionCount
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const errMsg = String(
        data?.error || data?.details || `Não foi possível gerar a prova (HTTP ${response.status}).`
      );
      throw new Error(errMsg);
    }

    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error('O modelo não retornou questões válidas para este material. Tente novamente.');
    }

    onProgress?.(92, `Prova montada com ${data.questions.length} questões conforme suas configurações!`);
    const summaryLabel =
      materials.length > 0
        ? materials.length === 1
          ? materials[0].name
          : `${materials.length} materiais (${materials[0].name} +${materials.length - 1})`
        : 'Estúdio Personalizado';
    const hasAnyImage = materials.some((m) => m.kind === 'image');
    const hasExistingExamMaterial = materials.some((m) => m.role === 'existing_exam');
    const combinedPreparedText = preparedMaterials.map((m) => m.text).filter(Boolean).join('\n\n');
    const normalized = normalizeClientExam(
      data,
      summaryLabel,
      hasAnyImage ? 'image' : 'pdf',
      category,
      {
        sourceText: combinedPreparedText,
        isCustomGenerated: !hasExistingExamMaterial,
        customCommand: cleanCommand,
        hasBinarySourceOnly: preparedMaterials.some((m) => Boolean(m.fileBase64)) && !combinedPreparedText.trim()
      }
    );
    const constrained = enforceStructuredExamConstraints(normalized, {
      questionTypeMode,
      alternativesCount
    });
    constrained.totalQuestions = constrained.questions.length;
    onProgress?.(100, 'Prova personalizada pronta!');
    return constrained;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err?.name === 'AbortError') {
      throw new Error('Tempo limite excedido ao gerar a prova. Tente reduzir a quantidade de questões ou tente novamente.');
    }
    throw err instanceof Error
      ? err
      : new Error('Não foi possível gerar a prova a partir dos materiais enviados.');
  }
}

/**
 * Processa o conteúdo enviado pelo aluno ou transferido pelo Betron:
 * - Se vier `structuredExam` completo do Betron, normaliza imediatamente sem perda nem reinterpretação.
 * - Se vier `summaryData` (resumo gerado pelo Betron), aciona o gerador estruturado de provas (/api/betron/generate-exam) com contingência fiel ao resumo.
 * - Se for texto colado (prova formatada ou anotações), envia ao motor Gemini IA (/api/parse-exam).
 * - Se for PDF/Imagem real: tenta leitura de camadas (PDF), envio multimodal ao Gemini IA (imagens/PDFs escaneados)
 *   e só usa OCR Tesseract local caso a IA remota esteja indisponível.
 */
export async function simulateProcessDocument({
  file,
  category = 'ENEM',
  rawText,
  structuredExam,
  summaryData,
  isPlatformTemplate = false,
  onProgress
}: ProcessDocumentOptions): Promise<Exam> {
  const isImage =
    file.type === 'image' ||
    (typeof file.type === 'string' && file.type.startsWith('image/')) ||
    /\.(png|jpe?g|webp|bmp)$/i.test(file.name);

  // CASO 0: Prova já estruturada com precisão diretamente pelo Betron
  if (structuredExam && Array.isArray(structuredExam.questions) && structuredExam.questions.length > 0) {
    onProgress?.(60, 'Sincronizando questões, alternativas e gabarito do Betron...');
    const normalized = normalizeClientExam(
      structuredExam,
      file.name || structuredExam.title || 'Prova Organizada pelo Betron',
      'pdf',
      category
    );
    onProgress?.(100, 'Prova do Betron pronta para realização!');
    return normalized;
  }

  // CASO 0B: Resumo ou Trilha de Atividades transferida para criar Prova/Simulado no Módulo 1
  if (
    summaryData &&
    ((summaryData.trailActivityItems && summaryData.trailActivityItems.length > 0) ||
      (summaryData.fullSummaryText && summaryData.fullSummaryText.trim().length > 20))
  ) {
    const isPostActivity = Boolean(
      summaryData.trailActivityItems && summaryData.trailActivityItems.length > 0
    );
    const targetCount = summaryData.targetQuestionCount || (isPostActivity ? 10 : 5);
    const allowDiscursive = summaryData.includeDiscursive ?? isPostActivity;
    const resolvedExamCategory: ExamCategory = isPostActivity ? 'Simulado de Trilha' : category;

    onProgress?.(
      35,
      isPostActivity
        ? `Elaborando simulado com ${targetCount} questões (9 objetivas e 1 discursiva) coerentes com "${summaryData.topic}"...`
        : `Elaborando questões no Módulo 4 a partir do resumo "${summaryData.topic}"...`
    );

    const promptMsg = isPostActivity
      ? `Gere exatamente ${targetCount} questões (9 objetivas de múltipla escolha com 5 alternativas e apenas 1 questão discursiva) de ${summaryData.subject} sobre "${summaryData.topic}", 100% coerentes com as perguntas e respostas praticadas na atividade abaixo:`
      : `Gere ${targetCount} questões objetivas no padrão ENEM de ${summaryData.subject} sobre "${summaryData.topic}" utilizando os conceitos do resumo abaixo:`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 130000);
    try {
      const res = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'exam',
          message: promptMsg,
          content: summaryData.fullSummaryText,
          targetCount,
          allowDiscursive,
          activityItems: summaryData.trailActivityItems,
          subject: summaryData.subject,
          topic: summaryData.topic,
          title: summaryData.title
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const errMsg = String(
          data?.error || data?.details || `Não foi possível gerar o simulado (HTTP ${res.status}).`
        );
        throw new Error(errMsg);
      }

      const qCheck = validateBetronQuestoes(
        { questoes: data?.structuredData?.questoes },
        { allowDiscursive, allowFourOptions: isPostActivity }
      );
      const remoteExam = data?.structuredData?.structuredExam;
      if (!qCheck.valid || !remoteExam || !Array.isArray(remoteExam.questions) || remoteExam.questions.length === 0) {
        throw new Error('O simulado retornado estava incompleto. Tente gerar novamente.');
      }

      let finalStructuredExam = remoteExam;
      const discCount = qCheck.questoes.filter((q) => q.tipo === 'discursive').length;
      const expectedDisc = allowDiscursive ? 1 : 0;

      if (
        isPostActivity &&
        summaryData.trailActivityItems &&
        (qCheck.questoes.length !== targetCount || discCount !== expectedDisc)
      ) {
        const adjusted = buildExamFromTrailActivityItems({
          activityItems: summaryData.trailActivityItems,
          targetCount,
          includeDiscursive: allowDiscursive,
          subject: summaryData.subject,
          topic: summaryData.topic,
          title: remoteExam.title || summaryData.title,
          existingQuestoes: qCheck.questoes
        });
        if (adjusted) {
          finalStructuredExam = adjusted.structuredExam;
        }
      }

      onProgress?.(
        92,
        `Simulado criado com ${finalStructuredExam.questions.length} questões coerentes com a atividade!`
      );
      const normalized = normalizeClientExam(
        {
          ...finalStructuredExam,
          category: resolvedExamCategory,
          title: finalStructuredExam.title || `Simulado: ${summaryData.topic}`
        },
        file.name || `Simulado: ${summaryData.topic}`,
        'pdf',
        resolvedExamCategory
      );
      onProgress?.(100, 'Prova pronta para realização!');
      return normalized;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err?.name === 'AbortError') {
        throw new Error('Tempo limite excedido ao gerar o simulado. Tente novamente em instantes.');
      }
      throw err instanceof Error
        ? err
        : new Error('Não foi possível gerar o simulado a partir do conteúdo selecionado.');
    }
  }

  // CASO 1: Texto colado diretamente ou transferido pelo Betron
  if (rawText && rawText.trim().length > 10) {
    onProgress?.(45, 'Analisando texto e identificando questões/anotações...');
    const parsedExam = await parseDocumentQuestions(
      rawText,
      file.name || 'Prova do Aluno',
      'pdf',
      onProgress,
      { categoryHint: category }
    );
    if (category && category !== 'Outro') parsedExam.category = category;
    onProgress?.(100, 'Prova pronta para realização!');
    return parsedExam;
  }

  const isUserUploadedRealFile = typeof window !== 'undefined' && file instanceof File && !isPlatformTemplate;

  if (isUserUploadedRealFile) {
    onProgress?.(10, 'Iniciando leitura do arquivo enviado...');
    let extractedRawText = '';
    let binaryBase64: string | undefined;
    let binaryMimeType: string | undefined;

    if (isImage) {
      try {
        onProgress?.(30, 'Preparando imagem para leitura visual de alta precisão...');
        binaryBase64 = await fileToBase64(file);
        binaryMimeType = file.type || 'image/jpeg';

        // Envia a imagem diretamente para análise multimodal no Gemini IA
        if (binaryBase64 && binaryBase64.length < 18 * 1024 * 1024) {
          onProgress?.(55, 'Enviando foto da prova/anotações para leitura do Betron...');
          const aiExam = await parseDocumentQuestions(
            '',
            file.name,
            'image',
            onProgress,
            {
              fileBase64: binaryBase64,
              mimeType: binaryMimeType,
              categoryHint: category
            }
          );
          if (aiExam.questions.length > 0 && !aiExam.questions[0].text.includes('Questão discursiva extraída')) {
            onProgress?.(100, 'Prova extraída da imagem com sucesso!');
            return aiExam;
          }
        }
      } catch {
        // Segue para OCR local caso multimodal falhe
      }

      // Contingência: OCR local via Tesseract + parsing
      onProgress?.(40, 'Executando reconhecimento OCR local na imagem...');
      extractedRawText = await extractTextFromImage(file, onProgress);
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      try {
        onProgress?.(20, 'Extraindo camadas de texto e colunas do PDF...');
        extractedRawText = await extractTextFromPdf(file, onProgress);
      } catch (readErr) {
        console.warn('Erro ao ler camadas do PDF:', readErr);
      }

      // Se o PDF não possui texto selecionável suficiente (PDF escaneado/imagem), envia diretamente para leitura multimodal do Gemini!
      if (!extractedRawText || extractedRawText.trim().length < 80) {
        try {
          onProgress?.(45, 'PDF escaneado detectado. Preparando leitura com o Betron...');
          binaryBase64 = await fileToBase64(file);
          binaryMimeType = 'application/pdf';
          if (binaryBase64 && binaryBase64.length < 18 * 1024 * 1024) {
            const aiPdfExam = await parseDocumentQuestions(
              extractedRawText || '',
              file.name,
              'pdf',
              onProgress,
              {
                fileBase64: binaryBase64,
                mimeType: binaryMimeType,
                categoryHint: category
              }
            );
            if (aiPdfExam.questions.length > 0) {
              onProgress?.(100, 'PDF escaneado convertido com sucesso!');
              return aiPdfExam;
            }
          }
        } catch {
          // Segue para OCR local
        }

        extractedRawText = await extractOcrFromScannedPdf(file, onProgress);
      }
    } else {
      // Arquivos de texto / anotações (.txt, .md, etc.)
      onProgress?.(30, 'Lendo anotações do arquivo de texto...');
      extractedRawText = await file.text();
    }

    if (extractedRawText && extractedRawText.trim().length > 10) {
      onProgress?.(78, 'Estruturando questões, alternativas A–E e gabarito...');
      const parsedExam = await parseDocumentQuestions(
        extractedRawText,
        file.name,
        isImage ? 'image' : 'pdf',
        onProgress,
        { categoryHint: category }
      );

      if (category && category !== 'Outro') {
        parsedExam.category = category;
      }

      onProgress?.(100, 'Prova do seu arquivo pronta para realização!');
      return parsedExam;
    }

    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
    const fallbackId = `user_exam_${Date.now()}`;
    const fallbackTitle = `Prova: ${cleanName}`;
    const fallbackUploadDate = new Date().toISOString().split('T')[0];
    return {
      id: fallbackId,
      title: fallbackTitle,
      category: category || 'Outro',
      year: resolveAccurateExamYear({
        title: fallbackTitle,
        sourceFileName: file.name,
        uploadDate: fallbackUploadDate,
        id: fallbackId,
        institution: 'Arquivo Enviado',
        category: category || 'Outro'
      }),
      institution: 'Arquivo Enviado',
      totalQuestions: 1,
      durationMinutes: 30,
      uploadDate: fallbackUploadDate,
      sourceFileName: file.name,
      sourceFileType: isImage ? 'image' : 'pdf',
      parsedWithOCR: isImage,
      status: 'pronto',
      questions: [
        {
          id: `${fallbackId}_q1`,
          number: 1,
          text: `Questão extraída do documento "${file.name}". O arquivo não apresentou camadas de texto legíveis. Você pode responder abaixo ou colar o texto diretamente.`,
          type: 'discursive',
          correctAnswer: 'Resposta fundamentada nos conceitos da disciplina.',
          subject: 'Geral',
          topic: 'Conteúdo da Prova',
          explanation: 'Questão gerada a partir do arquivo enviado.',
          difficulty: 'Médio'
        }
      ]
    };
  }

  throw new Error('Nenhum arquivo PDF/imagem válido ou texto de prova foi enviado para processamento.');
}

/**
 * Função utilitária para criar uma nova questão manualmente
 */
export function createEmptyQuestion(number: number): Question {
  return {
    id: `custom_q_${Date.now()}_${number}`,
    number,
    subject: 'Geral',
    topic: 'Conteúdo Programático',
    type: 'multiple_choice',
    text: '',
    options: [
      { id: 'A', text: '' },
      { id: 'B', text: '' },
      { id: 'C', text: '' },
      { id: 'D', text: '' },
      { id: 'E', text: '' }
    ],
    correctAnswer: 'A',
    explanation: 'Explicação pedagógica da resolução da questão.',
    difficulty: 'Médio'
  };
}
