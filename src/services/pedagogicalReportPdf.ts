import { jsPDF } from 'jspdf';
import { EssayCorrectionResult, ExamAttempt, PhotoCorrectionRecord, UserProfile } from '../types';
import { formatEssayCorrectedAt, formatLocalDateTime } from '../utils/dateTime';
import {
  drawPdfInstitutionalHeader,
  drawPdfPageFooters,
  loadPdfBrandAssets,
  PdfHeaderAssets,
  sanitizePdfText
} from './pdfBrandAssets';
import { isCetiStudentProfile } from './localStorageDb';

export interface CriticalTopicSummary {
  topic: string;
  subject: string;
  errors: number;
  total: number;
  accuracyRate: number;
  errorRate: number;
}

export interface PedagogicalReportPdfOptions {
  userProfile: UserProfile;
  attempts: ExamAttempt[];
  essays: EssayCorrectionResult[];
  photoCorrections?: PhotoCorrectionRecord[];
  criticalTopics: CriticalTopicSummary[];
  avgScore: number;
  totalExams: number;
  totalEssays: number;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  totalHours: string;
  avgTimeFormatted: string;
  issuedAt?: Date;
}

export function createPedagogicalReportPdfDocument(
  options: PedagogicalReportPdfOptions,
  assets?: PdfHeaderAssets
): jsPDF {
  const {
    userProfile,
    attempts,
    essays,
    photoCorrections = [],
    criticalTopics,
    avgScore,
    totalExams,
    totalEssays,
    totalQuestionsAnswered,
    totalCorrectAnswers,
    totalHours,
    avgTimeFormatted
  } = options;
  const totalPhotoCorrections = photoCorrections.length;
  const issuedAt = options.issuedAt || new Date();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const ensureSpace = (currentY: number, neededHeight: number): number => {
    if (currentY + neededHeight > pageHeight - 20) {
      doc.addPage();
      return 18;
    }
    return currentY;
  };

  const reportId = `#ET-${(userProfile.id || 'ALUNO').toUpperCase()}-${issuedAt.getFullYear()}`;
  let cursorY = drawPdfInstitutionalHeader(doc, {
    documentTitle: 'Relatório Individual de Desempenho e Diagnóstico Pedagógico',
    documentSubtitle: 'Documento Oficial para Orientação Educacional e Conselho de Aprendizagem',
    documentCode: `Relatório ${reportId}`,
    issuedAt,
    student: {
      name: userProfile.name,
      email: userProfile.email,
      avatarUrl: userProfile.avatarUrl,
      accountType: userProfile.accountType,
      tipo_usuario: userProfile.tipo_usuario,
      schoolOrPrep: userProfile.schoolOrPrep,
      targetGoal: userProfile.targetGoal,
      technicalCourse: userProfile.technicalCourse,
      civilName: userProfile.civilName,
      socialName: userProfile.socialName
    },
    assets,
    margin
  });

  // Faixa de 3 Cards KPI organizados (espelhando o painel do Módulo 4)
  const kpiGap = 4;
  const kpiW = (contentWidth - kpiGap * 2) / 3;
  const kpiH = 16.5;

  const kpis: Array<{
    label: string;
    value: string;
    sub: string;
    bg: [number, number, number];
    border: [number, number, number];
    accent: [number, number, number];
  }> = [
    {
      label: 'SIMULADOS, FOTOS & REDAÇÕES',
      value: `${totalExams} provas | ${totalPhotoCorrections} fotos | ${totalEssays} red.`,
      sub: 'Avaliações e correções concluídas',
      bg: [239, 246, 255],
      border: [191, 219, 254],
      accent: [29, 78, 216]
    },
    {
      label: 'APROVEITAMENTO GERAL',
      value: `${avgScore}% (${totalCorrectAnswers}/${totalQuestionsAnswered})`,
      sub: 'Acertos sobre questões',
      bg: [236, 253, 245],
      border: [167, 243, 208],
      accent: [4, 120, 87]
    },
    {
      label: 'DEDICAÇÃO & RITMO',
      value: `${userProfile.xp ?? 0} XP | ${totalHours}h`,
      sub: `Média/questão: ${avgTimeFormatted}`,
      bg: [255, 251, 235],
      border: [253, 230, 138],
      accent: [180, 83, 9]
    }
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(kpi.bg[0], kpi.bg[1], kpi.bg[2]);
    doc.setDrawColor(kpi.border[0], kpi.border[1], kpi.border[2]);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, cursorY, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
    doc.text(kpi.label, x + 3.5, cursorY + 4.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(kpi.value), x + 3.5, cursorY + 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(kpi.sub), x + 3.5, cursorY + 14.2);
  });

  cursorY += kpiH + 7;

  const drawSectionTitle = (title: string) => {
    cursorY = ensureSpace(cursorY, 14);
    doc.setFillColor(22, 163, 74);
    doc.rect(margin, cursorY - 3.3, 1.8, 4.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(title.toUpperCase()), margin + 4, cursorY);
    cursorY += 2.2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 5;
  };

  // 1. Parecer Pedagógico Sintético
  drawSectionTitle('1. Parecer Pedagógico Sintético');

  const opinionText =
    attempts.length === 0 && totalPhotoCorrections === 0
      ? 'Perfil recém-ativado neste dispositivo. Ainda não há simulados ou correções por foto concluídos para este e-mail; conforme as avaliações forem realizadas, este parecer apresentará o diagnóstico automático de rendimento e prioridades de estudo.'
      : attempts.length === 0
      ? `O estudante realizou ${totalPhotoCorrections} correção(ões) orientada(s) por foto no Módulo 5. ${userProfile.diagnosticHighlights.criticalAction}`
      : `O estudante completou ${totalExams} simulado(s) com aproveitamento médio de ${avgScore}%${totalPhotoCorrections > 0 ? ` e ${totalPhotoCorrections} correção(ões) orientada(s) por foto` : ''}. ${userProfile.diagnosticHighlights.criticalAction}`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  const opinionLines = doc.splitTextToSize(sanitizePdfText(opinionText), contentWidth - 8);
  const opinionBoxH = opinionLines.length * 4.4 + 6;
  cursorY = ensureSpace(cursorY, opinionBoxH + 4);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, cursorY - 2, contentWidth, opinionBoxH, 2, 2, 'FD');
  doc.setFillColor(16, 185, 129);
  doc.rect(margin, cursorY - 2, 1.4, opinionBoxH, 'F');

  doc.setTextColor(51, 65, 85);
  doc.text(opinionLines, margin + 4.5, cursorY + 3);
  cursorY += opinionBoxH + 5;

  // 2. Matriz de Tópicos Prioritários para Revisão
  drawSectionTitle('2. Matriz de Tópicos Prioritários para Revisão');

  if (criticalTopics.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Nenhum tópico avaliado até o momento.', margin, cursorY);
    cursorY += 8;
  } else {
    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, cursorY - 3.8, contentWidth, 7, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text('Conteúdo / Disciplina', margin + 3, cursorY + 0.6);
    doc.text('Acerto', margin + 74, cursorY + 0.6);
    doc.text('Status', margin + 91, cursorY + 0.6);
    doc.text('Ação Recomendada', margin + 115, cursorY + 0.6);
    cursorY += 6.2;

    criticalTopics.slice(0, 8).forEach((item, rowIdx) => {
      const statusLabel =
        item.accuracyRate < 50
          ? 'Crítico'
          : item.accuracyRate < 70
          ? 'Atenção'
          : 'Consolidado';
      const actionText =
        item.accuracyRate < 70
          ? `Praticar ${item.topic} nas Atividades e revisar questões comentadas.`
          : `Manter revisões espaçadas em ${item.topic}.`;

      const topicLines = doc.splitTextToSize(
        sanitizePdfText(`${item.topic} (${item.subject})`),
        67
      );
      const actionLines = doc.splitTextToSize(sanitizePdfText(actionText), contentWidth - 118);
      const rowLines = Math.max(topicLines.length, actionLines.length, 1);
      const rowHeight = rowLines * 4 + 3.5;

      cursorY = ensureSpace(cursorY, rowHeight + 2);

      if (rowIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, cursorY - 3, contentWidth, rowHeight, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      doc.text(topicLines, margin + 3, cursorY + 0.5);

      if (item.accuracyRate < 50) doc.setTextColor(220, 38, 38);
      else if (item.accuracyRate < 70) doc.setTextColor(217, 119, 6);
      else doc.setTextColor(22, 163, 74);
      doc.text(`${item.accuracyRate}%`, margin + 74, cursorY + 0.5);
      doc.text(statusLabel, margin + 91, cursorY + 0.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.7);
      doc.setTextColor(71, 85, 105);
      doc.text(actionLines, margin + 115, cursorY + 0.5);

      cursorY += rowHeight;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, cursorY - 2.6, pageWidth - margin, cursorY - 2.6);
    });
    cursorY += 4;
  }

  // 3. Histórico de Avaliações Submetidas
  drawSectionTitle('3. Histórico de Avaliações Submetidas');

  if (attempts.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Nenhuma avaliação registrada para este e-mail.', margin, cursorY);
    cursorY += 8;
  } else {
    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, cursorY - 3.8, contentWidth, 7, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text('Simulado', margin + 3, cursorY + 0.6);
    doc.text('Categoria', margin + 74, cursorY + 0.6);
    doc.text('Data e Horário', margin + 110, cursorY + 0.6);
    doc.text('Nota', margin + 146, cursorY + 0.6);
    doc.text('Taxa', margin + 164, cursorY + 0.6);
    cursorY += 6.2;

    attempts.slice(0, 15).forEach((att, rowIdx) => {
      const titleLines = doc.splitTextToSize(sanitizePdfText(att.examTitle), 67);
      const rowHeight = Math.max(titleLines.length, 1) * 4 + 3.5;
      cursorY = ensureSpace(cursorY, rowHeight + 2);

      if (rowIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, cursorY - 3, contentWidth, rowHeight, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      doc.text(titleLines, margin + 3, cursorY + 0.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(att.category), margin + 74, cursorY + 0.5);
      doc.text(sanitizePdfText(formatLocalDateTime(att.date)), margin + 110, cursorY + 0.5);
      doc.text(`${att.score} / ${att.totalQuestions}`, margin + 146, cursorY + 0.5);

      doc.setFont('helvetica', 'bold');
      if (att.percentage >= 75) doc.setTextColor(22, 163, 74);
      else if (att.percentage >= 50) doc.setTextColor(217, 119, 6);
      else doc.setTextColor(220, 38, 38);
      doc.text(`${att.percentage}%`, margin + 164, cursorY + 0.5);

      cursorY += rowHeight;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, cursorY - 2.6, pageWidth - margin, cursorY - 2.6);
    });
    cursorY += 4;
  }

  // 4. Desempenho em Redações (se houver)
  if (essays.length > 0) {
    drawSectionTitle('4. Desempenho em Redações');

    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, cursorY - 3.8, contentWidth, 7, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text('Tema da Redação', margin + 3, cursorY + 0.6);
    doc.text('Modelo / Data e Horário', margin + 102, cursorY + 0.6);
    doc.text('Pontuação', margin + 154, cursorY + 0.6);
    cursorY += 6.2;

    essays.slice(0, 8).forEach((essay, rowIdx) => {
      const themeLines = doc.splitTextToSize(sanitizePdfText(essay.theme), 94);
      const rowHeight = Math.max(themeLines.length, 1) * 4 + 3.5;
      cursorY = ensureSpace(cursorY, rowHeight + 2);

      if (rowIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, cursorY - 3, contentWidth, rowHeight, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      doc.text(themeLines, margin + 3, cursorY + 0.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(71, 85, 105);
      doc.text(
        sanitizePdfText(`${essay.examModel} - ${formatEssayCorrectedAt(essay)}`),
        margin + 102,
        cursorY + 0.5
      );

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 163, 74);
      doc.text(`${essay.totalScore} / ${essay.maxTotalScore || 1000}`, margin + 154, cursorY + 0.5);

      cursorY += rowHeight;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, cursorY - 2.6, pageWidth - margin, cursorY - 2.6);
    });
    cursorY += 4;
  }

  // 5. Correções Orientadas por Foto — Módulo 5 (se houver)
  if (photoCorrections.length > 0) {
    drawSectionTitle('5. Correções Orientadas por Foto (Caderno / Livro)');

    cursorY = ensureSpace(cursorY, 12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(margin, cursorY - 3.8, contentWidth, 7, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(255, 255, 255);
    doc.text('Atividade / Disciplina', margin + 3, cursorY + 0.6);
    doc.text('Data', margin + 102, cursorY + 0.6);
    doc.text('Questões', margin + 136, cursorY + 0.6);
    doc.text('Acerto', margin + 162, cursorY + 0.6);
    cursorY += 6.2;

    photoCorrections.slice(0, 10).forEach((pc, rowIdx) => {
      const titleLines = doc.splitTextToSize(
        sanitizePdfText(`${pc.activityTitle} (${pc.subject})`),
        94
      );
      const rowHeight = Math.max(titleLines.length, 1) * 4 + 3.5;
      cursorY = ensureSpace(cursorY, rowHeight + 2);

      if (rowIdx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, cursorY - 3, contentWidth, rowHeight, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.9);
      doc.setTextColor(30, 41, 59);
      doc.text(titleLines, margin + 3, cursorY + 0.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(pc.correctedAt || ''), margin + 102, cursorY + 0.5);
      doc.text(`${pc.correctCount}/${pc.totalQuestions}`, margin + 136, cursorY + 0.5);

      doc.setFont('helvetica', 'bold');
      if (pc.accuracyPct >= 70) doc.setTextColor(22, 163, 74);
      else if (pc.accuracyPct >= 50) doc.setTextColor(217, 119, 6);
      else doc.setTextColor(220, 38, 38);
      doc.text(`${pc.accuracyPct}%`, margin + 162, cursorY + 0.5);

      cursorY += rowHeight;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(margin, cursorY - 2.6, pageWidth - margin, cursorY - 2.6);
    });
    cursorY += 4;
  }

  // Bloco Oficial de Assinaturas (Aluno, Coordenador Pedagógico e Secretário — sem nomes abaixo das linhas)
  cursorY = ensureSpace(cursorY, 38);
  cursorY = Math.max(cursorY + 10, pageHeight - 48);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.line(margin, cursorY - 6, pageWidth - margin, cursorY - 6);

  const signatures = [
    'Assinatura do Aluno',
    'Assinatura do Coordenador Pedagógico',
    'Assinatura do Secretário'
  ];
  const sigColWidth = contentWidth / 3;
  const sigLineY = cursorY + 12;

  signatures.forEach((roleLabel, idx) => {
    const colStart = margin + idx * sigColWidth;
    const lineStart = colStart + 4;
    const lineEnd = colStart + sigColWidth - 4;
    const center = (lineStart + lineEnd) / 2;

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.4);
    doc.line(lineStart, sigLineY, lineEnd, sigLineY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.7);
    doc.setTextColor(30, 41, 59);
    doc.text(roleLabel, center, sigLineY + 5, { align: 'center' });
  });

  drawPdfPageFooters(
    doc,
    'Relatório Pedagógico Oficial',
    margin,
    isCetiStudentProfile(userProfile)
  );
  return doc;
}

export async function downloadPedagogicalReportPdf(
  options: PedagogicalReportPdfOptions
): Promise<string> {
  const assets = await loadPdfBrandAssets({
    name: options.userProfile.name,
    avatarUrl: options.userProfile.avatarUrl
  });
  const doc = createPedagogicalReportPdfDocument(options, assets);
  const safeName =
    (options.userProfile.name || 'estudante')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase() || 'estudante';
  const fileName = `relatorio_pedagogico_${safeName}.pdf`;
  doc.save(fileName);
  return fileName;
}
