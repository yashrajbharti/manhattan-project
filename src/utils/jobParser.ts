import type { JobSource, JobTrack, WorkMode } from '../types';
import { MANHATTAN_NEIGHBORHOODS } from '../types';

const EXCLUDED_TITLE_RE =
  /\b(account executive|sales development|sdr\b|bdr\b|solutions architect|counsel|attorney|paralegal|registered nurse|nurse practitioner|physician|psychiatrist|therapist|psychologist|dentist)\b/i;

const ENG_TITLE_RE =
  /\b(software engineer|frontend engineer|front-end engineer|backend engineer|back-end engineer|full[- ]?stack|staff engineer|principal engineer|founding engineer|ux engineer|ui engineer|design engineer|product engineer|web engineer|mobile engineer|ios engineer|android engineer|machine learning engineer|ml engineer|ai engineer|applied ai|data engineer|devops|site reliability|sre|security engineer|platform engineer|infrastructure engineer|cloud engineer|systems engineer|qa engineer|test engineer|engineering manager|developer)\b/i;

const DESIGN_TITLE_RE =
  /\b(product designer|ux designer|ui designer|ui\/ux|ux\/ui|interaction designer|visual designer|brand designer|design systems|design lead|staff designer|principal designer|lead designer|ux researcher|user researcher|design researcher|content designer|ux writer|motion designer|web designer|experience designer|service designer|graphic designer|creative director)\b/i;

const PHARMACY_TITLE_RE =
  /\b(pharmac\w*|rx|prescription\w*|medication\w*|dispens\w*|formulary|prior authorization|clinical pharmacy|drug safety|pharmacovigilance)\b/i;

const HR_TITLE_RE =
  /\b(hr\b|hris|human resources|people operations|people ops|people partner|people business partner|talent acquisition|recruiter|recruiting|onboarding|benefits|total rewards|compensation|employee relations|workforce|hr compliance|compliance coordinator|compliance specialist|people compliance)\b/i;

const PM_TITLE_RE =
  /\b(project manager|product manager|program manager|project coordinator|product operations|program operations|operations manager|delivery manager|clinical operations manager|implementation manager|scrum master)\b/i;

/**
 * Classifies a job title into one of the supported tracks (`hr`, `pharmacy`, `pm`, `eng`, `design`),
 * or returns null if the role is outside the supported fields.
 */
export function classifyJobTrack(title: string, extraContext = ''): JobTrack | null {
  const t = (title || '').trim();
  if (!t || EXCLUDED_TITLE_RE.test(t)) return null;

  if (ENG_TITLE_RE.test(t)) return 'eng';
  if (DESIGN_TITLE_RE.test(t)) return 'design';
  if (PHARMACY_TITLE_RE.test(t)) return 'pharmacy';
  if (HR_TITLE_RE.test(t)) return 'hr';
  if (PM_TITLE_RE.test(t)) return 'pm';

  // Secondary check if title is generic Coordinator/Specialist/Compliance with strong pharmacy/HR context
  if (/\b(coordinator|specialist|compliance)\b/i.test(t) && extraContext) {
    if (PHARMACY_TITLE_RE.test(extraContext)) return 'pharmacy';
    if (HR_TITLE_RE.test(extraContext)) return 'hr';
  }
  return null;
}

export function detectWorkMode(text: string): WorkMode {
  const lower = (text || '').toLowerCase();
  if (/\bhybrid\b|\bin-?office\s+\d+\s*days|\b2-3 days|\b3 days\/week/.test(lower)) {
    return 'Hybrid';
  }
  if (/\bon-?site\b|\bin-?person\b|\bin-?office\b/.test(lower)) {
    return 'On-site';
  }
  if (/\bremote\b/.test(lower)) {
    return 'Remote';
  }
  return 'Hybrid';
}

export function extractSalaryRange(text: string): string {
  const src = (text || '').replace(/\u00a0/g, ' ');
  // Full dollar range: $110,000 - $145,000 or $110,000–$145,000
  const fullMatch = src.match(
    /\$\s*(\d{2,3},\d{3})(?:\.\d{2})?\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3},\d{3})(?:\.\d{2})?/i
  );
  if (fullMatch) {
    return `$${fullMatch[1]}–$${fullMatch[2]}`;
  }

  // K shorthand: $95K - $120K
  const kMatch = src.match(/\$\s*(\d{2,3})\s*k\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3})\s*k/i);
  if (kMatch) {
    return `$${kMatch[1]},000–$${kMatch[2]},000`;
  }

  // Hourly range: $32/hr - $42/hr or $32 - $42 per hour
  const hrMatch = src.match(
    /\$\s*(\d{2,3}(?:\.\d{2})?)\s*(?:\/hr|\/hour|per hour)?\s*(?:-|–|—|to)\s*\$?\s*(\d{2,3}(?:\.\d{2})?)\s*(?:\/hr|\/hour|per hour)/i
  );
  if (hrMatch) {
    return `$${hrMatch[1]}–$${hrMatch[2]}/hr`;
  }

  return 'See posting';
}

export function decodeHtmlEntities(input: string): string {
  return (input || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&bull;/gi, '•')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)));
}

export function stripHtmlToSections(html: string): {
  summary: string;
  description: string[];
  requirements: string[];
  plainText: string;
} {
  // Some Greenhouse responses double-encode HTML (&lt;p&gt;...)
  let raw = decodeHtmlEntities(html || '');
  if (raw.includes('&lt;') && raw.includes('&gt;')) {
    raw = decodeHtmlEntities(raw);
  }

  // Extract <li> items for requirements/highlights before stripping tags
  const liMatches = Array.from(raw.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi))
    .map((m) =>
      decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((line) => line.length >= 18 && line.length <= 240);

  const plainText = decodeHtmlEntities(
    raw
      .replace(/<\/(p|div|h[1-6]|li|tr|section)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();

  const blocks = plainText
    .split('\n')
    .map((b) => b.trim())
    .filter((b) => b.length >= 40 && !/^(about us|who we are|equal opportunity|eeo|benefits|perks)/i.test(b));

  const description = blocks.slice(0, 3);
  const summary =
    (description[0] || plainText.slice(0, 200)).slice(0, 195).trim() +
    ((description[0] || plainText).length > 195 ? '...' : '');

  const reqCandidates = liMatches.filter((line) =>
    /\b(year|experience|degree|bachelor|master|skill|proficient|knowledge|manage|collaborat|strong|ability|familiar|background|track record|lead|partner)\b/i.test(
      line
    )
  );
  const requirements = (reqCandidates.length > 0 ? reqCandidates : liMatches).slice(0, 5);

  return {
    summary: summary || 'Live Manhattan opening fetched from company careers page.',
    description:
      description.length > 0
        ? description
        : ['Live Manhattan opening fetched directly from the employer career board.'],
    requirements,
    plainText,
  };
}

export function extractKeywordsFromJob(title: string, text: string, track: JobTrack): string[] {
  const candidates = [
    'HRIS',
    'I-9',
    'E-Verify',
    'onboarding',
    'compliance',
    'benefits',
    'recruiting',
    'Workday',
    'HHAeXchange',
    'pharmacy',
    'medication',
    'inventory',
    'prior authorization',
    'clinical',
    'healthcare',
    'project management',
    'product management',
    'program management',
    'roadmap',
    'stakeholder',
    'operations',
    'QA',
    'regulatory',
    'HIPAA',
    'analytics',
    'Cross-functional',
  ];
  const blob = `${title} ${text}`.toLowerCase();
  const found = candidates.filter((kw) => blob.includes(kw.toLowerCase()));
  if (found.length >= 3) return found.slice(0, 5);
  const defaults: Record<JobTrack, string[]> = {
    hr: ['HR Operations', 'Compliance', 'Onboarding', 'People Ops'],
    pharmacy: ['Pharmacy', 'Healthcare', 'Medication Operations', 'Compliance'],
    pm: ['Management', 'Operations', 'Cross-functional', 'Delivery'],
    eng: ['TypeScript', 'React', 'APIs', 'Cloud'],
    design: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
  };
  return Array.from(new Set([...found, ...defaults[track]])).slice(0, 5);
}

export function formatRelativePostedLabel(dateIso?: string): {
  postedLabel: string;
  postedDaysAgo: number;
} {
  if (!dateIso) return { postedLabel: 'Live', postedDaysAgo: 1 };
  const ts = Date.parse(dateIso);
  if (Number.isNaN(ts)) return { postedLabel: 'Live', postedDaysAgo: 1 };
  const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
  if (diffDays === 0) return { postedLabel: 'Today', postedDaysAgo: 0 };
  if (diffDays === 1) return { postedLabel: '1d ago', postedDaysAgo: 1 };
  if (diffDays < 30) return { postedLabel: `${diffDays}d ago`, postedDaysAgo: diffDays };
  return { postedLabel: 'Live', postedDaysAgo: Math.min(diffDays, 30) };
}

export interface ParsedLinkedInJob {
  title: string;
  company: string;
  track: JobTrack;
  neighborhood: string;
  workMode: WorkMode;
  source: JobSource;
  salaryRange: string;
  applyUrl: string;
  summary: string;
  description: string[];
  requirements: string[];
}

/**
 * Parses copied LinkedIn (or general job board) text into structured job listing fields
 * so the user can paste any LinkedIn job post and auto-fill the form in 1 click.
 */
export function parseLinkedInJobPaste(rawText: string): ParsedLinkedInJob {
  const cleaned = (rawText || '').replace(/\r/g, '').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Extract URL if present anywhere in the pasted text
  const urlMatch = cleaned.match(/https?:\/\/[^\s)>"']+/i);
  const applyUrl = urlMatch ? urlMatch[0].replace(/[.,;]+$/, '') : '';
  const source: JobSource = /linkedin\.com/i.test(applyUrl)
    ? 'LinkedIn'
    : /indeed\.com/i.test(applyUrl)
      ? 'Indeed'
      : /greenhouse\.io/i.test(applyUrl)
        ? 'Greenhouse'
        : /lever\.co/i.test(applyUrl)
          ? 'Lever'
          : /builtinnyc\.com/i.test(applyUrl)
            ? 'Built In NYC'
            : 'LinkedIn';

  // Skip boilerplate lines when looking for title and company
  const contentLines = lines.filter(
    (l) =>
      !/^https?:\/\//i.test(l) &&
      !/^(save|apply|easy apply|share|show more|about the job|posted|reposted|\d+\s+applicants)/i.test(
        l
      ) &&
      l.length >= 2 &&
      l.length <= 120
  );

  let title = '';
  let company = '';

  // Support "Role at Company" on the first line
  const firstLine = contentLines[0] || '';
  const atMatch = firstLine.match(/^(.{3,80}?)\s+(?:at|@)\s+(.{2,60})$/i);
  if (atMatch) {
    title = atMatch[1].trim();
    company = atMatch[2].trim();
  } else {
    title = firstLine;
    // Second line often has "Company · New York, NY (Hybrid)" or just "Company"
    const secondLine = contentLines[1] || '';
    if (secondLine) {
      company = secondLine.split(/[·•|—–]/)[0].trim();
    }
  }

  // Detect Manhattan neighborhood if mentioned
  const lower = cleaned.toLowerCase();
  const matchedHood = MANHATTAN_NEIGHBORHOODS.find((h) => lower.includes(h.name.toLowerCase()));
  const neighborhood = matchedHood?.name || 'Midtown East';

  const workMode = detectWorkMode(cleaned);
  const salaryRange = extractSalaryRange(cleaned);
  const detectedTrack = classifyJobTrack(title, cleaned) || 'pm';

  // Extract bullet requirements
  const bulletLines = lines
    .filter((l) => /^[•\-*·▪]\s+/.test(l))
    .map((l) => l.replace(/^[•\-*·▪]\s+/, '').trim())
    .filter((l) => l.length >= 16 && l.length <= 240);

  // Extract prose paragraphs (excluding title/company/URL)
  const proseLines = lines.filter(
    (l) =>
      l !== title &&
      l !== company &&
      !/^https?:\/\//i.test(l) &&
      !/^[•\-*·▪]\s+/.test(l) &&
      l.length >= 45
  );

  const summary =
    (proseLines[0] || `${title || 'Manhattan role'} at ${company || 'Manhattan employer'}.`).slice(
      0,
      200
    );

  return {
    title,
    company,
    track: detectedTrack,
    neighborhood,
    workMode,
    source,
    salaryRange: salaryRange === 'See posting' ? '' : salaryRange,
    applyUrl,
    summary,
    description: proseLines.slice(0, 3),
    requirements: bulletLines.slice(0, 6),
  };
}
