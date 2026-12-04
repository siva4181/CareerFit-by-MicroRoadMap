import type { ResumeData } from '../types/careerfit';

const PAGE_WIDTH = 595.28; // A4 width in pt
const PAGE_HEIGHT = 841.89; // A4 height in pt
const MARGIN_X = 46;
const MARGIN_TOP = 46;
const MARGIN_BOTTOM = 44;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

type PdfFontKey = 'F1' | 'F2' | 'F3' | 'F4';

const WINANSI_MAP: Record<number, number> = {
  0x20ac: 0x80, // €
  0x2026: 0x85, // …
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201c: 0x93, // “
  0x201d: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x2122: 0x99, // ™
  0x00a0: 0x20, // nbsp
  0x00b7: 0xb7, // ·
};

function encodePdfString(input: string): string {
  const normalized = input.replace(/\u20B9/g, 'Rs. ').replace(/\s+/g, ' ');
  let out = '';
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    let byte = 0x20;
    if (code >= 0x20 && code <= 0x7e) {
      byte = code;
    } else if (WINANSI_MAP[code] !== undefined) {
      byte = WINANSI_MAP[code];
    } else if (code >= 0xa0 && code <= 0xff) {
      byte = code;
    } else {
      const asciiFallback = normalized[i].normalize('NFKD').replace(/[^\x20-\x7e]/g, '');
      if (asciiFallback) {
        for (let j = 0; j < asciiFallback.length; j++) {
          const ch = asciiFallback[j];
          if (ch === '\\' || ch === '(' || ch === ')') out += '\\' + ch;
          else out += ch;
        }
        continue;
      }
      byte = 0x2d; // '-' fallback
    }

    if (byte === 0x5c || byte === 0x28 || byte === 0x29) {
      out += '\\' + String.fromCharCode(byte);
    } else if (byte >= 0x80) {
      out += '\\' + byte.toString(8).padStart(3, '0');
    } else {
      out += String.fromCharCode(byte);
    }
  }
  return out;
}

function estimateCharWidth(ch: string, fontSize: number, bold: boolean): number {
  const scale = bold ? 1.05 : 1.0;
  if (ch === ' ') return fontSize * 0.28 * scale;
  if ('ilI.,:;\'!|'.includes(ch)) return fontSize * 0.27 * scale;
  if ('fjtfr-()[]'.includes(ch)) return fontSize * 0.34 * scale;
  if ('mwMW@%&'.includes(ch)) return fontSize * 0.82 * scale;
  if (ch >= 'A' && ch <= 'Z') return fontSize * 0.67 * scale;
  if (ch >= '0' && ch <= '9') return fontSize * 0.55 * scale;
  return fontSize * 0.51 * scale;
}

function estimateTextWidth(text: string, fontSize: number, bold: boolean): number {
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    width += estimateCharWidth(text[i], fontSize, bold);
  }
  return width;
}

function wrapText(text: string, maxWidth: number, fontSize: number, bold: boolean): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (estimateTextWidth(word, fontSize, bold) <= maxWidth) {
        current = word;
      } else {
        // Hard-break unusually long tokens (e.g. long URLs)
        let chunk = '';
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, fontSize, bold) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PdfCanvas {
  private pages: string[][] = [[]];
  private y = PAGE_HEIGHT - MARGIN_TOP;

  private get cmds(): string[] {
    return this.pages[this.pages.length - 1];
  }

  ensureSpace(neededPt: number) {
    if (this.y - neededPt < MARGIN_BOTTOM) {
      this.pages.push([]);
      this.y = PAGE_HEIGHT - MARGIN_TOP;
    }
  }

  moveY(deltaPt: number) {
    this.y -= deltaPt;
  }

  getY(): number {
    return this.y;
  }

  drawText(
    text: string,
    x: number,
    y: number,
    font: PdfFontKey,
    fontSize: number,
    rgb: [number, number, number] = [0.067, 0.094, 0.153]
  ) {
    if (!text) return;
    this.cmds.push(
      `BT /${font} ${fontSize.toFixed(2)} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${encodePdfString(text)}) Tj ET`
    );
  }

  drawCenteredText(
    text: string,
    font: PdfFontKey,
    fontSize: number,
    bold: boolean,
    rgb: [number, number, number]
  ) {
    const w = estimateTextWidth(text, fontSize, bold);
    const x = Math.max(MARGIN_X, (PAGE_WIDTH - w) / 2);
    this.drawText(text, x, this.y, font, fontSize, rgb);
  }

  drawLine(x1: number, y1: number, x2: number, y2: number, widthPt = 0.75, rgb: [number, number, number] = [0.85, 0.87, 0.9]) {
    this.cmds.push(
      `q ${widthPt.toFixed(2)} w ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`
    );
  }

  drawParagraph(
    text: string,
    options: {
      x?: number;
      maxWidth?: number;
      font: PdfFontKey;
      fontSize: number;
      lineHeight: number;
      bold?: boolean;
      rgb?: [number, number, number];
      bulletPrefix?: string;
    }
  ) {
    const x = options.x ?? MARGIN_X;
    const maxWidth = options.maxWidth ?? CONTENT_WIDTH;
    const bold = options.bold ?? false;
    const rgb = options.rgb ?? [0.216, 0.255, 0.318];
    const lines = wrapText(text, maxWidth, options.fontSize, bold);

    lines.forEach((line, idx) => {
      this.ensureSpace(options.lineHeight);
      if (idx === 0 && options.bulletPrefix) {
        this.drawText(options.bulletPrefix, x - 10, this.y, options.font, options.fontSize, [0.42, 0.45, 0.5]);
      }
      this.drawText(line, x, this.y, options.font, options.fontSize, rgb);
      this.y -= options.lineHeight;
    });
  }

  buildPdfBytes(options?: { watermark?: boolean }): Uint8Array {
    const encoder = new TextEncoder();
    const pageCount = this.pages.length;
    const showWatermark = options?.watermark !== false;

    // Object layout:
    // 1: Catalog
    // 2: Pages
    // 3: Font F1 (Helvetica)
    // 4: Font F2 (Helvetica-Bold)
    // 5: Font F3 (Times-Roman)
    // 6: Font F4 (Times-Bold)
    // For i in 0..pageCount-1:
    //   Page obj = 7 + i*2
    //   Content obj = 8 + i*2
    const pageIds: number[] = [];
    for (let i = 0; i < pageCount; i++) {
      pageIds.push(7 + i * 2);
    }

    const objects: string[] = [];
    objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
    objects.push(
      `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
    );
    objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
    objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);
    objects.push(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>\nendobj\n`);
    objects.push(`6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);

    const wmText = 'MicroRoadMap.com';
    const wmFontSize = 58;
    const wmWidth = estimateTextWidth(wmText, wmFontSize, true);
    const cos45 = Math.SQRT1_2;
    const sin45 = Math.SQRT1_2;
    const wmHalfH = wmFontSize * 0.3;
    const wmTx = PAGE_WIDTH / 2 - cos45 * (wmWidth / 2) + sin45 * wmHalfH;
    const wmTy = PAGE_HEIGHT / 2 - sin45 * (wmWidth / 2) - cos45 * wmHalfH;
    const watermarkCmd = `q 0.825 0.855 0.905 rg BT /F2 ${wmFontSize.toFixed(2)} Tf ${cos45.toFixed(4)} ${sin45.toFixed(4)} ${(-sin45).toFixed(4)} ${cos45.toFixed(4)} ${wmTx.toFixed(2)} ${wmTy.toFixed(2)} Tm (${encodePdfString(wmText)}) Tj ET Q`;

    for (let i = 0; i < pageCount; i++) {
      const pageId = 7 + i * 2;
      const contentId = 8 + i * 2;
      const streamBody = showWatermark
        ? [watermarkCmd, ...this.pages[i]].join('\n')
        : this.pages[i].join('\n');
      const streamLength = encoder.encode(streamBody).length;

      objects.push(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
      );
      objects.push(
        `${contentId} 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamBody}\nendstream\nendobj\n`
      );
    }

    const chunks: Uint8Array[] = [];
    const header = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
    ]);
    chunks.push(header);
    let offset = header.length;

    const offsets: number[] = [0]; // index 0 unused
    for (const objStr of objects) {
      offsets.push(offset);
      const encoded = encoder.encode(objStr);
      chunks.push(encoded);
      offset += encoded.length;
    }

    const xrefStart = offset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const tailBytes = encoder.encode(xref + trailer);
    chunks.push(tailBytes);

    const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
    const result = new Uint8Array(totalLen);
    let cursor = 0;
    for (const chunk of chunks) {
      result.set(chunk, cursor);
      cursor += chunk.length;
    }
    return result;
  }
}

export function generateResumePdfBytes(
  resume: ResumeData,
  options?: { watermark?: boolean }
): Uint8Array {
  const pdf = new PdfCanvas();
  const isClassic = resume.templateId === 'classic-ats';
  const isModern = resume.templateId === 'modern-tech';
  const isMinimal = resume.templateId === 'minimal';
  const isCampus = resume.templateId === 'one-page-campus';

  const bodyFont: PdfFontKey = isClassic ? 'F3' : 'F1';
  const boldFont: PdfFontKey = isClassic ? 'F4' : 'F2';
  const bodySize = isCampus ? 9.5 : 10;
  const lineH = isCampus ? 13.2 : 14;

  const darkText: [number, number, number] = [0.067, 0.094, 0.153];
  const bodyText: [number, number, number] = [0.216, 0.255, 0.318];
  const mutedText: [number, number, number] = [0.35, 0.39, 0.45];
  const accentColor: [number, number, number] = isModern ? [0.357, 0.275, 0.965] : darkText;

  // Header
  const fullName = resume.personalInfo.fullName?.trim() || 'Your Name';
  if (isClassic) {
    pdf.drawCenteredText(fullName, boldFont, 18, true, darkText);
  } else {
    pdf.drawText(fullName, MARGIN_X, pdf.getY(), boldFont, 18, darkText);
  }
  pdf.moveY(17);

  if (resume.personalInfo.headline?.trim()) {
    const headline = resume.personalInfo.headline.trim();
    if (isClassic) {
      pdf.drawCenteredText(headline, bodyFont, 10.5, false, mutedText);
    } else {
      pdf.drawText(headline, MARGIN_X, pdf.getY(), bodyFont, 10.5, mutedText);
    }
    pdf.moveY(14);
  }

  const contacts = [
    resume.personalInfo.email,
    resume.personalInfo.phone,
    resume.personalInfo.location,
    resume.personalInfo.linkedin,
    resume.personalInfo.githubOrPortfolio,
  ]
    .map((s) => s?.trim())
    .filter(Boolean) as string[];

  if (contacts.length > 0) {
    const contactLine = contacts.join(' · ');
    const wrappedContacts = wrapText(contactLine, CONTENT_WIDTH, 9, false);
    for (const line of wrappedContacts) {
      if (isClassic) {
        pdf.drawCenteredText(line, bodyFont, 9, false, mutedText);
      } else {
        pdf.drawText(line, MARGIN_X, pdf.getY(), bodyFont, 9, mutedText);
      }
      pdf.moveY(12);
    }
  }

  pdf.moveY(2);
  pdf.drawLine(
    MARGIN_X,
    pdf.getY() + 4,
    PAGE_WIDTH - MARGIN_X,
    pdf.getY() + 4,
    isMinimal ? 0.5 : 1.1,
    isMinimal ? [0.88, 0.9, 0.92] : [0.75, 0.78, 0.83]
  );
  pdf.moveY(14);

  const drawSectionHeading = (title: string) => {
    pdf.ensureSpace(28);
    pdf.drawText(title.toUpperCase(), MARGIN_X, pdf.getY(), boldFont, 9.5, accentColor);
    pdf.moveY(4);
    if (!isMinimal) {
      pdf.drawLine(MARGIN_X, pdf.getY(), PAGE_WIDTH - MARGIN_X, pdf.getY(), 0.6, [0.85, 0.87, 0.9]);
    }
    pdf.moveY(13);
  };

  for (const section of resume.sectionOrder) {
    if (section === 'summary' && typeof resume.summary === 'string' && resume.summary.trim()) {
      drawSectionHeading(resume.persona === 'fresher' ? 'Career Objective' : 'Professional Summary');
      pdf.drawParagraph(resume.summary, {
        font: bodyFont,
        fontSize: bodySize,
        lineHeight: lineH,
        rgb: bodyText,
      });
      pdf.moveY(8);
    }

    if (section === 'experience' && resume.experience.length > 0) {
      drawSectionHeading(resume.persona === 'fresher' ? 'Internships & Experience' : 'Experience');
      for (const exp of resume.experience) {
        pdf.ensureSpace(26);
        const titleLeft = [exp.role || 'Role Title', exp.company].filter(Boolean).join(' · ');
        const rightMeta = [exp.location, exp.duration].filter(Boolean).join(' · ');

        const rightWidth = rightMeta ? estimateTextWidth(rightMeta, 9, false) : 0;
        const leftMaxWidth = rightMeta ? CONTENT_WIDTH - rightWidth - 14 : CONTENT_WIDTH;
        const leftLines = wrapText(titleLeft, leftMaxWidth, 10.5, true);

        leftLines.forEach((line, idx) => {
          pdf.ensureSpace(14);
          pdf.drawText(line, MARGIN_X, pdf.getY(), boldFont, 10.5, darkText);
          if (idx === 0 && rightMeta) {
            pdf.drawText(rightMeta, PAGE_WIDTH - MARGIN_X - rightWidth, pdf.getY(), bodyFont, 9, mutedText);
          }
          pdf.moveY(13.5);
        });

        const safeBullets = Array.isArray(exp.bullets)
          ? exp.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
          : [];
        for (const bullet of safeBullets) {
          pdf.drawParagraph(bullet, {
            x: MARGIN_X + 12,
            maxWidth: CONTENT_WIDTH - 12,
            font: bodyFont,
            fontSize: bodySize,
            lineHeight: lineH,
            rgb: bodyText,
            bulletPrefix: '•',
          });
        }
        pdf.moveY(6);
      }
      pdf.moveY(4);
    }

    if (section === 'projects' && resume.projects.length > 0) {
      drawSectionHeading('Projects');
      for (const proj of resume.projects) {
        pdf.ensureSpace(26);
        const titleLeft = [proj.name || 'Project Title', proj.techStack].filter(Boolean).join(' · ');
        const rightMeta = proj.link?.trim() || '';

        const rightWidth = rightMeta ? estimateTextWidth(rightMeta, 8.8, false) : 0;
        const leftMaxWidth = rightMeta && rightWidth < 190 ? CONTENT_WIDTH - rightWidth - 14 : CONTENT_WIDTH;
        const leftLines = wrapText(titleLeft, leftMaxWidth, 10.5, true);

        leftLines.forEach((line, idx) => {
          pdf.ensureSpace(14);
          pdf.drawText(line, MARGIN_X, pdf.getY(), boldFont, 10.5, darkText);
          if (idx === 0 && rightMeta && rightWidth < 190) {
            pdf.drawText(rightMeta, PAGE_WIDTH - MARGIN_X - rightWidth, pdf.getY(), bodyFont, 8.8, accentColor);
          }
          pdf.moveY(13.5);
        });

        const safeProjBullets = Array.isArray(proj.bullets)
          ? proj.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
          : [];
        for (const bullet of safeProjBullets) {
          pdf.drawParagraph(bullet, {
            x: MARGIN_X + 12,
            maxWidth: CONTENT_WIDTH - 12,
            font: bodyFont,
            fontSize: bodySize,
            lineHeight: lineH,
            rgb: bodyText,
            bulletPrefix: '•',
          });
        }
        pdf.moveY(6);
      }
      pdf.moveY(4);
    }

    if (section === 'education' && resume.education.length > 0) {
      drawSectionHeading('Education');
      for (const edu of resume.education) {
        pdf.ensureSpace(18);
        const titleLeft = [edu.degree || 'Degree', edu.institution].filter(Boolean).join(' — ');
        const rightMeta = [edu.year, edu.score].filter(Boolean).join(' · ');

        const rightWidth = rightMeta ? estimateTextWidth(rightMeta, 9, false) : 0;
        const leftMaxWidth = rightMeta ? CONTENT_WIDTH - rightWidth - 14 : CONTENT_WIDTH;
        const leftLines = wrapText(titleLeft, leftMaxWidth, 10, true);

        leftLines.forEach((line, idx) => {
          pdf.ensureSpace(14);
          pdf.drawText(line, MARGIN_X, pdf.getY(), boldFont, 10, darkText);
          if (idx === 0 && rightMeta) {
            pdf.drawText(rightMeta, PAGE_WIDTH - MARGIN_X - rightWidth, pdf.getY(), bodyFont, 9, mutedText);
          }
          pdf.moveY(14);
        });
      }
      pdf.moveY(6);
    }

    if (section === 'skills' && resume.skills.length > 0) {
      drawSectionHeading('Technical Skills');
      pdf.drawParagraph(resume.skills.join(' · '), {
        font: bodyFont,
        fontSize: bodySize,
        lineHeight: lineH,
        rgb: bodyText,
      });
      pdf.moveY(4);
    }
  }

  return pdf.buildPdfBytes(options);
}

export function downloadResumePdf(
  resume: ResumeData,
  options?: { watermark?: boolean }
): string {
  const bytes = generateResumePdfBytes(resume, options);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const baseName = (resume.personalInfo.fullName || resume.title || 'CareerFit-Resume')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const fileName = `${baseName || 'CareerFit-Resume'}.pdf`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 1500);

  return fileName;
}
