import type { JobListing, JobTrack, LinkedInContact } from '../types';
import {
  classifyJobTrack,
  detectWorkMode,
  extractKeywordsFromJob,
  extractSalaryRange,
  formatRelativePostedLabel,
  stripHtmlToSections,
} from './jobParser';

export interface EmployerBoard {
  ats: 'greenhouse' | 'ashby';
  slug: string;
  company: string;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  maxJobs?: number;
}

// Curated, verified public CORS-enabled ATS boards for real Manhattan healthcare, pharmacy & tech employers
export const LIVE_MANHATTAN_BOARDS: EmployerBoard[] = [
  {
    ats: 'greenhouse',
    slug: 'oscar',
    company: 'Oscar Health',
    neighborhood: 'SoHo',
    address: '75 Varick St, New York, NY 10013',
    lat: 40.7235,
    lng: -74.0063,
    maxJobs: 4,
  },
  {
    ats: 'greenhouse',
    slug: 'flatironhealth',
    company: 'Flatiron Health',
    neighborhood: 'SoHo',
    address: '233 Spring St, New York, NY 10013',
    lat: 40.7253,
    lng: -74.0044,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'zocdoc',
    company: 'Zocdoc',
    neighborhood: 'SoHo',
    address: '568 Broadway, New York, NY 10012',
    lat: 40.7243,
    lng: -73.9977,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'mavenclinic',
    company: 'Maven Clinic',
    neighborhood: 'Flatiron',
    address: '160 Varick St, New York, NY 10013',
    lat: 40.7267,
    lng: -74.0056,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'garnerhealth',
    company: 'Garner Health',
    neighborhood: 'Midtown West',
    address: '135 W 27th St, New York, NY 10001',
    lat: 40.7463,
    lng: -73.9924,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'blinkhealth',
    company: 'Blink Health',
    neighborhood: 'SoHo',
    address: '140 Crosby St, New York, NY 10012',
    lat: 40.7254,
    lng: -73.9963,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'talkspace',
    company: 'Talkspace',
    neighborhood: 'Midtown West',
    address: '2578 Broadway, New York, NY 10025',
    lat: 40.7953,
    lng: -73.9719,
    maxJobs: 2,
  },
  {
    ats: 'greenhouse',
    slug: 'charliehealth',
    company: 'Charlie Health',
    neighborhood: 'Flatiron',
    address: '28 W 23rd St, New York, NY 10010',
    lat: 40.7422,
    lng: -73.9918,
    maxJobs: 2,
  },
  {
    ats: 'ashby',
    slug: 'headway',
    company: 'Headway',
    neighborhood: 'Flatiron',
    address: '115 E 23rd St, New York, NY 10010',
    lat: 40.7396,
    lng: -73.9854,
    maxJobs: 3,
  },
  {
    ats: 'ashby',
    slug: 'tennr',
    company: 'Tennr',
    neighborhood: 'SoHo',
    address: '594 Broadway, New York, NY 10012',
    lat: 40.7252,
    lng: -73.9969,
    maxJobs: 3,
  },
  {
    ats: 'ashby',
    slug: 'candidhealth',
    company: 'Candid Health',
    neighborhood: 'Flatiron',
    address: '228 Park Ave S, New York, NY 10003',
    lat: 40.7376,
    lng: -73.9885,
    maxJobs: 3,
  },
  {
    ats: 'ashby',
    slug: 'abridge',
    company: 'Abridge',
    neighborhood: 'Midtown East',
    address: '360 Madison Ave, New York, NY 10017',
    lat: 40.7547,
    lng: -73.9786,
    maxJobs: 2,
  },
  {
    ats: 'ashby',
    slug: 'commure',
    company: 'Commure',
    neighborhood: 'Midtown East',
    address: '555 Madison Ave, New York, NY 10022',
    lat: 40.7611,
    lng: -73.9726,
    maxJobs: 2,
  },
  {
    ats: 'greenhouse',
    slug: 'datadog',
    company: 'Datadog',
    neighborhood: 'Midtown West',
    address: '620 8th Ave, New York, NY 10018',
    lat: 40.7562,
    lng: -73.9899,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'figma',
    company: 'Figma',
    neighborhood: 'SoHo',
    address: '760 Broadway, New York, NY 10003',
    lat: 40.7306,
    lng: -73.9922,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'mongodb',
    company: 'MongoDB',
    neighborhood: 'Midtown West',
    address: '1633 Broadway, New York, NY 10019',
    lat: 40.7616,
    lng: -73.9847,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'peloton',
    company: 'Peloton',
    neighborhood: 'Hudson Yards',
    address: '441 9th Ave, New York, NY 10001',
    lat: 40.7537,
    lng: -73.9968,
    maxJobs: 2,
  },
  {
    ats: 'greenhouse',
    slug: 'squarespace',
    company: 'Squarespace',
    neighborhood: 'SoHo',
    address: '8 Clarkson St, New York, NY 10014',
    lat: 40.7289,
    lng: -74.0067,
    maxJobs: 2,
  },
  {
    ats: 'greenhouse',
    slug: 'betterment',
    company: 'Betterment',
    neighborhood: 'Flatiron',
    address: '27 W 23rd St, New York, NY 10010',
    lat: 40.7425,
    lng: -73.9917,
    maxJobs: 2,
  },
  {
    ats: 'ashby',
    slug: 'ramp',
    company: 'Ramp',
    neighborhood: 'Flatiron',
    address: '28 W 23rd St, New York, NY 10010',
    lat: 40.7423,
    lng: -73.9916,
    maxJobs: 3,
  },
  {
    ats: 'ashby',
    slug: 'notion',
    company: 'Notion',
    neighborhood: 'SoHo',
    address: '125 Mercer St, New York, NY 10012',
    lat: 40.7244,
    lng: -73.9994,
    maxJobs: 3,
  },
  {
    ats: 'greenhouse',
    slug: 'stripe',
    company: 'Stripe',
    neighborhood: 'Financial District',
    address: '199 Water St, New York, NY 10038',
    lat: 40.7069,
    lng: -74.0044,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'anthropic',
    company: 'Anthropic',
    neighborhood: 'SoHo',
    address: '55 Broadway, New York, NY 10006',
    lat: 40.7066,
    lng: -74.0127,
    maxJobs: 6,
  },
  {
    ats: 'ashby',
    slug: 'openai',
    company: 'OpenAI',
    neighborhood: 'SoHo',
    address: '295 Lafayette St, New York, NY 10012',
    lat: 40.7244,
    lng: -73.9964,
    maxJobs: 6,
  },
  {
    ats: 'ashby',
    slug: 'perplexity',
    company: 'Perplexity',
    neighborhood: 'Flatiron',
    address: '115 Broadway, New York, NY 10006',
    lat: 40.7088,
    lng: -74.0110,
    maxJobs: 6,
  },
  {
    ats: 'ashby',
    slug: 'harvey',
    company: 'Harvey',
    neighborhood: 'SoHo',
    address: '584 Broadway, New York, NY 10012',
    lat: 40.7248,
    lng: -73.9972,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'robinhood',
    company: 'Robinhood',
    neighborhood: 'Flatiron',
    address: '85 Broad St, New York, NY 10004',
    lat: 40.7042,
    lng: -74.0112,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'brex',
    company: 'Brex',
    neighborhood: 'SoHo',
    address: '101 6th Ave, New York, NY 10013',
    lat: 40.7232,
    lng: -74.0049,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'mercury',
    company: 'Mercury',
    neighborhood: 'SoHo',
    address: '450 Broadway, New York, NY 10013',
    lat: 40.7205,
    lng: -74.0007,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'chime',
    company: 'Chime',
    neighborhood: 'Midtown West',
    address: '1412 Broadway, New York, NY 10018',
    lat: 40.7534,
    lng: -73.9873,
    maxJobs: 6,
  },
  {
    ats: 'greenhouse',
    slug: 'duolingo',
    company: 'Duolingo',
    neighborhood: 'SoHo',
    address: '100 Crosby St, New York, NY 10012',
    lat: 40.7239,
    lng: -73.9976,
    maxJobs: 6,
  },
  {
    ats: 'ashby',
    slug: 'elevenlabs',
    company: 'ElevenLabs',
    neighborhood: 'SoHo',
    address: '169 Madison Ave, New York, NY 10016',
    lat: 40.7470,
    lng: -73.9838,
    maxJobs: 5,
  },
];

const NYC_LOCATION_RE = /\b(new york|manhattan|nyc|brooklyn)\b/i;
const UPSTATE_EXCLUDE_RE = /\b(syracuse|buffalo|rochester|albany|binghamton|ithaca)\b/i;

const LIVE_CACHE_TS_KEY = 'mdesk_live_jobs_ts_v2';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

let memoryCache: { fetchedAt: number; jobs: JobListing[] } | null = null;

export function isNycLocation(loc: string): boolean {
  const s = (loc || '').trim();
  if (!s) return false;
  if (UPSTATE_EXCLUDE_RE.test(s)) return false;
  return NYC_LOCATION_RE.test(s);
}

export function buildStarterContacts(
  company: string,
  track: JobTrack,
  idPrefix: string
): LinkedInContact[] {
  if (track === 'hr') {
    return [
      {
        id: `${idPrefix}-c1`,
        name: 'Talent Acquisition Team',
        role: 'Recruiter / People Operations',
        note: 'Find HR & People recruiters on LinkedIn',
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`People Operations Recruiter ${company} New York`)}`,
      },
      {
        id: `${idPrefix}-c2`,
        name: 'HR Operations Lead',
        role: 'HR & Compliance Manager',
        note: 'Potential hiring manager',
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`HR Manager ${company} New York`)}`,
      },
    ];
  }
  if (track === 'pharmacy') {
    return [
      {
        id: `${idPrefix}-c1`,
        name: 'Pharmacy Operations Lead',
        role: 'Director of Pharmacy Operations',
        note: `Find pharmacy leaders at ${company}`,
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Pharmacy Operations ${company} New York`)}`,
      },
      {
        id: `${idPrefix}-c2`,
        name: 'Clinical Recruiting',
        role: 'Healthcare Talent Partner',
        note: 'Recruiter for clinical & pharmacy teams',
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Recruiter ${company} New York`)}`,
      },
    ];
  }
  if (track === 'eng') {
    return [
      {
        id: `${idPrefix}-c1`,
        name: 'Engineering Leadership',
        role: 'Engineering Manager / Staff Engineer',
        note: `Connect with engineering leaders at ${company}`,
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Engineering Manager ${company} New York`)}`,
      },
      {
        id: `${idPrefix}-c2`,
        name: 'Technical Recruiting',
        role: 'Engineering Recruiter',
        note: 'Reach out for role context or referral',
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Technical Recruiter ${company} New York`)}`,
      },
    ];
  }
  if (track === 'design') {
    return [
      {
        id: `${idPrefix}-c1`,
        name: 'Design Leadership',
        role: 'Head of Design / Design Manager',
        note: `Connect with design leaders at ${company}`,
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Product Design Manager ${company} New York`)}`,
      },
      {
        id: `${idPrefix}-c2`,
        name: 'Design Recruiting',
        role: 'Product & Design Recruiter',
        note: 'Reach out for portfolio review or referral',
        linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Design Recruiter ${company} New York`)}`,
      },
    ];
  }
  return [
    {
      id: `${idPrefix}-c1`,
      name: 'Product & Program Leaders',
      role: 'Product / Program Manager',
      note: `Peers & hiring managers at ${company}`,
      linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Product Manager ${company} New York`)}`,
    },
    {
      id: `${idPrefix}-c2`,
      name: 'Talent Acquisition',
      role: 'Technical & Product Recruiter',
      note: 'Reach out for role context or referral',
      linkedinUrl: `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`Recruiter ${company} New York`)}`,
    },
  ];
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGreenhouseBoard(board: EmployerBoard): Promise<JobListing[]> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${board.slug}/jobs?content=true`;
  const res = await fetchWithTimeout(url, 8000);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    jobs?: Array<{
      id: number | string;
      title?: string;
      absolute_url?: string;
      updated_at?: string;
      location?: { name?: string };
      content?: string;
    }>;
  };

  const results: JobListing[] = [];
  const totalLimit = Math.max(board.maxJobs ?? 5, 5);
  const perTrackLimit = 2;
  const trackCounts: Record<JobTrack, number> = { hr: 0, pharmacy: 0, pm: 0, eng: 0, design: 0 };

  for (const item of data.jobs ?? []) {
    if (results.length >= totalLimit) break;
    const title = (item.title || '').trim();
    const loc = item.location?.name || '';
    if (!title || !isNycLocation(loc)) continue;

    const parsed = stripHtmlToSections(item.content || '');
    const track = classifyJobTrack(title, `${board.company} ${parsed.summary}`);
    if (!track) continue;
    if (trackCounts[track] >= perTrackLimit) continue;
    trackCounts[track] += 1;

    const id = `live-gh-${board.slug}-${item.id}`;
    const { postedLabel, postedDaysAgo } = formatRelativePostedLabel(item.updated_at);
    const jitter = (results.length - 1) * 0.0005;

    results.push({
      id,
      title,
      company: board.company,
      track,
      neighborhood: board.neighborhood,
      address: board.address,
      lat: board.lat + jitter,
      lng: board.lng - jitter,
      workMode: detectWorkMode(`${loc} ${parsed.plainText}`),
      salaryRange: extractSalaryRange(parsed.plainText),
      employmentType: 'Full-time',
      source: 'Greenhouse',
      postedLabel,
      postedDaysAgo,
      applyUrl: item.absolute_url || `https://boards.greenhouse.io/${board.slug}`,
      summary: parsed.summary,
      description: parsed.description,
      requirements: parsed.requirements,
      keywords: extractKeywordsFromJob(title, parsed.plainText, track),
      contacts: buildStarterContacts(board.company, track, id),
    });
  }

  return results;
}

async function fetchAshbyBoard(board: EmployerBoard): Promise<JobListing[]> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${board.slug}?includeCompensation=true`;
  const res = await fetchWithTimeout(url, 8000);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    jobs?: Array<{
      id: string;
      title?: string;
      jobUrl?: string;
      applyUrl?: string;
      publishedAt?: string;
      location?: string;
      secondaryLocations?: Array<{ location?: string }>;
      workplaceType?: string;
      isRemote?: boolean;
      descriptionHtml?: string;
      descriptionPlain?: string;
      compensation?: { compensationTierSummary?: string };
    }>;
  };

  const results: JobListing[] = [];
  const totalLimit = Math.max(board.maxJobs ?? 5, 5);
  const perTrackLimit = 2;
  const trackCounts: Record<JobTrack, number> = { hr: 0, pharmacy: 0, pm: 0, eng: 0, design: 0 };

  for (const item of data.jobs ?? []) {
    if (results.length >= totalLimit) break;
    const title = (item.title || '').trim();
    const locCombined = [
      item.location || '',
      ...(item.secondaryLocations || []).map((s) => s.location || ''),
    ].join(' ');
    if (!title || !isNycLocation(locCombined)) continue;

    const parsed = stripHtmlToSections(item.descriptionHtml || item.descriptionPlain || '');
    const track = classifyJobTrack(title, `${board.company} ${parsed.summary}`);
    if (!track) continue;
    if (trackCounts[track] >= perTrackLimit) continue;
    trackCounts[track] += 1;

    const id = `live-ashby-${board.slug}-${item.id}`;
    const { postedLabel, postedDaysAgo } = formatRelativePostedLabel(item.publishedAt);
    const jitter = (results.length - 1) * 0.0005;

    const compText = item.compensation?.compensationTierSummary || '';
    const salaryRange =
      extractSalaryRange(compText) !== 'See posting'
        ? extractSalaryRange(compText)
        : extractSalaryRange(parsed.plainText);

    const workMode =
      item.workplaceType === 'OnSite'
        ? 'On-site'
        : item.workplaceType === 'Hybrid'
          ? 'Hybrid'
          : item.isRemote
            ? 'Remote'
            : detectWorkMode(`${locCombined} ${parsed.plainText}`);

    results.push({
      id,
      title,
      company: board.company,
      track,
      neighborhood: board.neighborhood,
      address: board.address,
      lat: board.lat + jitter,
      lng: board.lng - jitter,
      workMode,
      salaryRange,
      employmentType: 'Full-time',
      source: 'Direct',
      postedLabel,
      postedDaysAgo,
      applyUrl: item.jobUrl || item.applyUrl || `https://jobs.ashbyhq.com/${board.slug}`,
      summary: parsed.summary,
      description: parsed.description,
      requirements: parsed.requirements,
      keywords: extractKeywordsFromJob(title, parsed.plainText, track),
      contacts: buildStarterContacts(board.company, track, id),
    });
  }

  return results;
}

/**
 * Fetches live Manhattan NYC openings directly from public CORS-enabled
 * Greenhouse & Ashby ATS endpoints in the browser (no backend required).
 */
export async function fetchLiveManhattanJobs(
  forceRefresh = false,
  existingCachedCount = 0
): Promise<JobListing[] | null> {
  const now = Date.now();

  if (!forceRefresh && memoryCache && now - memoryCache.fetchedAt < CACHE_TTL_MS) {
    return memoryCache.jobs;
  }

  if (!forceRefresh && existingCachedCount > 0 && typeof window !== 'undefined') {
    try {
      const lastTs = Number(window.localStorage.getItem(LIVE_CACHE_TS_KEY) || 0);
      if (lastTs > 0 && now - lastTs < CACHE_TTL_MS) {
        return null; // Caller's persisted localStorage liveJobs are still fresh
      }
    } catch {
      // Ignore storage errors
    }
  }

  const combined: JobListing[] = [];
  // Fetch in parallel batches of 6 to keep browser connections smooth and snappy
  const batchSize = 6;
  for (let i = 0; i < LIVE_MANHATTAN_BOARDS.length; i += batchSize) {
    const batch = LIVE_MANHATTAN_BOARDS.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      batch.map((board) =>
        board.ats === 'greenhouse' ? fetchGreenhouseBoard(board) : fetchAshbyBoard(board)
      )
    );
    for (const entry of settled) {
      if (entry.status === 'fulfilled' && Array.isArray(entry.value)) {
        combined.push(...entry.value);
      }
    }
  }

  combined.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);

  if (combined.length > 0) {
    memoryCache = { fetchedAt: Date.now(), jobs: combined };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LIVE_CACHE_TS_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
    }
  }

  return combined;
}
