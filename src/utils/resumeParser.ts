import type {
  JobTrack,
  ResumeData,
  ResumeEducation,
  ResumeExperience,
  ResumeLanguage,
  ResumeSkillGroup,
} from '../types';
import { TRACK_LABELS, TRACK_SHORT_LABELS } from '../types';

export interface ParseResumeOptions {
  track?: JobTrack;
  fallbackName?: string;
  fallbackEmail?: string;
  fallbackPhone?: string;
  fallbackLocation?: string;
  fallbackLinkedin?: string;
  fileName?: string;
}

const DATE_RANGE_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)\s*(?:-|–|—|to)\s*(?:present|current|now|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)/i;

const EMAIL_RE = /[A-Z0-9._%+-]+@\s*[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\(?\+\d{1,3}\)?[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]\d{4,6}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?/i;
const LOCATION_RE = /\b([A-Z][a-zA-Z.\s]{1,24},\s*(?:[A-Z]{2}|USA|UK|Canada|India|Spain|Remote))\b/;

type SectionKey = 'about' | 'summary' | 'skills' | 'experience' | 'education' | 'languages' | 'other';

function collapseSpacedHeading(line: string): string {
  // Handle headings like "W O R K  E X P E R I E N C E"
  if (/^(?:[A-Za-z]\s){3,}[A-Za-z]$/.test(line.trim())) {
    return line.replace(/\s+/g, '');
  }
  return line;
}

function detectSectionHeading(line: string): SectionKey | null {
  const collapsed = collapseSpacedHeading(line);
  const cleaned = collapsed
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/[:\-—_|]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!cleaned || cleaned.length > 44) return null;

  if (/^(about|about me|profile|professional profile)$/.test(cleaned)) return 'about';
  if (/^(summary|professional summary|executive summary|objective|career summary|career objective)$/.test(cleaned)) {
    return 'summary';
  }
  if (/^(skills|technical skills|core competencies|competencies|key skills|skills & tools|skills and tools|tools|expertise)$/.test(cleaned)) {
    return 'skills';
  }
  if (/^(experience|work experience|professional experience|employment|employment history|career history|relevant experience)$/.test(cleaned)) {
    return 'experience';
  }
  if (/^(education|academic background|academics|education & training)$/.test(cleaned)) {
    return 'education';
  }
  if (/^(languages|language skills)$/.test(cleaned)) return 'languages';
  if (/^(projects|key projects|achievements|honors|awards|certifications|publications|extracurricular|extracurricular activities|activities|interests|volunteering|community)$/.test(cleaned)) {
    return 'other';
  }
  return null;
}

function isBulletLine(line: string): boolean {
  return /^\s*(?:[•●▪◦‣⁃\-*+]|o\s|\d+[.)])\s+/.test(line);
}

function stripBullet(line: string): string {
  return line.replace(/^\s*(?:[•●▪◦‣⁃\-*+]|\d+[.)])\s+/, '').trim();
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
}

async function decompressBytes(
  bytes: Uint8Array,
  format: 'deflate-raw' | 'deflate'
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream(format));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/**
 * Extracts plain text from a .docx (ZIP + word/document.xml) using Central Directory offsets.
 */
export async function extractTextFromDocxBuffer(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');

  // Scan Central Directory headers (PK\x01\x02 -> 0x02014b50) for accurate sizes & offsets
  let targetCompression = -1;
  let targetCompressedSize = 0;
  let targetLocalOffset = -1;

  for (let i = 0; i <= bytes.length - 46; i++) {
    if (view.getUint32(i, true) !== 0x02014b50) continue;
    const compression = view.getUint16(i + 10, true);
    const compressedSize = view.getUint32(i + 20, true);
    const fileNameLen = view.getUint16(i + 28, true);
    const extraLen = view.getUint16(i + 30, true);
    const commentLen = view.getUint16(i + 32, true);
    const localOffset = view.getUint32(i + 42, true);
    const nameStart = i + 46;
    if (nameStart + fileNameLen <= bytes.length) {
      const fileName = decoder.decode(bytes.subarray(nameStart, nameStart + fileNameLen));
      if (fileName === 'word/document.xml') {
        targetCompression = compression;
        targetCompressedSize = compressedSize;
        targetLocalOffset = localOffset;
        break;
      }
    }
    i += 45 + fileNameLen + extraLen + commentLen;
  }

  if (targetLocalOffset !== -1 && targetLocalOffset + 30 < bytes.length) {
    const fileNameLen = view.getUint16(targetLocalOffset + 26, true);
    const extraLen = view.getUint16(targetLocalOffset + 28, true);
    const dataStart = targetLocalOffset + 30 + fileNameLen + extraLen;
    const payload = bytes.subarray(
      dataStart,
      Math.min(dataStart + targetCompressedSize, bytes.length)
    );
    let xmlBytes: Uint8Array | null = null;
    if (targetCompression === 0) {
      xmlBytes = payload;
    } else if (targetCompression === 8) {
      xmlBytes = await decompressBytes(payload, 'deflate-raw');
    }
    if (xmlBytes) {
      const xml = decoder.decode(xmlBytes);
      const withBreaks = xml
        .replace(/<\/w:p>/gi, '\n')
        .replace(/<w:br[^>]*\/>/gi, '\n')
        .replace(/<w:tab[^>]*\/>/gi, '  ')
        .replace(/<[^>]+>/g, '');
      return decodeXmlEntities(withBreaks)
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }
  }

  throw new Error('Could not extract text from this .docx file. Try saving as .txt or pasting your resume text.');
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\\r?\n/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\([()\\])/g, '$1')
    .replace(/\\([0-7]{1,3})/g, (_m, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function decodePdfHexString(hexRaw: string, cmap: Map<string, string>): string {
  const hex = hexRaw.replace(/\s+/g, '').toUpperCase();
  if (!hex) return '';

  // Try 4-char (UTF-16 / CID) chunks first if CMap has 4-char keys or length is divisible by 4 with 00xx pattern
  if (cmap.size > 0) {
    let out = '';
    const keyLen = cmap.keys().next().value?.length || 4;
    for (let i = 0; i + keyLen <= hex.length; i += keyLen) {
      const code = hex.slice(i, i + keyLen);
      out += cmap.get(code) ?? '';
    }
    if (out) return out;
  }

  // Fallback: ASCII 2-char hex or UTF-16BE 4-char hex
  const isUtf16 = hex.length >= 4 && hex.length % 4 === 0 && hex.startsWith('00');
  const step = isUtf16 ? 4 : 2;
  let out = '';
  for (let i = 0; i + step <= hex.length; i += step) {
    const code = parseInt(hex.slice(i, i + step), 16);
    if (code >= 32 && code !== 127) out += String.fromCharCode(code);
  }
  return out;
}

function parseToUnicodeCmap(decodedStream: string): Map<string, string> {
  const cmap = new Map<string, string>();
  if (!decodedStream.includes('beginbfchar') && !decodedStream.includes('beginbfrange')) return cmap;

  const bfCharBlocks = decodedStream.match(/beginbfchar([\s\S]*?)endbfchar/g) || [];
  for (const block of bfCharBlocks) {
    const pairs = block.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
    for (const p of pairs) {
      const src = p[1].toUpperCase();
      const dstHex = p[2];
      let text = '';
      for (let i = 0; i + 4 <= dstHex.length; i += 4) {
        text += String.fromCharCode(parseInt(dstHex.slice(i, i + 4), 16));
      }
      if (!text && dstHex.length === 2) {
        text = String.fromCharCode(parseInt(dstHex, 16));
      }
      if (text) cmap.set(src, text);
    }
  }

  const bfRangeBlocks = decodedStream.match(/beginbfrange([\s\S]*?)endbfrange/g) || [];
  for (const block of bfRangeBlocks) {
    // Standard range: <start> <end> <dstStart>
    const ranges = block.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
    for (const r of ranges) {
      const start = parseInt(r[1], 16);
      const end = parseInt(r[2], 16);
      let dst = parseInt(r[3], 16);
      const pad = r[1].length;
      if (end - start <= 512) {
        for (let c = start; c <= end; c++, dst++) {
          cmap.set(c.toString(16).toUpperCase().padStart(pad, '0'), String.fromCharCode(dst));
        }
      }
    }
    // Array range: <start> <end> [<dst1> <dst2> ...]
    const arrRanges = block.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g);
    for (const r of arrRanges) {
      const start = parseInt(r[1], 16);
      const pad = r[1].length;
      const dsts = Array.from(r[3].matchAll(/<([0-9A-Fa-f]+)>/g)).map((m) => m[1]);
      dsts.forEach((dstHex, idx) => {
        let text = '';
        for (let i = 0; i + 4 <= dstHex.length; i += 4) {
          text += String.fromCharCode(parseInt(dstHex.slice(i, i + 4), 16));
        }
        if (text) {
          cmap.set((start + idx).toString(16).toUpperCase().padStart(pad, '0'), text);
        }
      });
    }
  }
  return cmap;
}

function extractTextFromPdfOperators(
  chunk: string,
  fontCmaps: Map<string, Map<string, string>>,
  fallbackCmap: Map<string, string>
): string {
  const lines: string[] = [];
  let currentLine = '';
  let lastY: number | null = null;
  let lastX: number | null = null;
  let currentFont = '';
  let currentFontSize = 11;

  const activeCmap = () => fontCmaps.get(currentFont) ?? fallbackCmap;

  const flushLine = () => {
    const trimmed = currentLine.replace(/[ \t]+/g, ' ').trim();
    if (trimmed) lines.push(trimmed);
    currentLine = '';
    lastX = null;
  };

  const btBlocks = chunk.match(/BT[\s\S]*?ET/g) || [chunk];
  for (const block of btBlocks) {
    // Match font switches (/F5 12 Tf), positioning ops (Tm, Td, TD, T*), and text ops (Tj, TJ, ')
    const opRe =
      /\/([A-Za-z0-9_+-]+)\s+(-?\d*\.?\d+)\s+Tf|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+Tm|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+T[dD]|T\*|\((?:\\.|[^\\()])*\)\s*(?:Tj|')|<[0-9A-Fa-f\s]+>\s*(?:Tj|')|\[[\s\S]*?\]\s*TJ/g;

    let m: RegExpExecArray | null;
    while ((m = opRe.exec(block)) !== null) {
      const token = m[0];
      if (token.endsWith('Tf')) {
        currentFont = m[1];
        const sz = parseFloat(m[2]);
        if (sz > 0) currentFontSize = sz;
      } else if (token.endsWith('Tm')) {
        const x = parseFloat(m[7]);
        const y = parseFloat(m[8]);
        if (lastY !== null && Math.abs(y - lastY) > 2) {
          flushLine();
        } else if (lastX !== null && x - lastX > currentFontSize * 0.9 && currentLine && !currentLine.endsWith(' ')) {
          currentLine += ' ';
        }
        lastY = y;
        lastX = x;
      } else if (token.endsWith('Td') || token.endsWith('TD')) {
        const dx = parseFloat(m[9]);
        const dy = parseFloat(m[10]);
        if (Math.abs(dy) > 2) {
          flushLine();
        } else if (dx > currentFontSize * 0.9 && currentLine && !currentLine.endsWith(' ')) {
          currentLine += ' ';
        }
      } else if (token === 'T*') {
        flushLine();
      } else if (token.endsWith('TJ')) {
        const items = token.match(/\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|-?\d*\.?\d+/g) || [];
        for (const item of items) {
          if (item.startsWith('(')) {
            currentLine += decodePdfLiteralString(item.slice(1, -1));
          } else if (item.startsWith('<')) {
            currentLine += decodePdfHexString(item.slice(1, -1), activeCmap());
          } else {
            const kern = parseFloat(item);
            if (kern < -150 && currentLine && !currentLine.endsWith(' ')) {
              currentLine += ' ';
            }
          }
        }
      } else if (token.startsWith('(')) {
        if (token.endsWith("'")) flushLine();
        const inner = token.slice(1, token.lastIndexOf(')'));
        currentLine += decodePdfLiteralString(inner);
      } else if (token.startsWith('<')) {
        if (token.endsWith("'")) flushLine();
        const inner = token.slice(1, token.lastIndexOf('>'));
        currentLine += decodePdfHexString(inner, activeCmap());
      }
    }
  }
  flushLine();

  return lines.join('\n');
}

/**
 * Extracts readable text from text-based PDFs (uncompressed or FlateDecode streams, including per-font ToUnicode CMaps).
 */
export async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);

  const decodedStreams: Array<{ objNum: number | null; decoded: string }> = [];
  const cmapByObj = new Map<number, Map<string, string>>();
  const fallbackCmap = new Map<string, string>();

  const streamRe = /stream(?:\r\n|\n|\r)([\s\S]*?)(?:\r\n|\n|\r)?endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRe.exec(latin1)) !== null) {
    const startOffset = match.index + match[0].indexOf(match[1]);
    const endOffset = startOffset + match[1].length;
    const rawSlice = bytes.subarray(startOffset, endOffset);

    // Find enclosing PDF object number if present
    const headerBefore = latin1.slice(Math.max(0, match.index - 400), match.index);
    const objMatches = Array.from(headerBefore.matchAll(/(\d+)\s+\d+\s+obj\b/g));
    const objNum = objMatches.length > 0 ? parseInt(objMatches[objMatches.length - 1][1], 10) : null;

    const inflated = await decompressBytes(rawSlice, 'deflate');
    const decoded = inflated ? new TextDecoder('latin1').decode(inflated) : match[1];

    if (decoded.includes('beginbfchar') || decoded.includes('beginbfrange')) {
      const cmap = parseToUnicodeCmap(decoded);
      if (objNum !== null) cmapByObj.set(objNum, cmap);
      for (const [k, v] of cmap.entries()) fallbackCmap.set(k, v);
    }
    decodedStreams.push({ objNum, decoded });
  }

  // Map font resource names (/F5 -> Font obj -> /ToUnicode obj)
  const objToUnicode = new Map<number, number>();
  for (const objMatch of latin1.matchAll(/(\d+)\s+\d+\s+obj\b([\s\S]{0,600}?)endobj/g)) {
    const oNum = parseInt(objMatch[1], 10);
    const body = objMatch[2];
    const tuMatch = body.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    if (tuMatch) {
      objToUnicode.set(oNum, parseInt(tuMatch[1], 10));
    }
  }

  const fontCmaps = new Map<string, Map<string, string>>();
  for (const fontRef of latin1.matchAll(/\/([A-Za-z0-9_+-]+)\s+(\d+)\s+\d+\s+R/g)) {
    const fontName = fontRef[1];
    const fontObj = parseInt(fontRef[2], 10);
    const tuObj = objToUnicode.get(fontObj);
    if (tuObj !== undefined) {
      const cmap = cmapByObj.get(tuObj);
      if (cmap) fontCmaps.set(fontName, cmap);
    }
  }

  // Find Page /Contents object numbers so we prefer main page streams over Form XObject fragments
  const pageContentObjs = new Set<number>();
  for (const pageMatch of latin1.matchAll(/\/Type\s*\/Page\b[\s\S]{0,800}?\/Contents\s*(?:\[([^\]]+)\]|(\d+)\s+\d+\s+R)/g)) {
    if (pageMatch[2]) {
      pageContentObjs.add(parseInt(pageMatch[2], 10));
    } else if (pageMatch[1]) {
      for (const ref of pageMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)) {
        pageContentObjs.add(parseInt(ref[1], 10));
      }
    }
  }

  const collected: string[] = [];
  const targetStreams =
    pageContentObjs.size > 0
      ? decodedStreams.filter((s) => s.objNum !== null && pageContentObjs.has(s.objNum))
      : decodedStreams;

  for (const { decoded } of targetStreams) {
    if (/BT[\s\S]*ET|Tj|TJ/.test(decoded)) {
      const text = extractTextFromPdfOperators(decoded, fontCmaps, fallbackCmap).trim();
      if (text) collected.push(text);
    }
  }

  let result = collected
    .join('\n')
    .replace(/\u00a0/g, ' ')
    .replace(/([•●▪◦])\s*\n\s*/g, '$1 ')
    .replace(/\n\s*,\s*\n/g, ', ')
    .replace(/,\s*\n\s*/g, ', ')
    .replace(/@\s+/g, '@')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (result.length < 40) {
    const fallback = extractTextFromPdfOperators(latin1, fontCmaps, fallbackCmap).trim();
    if (fallback.length > result.length) result = fallback;
  }

  const readableChars = result.replace(/[^a-zA-Z0-9\s.,;:@()-]/g, '').trim();
  if (readableChars.length < 40) {
    throw new Error(
      'This PDF appears to be scanned or uses custom font encoding. Please paste your resume text below or upload a .docx / .txt file.'
    );
  }
  return result;
}

export async function extractTextFromResumeFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) {
    return extractTextFromDocxBuffer(await file.arrayBuffer());
  }
  if (name.endsWith('.pdf')) {
    return extractTextFromPdfBuffer(await file.arrayBuffer());
  }
  const text = await file.text();
  if (name.endsWith('.rtf')) {
    return text
      .replace(/\{\\[^{}]*\}/g, ' ')
      .replace(/\\[a-z]+\d*\s?/gi, ' ')
      .replace(/[{}]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return text;
}

function parseExperienceBlock(lines: string[]): ResumeExperience[] {
  const entries: ResumeExperience[] = [];
  let current: ResumeExperience | null = null;

  const pushCurrent = () => {
    if (current && (current.role || current.company || current.bullets.length > 0)) {
      entries.push({
        ...current,
        role: current.role || 'Specialist',
        company: current.company || 'Company',
        bullets:
          current.bullets.length > 0
            ? current.bullets
            : ['Contributed to core team deliverables and operations.'],
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^[\-_—=]{3,}$/.test(line)) continue;

    if (isBulletLine(line)) {
      const bullet = stripBullet(line);
      if (!current) {
        current = {
          id: `up-e-${entries.length + 1}`,
          role: 'Professional Experience',
          focus: '',
          company: '',
          dates: '',
          bullets: [],
        };
      }
      if (bullet) current.bullets.push(bullet);
      continue;
    }

    const dateMatch = line.match(DATE_RANGE_RE);
    const hasSeparator = /\s(?:\||—|–|@|\bat\b)\s/i.test(line) || /,\s*[A-Z]/.test(line);

    if (dateMatch || (!current && !isBulletLine(line)) || (hasSeparator && line.length < 105 && !/[.!?]$/.test(line))) {
      // Check if this line is just dates (and maybe location) for the previous header line
      if (current && dateMatch && line.replace(dateMatch[0], '').trim().length < 24 && !current.dates && current.bullets.length === 0) {
        current.dates = dateMatch[0].trim();
        const leftover = line.replace(dateMatch[0], '').replace(/[|\-,•]+/g, ' ').trim();
        if (!current.company && leftover) current.company = leftover;
        continue;
      }

      pushCurrent();
      const dates = dateMatch ? dateMatch[0].trim() : '';
      const withoutDates = dateMatch
        ? line.replace(dateMatch[0], '').replace(/[\s|,\-–—]+$/, '').trim()
        : line;

      let role = withoutDates;
      let company = '';
      let focus = '';

      if (withoutDates.includes('|')) {
        const parts = withoutDates.split('|').map((p) => p.trim()).filter(Boolean);
        role = parts[0] || '';
        if (parts.length >= 3) {
          focus = parts[1] || '';
          company = parts.slice(2).join(' | ');
        } else {
          company = parts[1] || '';
        }
      } else if (/\s+at\s+/i.test(withoutDates)) {
        const [r, c] = withoutDates.split(/\s+at\s+/i);
        role = (r || '').trim();
        company = (c || '').trim();
      } else if (/\s+[—–-]\s+/.test(withoutDates)) {
        const parts = withoutDates.split(/\s+[—–-]\s+/);
        role = (parts[0] || '').trim();
        company = parts.slice(1).join(' - ').trim();
      } else if (withoutDates.includes(',')) {
        const idx = withoutDates.lastIndexOf(',');
        role = withoutDates.slice(0, idx).trim();
        company = withoutDates.slice(idx + 1).trim();
      }

      current = {
        id: `up-e-${entries.length + 1}`,
        role,
        focus,
        company,
        dates,
        bullets: [],
      };
    } else if (current) {
      if (!current.company && current.bullets.length === 0 && line.length < 70 && !/[.!?]$/.test(line)) {
        current.company = line;
      } else {
        current.bullets.push(line);
      }
    }
  }

  pushCurrent();
  return entries;
}

function parseSkillsBlock(lines: string[]): ResumeSkillGroup[] {
  const groups: ResumeSkillGroup[] = [];
  const ungrouped: string[] = [];

  for (const rawLine of lines) {
    const line = stripBullet(rawLine.trim());
    if (!line || /^[\-_—=]{3,}$/.test(line)) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx > 1 && colonIdx < 34) {
      const label = line.slice(0, colonIdx).trim();
      const items = line.slice(colonIdx + 1).trim();
      if (items) {
        groups.push({ id: `up-s-${groups.length + 1}`, label, items });
        continue;
      }
    }
    ungrouped.push(line.replace(/\s*[•·|]\s*/g, ', '));
  }

  if (ungrouped.length > 0) {
    groups.push({
      id: `up-s-${groups.length + 1}`,
      label: groups.length > 0 ? 'Additional skills' : 'Core skills',
      items: ungrouped
        .join(', ')
        .replace(/(?:,\s*)+/g, ', ')
        .replace(/^,\s*|\s*,$/g, ''),
    });
  }

  return groups;
}

function parseEducationBlock(lines: string[]): ResumeEducation[] {
  const items: ResumeEducation[] = [];
  for (const rawLine of lines) {
    const line = stripBullet(rawLine.trim());
    if (!line || /^[\-_—=]{3,}$/.test(line)) continue;
    const yearMatch = line.match(/\b((?:19|20)\d{2}(?:\s*[-–]\s*(?:(?:19|20)\d{2}|present))?)\b/i);
    const year = yearMatch ? yearMatch[1] : '';
    const clean = yearMatch
      ? line.replace(yearMatch[0], '').replace(/[\s,|()\-–]+$/, '').trim()
      : line;

    const commaIdx = clean.indexOf(',');
    const pipeIdx = clean.indexOf('|');
    const splitIdx = pipeIdx !== -1 ? pipeIdx : commaIdx;

    if (splitIdx !== -1) {
      items.push({
        id: `up-ed-${items.length + 1}`,
        degree: clean.slice(0, splitIdx).trim(),
        institution: clean.slice(splitIdx + 1).trim(),
        year,
      });
    } else {
      items.push({
        id: `up-ed-${items.length + 1}`,
        degree: clean,
        institution: '',
        year,
      });
    }
  }
  return items;
}

function parseLanguagesBlock(lines: string[]): ResumeLanguage[] {
  const joined = lines.map((l) => stripBullet(l.trim())).filter(Boolean).join(', ');
  if (!joined) return [];
  return joined
    .split(/[,;|]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((part, idx) => {
      const paren = part.match(/^([^(]+)\(([^)]+)\)$/);
      if (paren) {
        return {
          id: `up-l-${idx + 1}`,
          language: paren[1].trim(),
          level: paren[2].trim(),
        };
      }
      const colon = part.split(':');
      if (colon.length === 2) {
        return {
          id: `up-l-${idx + 1}`,
          language: colon[0].trim(),
          level: colon[1].trim(),
        };
      }
      return {
        id: `up-l-${idx + 1}`,
        language: part,
        level: 'proficient',
      };
    });
}

/**
 * Converts raw resume text (from PDF, DOCX, TXT, or pasted text) into the structured Manhattan ResumeData format.
 */
export function parseResumeTextToData(
  rawText: string,
  options: ParseResumeOptions = {}
): ResumeData {
  const track: JobTrack = options.track || 'pm';
  const normalized = (rawText || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/([•●▪◦])\s*\n\s*/g, '$1 ')
    .replace(/@\s+/g, '@')
    .trim();

  const lines = normalized.split('\n');
  const headerLines: string[] = [];
  const sections: Record<SectionKey, string[]> = {
    about: [],
    summary: [],
    skills: [],
    experience: [],
    education: [],
    languages: [],
    other: [],
  };

  let activeSection: SectionKey | null = null;
  for (const line of lines) {
    const detected = detectSectionHeading(line);
    if (detected) {
      activeSection = detected;
      continue;
    }
    if (!activeSection) {
      if (line.trim()) headerLines.push(line.trim());
    } else {
      sections[activeSection].push(line);
    }
  }

  const fullText = normalized;
  const email = (fullText.match(EMAIL_RE)?.[0]?.replace(/\s+/g, '') || options.fallbackEmail || '').trim();
  const phone = (fullText.match(PHONE_RE)?.[0] || options.fallbackPhone || '').trim();
  const linkedinRaw = (fullText.match(LINKEDIN_RE)?.[0] || options.fallbackLinkedin || '').trim();
  const linkedinUrl =
    linkedinRaw && !linkedinRaw.startsWith('http') ? `https://${linkedinRaw}` : linkedinRaw;
  const location = (
    headerLines.join(' | ').match(LOCATION_RE)?.[1] ||
    options.fallbackLocation ||
    'New York, NY'
  ).trim();

  let fullName = options.fallbackName?.trim() || 'John Doe';
  let headline = '';
  let workAuth = '';

  const nonContactHeaderLines: string[] = [];
  for (const h of headerLines) {
    if (/authorized|work auth|visa|sponsorship|citizen|green card/i.test(h)) {
      workAuth = h;
      continue;
    }
    if (DATE_RANGE_RE.test(h)) continue;
    if (/^(linkedin|github|portfolio|design portfolio|website|usa|india|remote|\|)$/i.test(h.trim())) {
      continue;
    }
    const stripped = h
      .replace(EMAIL_RE, '')
      .replace(PHONE_RE, '')
      .replace(LINKEDIN_RE, '')
      .replace(LOCATION_RE, '')
      .replace(/^[|\s•·]+|[|\s•·]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (stripped.length >= 2 && !/^\d{4}$/.test(stripped)) {
      nonContactHeaderLines.push(stripped);
    }
  }

  if (nonContactHeaderLines.length > 0 && !options.fallbackName?.trim()) {
    fullName = nonContactHeaderLines[0];
  } else if (nonContactHeaderLines.length > 0 && nonContactHeaderLines[0].split(/\s+/).length <= 4) {
    fullName = options.fallbackName?.trim() || nonContactHeaderLines[0];
  }

  if (nonContactHeaderLines.length > 1) {
    headline = nonContactHeaderLines[1];
  } else {
    headline = `${TRACK_LABELS[track]} Professional`;
  }

  // About & Summary
  const combinedIntro = [...sections.about, ...sections.summary].filter((l) => l.trim());
  const summaryBullets = combinedIntro.filter(isBulletLine).map(stripBullet).filter(Boolean);
  const aboutParagraphs = combinedIntro.filter((l) => !isBulletLine(l)).map((l) => l.trim());
  const about = aboutParagraphs.join(' ');
  const summary =
    summaryBullets.length > 0
      ? summaryBullets
      : aboutParagraphs.length > 1
        ? aboutParagraphs.slice(1)
        : [];

  const experience = parseExperienceBlock(sections.experience);
  const skills = parseSkillsBlock(sections.skills);
  const education = parseEducationBlock(sections.education);
  const languages = parseLanguagesBlock(sections.languages);

  return {
    id: track,
    label: TRACK_LABELS[track],
    shortLabel: TRACK_SHORT_LABELS[track],
    originalPdfPath: '',
    originalPdfName: options.fileName || `${fullName.replace(/\s+/g, '_')}_Resume.pdf`,
    fullName,
    headline,
    location,
    phone,
    email,
    linkedinUrl,
    workAuth: workAuth || 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about,
    summary,
    skills,
    experience,
    education,
    languages,
    updatedAt: new Date().toISOString(),
  };
}

export async function parseResumeFileToData(
  file: File,
  options: ParseResumeOptions = {}
): Promise<ResumeData> {
  if (file.name.toLowerCase().endsWith('.json')) {
    const raw = JSON.parse(await file.text()) as Partial<ResumeData>;
    const track = options.track || raw.id || 'pm';
    return {
      id: track,
      label: raw.label || TRACK_LABELS[track],
      shortLabel: raw.shortLabel || TRACK_SHORT_LABELS[track],
      originalPdfPath: '',
      originalPdfName: file.name,
      fullName: raw.fullName || options.fallbackName || 'John Doe',
      headline: raw.headline || `${TRACK_LABELS[track]} Professional`,
      location: raw.location || options.fallbackLocation || 'New York, NY',
      phone: raw.phone || options.fallbackPhone || '',
      email: raw.email || options.fallbackEmail || '',
      linkedinUrl: raw.linkedinUrl || options.fallbackLinkedin || '',
      workAuth: raw.workAuth || 'U.S. Work Authorized. No Visa Sponsorship Required.',
      about: raw.about || '',
      summary: Array.isArray(raw.summary) ? raw.summary : [],
      skills: Array.isArray(raw.skills) ? raw.skills : [],
      experience: Array.isArray(raw.experience) ? raw.experience : [],
      education: Array.isArray(raw.education) ? raw.education : [],
      languages: Array.isArray(raw.languages) ? raw.languages : [],
      updatedAt: new Date().toISOString(),
    };
  }

  const text = await extractTextFromResumeFile(file);
  return parseResumeTextToData(text, { ...options, fileName: file.name });
}
