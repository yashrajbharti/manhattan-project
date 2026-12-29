import { jsPDF } from 'jspdf';
import type { JobListing, ResumeData } from '../types';

const BRAND_RGB: [number, number, number] = [27, 86, 124]; // #1B567C
const BAR_RGB: [number, number, number] = [238, 243, 247]; // #EEF3F7
const INK_RGB: [number, number, number] = [17, 24, 39];
const MUTED_RGB: [number, number, number] = [71, 85, 105];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

export function buildResumeFilename(resume: ResumeData, company?: string): string {
  const name = slugify(resume.fullName || 'Anastasiia_Khalkovska');
  const track = slugify(resume.shortLabel || resume.id);
  return company ? `${name}_${track}_${slugify(company)}.pdf` : `${name}_${track}_resume.pdf`;
}

export function buildCoverLetterFilename(resume: ResumeData, company: string, ext: 'pdf' | 'txt'): string {
  const name = slugify(resume.fullName || 'Anastasiia_Khalkovska');
  return `${name}_cover_letter_${slugify(company)}.${ext}`;
}

export function downloadResumePdf(resume: ResumeData, filename?: string): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 42;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 40;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 44;
    }
  };

  const drawSectionBar = (title: string) => {
    ensureSpace(28);
    y += 6;
    doc.setFillColor(...BAR_RGB);
    doc.rect(marginX, y - 11, contentWidth, 16, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...BRAND_RGB);
    doc.text(title, pageWidth / 2, y, { align: 'center' });
    y += 14;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(...BRAND_RGB);
  doc.text(resume.fullName, marginX, y);
  y += 15;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...BRAND_RGB);
  doc.text(resume.headline, marginX, y);
  y += 13;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED_RGB);
  const contactParts = [resume.location, resume.phone, resume.email, resume.linkedinUrl]
    .map((p) => p.trim())
    .filter(Boolean);
  doc.text(contactParts.join('  |  '), marginX, y);
  y += 11;

  if (resume.workAuth.trim()) {
    doc.setTextColor(...INK_RGB);
    doc.text(resume.workAuth, marginX, y);
    y += 10;
  }

  // About
  if (resume.about.trim()) {
    drawSectionBar('About');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.75);
    doc.setTextColor(...INK_RGB);
    const lines = doc.splitTextToSize(resume.about, contentWidth);
    ensureSpace(lines.length * 11.5);
    doc.text(lines, marginX, y);
    y += lines.length * 11.5 + 4;
  }

  // Summary
  const summaryBullets = resume.summary.filter((b) => b.trim());
  if (summaryBullets.length > 0) {
    drawSectionBar('Summary');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.75);
    doc.setTextColor(...INK_RGB);
    for (const bullet of summaryBullets) {
      const lines = doc.splitTextToSize(bullet, contentWidth - 12);
      ensureSpace(lines.length * 11 + 3);
      doc.text('•', marginX + 2, y);
      doc.text(lines, marginX + 12, y);
      y += lines.length * 11 + 2.5;
    }
    y += 2;
  }

  // Skills
  const skills = resume.skills.filter((s) => s.label.trim() || s.items.trim());
  if (skills.length > 0) {
    drawSectionBar('Skills');
    doc.setFontSize(8.75);
    doc.setTextColor(...INK_RGB);
    for (const group of skills) {
      const prefix = `${group.label}: `;
      doc.setFont('helvetica', 'bold');
      const prefixWidth = doc.getTextWidth(prefix);
      const firstLineMax = Math.max(80, contentWidth - prefixWidth);
      doc.setFont('helvetica', 'normal');
      const allText = group.items;
      const wrapped = doc.splitTextToSize(allText, firstLineMax);
      ensureSpace(wrapped.length * 11 + 3);
      doc.setFont('helvetica', 'bold');
      doc.text(prefix, marginX, y);
      doc.setFont('helvetica', 'normal');
      if (wrapped.length > 0) {
        doc.text(wrapped[0], marginX + prefixWidth, y);
        if (wrapped.length > 1) {
          const rest = allText.slice(wrapped[0].length).trimStart();
          const restWrapped = doc.splitTextToSize(rest, contentWidth);
          doc.text(restWrapped, marginX, y + 11);
          y += restWrapped.length * 11;
        }
      }
      y += 13;
    }
    y += 1;
  }

  // Experience
  if (resume.experience.length > 0) {
    drawSectionBar('Experience');
    for (const exp of resume.experience) {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.85);
      doc.setTextColor(...INK_RGB);
      const leftTitle = exp.focus ? `${exp.role} | ` : `${exp.role}, `;
      doc.text(leftTitle, marginX, y);
      let cursorX = marginX + doc.getTextWidth(leftTitle);

      if (exp.focus) {
        doc.setFont('helvetica', 'normal');
        const focusStr = `${exp.focus}, `;
        doc.text(focusStr, cursorX, y);
        cursorX += doc.getTextWidth(focusStr);
      }

      doc.setFont('helvetica', 'italic');
      doc.text(exp.company, cursorX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(exp.dates, pageWidth - marginX, y, { align: 'right' });
      y += 12;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.6);
      for (const bullet of exp.bullets.filter((b) => b.trim())) {
        const lines = doc.splitTextToSize(bullet, contentWidth - 12);
        ensureSpace(lines.length * 10.8 + 2);
        doc.text('•', marginX + 2, y);
        doc.text(lines, marginX + 12, y);
        y += lines.length * 10.8 + 2;
      }
      y += 4;
    }
  }

  // Education
  if (resume.education.length > 0) {
    drawSectionBar('Education');
    for (const ed of resume.education) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.75);
      doc.setTextColor(...INK_RGB);
      const deg = `${ed.degree}, `;
      doc.text(deg, marginX, y);
      const w = doc.getTextWidth(deg);
      doc.setFont('helvetica', 'italic');
      doc.text(ed.institution, marginX + w, y);
      if (ed.year.trim()) {
        doc.setFont('helvetica', 'normal');
        doc.text(ed.year, pageWidth - marginX, y, { align: 'right' });
      }
      y += 13;
    }
    y += 2;
  }

  // Languages
  const langs = resume.languages.filter((l) => l.language.trim());
  if (langs.length > 0) {
    drawSectionBar('Languages');
    ensureSpace(14);
    let lx = marginX;
    doc.setFontSize(8.75);
    doc.setTextColor(...INK_RGB);
    for (const l of langs) {
      doc.setFont('helvetica', 'bold');
      const nameStr = `${l.language} `;
      doc.text(nameStr, lx, y);
      lx += doc.getTextWidth(nameStr);
      doc.setFont('helvetica', 'normal');
      const levelStr = `(${l.level})     `;
      doc.text(levelStr, lx, y);
      lx += doc.getTextWidth(levelStr);
    }
  }

  doc.save(filename || buildResumeFilename(resume));
}

export function downloadCoverLetterPdf(
  letterText: string,
  resume: ResumeData,
  job: JobListing
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const contentWidth = pageWidth - marginX * 2;
  let y = 56;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...BRAND_RGB);
  doc.text(resume.fullName, marginX, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED_RGB);
  doc.text(
    [resume.location, resume.phone, resume.email].filter(Boolean).join('  |  '),
    marginX,
    y
  );
  y += 10;

  doc.setDrawColor(...BRAND_RGB);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 26;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...INK_RGB);

  const paragraphs = letterText.split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      y += 10;
      continue;
    }
    const lines = doc.splitTextToSize(para, contentWidth);
    if (y + lines.length * 14.5 > pageHeight - 50) {
      doc.addPage();
      y = 56;
    }
    doc.text(lines, marginX, y);
    y += lines.length * 14.5 + 3;
  }

  doc.save(buildCoverLetterFilename(resume, job.company, 'pdf'));
}

export function buildCoverLetterTemplateText(
  template: {
    greetingDefault: string;
    openingStyle: string;
    closingLine: string;
    signOff: string;
    customNote: string;
  },
  resume: ResumeData
): string {
  const greeting = template.greetingDefault.trim() || 'Hiring Team';
  const lines = [
    `${resume.fullName}`,
    [resume.location, resume.phone, resume.email].filter(Boolean).join(' | '),
    '',
    `Dear ${greeting},`,
    '',
    template.openingStyle.trim() ||
      'I am writing to express my interest in the {{role}} position at {{company}} in Manhattan.',
    '',
    '[Tailored body paragraphs highlighting your relevant HR, pharmacy, or project management experience]',
    '',
    template.closingLine.trim(),
  ];
  if (template.customNote.trim()) {
    lines.push('', template.customNote.trim());
  }
  lines.push('', template.signOff.trim() || 'Sincerely,', resume.fullName, `${resume.phone} | ${resume.email}`);
  return lines.join('\n');
}

export function downloadCoverLetterTemplatePdf(
  template: {
    greetingDefault: string;
    openingStyle: string;
    closingLine: string;
    signOff: string;
    customNote: string;
  },
  resume: ResumeData
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 56;
  const contentWidth = pageWidth - marginX * 2;
  let y = 56;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...BRAND_RGB);
  doc.text(resume.fullName, marginX, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED_RGB);
  doc.text(
    [resume.location, resume.phone, resume.email].filter(Boolean).join('  |  '),
    marginX,
    y
  );
  y += 10;

  doc.setDrawColor(...BRAND_RGB);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 26;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...INK_RGB);

  const bodyLines = buildCoverLetterTemplateText(template, resume).split('\n').slice(3);
  for (const para of bodyLines) {
    if (!para.trim()) {
      y += 10;
      continue;
    }
    const lines = doc.splitTextToSize(para, contentWidth);
    if (y + lines.length * 14.5 > pageHeight - 50) {
      doc.addPage();
      y = 56;
    }
    doc.text(lines, marginX, y);
    y += lines.length * 14.5 + 3;
  }

  const name = slugify(resume.fullName || 'Anastasiia_Khalkovska');
  doc.save(`${name}_cover_letter_template.pdf`);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
