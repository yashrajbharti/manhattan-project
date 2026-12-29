import type { JobListing } from '../types';
import type { AppLanguage } from './i18n';
import { decodeHtmlEntities } from './jobParser';

export interface TranslatedJobContent {
  title: string;
  summary: string;
  description: string[];
  requirements: string[];
  translatedAt: string;
}

const STORAGE_KEY = 'mdesk_job_translations_v1';
const chunkMemoryCache = new Map<string, string>();

/**
 * Splits a potentially long paragraph into sentence-aligned chunks <= maxLen characters
 * so free translation endpoints never truncate or reject long descriptions.
 */
export function splitIntoTranslationChunks(text: string, maxLen = 420): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      // Hard-wrap an exceptionally long run-on sentence on word boundaries
      const words = sentence.split(/\s+/);
      let piece = '';
      for (const word of words) {
        if ((piece ? `${piece} ${word}` : word).length > maxLen) {
          if (piece) chunks.push(piece);
          piece = word;
        } else {
          piece = piece ? `${piece} ${word}` : word;
        }
      }
      if (piece) chunks.push(piece);
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxLen) {
      if (current) chunks.push(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

type TranslationStore = Record<string, Partial<Record<AppLanguage, TranslatedJobContent>>>;

function readStore(): TranslationStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as TranslationStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: TranslationStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

export function loadCachedJobTranslation(
  jobId: string,
  targetLang: AppLanguage
): TranslatedJobContent | null {
  const store = readStore();
  return store[jobId]?.[targetLang] ?? null;
}

export function loadAllCachedJobTranslations(
  targetLang: AppLanguage
): Record<string, TranslatedJobContent> {
  const store = readStore();
  const out: Record<string, TranslatedJobContent> = {};
  for (const [jobId, byLang] of Object.entries(store)) {
    const hit = byLang?.[targetLang];
    if (hit) out[jobId] = hit;
  }
  return out;
}

export function saveCachedJobTranslation(
  jobId: string,
  targetLang: AppLanguage,
  content: TranslatedJobContent
): void {
  const store = readStore();
  store[jobId] = {
    ...(store[jobId] ?? {}),
    [targetLang]: content,
  };
  writeStore(store);
}

async function translateSingleChunkDirect(
  chunk: string,
  source: AppLanguage,
  target: AppLanguage
): Promise<string> {
  const key = `${source}|${target}|${chunk}`;
  const cached = chunkMemoryCache.get(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${source}|${target}`;
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) return chunk;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = data.responseData?.translatedText;
    if (!translated || data.responseStatus === 429 || /MYMEMORY WARNING/i.test(translated)) {
      return chunk;
    }
    const clean = decodeHtmlEntities(translated).trim();
    if (clean) {
      if (chunkMemoryCache.size > 4000) {
        chunkMemoryCache.clear();
      }
      chunkMemoryCache.set(key, clean);
      return clean;
    }
    return chunk;
  } catch {
    return chunk;
  } finally {
    clearTimeout(timer);
  }
}

async function translateParagraphDirect(
  text: string,
  source: AppLanguage,
  target: AppLanguage
): Promise<string> {
  const chunks = splitIntoTranslationChunks(text, 420);
  if (chunks.length === 0) return '';
  const results: string[] = [];
  for (let i = 0; i < chunks.length; i += 4) {
    const batch = chunks.slice(i, i + 4);
    const out = await Promise.all(
      batch.map((c) => translateSingleChunkDirect(c, source, target))
    );
    results.push(...out);
  }
  return results.join(' ');
}

export async function translateTexts(
  texts: string[],
  target: AppLanguage,
  source: AppLanguage = target === 'uk' ? 'en' : 'uk'
): Promise<string[]> {
  if (texts.length === 0) return [];
  if (source === target) return texts;

  const sanitized = texts.slice(0, 30).map((item) => (typeof item === 'string' ? item.slice(0, 2500) : ''));
  const translations: string[] = [];

  for (let i = 0; i < sanitized.length; i += 4) {
    const batch = sanitized.slice(i, i + 4);
    const batchOut = await Promise.all(
      batch.map((txt) => translateParagraphDirect(txt, source, target))
    );
    translations.push(...batchOut);
  }

  return translations;
}

/**
 * Translates a full job listing (title, summary, description paragraphs, requirements)
 * into targetLang, using localStorage caching so re-opening the same role is instant.
 */
export async function translateJobContent(
  job: JobListing,
  targetLang: AppLanguage,
  forceRefresh = false
): Promise<TranslatedJobContent> {
  if (!forceRefresh) {
    const cached = loadCachedJobTranslation(job.id, targetLang);
    if (cached && cached.description.length === job.description.length) {
      return cached;
    }
  }

  const payload = [
    job.title,
    job.summary,
    ...job.description,
    ...job.requirements,
  ];

  const translated = await translateTexts(payload, targetLang, 'en');
  const title = translated[0] || job.title;
  const summary = translated[1] || job.summary;
  const descEnd = 2 + job.description.length;
  const description = translated.slice(2, descEnd);
  const requirements = translated.slice(descEnd);

  const result: TranslatedJobContent = {
    title,
    summary,
    description,
    requirements,
    translatedAt: new Date().toISOString(),
  };

  saveCachedJobTranslation(job.id, targetLang, result);
  return result;
}

/**
 * Lazily translates summaries for a small batch of visible job cards on the feed.
 */
export async function translateJobCardSummaries(
  jobs: JobListing[],
  targetLang: AppLanguage
): Promise<Record<string, { summary: string }>> {
  if (jobs.length === 0) return {};
  const texts = jobs.map((job) => job.summary);
  const translated = await translateTexts(texts, targetLang, 'en');
  const out: Record<string, { summary: string }> = {};
  jobs.forEach((job, idx) => {
    out[job.id] = { summary: translated[idx] || job.summary };
  });
  return out;
}
