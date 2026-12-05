import { jsPDF } from 'jspdf';
import { AccountType, UserCategoryType } from '../types';
import { formatLocalDate, formatLocalTime } from '../utils/dateTime';
import { isCetiStudentProfile } from './localStorageDb';
import { databaseService } from './databaseService';

export const EDUCATRON_LOGO_PATH = '/assets/aistudio/EducaTron_20261106_183708_0000_599fc3a8.png';
export const EDUCATRON_DARK_LOGO_PATH = '/assets/aistudio/EducaTron_20261130_142427_0000_b5f579de.png';

export interface PdfStudentIdentity {
  name: string;
  email?: string;
  avatarUrl?: string;
  accountType?: AccountType;
  tipo_usuario?: UserCategoryType;
  schoolOrPrep?: string;
  targetGoal?: string;
  technicalCourse?: string;
  civilName?: string;
  socialName?: string;
}

export interface PdfHeaderAssets {
  logoDataUrl?: string | null;
  studentAvatarDataUrl?: string | null;
}

let cachedLogoDataUrl: string | null | undefined;
let logoLoadPromise: Promise<string | null> | null = null;

function getStudentInitials(name: string): string {
  const parts = String(name || 'AL')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImageElement(src: string, timeoutMs = 2500): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * Carrega a logo oficial do EducaTron como PNG de alta resolução com moldura arredondada
 * idêntica ao CetiBrandMark exibido na interface do aplicativo.
 */
export async function preloadEducaTronLogoDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  if (cachedLogoDataUrl !== undefined) {
    return cachedLogoDataUrl;
  }
  if (logoLoadPromise) {
    return logoLoadPromise;
  }

  logoLoadPromise = (async () => {
    const img = await loadImageElement(EDUCATRON_LOGO_PATH);
    if (!img) {
      cachedLogoDataUrl = null;
      return null;
    }

    try {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        cachedLogoDataUrl = null;
        return null;
      }

      // Fundo branco + moldura arredondada dourada sutil (como no Navbar / CetiBrandMark)
      drawRoundedRectPath(ctx, 2, 2, size - 4, size - 4, 46);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.stroke();

      // Recorta imagem internamente mantendo proporção cover
      ctx.save();
      drawRoundedRectPath(ctx, 10, 10, size - 20, size - 20, 38);
      ctx.clip();

      const iw = img.naturalWidth || img.width || size;
      const ih = img.naturalHeight || img.height || size;
      const innerSize = size - 20;
      const scale = Math.max(innerSize / iw, innerSize / ih);
      const drawW = iw * scale;
      const drawH = ih * scale;
      const dx = 10 + (innerSize - drawW) / 2;
      const dy = 10 + (innerSize - drawH) / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      cachedLogoDataUrl = canvas.toDataURL('image/png');
      return cachedLogoDataUrl;
    } catch {
      cachedLogoDataUrl = null;
      return null;
    }
  })();

  return logoLoadPromise;
}

/**
 * Converte a foto do estudante (ou gera o avatar oficial em burgundy com iniciais)
 * em PNG quadrado com cantos arredondados e enquadramento centralizado (object-cover),
 * exatamente como aparece no componente StudentAvatar.
 */
export async function prepareStudentAvatarForPdf(options: {
  name: string;
  avatarUrl?: string;
}): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const size = 240;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const drawFrameBorder = () => {
    drawRoundedRectPath(ctx, 3, 3, size - 6, size - 6, 44);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(155, 17, 30, 0.35)';
    ctx.stroke();
  };

  if (options.avatarUrl) {
    const img = await loadImageElement(options.avatarUrl, 2000);
    if (img) {
      try {
        ctx.save();
        drawRoundedRectPath(ctx, 6, 6, size - 12, size - 12, 40);
        ctx.clip();

        const iw = img.naturalWidth || img.width || size;
        const ih = img.naturalHeight || img.height || size;
        const inner = size - 12;
        const scale = Math.max(inner / iw, inner / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        const dx = 6 + (inner - drawW) / 2;
        const dy = 6 + (inner - drawH) / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();

        // Borda branca interna + anel burgundy externo igual ao StudentAvatar
        drawRoundedRectPath(ctx, 6, 6, size - 12, size - 12, 40);
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        drawFrameBorder();

        return canvas.toDataURL('image/png');
      } catch {
        // Fallback para iniciais
      }
    }
  }

  // Fallback idêntico ao StudentAvatar sem foto: gradiente burgundy + iniciais brancas
  ctx.save();
  drawRoundedRectPath(ctx, 6, 6, size - 12, size - 12, 40);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#9b111e');
  grad.addColorStop(1, '#550015');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  drawFrameBorder();

  const initials = getStudentInitials(options.name);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, size / 2, size / 2 + 4);

  return canvas.toDataURL('image/png');
}

export async function loadPdfBrandAssets(student?: {
  name?: string;
  avatarUrl?: string;
}): Promise<PdfHeaderAssets> {
  const [logoDataUrl, studentAvatarDataUrl] = await Promise.all([
    preloadEducaTronLogoDataUrl(),
    prepareStudentAvatarForPdf({
      name: student?.name || 'Estudante',
      avatarUrl: student?.avatarUrl
    })
  ]);

  return { logoDataUrl, studentAvatarDataUrl };
}

if (typeof window !== 'undefined') {
  void preloadEducaTronLogoDataUrl();
}

export function sanitizePdfText(value: string): string {
  return String(value || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2022/g, '|')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function drawPdfEducaTronLogoFallback(
  doc: jsPDF,
  x: number,
  y: number,
  size: number
) {
  const half = size / 2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, size, size, 2.2, 2.2, 'FD');

  doc.setFillColor(128, 0, 32);
  doc.roundedRect(x + 1, y + 1, half - 1.2, half - 1.2, 0.8, 0.8, 'F');
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(x + half + 0.2, y + 1, half - 1.2, half - 1.2, 0.8, 0.8, 'F');
  doc.setFillColor(234, 179, 8);
  doc.roundedRect(x + 1, y + half + 0.2, half - 1.2, half - 1.2, 0.8, 0.8, 'F');
  doc.setFillColor(22, 163, 74);
  doc.roundedRect(x + half + 0.2, y + half + 0.2, half - 1.2, half - 1.2, 0.8, 0.8, 'F');

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(x + 2.4, y + 2.4, size - 4.8, size - 4.8, 1.4, 1.4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('ET', x + half, y + half + 1.1, { align: 'center' });
}

export function drawPdfStudentAvatarFallback(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  name: string
) {
  doc.setFillColor(155, 17, 30);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(x, y, size, size, 2.8, 2.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(getStudentInitials(name), x + size / 2, y + size / 2 + 1.5, { align: 'center' });
}

/**
 * Desenha o cabeçalho institucional EducaTron + CETI com a logo oficial,
 * faixa de cores e o cartão de identificação com a foto do estudante.
 * Retorna o cursorY posicionado abaixo do cabeçalho.
 */
export function drawPdfInstitutionalHeader(
  doc: jsPDF,
  options: {
    documentTitle: string;
    documentSubtitle: string;
    documentCode: string;
    issuedAt?: Date;
    student?: PdfStudentIdentity | null;
    extraMetaLabel?: string;
    extraMetaValue?: string;
    assets?: PdfHeaderAssets;
    margin?: number;
  }
): number {
  const margin = options.margin ?? 16;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  const issuedAt = options.issuedAt || new Date();
  let cursorY = 14;

  // 1. Faixa mesclada EducaTron + CETI (Burgundy, Azul, Amarelo, Verde)
  const stripeWidth = contentWidth / 4;
  doc.setFillColor(128, 0, 32);
  doc.rect(margin, cursorY, stripeWidth, 1.8, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(margin + stripeWidth, cursorY, stripeWidth, 1.8, 'F');
  doc.setFillColor(234, 179, 8);
  doc.rect(margin + stripeWidth * 2, cursorY, stripeWidth, 1.8, 'F');
  doc.setFillColor(22, 163, 74);
  doc.rect(margin + stripeWidth * 3, cursorY, stripeWidth, 1.8, 'F');
  cursorY += 5.5;

  // 2. Logo EducaTron + Marca + Bloco de Emissão
  const logoSize = 13.5;
  if (options.assets?.logoDataUrl) {
    try {
      doc.addImage(options.assets.logoDataUrl, 'PNG', margin, cursorY, logoSize, logoSize);
    } catch {
      drawPdfEducaTronLogoFallback(doc, margin, cursorY, logoSize);
    }
  } else {
    drawPdfEducaTronLogoFallback(doc, margin, cursorY, logoSize);
  }

  const isCetiStudent = isCetiStudentProfile(options.student);
  const brandX = margin + logoSize + 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(128, 0, 32);
  doc.text('EducaTron', brandX, cursorY + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  doc.text(
    isCetiStudent
      ? 'CETI GOVERNADOR ALBERTO TAVARES SILVA'
      : 'SISTEMA DE ESTUDOS E SIMULADOS',
    brandX,
    cursorY + 9.2
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(100, 116, 139);
  doc.text(sanitizePdfText(options.documentSubtitle), brandX, cursorY + 13);

  // Caixa discreta de metadados à direita
  const metaBoxW = 54;
  const metaBoxX = pageWidth - margin - metaBoxW;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(metaBoxX, cursorY, metaBoxW, 13.5, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Emissão: ${formatLocalDate(issuedAt)} · ${formatLocalTime(issuedAt)}`,
    pageWidth - margin - 3,
    cursorY + 4.6,
    { align: 'right' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(sanitizePdfText(options.documentCode), pageWidth - margin - 3, cursorY + 9, {
    align: 'right'
  });
  if (options.extraMetaValue) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 163, 74);
    doc.text(
      sanitizePdfText(`${options.extraMetaLabel ? `${options.extraMetaLabel}: ` : ''}${options.extraMetaValue}`),
      pageWidth - margin - 3,
      cursorY + 12.2,
      { align: 'right' }
    );
  }

  cursorY += 17;

  // Linha divisória elegante + Título do Documento
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(sanitizePdfText(options.documentTitle), contentWidth);
  doc.text(titleLines, margin, cursorY);
  cursorY += titleLines.length * 5.4 + 2.5;

  // 3. Cartão de Identificação do Estudante (com Foto do Aluno + Dados Organizados)
  const studentName = options.student?.name || 'Estudante';
  const cardH = 21;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, cursorY, contentWidth, cardH, 2.5, 2.5, 'FD');

  const avatarSize = 15.5;
  const avatarX = margin + 3;
  const avatarY = cursorY + (cardH - avatarSize) / 2;

  if (options.assets?.studentAvatarDataUrl) {
    try {
      doc.addImage(
        options.assets.studentAvatarDataUrl,
        'PNG',
        avatarX,
        avatarY,
        avatarSize,
        avatarSize
      );
    } catch {
      drawPdfStudentAvatarFallback(doc, avatarX, avatarY, avatarSize, studentName);
    }
  } else {
    drawPdfStudentAvatarFallback(doc, avatarX, avatarY, avatarSize, studentName);
  }

  const infoStartX = avatarX + avatarSize + 4.5;
  const infoTotalW = contentWidth - (avatarSize + 10);
  const colW = infoTotalW / 3;

  const drawCol = (
    idx: number,
    label: string,
    main: string,
    sub?: string,
    accentColor?: [number, number, number],
    subColor?: [number, number, number]
  ) => {
    const x = infoStartX + idx * colW;
    const maxW = colW - 3;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(148, 163, 184);
    doc.text(label.toUpperCase(), x, cursorY + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    if (accentColor) {
      doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    const mainLines = doc.splitTextToSize(sanitizePdfText(main), maxW);
    doc.text(mainLines.slice(0, 2), x, cursorY + 9.4);

    if (sub) {
      doc.setFont('helvetica', subColor ? 'bold' : 'normal');
      doc.setFontSize(6.8);
      if (subColor) {
        doc.setTextColor(subColor[0], subColor[1], subColor[2]);
      } else {
        doc.setTextColor(100, 116, 139);
      }
      const subLines = doc.splitTextToSize(sanitizePdfText(sub), maxW);
      doc.text(subLines.slice(0, 1), x, cursorY + 17.4);
    }
  };

  const studentCourseDisplay =
    options.student?.technicalCourse &&
    options.student.technicalCourse.toLowerCase() !== 'externo'
      ? options.student.technicalCourse
      : undefined;

  const courseHex = studentCourseDisplay
    ? databaseService.getCourseColorSync(studentCourseDisplay)
    : '';
  const parseHexRgb = (hex: string): [number, number, number] | null => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
    if (!m) return null;
    return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  };
  const courseRgb = courseHex ? parseHexRgb(courseHex) : null;

  drawCol(
    0,
    'Estudante',
    studentName,
    studentCourseDisplay || options.student?.email,
    undefined,
    studentCourseDisplay && courseRgb ? courseRgb : undefined
  );
  drawCol(
    1,
    isCetiStudent ? 'Instituição' : 'Perfil de Acesso',
    isCetiStudent
      ? options.student?.schoolOrPrep || 'CETI Gov. Alberto Tavares Silva'
      : 'Estudante Externo',
    options.student?.email && studentCourseDisplay ? options.student.email : undefined
  );
  drawCol(
    2,
    'Objetivo do Estudante',
    options.student?.targetGoal || 'ENEM & Vestibulares',
    undefined,
    [4, 120, 87]
  );

  cursorY += cardH + 6;
  return cursorY;
}

export function drawPdfPageFooters(
  doc: jsPDF,
  documentLabel: string,
  margin = 16,
  isCetiStudent = false
) {
  const pageCount = (doc.internal as any).getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 13.5, pageWidth - margin, pageHeight - 13.5);

    // Pequenos pontos da paleta EducaTron
    doc.setFillColor(128, 0, 32);
    doc.circle(margin + 1, pageHeight - 9.2, 0.9, 'F');
    doc.setFillColor(37, 99, 235);
    doc.circle(margin + 3.6, pageHeight - 9.2, 0.9, 'F');
    doc.setFillColor(234, 179, 8);
    doc.circle(margin + 6.2, pageHeight - 9.2, 0.9, 'F');
    doc.setFillColor(22, 163, 74);
    doc.circle(margin + 8.8, pageHeight - 9.2, 0.9, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(100, 116, 139);
    const footerBrand = isCetiStudent
      ? `EducaTron · CETI Gov. Alberto Tavares Silva — ${documentLabel}`
      : `EducaTron — ${documentLabel}`;
    doc.text(
      sanitizePdfText(footerBrand),
      margin + 12,
      pageHeight - 8.5
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - margin, pageHeight - 8.5, {
      align: 'right'
    });
  }
}
