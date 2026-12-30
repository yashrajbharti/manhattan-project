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

export interface PdfTextSpan {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hasEOL?: boolean;
}

const MONTH_TOKEN =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const SEASON_TOKEN = '(?:spring|summer|fall|autumn|winter)';
const SINGLE_DATE = `(?:${MONTH_TOKEN}\\s+(?:\\d{4}|'\\d{2})|${SEASON_TOKEN}\\s+\\d{4}|\\d{1,2}\\/(?:\\d{4}|\\d{2})|\\b(?:19|20)\\d{2}\\b)`;
const END_DATE = `(?:present|current|now|ongoing|today|till\\s+date|${SINGLE_DATE})`;

const DATE_RANGE_RE = new RegExp(
  `${SINGLE_DATE}\\s*(?:-|–|—|to|through|until)\\s*${END_DATE}`,
  'i'
);

const SINGLE_YEAR_OR_EXPECTED_RE =
  /\b(?:expected\s+(?:[A-Za-z]+\s+)?)?((?:19|20)\d{2}(?:\s*[-–—]\s*(?:(?:19|20)\d{2}|present|current|expected))?)\b/i;

const EMAIL_RE = /[A-Z0-9._%+-]+\s*@\s*[A-Z0-9.-]+\.[A-Z]{2,}/i;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9._%-]+\/?/i;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?(?:github\.com|gitlab\.com|dribbble\.com|behance\.net|medium\.com|portfolio\.[a-z]+|[a-z0-9-]+\.(?:dev|io|design|me|app))\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]*/gi;

const US_STATES =
  'AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC';
const COUNTRIES =
  'USA|US|United States|UK|United Kingdom|Canada|India|Germany|France|Spain|Ukraine|Poland|Ireland|Netherlands|Australia|Singapore|Remote';

const LOCATION_RE = new RegExp(
  `\\b([A-Z][a-zA-Z.'-]+(?:\\s+[A-Z][a-zA-Z.'-]+){0,2},\\s*(?:${US_STATES}|${COUNTRIES})\\b|\\b(?:New York City|Manhattan|Brooklyn|Queens|Remote)\\b)`
);

const TRAILING_LOCATION_RE = new RegExp(
  `(?:\\s*[|·•—–,-]\\s*|\\s*\\()([A-Z][a-zA-Z.'-]+(?:\\s+[A-Z][a-zA-Z.'-]+){0,2},\\s*(?:${US_STATES}|${COUNTRIES})|New York City|Manhattan|Brooklyn|Remote|Hybrid|On-?site)\\)?\\s*$`,
  'i'
);

const ROLE_TITLE_HINT_RE =
  /\b(engineer|developer|architect|programmer|scientist|researcher|analyst|manager|director|lead|head|vp|vice president|chief|officer|specialist|coordinator|consultant|designer|intern|fellow|associate|assistant|technician|pharmacist|nurse|recruiter|partner|strategist|administrator|supervisor|executive|owner|founder|co-founder|instructor|professor|counselor|advisor|planner|representative|operations|product|program|project)\b/i;

const INSTITUTION_HINT_RE =
  /\b(university|college|institute|school|academy|polytechnic|conservatory|seminary|faculty|bootcamp|cuny|suny|mit|nyu|ucla|usc|cmu|eth|iit)\b/i;

const DEGREE_HINT_RE =
  /\b(b\.?\s?s\.?|b\.?\s?a\.?|b\.?\s?f\.?\s?a\.?|b\.?\s?eng\.?|b\.?\s?tech\.?|m\.?\s?s\.?|m\.?\s?a\.?|m\.?\s?b\.?\s?a\.?|m\.?\s?f\.?\s?a\.?|m\.?\s?p\.?\s?h\.?|m\.?\s?ed\.?|ph\.?\s?d\.?|pharm\.?\s?d\.?|j\.?\s?d\.?|m\.?\s?d\.?|d\.?\s?n\.?\s?p\.?|bachelor(?:'s)?|master(?:'s)?|doctor(?:ate)?|associate(?:'s)?|diploma|certificate|certification|degree|major|minor|concentration)\b/i;

const SECTION_PATTERNS: Array<{ key: SectionKey; re: RegExp }> = [
  {
    key: 'about',
    re: /^(?:about|about\s+me|profile|professional\s+profile|personal\s+profile|bio|biography|overview)$/i,
  },
  {
    key: 'summary',
    re: /^(?:summary|professional\s+summary|executive\s+summary|career\s+summary|career\s+profile|objective|career\s+objective|highlights|qualifications|summary\s+of\s+qualifications)$/i,
  },
  {
    key: 'skills',
    re: /^(?:skills|technical\s+skills|core\s+skills|key\s+skills|core\s+competencies|competencies|skills\s*(?:&|and)\s*(?:tools|technologies|competencies|abilities|expertise)|tools\s*(?:&|and)\s*technologies|technologies|tech\s+stack|technical\s+proficiencies|proficiencies|areas\s+of\s+expertise|expertise|tools)$/i,
  },
  {
    key: 'experience',
    re: /^(?:experience|work\s+experience|professional\s+experience|relevant\s+experience|relevant\s+work\s+experience|employment|employment\s+history|work\s+history|career\s+history|professional\s+background|experience\s*(?:&|and)\s*leadership|leadership\s*(?:&|and)\s*experience|clinical\s+experience|internships?)$/i,
  },
  {
    key: 'projects',
    re: /^(?:projects|selected\s+projects|key\s+projects|personal\s+projects|academic\s+projects|notable\s+projects|portfolio|open\s+source|research\s+projects)$/i,
  },
  {
    key: 'education',
    re: /^(?:education|academic\s+background|academics|education\s*(?:&|and)\s*(?:training|credentials|certifications)|academic\s+credentials)$/i,
  },
  {
    key: 'certifications',
    re: /^(?:certifications?|licenses?\s*(?:&|and)\s*certifications?|certifications?\s*(?:&|and)\s*licenses?|credentials|licenses?)$/i,
  },
  {
    key: 'languages',
    re: /^(?:languages|language\s+skills|language\s+proficiency|spoken\s+languages)$/i,
  },
  {
    key: 'other',
    re: /^(?:achievements|honors|awards|honors\s*(?:&|and)\s*awards|publications|extracurricular(?:\s+activities)?|activities|interests|hobbies|volunteering|volunteer\s+experience|community|references)$/i,
  },
];

type SectionKey =
  | 'about'
  | 'summary'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'languages'
  | 'other';

function normalizeUnicode(text: string): string {
  return (text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/ﬁ/g, 'fi')
    .replace(/ﬂ/g, 'fl')
    .replace(/ﬀ/g, 'ff')
    .replace(/ﬃ/g, 'ffi')
    .replace(/ﬄ/g, 'ffl')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

function collapseSpacedHeading(line: string): string {
  const trimmed = line.trim();
  // Handle headings like "W O R K  E X P E R I E N C E" or "S K I L L S"
  if (/^(?:[A-Za-z]\s){3,}[A-Za-z](?:\s{2,}(?:[A-Za-z]\s)*[A-Za-z])*$/.test(trimmed)) {
    return trimmed
      .split(/\s{2,}/)
      .map((word) => word.replace(/\s+/g, ''))
      .join(' ');
  }
  return line;
}

function matchSectionKey(candidate: string): SectionKey | null {
  const cleaned = candidate
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/^\*+|\*+$/g, '')
    .replace(/[:\-—_|]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length > 48) return null;
  for (const { key, re } of SECTION_PATTERNS) {
    if (re.test(cleaned)) return key;
  }
  return null;
}

function detectSectionHeading(
  line: string,
  activeSection: SectionKey | null = null
): { key: SectionKey; inlineRest: string } | null {
  const collapsed = collapseSpacedHeading(line);
  const direct = matchSectionKey(collapsed);
  if (direct) return { key: direct, inlineRest: '' };

  // Inside Skills, "Languages: TypeScript, Python" or "Tools: Docker, AWS" is a skill category, not a new section
  if (activeSection === 'skills') return null;

  // Inline section heading: "SKILLS: Python, React, SQL" or "Languages — English, Spanish"
  const inlineMatch = collapsed.trim().match(/^([A-Za-z][A-Za-z\s&/]{2,34})\s*(?::|—|–)\s+(.+)$/);
  if (inlineMatch) {
    const key = matchSectionKey(inlineMatch[1]);
    if (key && key !== 'experience' && key !== 'projects') {
      return { key, inlineRest: inlineMatch[2].trim() };
    }
  }
  return null;
}

function isBulletLine(line: string): boolean {
  return /^\s*(?:[•●▪▫◦‣⁃]\s*|(?:[-*+–—]|o|\d+[.)])\s+)/.test(line);
}

function stripBullet(line: string): string {
  return line.replace(/^\s*(?:[•●▪▫◦‣⁃]\s*|(?:[-*+–—]|o|\d+[.)])\s+)/, '').trim();
}

function extractPhone(text: string): string {
  const patterns = [
    /\(\+\d{1,4}\)[\s.-]*\d[\d\s.-]{6,14}\d/g,
    /\+\d{1,4}[\s.-]?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,6}/g,
    /(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{3,5}/g,
  ];
  for (const re of patterns) {
    const candidates = text.match(re) || [];
    for (const raw of candidates) {
      // Reject date ranges like 05/2020 - 06/2024 or 2021 - 2024
      if (/\b(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}\b/.test(raw)) continue;
      const digits = raw.replace(/\D/g, '');
      if (digits.length >= 10 && digits.length <= 15) {
        return raw.trim();
      }
    }
  }
  return '';
}

function looksLikePhoneOnly(text: string): boolean {
  const trimmed = text.trim();
  return Boolean(trimmed) && /^[\d\s+().-]+$/.test(trimmed) && trimmed.replace(/\D/g, '').length >= 7;
}

function toDisplayName(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  // Convert ALL CAPS names ("JANE SMITH") into Title Case while preserving mixed-case names ("McDonald")
  const letters = cleaned.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 3 && letters === letters.toUpperCase()) {
    return cleaned
      .toLowerCase()
      .replace(/(^|[\s'-])([a-z])/g, (_m, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
  }
  return cleaned;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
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

function xmlToPlainText(xml: string): string {
  const withStructure = xml
    .replace(/<\/w:tc>\s*<w:tc[^>]*>/gi, ' | ')
    .replace(/<\/w:tr>/gi, '\n')
    .replace(/<\/w:p>/gi, '\n')
    .replace(/<w:br[^>]*\/>/gi, '\n')
    .replace(/<w:tab[^>]*\/>/gi, '  ')
    .replace(/<[^>]+>/g, '');
  return decodeXmlEntities(withStructure)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]*\|[ \t]*\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extracts plain text from a .docx (ZIP archive), reading header*.xml parts first
 * (so contact info in Word headers isn't lost) followed by word/document.xml,
 * while preserving table cell and paragraph boundaries.
 */
export async function extractTextFromDocxBuffer(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');

  interface ZipEntry {
    fileName: string;
    compression: number;
    compressedSize: number;
    localOffset: number;
  }
  const entries: ZipEntry[] = [];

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
      if (fileName === 'word/document.xml' || /^word\/header\d*\.xml$/i.test(fileName)) {
        entries.push({ fileName, compression, compressedSize, localOffset });
      }
    }
    i += 45 + fileNameLen + extraLen + commentLen;
  }

  // Order headers before main document body
  entries.sort((a, b) => {
    const aHeader = a.fileName.includes('header') ? 0 : 1;
    const bHeader = b.fileName.includes('header') ? 0 : 1;
    if (aHeader !== bHeader) return aHeader - bHeader;
    return a.fileName.localeCompare(b.fileName);
  });

  const parts: string[] = [];
  for (const entry of entries) {
    if (entry.localOffset < 0 || entry.localOffset + 30 >= bytes.length) continue;
    const fileNameLen = view.getUint16(entry.localOffset + 26, true);
    const extraLen = view.getUint16(entry.localOffset + 28, true);
    const dataStart = entry.localOffset + 30 + fileNameLen + extraLen;
    const payload = bytes.subarray(
      dataStart,
      Math.min(dataStart + entry.compressedSize, bytes.length)
    );
    let xmlBytes: Uint8Array | null = null;
    if (entry.compression === 0) {
      xmlBytes = payload;
    } else if (entry.compression === 8) {
      xmlBytes = await decompressBytes(payload, 'deflate-raw');
    }
    if (xmlBytes) {
      const txt = xmlToPlainText(decoder.decode(xmlBytes));
      if (txt) parts.push(txt);
    }
  }

  const combined = parts.join('\n').trim();
  if (combined) return combined;

  throw new Error(
    'Could not extract text from this .docx file. Try pasting your resume text or saving as .txt.'
  );
}

/**
 * Reconstructs clean reading-order lines from positioned PDF text spans.
 * Automatically detects 2-column resume layouts (Canva, Overleaf/LaTeX, LinkedIn exports)
 * by finding a clear vertical gutter below the header band so columns are read separately
 * rather than interleaved.
 */
export function reconstructPageLinesFromPdfItems(
  rawItems: PdfTextSpan[],
  pageWidth = 612,
  pageHeight = 792
): string[] {
  const items = rawItems.filter((it) => it.str && it.str.trim().length > 0);
  if (items.length === 0) return [];

  const buildLines = (group: PdfTextSpan[]): string[] => {
    if (group.length === 0) return [];
    const sorted = [...group].sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: Array<{ y: number; height: number; spans: PdfTextSpan[] }> = [];

    for (const span of sorted) {
      const h = Math.max(span.height || 10, 6);
      const tolerance = Math.max(3, h * 0.48);
      const existing = rows.find((r) => Math.abs(r.y - span.y) <= tolerance);
      if (existing) {
        existing.spans.push(span);
      } else {
        rows.push({ y: span.y, height: h, spans: [span] });
      }
    }

    rows.sort((a, b) => b.y - a.y);

    const out: string[] = [];
    for (const row of rows) {
      row.spans.sort((a, b) => a.x - b.x);
      let line = '';
      let prevEnd: number | null = null;
      for (const s of row.spans) {
        const text = s.str.replace(/\s+/g, ' ');
        if (prevEnd !== null) {
          const gap = s.x - prevEnd;
          const h = s.height || row.height;
          const charSpace = Math.max(1.2, h * 0.14);
          const needsPunctSpace =
            /[,;:]$/.test(line) && /^[A-Za-z0-9(]/.test(text);
          const needsParenSpace =
            /[A-Za-z0-9]$/.test(line) && /^\(/.test(text) && gap > 0.5;
          if (
            (gap > charSpace || needsPunctSpace || needsParenSpace) &&
            !line.endsWith(' ') &&
            !text.startsWith(' ')
          ) {
            line += gap > h * 1.8 ? '  ' : ' ';
          }
        }
        line += text;
        prevEnd = s.x + Math.max(s.width || 0, text.length * (s.height || 10) * 0.42);
      }
      const cleaned = line.replace(/[ \t]{3,}/g, '  ').trim();
      if (cleaned) out.push(cleaned);
    }
    return out;
  };

  // Detect 2-column layout below a potential full-width top header band
  const maxY = Math.max(...items.map((it) => it.y));
  const minY = Math.min(...items.map((it) => it.y));
  const spanY = Math.max(maxY - minY, 1);
  const actualWidth = Math.max(
    pageWidth,
    ...items.map((it) => it.x + Math.max(it.width, 0))
  );

  // Header items: spans wide enough to cross the middle near the top of the page
  const headerCutoffY = maxY - Math.min(pageHeight * 0.16, spanY * 0.22);
  const bodyItems = items.filter((it) => it.y < headerCutoffY);

  if (bodyItems.length >= 8) {
    const startX = Math.floor(actualWidth * 0.24);
    const endX = Math.floor(actualWidth * 0.76);
    const step = 4;

    let bestGapStart = -1;
    let bestGapWidth = 0;
    let curGapStart = -1;

    for (let x = startX; x <= endX; x += step) {
      let crossings = 0;
      for (const it of bodyItems) {
        const x1 = it.x;
        const x2 = it.x + Math.max(it.width, it.str.length * Math.max(it.height, 8) * 0.35);
        if (x1 < x && x2 > x) {
          crossings++;
          if (crossings > 1) break;
        }
      }
      if (crossings <= 1) {
        if (curGapStart === -1) curGapStart = x;
      } else {
        if (curGapStart !== -1) {
          const w = x - curGapStart;
          if (w > bestGapWidth) {
            bestGapWidth = w;
            bestGapStart = curGapStart;
          }
          curGapStart = -1;
        }
      }
    }
    if (curGapStart !== -1) {
      const w = endX - curGapStart;
      if (w > bestGapWidth) {
        bestGapWidth = w;
        bestGapStart = curGapStart;
      }
    }

    if (bestGapStart !== -1 && bestGapWidth >= 14) {
      const splitX = bestGapStart + bestGapWidth / 2;
      // Separate full-width top header items from two-column body items
      const topHeader: PdfTextSpan[] = [];
      const leftCol: PdfTextSpan[] = [];
      const rightCol: PdfTextSpan[] = [];

      for (const it of items) {
        const x2 = it.x + Math.max(it.width, 0);
        if (it.y >= headerCutoffY && (x2 > splitX && it.x < splitX)) {
          topHeader.push(it);
        } else if (it.y >= headerCutoffY && items.some((other) => other.y >= headerCutoffY && other.x < splitX && other.x + other.width > splitX)) {
          topHeader.push(it);
        } else if (it.x + (it.width || 0) / 2 < splitX) {
          leftCol.push(it);
        } else {
          rightCol.push(it);
        }
      }

      const leftLines = buildLines(leftCol);
      const rightLines = buildLines(rightCol);
      if (leftLines.length >= 3 && rightLines.length >= 3) {
        // Put whichever column contains Experience/Summary second or preserve natural left->right order;
        // if left is narrow sidebar (skills/contact) and right is wide main column, check if top header already has name.
        const headerLines = buildLines(topHeader);
        return [...headerLines, ...leftLines, ...rightLines];
      }
    }
  }

  return buildLines(items);
}

async function extractTextWithPdfJs(bytes: Uint8Array): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const [pdfjsLib, workerUrlMod] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    if (pdfjsLib.GlobalWorkerOptions && workerUrlMod?.default) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;
    }

    const loadingTask = pdfjsLib.getDocument({
      data: bytes.slice(),
      useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;
    const allPageLines: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const spans: PdfTextSpan[] = [];

      for (const item of textContent.items) {
        if (!('str' in item) || typeof item.str !== 'string') continue;
        const tx = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
        spans.push({
          str: item.str,
          x: Number(tx[4]) || 0,
          y: Number(tx[5]) || 0,
          width: Number(item.width) || 0,
          height: Math.abs(Number(tx[3]) || Number(item.height) || 10),
          hasEOL: Boolean(item.hasEOL),
        });
      }

      const pageLines = reconstructPageLinesFromPdfItems(spans, viewport.width, viewport.height);
      if (pageLines.length > 0) {
        allPageLines.push(...pageLines);
      }
    }

    const text = allPageLines.join('\n').trim();
    return text.length >= 30 ? text : null;
  } catch {
    return null;
  }
}

// --- Pure-JS PDF text fallback (used in Node/tests or if PDF.js is unavailable) ---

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

  if (cmap.size > 0) {
    let out = '';
    const keyLen = cmap.keys().next().value?.length || 4;
    for (let i = 0; i + keyLen <= hex.length; i += keyLen) {
      const code = hex.slice(i, i + keyLen);
      out += cmap.get(code) ?? '';
    }
    if (out) return out;
  }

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

async function extractTextFromPdfBufferFallback(bytes: Uint8Array): Promise<string> {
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

  const pageContentObjs = new Set<number>();
  for (const pageMatch of latin1.matchAll(
    /\/Type\s*\/Page\b[\s\S]{0,800}?\/Contents\s*(?:\[([^\]]+)\]|(\d+)\s+\d+\s+R)/g
  )) {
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

  let result = collected.join('\n').trim();
  if (result.length < 40) {
    const fallback = extractTextFromPdfOperators(latin1, fontCmaps, fallbackCmap).trim();
    if (fallback.length > result.length) result = fallback;
  }
  return result;
}

/**
 * Extracts readable text from PDFs using Mozilla PDF.js (supporting modern PDFs,
 * compressed object streams, embedded Unicode fonts, and 2-column resumes), with
 * a zero-dependency fallback parser when running outside the browser.
 */
export async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const pdfJsText = await extractTextWithPdfJs(bytes);
  const raw = pdfJsText ?? (await extractTextFromPdfBufferFallback(bytes));

  const result = normalizeUnicode(raw)
    .replace(/([•●▪▫◦])\s*\n\s*/g, '$1 ')
    .replace(/\n\s*,\s*\n/g, ', ')
    .replace(/,\s*\n\s*/g, ', ')
    .replace(/@\s+/g, '@')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const readableChars = result.replace(/[^a-zA-Z0-9\s.,;:@()-]/g, '').trim();
  if (readableChars.length < 40) {
    throw new Error(
      'This PDF appears to be scanned (image-only) or protected. Try pasting your resume text or uploading a .docx / .txt file.'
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
      .replace(/\\par\b/gi, '\n')
      .replace(/\\[a-z]+\d*\s?/gi, ' ')
      .replace(/[{}]/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  return text;
}

// --- Structural Section Parsers ---

function stripTrailingLocation(text: string): string {
  return text.replace(TRAILING_LOCATION_RE, '').replace(/[\s,|·•\-–—]+$/, '').trim();
}

function splitRoleAndCompany(raw: string): { role: string; company: string; focus: string } {
  const clean = stripTrailingLocation(raw);
  if (!clean) return { role: '', company: '', focus: '' };

  let parts: string[] = [];
  if (clean.includes('|')) {
    parts = clean.split('|').map((p) => stripTrailingLocation(p.trim())).filter(Boolean);
  } else if (/\s+at\s+/i.test(clean)) {
    const [r, c] = clean.split(/\s+at\s+/i);
    return {
      role: (r || '').trim(),
      company: stripTrailingLocation((c || '').trim()),
      focus: '',
    };
  } else if (/\s+[—–-]\s+/.test(clean)) {
    parts = clean.split(/\s+[—–-]\s+/).map((p) => stripTrailingLocation(p.trim())).filter(Boolean);
  } else if (/\s+[•·]\s+/.test(clean)) {
    parts = clean.split(/\s+[•·]\s+/).map((p) => stripTrailingLocation(p.trim())).filter(Boolean);
  } else if (clean.includes(',')) {
    parts = clean
      .split(',')
      .map((p) => stripTrailingLocation(p.trim()))
      .filter(Boolean);
    if (parts.length >= 3) {
      // e.g. "UX Engineer, Google Workspace, Google" -> role: "UX Engineer", focus: "Google Workspace", company: "Google"
      // e.g. "Senior UX Lead, Org Admin, Google Summer of Code, Liquid Galaxy"
      return {
        role: parts[0],
        focus: parts.slice(1, -1).join(', '),
        company: parts[parts.length - 1],
      };
    }
  } else {
    return { role: clean, company: '', focus: '' };
  }

  if (parts.length >= 3) {
    return { role: parts[0], focus: parts[1], company: parts.slice(2).join(' | ') };
  }
  if (parts.length === 2) {
    const [first, second] = parts;
    const firstIsRole = ROLE_TITLE_HINT_RE.test(first);
    const secondIsRole = ROLE_TITLE_HINT_RE.test(second);
    // Handle "Company — Role" format (e.g. "Stripe — Senior Software Engineer")
    if (!firstIsRole && secondIsRole) {
      return { role: second, company: first, focus: '' };
    }
    return { role: first, company: second, focus: '' };
  }
  return { role: parts[0] || clean, company: '', focus: '' };
}

function joinWrappedLines(lines: string[]): string[] {
  const merged: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^[\-_—=]{3,}$/.test(line)) {
      if (merged.length > 0 && merged[merged.length - 1] !== '') {
        merged.push('');
      }
      continue;
    }

    const prev = merged.length > 0 ? merged[merged.length - 1] : '';
    const startsNewBullet = isBulletLine(line);
    const hasDate = DATE_RANGE_RE.test(line);
    const prevHasDate = Boolean(prev && DATE_RANGE_RE.test(prev));
    const prevIsBullet = Boolean(prev && isBulletLine(prev));
    const prevEndsSentence = /[.!?]$/.test(prev);
    const looksLikeProseLine = prev.length >= 45 && !prevHasDate;
    const looksLikeHeaderLine =
      !prevIsBullet &&
      /\s(?:\||—|–)\s/.test(line) &&
      line.length <= 95 &&
      !prevEndsSentence;
    const looksLikeContinuation =
      prev !== '' &&
      !startsNewBullet &&
      !hasDate &&
      !looksLikeHeaderLine &&
      (prevIsBullet || looksLikeProseLine) &&
      (!prevEndsSentence || /^[a-z(0-9]/.test(line));

    if (looksLikeContinuation) {
      if (prev.endsWith('-') && /^[a-z]/.test(line)) {
        merged[merged.length - 1] = `${prev.slice(0, -1)}${line}`;
      } else {
        merged[merged.length - 1] = `${prev} ${line}`;
      }
    } else {
      merged.push(line);
    }
  }
  return merged;
}

function parseExperienceBlock(rawLines: string[], defaultFocus = ''): ResumeExperience[] {
  const lines = joinWrappedLines(rawLines);
  const entries: ResumeExperience[] = [];
  let current: ResumeExperience | null = null;

  const pushCurrent = () => {
    if (!current) return;
    if (!current.role && !current.company && current.bullets.length === 0) return;
    entries.push({
      ...current,
      role: current.role || 'Role',
      focus: current.focus || defaultFocus,
      company: current.company || (defaultFocus === 'Project' ? 'Personal / Team Project' : ''),
      bullets: current.bullets.filter(Boolean),
    });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    if (isBulletLine(line)) {
      const bullet = stripBullet(line);
      if (!current) {
        current = {
          id: `up-e-${entries.length + 1}`,
          role: defaultFocus === 'Project' ? 'Key Project' : 'Professional Experience',
          focus: defaultFocus,
          company: '',
          dates: '',
          bullets: [],
        };
      }
      if (bullet) current.bullets.push(bullet);
      continue;
    }

    const dateMatch = line.match(DATE_RANGE_RE);
    const hasExplicitSeparator = /\s(?:\||—|–|•|·|\bat\b)\s/i.test(line);
    const isShortNonSentence = line.length <= 105 && !/[.!?]$/.test(line);

    // Check if this line completes a 2-line header for the current entry (before any bullets)
    if (current && current.bullets.length === 0) {
      const withoutDates = dateMatch
        ? line.replace(dateMatch[0], '').replace(/[\s,|·•\-–—()]+/g, ' ').trim()
        : line;

      // Case 1: Pure date/location sub-line ("Jan 2022 - Present | New York, NY")
      if (dateMatch && !current.dates && stripTrailingLocation(withoutDates).length < 28) {
        current.dates = dateMatch[0].trim();
        const leftover = stripTrailingLocation(withoutDates);
        if (!current.company && leftover) {
          current.company = leftover;
        }
        continue;
      }

      // Case 2: Second line of a 2-line header (Company first -> Role second, OR Role first -> Company/Dates second)
      if (!current.company && isShortNonSentence) {
        const subDates = dateMatch ? dateMatch[0].trim() : '';
        const cleanedLine = stripTrailingLocation(
          dateMatch ? line.replace(dateMatch[0], '').replace(/[\s,|·•\-–—]+$/, '').trim() : line
        );
        if (cleanedLine) {
          if (subDates && !current.dates) current.dates = subDates;
          const prevLooksLikeRole = ROLE_TITLE_HINT_RE.test(current.role);
          const nextLooksLikeRole = ROLE_TITLE_HINT_RE.test(cleanedLine);
          if (!prevLooksLikeRole && nextLooksLikeRole) {
            // Line 1 was Company, Line 2 is Role!
            current.company = current.role;
            current.role = cleanedLine;
          } else {
            current.company = cleanedLine;
          }
          continue;
        }
      }
    }

    const startsNewEntry =
      Boolean(dateMatch) ||
      !current ||
      (hasExplicitSeparator && isShortNonSentence) ||
      (current.bullets.length > 0 && isShortNonSentence && line.split(/\s+/).length <= 10);

    if (startsNewEntry) {
      pushCurrent();
      const dates = dateMatch ? dateMatch[0].trim() : '';
      const withoutDates = dateMatch
        ? line.replace(dateMatch[0], '').replace(/[\s,|·•\-–—()]+$/, '').trim()
        : line;

      const { role, company, focus } = splitRoleAndCompany(withoutDates);
      current = {
        id: `up-e-${entries.length + 1}`,
        role,
        focus: focus || defaultFocus,
        company,
        dates,
        bullets: [],
      };
    } else if (current) {
      // Plain-text description paragraph inside an experience entry
      current.bullets.push(line);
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
    if (colonIdx > 1 && colonIdx < 38) {
      const label = line.slice(0, colonIdx).trim();
      const items = line
        .slice(colonIdx + 1)
        .trim()
        .replace(/\s*[•·|;]\s*/g, ', ')
        .replace(/(?:,\s*)+/g, ', ')
        .replace(/^,\s*|\s*,$/g, '');
      if (items) {
        groups.push({ id: `up-s-${groups.length + 1}`, label, items });
        continue;
      }
    }
    // If previous line created a group and this line looks like a wrapped continuation
    if (groups.length > 0 && ungrouped.length === 0 && !rawLine.trim().match(/^[•●▪\-*+]/) && line.length < 110 && !line.includes(':')) {
      const last = groups[groups.length - 1];
      const extra = line.replace(/\s*[•·|;]\s*/g, ', ');
      last.items = `${last.items}, ${extra}`
        .replace(/(?:,\s*)+/g, ', ')
        .replace(/^,\s*|\s*,$/g, '');
      continue;
    }
    ungrouped.push(line.replace(/\s*[•·|;]\s*/g, ', '));
  }

  if (ungrouped.length > 0) {
    // Join wrapped comma-separated skill lines with a space when the previous line didn't end with a comma
    // (e.g. "WCAG, User\nExperience, Figma" -> "WCAG, User Experience, Figma")
    let combined = '';
    for (const part of ungrouped) {
      if (!combined) {
        combined = part;
      } else if (combined.includes(',') && !/[,;•·|]$/.test(combined.trim())) {
        combined = `${combined} ${part}`;
      } else {
        combined = `${combined}, ${part}`;
      }
    }
    const items = combined
      .replace(/(?:,\s*)+/g, ', ')
      .replace(/^,\s*|\s*,$/g, '')
      .trim();
    if (items) {
      groups.push({
        id: `up-s-${groups.length + 1}`,
        label: groups.length > 0 ? 'Additional skills' : 'Core skills',
        items,
      });
    }
  }

  return groups;
}

function parseEducationBlock(rawLines: string[]): ResumeEducation[] {
  const items: ResumeEducation[] = [];
  let current: ResumeEducation | null = null;

  const pushCurrent = () => {
    if (!current) return;
    if (!current.degree && !current.institution) return;
    items.push({
      id: `up-ed-${items.length + 1}`,
      degree: current.degree || current.institution,
      institution: current.degree ? current.institution : '',
      year: current.year,
    });
    current = null;
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^[\-_—=]{3,}$/.test(trimmed)) {
      pushCurrent();
      continue;
    }

    const line = stripBullet(trimmed);
    const dateRangeMatch = line.match(DATE_RANGE_RE);
    const yearMatch = dateRangeMatch || line.match(SINGLE_YEAR_OR_EXPECTED_RE);
    const year = yearMatch ? (yearMatch[1] || yearMatch[0]).trim() : '';
    const clean = yearMatch
      ? line
          .replace(yearMatch[0], '')
          .replace(/\(\s*\)/g, '')
          .replace(/[\s,|·•\-–—]+$/, '')
          .trim()
      : line;

    // GPA / CGPA / Honors / Coursework continuation line attaches to the most recent entry instead of becoming a fake degree
    const prevEduTarget = current ?? (items.length > 0 ? items[items.length - 1] : null);
    if (
      prevEduTarget &&
      /^(?:c?gpa|grade\s+point|honors?|dean'?s\s+list|magna|summa|cum\s+laude|relevant\s+coursework|coursework|activities)/i.test(
        clean
      )
    ) {
      if (/c?gpa/i.test(clean) && !/c?gpa/i.test(prevEduTarget.degree)) {
        prevEduTarget.degree = `${prevEduTarget.degree} (${clean.replace(/\.$/, '')})`;
      }
      if (year && !prevEduTarget.year) prevEduTarget.year = year;
      continue;
    }

    // Check if single line already has both degree and institution separated by |, —, or ,
    const sepMatch = clean.match(/^(.+?)\s*(?:\||—|–)\s*(.+)$/);
    const commaParts = !sepMatch && clean.includes(',') ? [clean.slice(0, clean.indexOf(',')).trim(), clean.slice(clean.indexOf(',') + 1).trim()] : null;

    if (sepMatch) {
      pushCurrent();
      const left = sepMatch[1].trim();
      const right = sepMatch[2].trim();
      const leftIsSchool = INSTITUTION_HINT_RE.test(left) && !DEGREE_HINT_RE.test(left);
      items.push({
        id: `up-ed-${items.length + 1}`,
        degree: leftIsSchool ? right : left,
        institution: leftIsSchool ? left : right,
        year,
      });
      continue;
    }

    if (
      commaParts &&
      ((DEGREE_HINT_RE.test(commaParts[0]) && INSTITUTION_HINT_RE.test(commaParts[1])) ||
        (INSTITUTION_HINT_RE.test(commaParts[0]) && DEGREE_HINT_RE.test(commaParts[1])))
    ) {
      pushCurrent();
      const firstIsSchool = INSTITUTION_HINT_RE.test(commaParts[0]) && !DEGREE_HINT_RE.test(commaParts[0]);
      items.push({
        id: `up-ed-${items.length + 1}`,
        degree: firstIsSchool ? commaParts[1] : commaParts[0],
        institution: firstIsSchool ? commaParts[0] : commaParts[1],
        year,
      });
      continue;
    }

    const isSchoolLine = INSTITUTION_HINT_RE.test(clean) && !DEGREE_HINT_RE.test(clean);
    const isDegreeLine = DEGREE_HINT_RE.test(clean);

    // Multi-line education entry: Institution on line 1, Degree on line 2 (or vice versa)
    if (current) {
      if (isDegreeLine && !current.degree) {
        current.degree = clean;
        if (year && !current.year) current.year = year;
        continue;
      }
      if (isSchoolLine && !current.institution) {
        current.institution = clean;
        if (year && !current.year) current.year = year;
        continue;
      }
      if (!clean && year && !current.year) {
        current.year = year;
        continue;
      }
      pushCurrent();
    }

    if (isSchoolLine) {
      current = {
        id: `up-ed-${items.length + 1}`,
        degree: '',
        institution: clean,
        year,
      };
    } else if (
      commaParts &&
      commaParts[1] &&
      !new RegExp(`^(${US_STATES}|${COUNTRIES})$`, 'i').test(commaParts[1]) &&
      !LOCATION_RE.test(commaParts[1])
    ) {
      current = {
        id: `up-ed-${items.length + 1}`,
        degree: commaParts[0],
        institution: commaParts[1],
        year,
      };
    } else {
      current = {
        id: `up-ed-${items.length + 1}`,
        degree: clean,
        institution: '',
        year,
      };
    }
  }

  pushCurrent();
  return items;
}

function parseLanguagesBlock(lines: string[]): ResumeLanguage[] {
  const joined = lines.map((l) => stripBullet(l.trim())).filter(Boolean).join(', ');
  if (!joined) return [];
  return joined
    .split(/[,;|•·]/)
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
      const sep = part.split(/\s*(?::|—|–|-)\s*/);
      if (sep.length === 2 && sep[0] && sep[1]) {
        return {
          id: `up-l-${idx + 1}`,
          language: sep[0].trim(),
          level: sep[1].trim(),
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
 * Converts raw resume text (from PDF, DOCX, TXT, MD, RTF, or pasted text)
 * into the structured Manhattan ResumeData format across any industry or layout.
 */
export function parseResumeTextToData(
  rawText: string,
  options: ParseResumeOptions = {}
): ResumeData {
  const track: JobTrack = options.track || 'pm';
  const normalized = normalizeUnicode(rawText)
    .replace(/([•●▪▫◦])\s*\n\s*/g, '$1 ')
    .replace(/\s*@\s*/g, '@')
    .trim();

  const lines = normalized.split('\n');
  const headerLines: string[] = [];
  const sections: Record<SectionKey, string[]> = {
    about: [],
    summary: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    languages: [],
    other: [],
  };

  let activeSection: SectionKey | null = null;
  for (const line of lines) {
    const detected = detectSectionHeading(line, activeSection);
    if (detected) {
      activeSection = detected.key;
      if (detected.inlineRest) {
        sections[activeSection].push(detected.inlineRest);
      }
      continue;
    }
    if (!activeSection) {
      if (line.trim()) headerLines.push(line.trim());
    } else {
      sections[activeSection].push(line);
    }
  }

  const headerBlob = headerLines.join(' | ');
  const email = (
    normalized.match(EMAIL_RE)?.[0]?.replace(/\s+/g, '') ||
    options.fallbackEmail ||
    ''
  ).trim();
  const phone = (extractPhone(headerBlob) || extractPhone(normalized) || options.fallbackPhone || '').trim();
  const linkedinRaw = (normalized.match(LINKEDIN_RE)?.[0] || options.fallbackLinkedin || '').trim();
  const linkedinUrl =
    linkedinRaw && !linkedinRaw.startsWith('http') ? `https://${linkedinRaw}` : linkedinRaw;
  const location = (
    headerBlob.match(LOCATION_RE)?.[1] ||
    options.fallbackLocation ||
    'New York, NY'
  ).trim();

  let workAuth = '';
  const nonContactHeaderLines: string[] = [];

  for (const h of headerLines) {
    if (/authorized|work auth|visa|sponsorship|citizen|green card|permanent resident/i.test(h)) {
      workAuth = h;
      continue;
    }
    if (DATE_RANGE_RE.test(h)) continue;
    if (/^(linkedin|github|portfolio|design portfolio|website|resume|cv|curriculum vitae|phone|email|location|\|)$/i.test(h.trim())) {
      continue;
    }
    const stripped = h
      .replace(EMAIL_RE, '')
      .replace(LINKEDIN_RE, '')
      .replace(URL_RE, '')
      .replace(phone || '$^', '')
      .replace(LOCATION_RE, '')
      .replace(/\b(?:email|phone|tel|mobile|cell|linkedin|github|portfolio|website)\s*:?\s*/gi, '')
      .replace(/^[|\s•·,/-]+|[|\s•·,/-]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (stripped.length >= 2 && !/^\d{4}$/.test(stripped) && !looksLikePhoneOnly(stripped)) {
      nonContactHeaderLines.push(stripped);
    }
  }

  // Always prefer the candidate's real name extracted from the uploaded resume over fallbackName!
  let extractedName = '';
  let headline = '';

  if (nonContactHeaderLines.length > 0) {
    const firstCandidate = nonContactHeaderLines[0];
    const wordCount = firstCandidate.split(/\s+/).length;
    if (wordCount <= 5 && !/[.!?]$/.test(firstCandidate) && !/^\d/.test(firstCandidate)) {
      extractedName = toDisplayName(firstCandidate);
      if (nonContactHeaderLines.length > 1) {
        headline = nonContactHeaderLines[1];
      }
    } else {
      headline = firstCandidate;
    }
  }

  const fullName = extractedName || options.fallbackName?.trim() || 'John Doe';

  // Parse structured sections
  let experience = parseExperienceBlock(sections.experience);
  const projects = parseExperienceBlock(sections.projects, 'Project');
  if (projects.length > 0) {
    if (experience.length === 0) {
      experience = projects;
    } else {
      // Keep up to 3 notable projects with bullets so project work isn't dropped
      const richProjects = projects.filter((p) => p.bullets.length > 0).slice(0, 3);
      experience = [...experience, ...richProjects].map((e, idx) => ({
        ...e,
        id: `up-e-${idx + 1}`,
      }));
    }
  }

  const skills = parseSkillsBlock(sections.skills);
  const education = parseEducationBlock(sections.education);

  // Fold certifications cleanly so credentials/licenses aren't discarded
  const certLines = sections.certifications.map((l) => stripBullet(l.trim())).filter(Boolean);
  if (certLines.length > 0) {
    if (certLines.length <= 4 && certLines.every((c) => c.length < 90)) {
      for (const cert of certLines) {
        const yearMatch = cert.match(SINGLE_YEAR_OR_EXPECTED_RE);
        education.push({
          id: `up-ed-${education.length + 1}`,
          degree: yearMatch ? cert.replace(yearMatch[0], '').replace(/[\s,()\-–]+$/, '').trim() : cert,
          institution: 'Certification',
          year: yearMatch ? (yearMatch[1] || yearMatch[0]).trim() : '',
        });
      }
    } else {
      skills.push({
        id: `up-s-${skills.length + 1}`,
        label: 'Certifications',
        items: certLines.join(', '),
      });
    }
  }

  const languages = parseLanguagesBlock(sections.languages);

  // Synthesize a truthful headline if header didn't include one
  if (!headline) {
    const latestRole = experience[0]?.role;
    const topSkills = skills[0]?.items
      .split(/,\s*/)
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
    if (latestRole && topSkills) {
      headline = `${latestRole} | ${topSkills}`;
    } else if (latestRole) {
      headline = latestRole;
    } else {
      headline = `${TRACK_LABELS[track]} Professional`;
    }
  }

  // About & Summary (merge wrapped prose lines)
  const combinedIntro = joinWrappedLines([...sections.about, ...sections.summary]).filter(Boolean);
  const summaryBullets = combinedIntro.filter(isBulletLine).map(stripBullet).filter(Boolean);
  const aboutParagraphs = combinedIntro.filter((l) => !isBulletLine(l)).map((l) => l.trim());

  let about = aboutParagraphs.join(' ');
  let summary =
    summaryBullets.length > 0
      ? summaryBullets
      : aboutParagraphs.length > 1
        ? aboutParagraphs.slice(1)
        : [];

  // Preserve notable Extracurricular / Honors / Achievements highlights in Summary if Summary is empty
  if (summary.length === 0 && sections.other.length > 0) {
    const otherHighlights = joinWrappedLines(sections.other)
      .filter((l) => l.trim().length > 15)
      .map((l) => stripBullet(l))
      .filter((l) => l.length > 15)
      .slice(0, 4);
    if (otherHighlights.length > 0) {
      summary = otherHighlights;
    }
  }

  // If resume had no explicit summary/about section (common for SWE/Design resumes),
  // keep `about` grounded strictly in parsed experience + skills without inventing facts.
  if (!about && experience.length > 0) {
    const topExp = experience[0];
    const topSkills = skills
      .slice(0, 2)
      .map((s) => s.items.split(/,\s*/).slice(0, 3).join(', '))
      .filter(Boolean)
      .join(', ');
    const roleClause = topExp.company ? `${topExp.role} at ${topExp.company}` : topExp.role;
    about = topSkills
      ? `${roleClause} with hands-on experience in ${topSkills}.`
      : `${roleClause} focused on delivering high-impact outcomes.`;
  }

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
