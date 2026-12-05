import { jsPDF } from 'jspdf';
import { BetronSummaryPoint } from '../types';
import { getStoredLocalProfile, getStoredStudentAvatar, isCetiStudentProfile } from './localStorageDb';
import {
  drawPdfInstitutionalHeader,
  drawPdfPageFooters,
  loadPdfBrandAssets,
  PdfHeaderAssets,
  PdfStudentIdentity,
  sanitizePdfText
} from './pdfBrandAssets';

export interface NotesPdfOptions {
  topic: string;
  notesText: string;
  author?: string;
  source?: string;
  tips?: string[];
  subject?: string;
  overview?: string;
  keyPoints?: BetronSummaryPoint[];
  examTip?: string;
  keyTopics?: string[];
  student?: PdfStudentIdentity | null;
}

function resolveDefaultStudentIdentity(explicit?: PdfStudentIdentity | null): PdfStudentIdentity | null {
  if (explicit?.name) {
    return {
      ...explicit,
      avatarUrl: explicit.avatarUrl || (explicit.email ? getStoredStudentAvatar(explicit.email) : undefined)
    };
  }
  if (typeof window === 'undefined') return explicit || null;
  try {
    const profile = getStoredLocalProfile();
    if (!profile) return null;
    return {
      name: profile.name,
      email: profile.email,
      avatarUrl: profile.avatarUrl || getStoredStudentAvatar(profile.email),
      accountType: profile.accountType,
      tipo_usuario: profile.tipo_usuario,
      schoolOrPrep: profile.schoolOrPrep,
      targetGoal: profile.targetGoal,
      technicalCourse: profile.technicalCourse
    };
  } catch {
    return null;
  }
}

interface ParsedFallbackContent {
  overview?: string;
  points: BetronSummaryPoint[];
  examTip?: string;
  plainSections: Array<{ heading?: string; bodyLines: string[] }>;
}

function parseNotesTextToStructured(notesText: string): ParsedFallbackContent {
  const lines = String(notesText || '').split('\n');
  const points: BetronSummaryPoint[] = [];
  const plainSections: Array<{ heading?: string; bodyLines: string[] }> = [];
  let overview: string | undefined;
  let examTip: string | undefined;
  let currentHeading: string | undefined;
  let currentBody: string[] = [];

  const flushPlain = () => {
    if (currentHeading || currentBody.length > 0) {
      plainSections.push({ heading: currentHeading, bodyLines: currentBody });
      currentHeading = undefined;
      currentBody = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // Detecta item numerado no formato "1. Título: detalhe"
    const numberedMatch = line.match(/^(?:\*\*)?(\d{1,2})\.\s+([^:]{3,80}):\s*(.+)$/);
    if (numberedMatch) {
      flushPlain();
      points.push({
        heading: numberedMatch[2].replace(/\*\*/g, '').trim(),
        detail: numberedMatch[3].replace(/\*\*/g, '').trim()
      });
      continue;
    }

    if (/^dica\s*(?:de\s*prova|de\s*estudo)?\s*:/i.test(line)) {
      flushPlain();
      examTip = line.replace(/^dica\s*(?:de\s*prova|de\s*estudo)?\s*:\s*/i, '').replace(/\*\*/g, '').trim();
      continue;
    }

    if (/^vis[aã]o\s*geral\s*:/i.test(line)) {
      flushPlain();
      overview = line.replace(/^vis[aã]o\s*geral\s*:\s*/i, '').replace(/\*\*/g, '').trim();
      continue;
    }

    const isHeading =
      line.startsWith('###') ||
      line.startsWith('##') ||
      (line.endsWith(':') && line.length <= 75);

    if (isHeading) {
      flushPlain();
      currentHeading = line.replace(/^[#\-•*\s]+/, '').replace(/\*\*/g, '').replace(/:$/, '').trim();
    } else {
      currentBody.push(line.replace(/\*\*/g, ''));
    }
  }
  flushPlain();

  return { overview, points, examTip, plainSections };
}

/**
 * Utilitário Oficial do Betron para Geração de PDFs de Anotações e Resumos
 * Gera um PDF editorial estruturado no padrão visual EducaTron + CETI,
 * com a logo oficial, foto do estudante e seções organizadas.
 */
export function createNotesPdfDocument(
  options: NotesPdfOptions,
  assets?: PdfHeaderAssets
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const resolvedStudent = resolveDefaultStudentIdentity(options.student);

  const ensureSpace = (currentY: number, neededHeight: number): number => {
    if (currentY + neededHeight > pageHeight - 20) {
      doc.addPage();
      return 18;
    }
    return currentY;
  };

  let cursorY = drawPdfInstitutionalHeader(doc, {
    documentTitle: options.topic || 'Resumo Estruturado de Estudos',
    documentSubtitle: 'Material de Estudo e Resumo Organizado pelo EducaTron',
    documentCode: `Fonte: ${options.source || 'Assistente Betron'}`,
    extraMetaLabel: options.subject ? 'Disciplina' : undefined,
    extraMetaValue: options.subject || undefined,
    student: resolvedStudent,
    assets,
    margin
  });

  const parsed = parseNotesTextToStructured(options.notesText);
  const overview = (options.overview || parsed.overview || '').trim();
  const points =
    Array.isArray(options.keyPoints) && options.keyPoints.length > 0
      ? options.keyPoints
      : parsed.points;
  const examTip = (options.examTip || parsed.examTip || '').trim();

  // 1. Caixa de Visão Geral
  if (overview) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const overviewLines = doc.splitTextToSize(sanitizePdfText(overview), contentWidth - 10);
    const boxH = overviewLines.length * 4.5 + 11;
    cursorY = ensureSpace(cursorY, boxH + 4);

    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, cursorY, contentWidth, boxH, 2.2, 2.2, 'FD');

    doc.setFillColor(37, 99, 235);
    doc.rect(margin, cursorY, 1.8, boxH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(29, 78, 216);
    doc.text('VISÃO GERAL DO CONTEÚDO', margin + 5, cursorY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(overviewLines, margin + 5, cursorY + 10);

    cursorY += boxH + 6;
  }

  // 2. Pontos Essenciais em Cartões Numerados Organizados
  if (points.length > 0) {
    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(16, 185, 129);
    doc.rect(margin, cursorY - 3.3, 1.8, 4.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('PONTOS ESSENCIAIS DO CONTEÚDO', margin + 4, cursorY);
    cursorY += 5.5;

    points.forEach((pt, idx) => {
      const headingText = sanitizePdfText(pt.heading || `Tópico ${idx + 1}`);
      const detailText = sanitizePdfText(pt.detail || '');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      const headingLines = doc.splitTextToSize(headingText, contentWidth - 18);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      const detailLines = detailText
        ? doc.splitTextToSize(detailText, contentWidth - 18)
        : [];

      const cardH = Math.max(
        13,
        headingLines.length * 4.5 + detailLines.length * 4.3 + (detailLines.length > 0 ? 7.5 : 5)
      );

      cursorY = ensureSpace(cursorY, cardH + 3);

      // Cartão limpo branco/cinza suave com badge numérico
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.32);
      doc.roundedRect(margin, cursorY, contentWidth, cardH, 2.2, 2.2, 'FD');

      // Badge numérica
      doc.setFillColor(236, 253, 245);
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(margin + 3.2, cursorY + 3.2, 7.2, 6.2, 1.4, 1.4, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(4, 120, 87);
      doc.text(String(idx + 1).padStart(2, '0'), margin + 6.8, cursorY + 7.4, {
        align: 'center'
      });

      const textX = margin + 13.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(15, 23, 42);
      doc.text(headingLines, textX, cursorY + 7.2);

      if (detailLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(51, 65, 85);
        doc.text(detailLines, textX, cursorY + 7.2 + headingLines.length * 4.5 + 1);
      }

      cursorY += cardH + 3.2;
    });

    cursorY += 2;
  }

  // 3. Seções de texto livre / notas adicionais (quando não estruturadas em keyPoints)
  if (points.length === 0 && parsed.plainSections.length > 0) {
    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(128, 0, 32);
    doc.rect(margin, cursorY - 3.3, 1.8, 4.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('CONTEÚDO ESTRUTURADO & ANOTAÇÕES', margin + 4, cursorY);
    cursorY += 5.5;

    for (const section of parsed.plainSections) {
      if (section.heading) {
        cursorY = ensureSpace(cursorY, 10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.8);
        doc.setTextColor(15, 23, 42);
        const headingLines = doc.splitTextToSize(sanitizePdfText(section.heading), contentWidth);
        doc.text(headingLines, margin, cursorY);
        cursorY += headingLines.length * 4.8 + 1.5;
      }

      for (const bodyLine of section.bodyLines) {
        const isBullet = bodyLine.startsWith('-') || bodyLine.startsWith('•');
        const cleanBody = sanitizePdfText(
          isBullet ? `• ${bodyLine.replace(/^[\-•\s]+/, '')}` : bodyLine
        );
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        const wrapped = doc.splitTextToSize(cleanBody, isBullet ? contentWidth - 4 : contentWidth);
        cursorY = ensureSpace(cursorY, wrapped.length * 4.5 + 2);
        doc.text(wrapped, isBullet ? margin + 3 : margin, cursorY);
        cursorY += wrapped.length * 4.5 + 1.6;
      }
      cursorY += 2;
    }
  }

  // 4. Caixa de Dica de Estudo / Prova
  if (examTip) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const tipLines = doc.splitTextToSize(sanitizePdfText(examTip), contentWidth - 10);
    const tipH = tipLines.length * 4.4 + 11;
    cursorY = ensureSpace(cursorY, tipH + 4);

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, cursorY, contentWidth, tipH, 2.2, 2.2, 'FD');

    doc.setFillColor(217, 119, 6);
    doc.rect(margin, cursorY, 1.8, tipH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(180, 83, 9);
    doc.text('DICA DE ESTUDO E PROVA', margin + 5, cursorY + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(120, 53, 15);
    doc.text(tipLines, margin + 5, cursorY + 9.8);

    cursorY += tipH + 5;
  }

  // 5. Palavras-Chave
  if (options.keyTopics && options.keyTopics.length > 0) {
    const kwText = `Palavras-chave: ${options.keyTopics.join(' | ')}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const kwLines = doc.splitTextToSize(sanitizePdfText(kwText), contentWidth - 6);
    cursorY = ensureSpace(cursorY, kwLines.length * 4 + 6);
    doc.setTextColor(100, 116, 139);
    doc.text(kwLines, margin, cursorY + 2);
  }

  drawPdfPageFooters(
    doc,
    'Resumo Estruturado pelo Betron',
    margin,
    isCetiStudentProfile(resolvedStudent)
  );
  return doc;
}

/**
 * Gera um arquivo File (PDF) pronto para ser atribuído a inputs ou estado
 */
export function generateNotesPdfFile(options: NotesPdfOptions): File {
  const doc = createNotesPdfDocument(options);
  const blob = doc.output('blob');
  const safeTitle = options.topic.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
  const fileName = `anotacoes_betron_${safeTitle}.pdf`;
  return new File([blob], fileName, { type: 'application/pdf' });
}

/**
 * Dispara o download imediato do PDF de anotações com logo EducaTron e foto do estudante
 */
export async function downloadNotesPdf(options: NotesPdfOptions): Promise<string> {
  const student = resolveDefaultStudentIdentity(options.student);
  const assets = await loadPdfBrandAssets(
    student ? { name: student.name, avatarUrl: student.avatarUrl } : undefined
  );
  const doc = createNotesPdfDocument({ ...options, student }, assets);
  const safeTitle =
    options.topic
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase() || 'resumo';
  const fileName = `resumo_educatron_${safeTitle}.pdf`;
  doc.save(fileName);
  return fileName;
}

/**
 * Modelos pré-gerados de anotações do Betron para teste em 1 clique
 */
export const BETRON_SAMPLE_NOTES = [
  {
    topic: 'Física: Termodinâmica & Ciclo de Carnot',
    summary: '1ª Lei (ΔU = Q - W), transformações gasosas fundamentais e rendimento de Carnot.',
    notesText: `Anotações Oficiais de Termodinâmica:
1. Primeira Lei da Termodinâmica: ΔU = Q - W (Princípio da Conservação de Energia aplicado a sistemas térmicos).
2. Expansão Gasosa: Se o gás sofre expansão (ΔV > 0), ele realiza trabalho no meio externo (W > 0).
3. Compressão Gasosa: Se o gás é comprimido (ΔV < 0), o meio realiza trabalho sobre o gás (W < 0).
4. Transformação Isotérmica: Temperatura constante (ΔT = 0). A energia interna não muda (ΔU = 0), logo Q = W.
5. Transformação Isovolumétrica (Isocórica): Volume constante (ΔV = 0), trabalho nulo (W = 0), logo ΔU = Q.
6. Transformação Adiabática: Não há troca de calor com o meio externo (Q = 0), logo ΔU = -W. Uma expansão rápida esfria o gás.
7. Segunda Lei da Termodinâmica: É impossível construir uma máquina que converta integralmente todo o calor recebido em trabalho em um ciclo.
8. Ciclo de Carnot: Determina o rendimento térmico máximo teórico: η = 1 - (T_fria / T_quente). As temperaturas devem estar em Kelvin.`
  },
  {
    topic: 'Química: Eletroquímica & Pilha de Daniell',
    summary: 'Conceitos de oxidação, redução, polo positivo/negativo e cálculo da ddp.',
    notesText: `Resumo de Eletroquímica e Pilhas:
1. Reações de Oxirredução (Redox): Oxidação perde elétrons (aumento de nox); Redução ganha elétrons (diminuição de nox).
2. Mnemônico Oficial: Vogal com Vogal (Ânodo = Oxidação); Consoante com Consoante (Cátodo = Redução).
3. Ânodo na Pilha: Polo Negativo (-) onde os elétrons saem e a placa metálica sofre desgaste.
4. Cátodo na Pilha: Polo Positivo (+) onde os elétrons chegam e ocorre deposição metálica.
5. Ponte Salina: Mantém a neutralidade elétrica das cubas eletrolíticas permitindo a migração de íons.
6. Diferença de Potencial Padrão (ddp): ΔE° = E°red(maior) - E°red(menor). Sempre positivo em pilhas espontâneas.`
  }
];
