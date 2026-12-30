import type {
  ApplicationRow,
  ApplicationStatus,
  JobListing,
  JobSource,
  JobTrack,
} from '../types';
import { APPLICATION_STATUSES } from '../types';

export interface JobFilterParams {
  track: JobTrack | 'all';
  source: JobSource | 'all';
  query: string;
  hiddenIds: string[];
  showHidden: boolean;
}

export function filterJobs(jobs: JobListing[], params: JobFilterParams): JobListing[] {
  const hiddenSet = new Set(params.hiddenIds);
  const q = params.query.trim().toLowerCase();

  return jobs.filter((job) => {
    if (!params.showHidden && hiddenSet.has(job.id)) return false;
    if (params.track !== 'all' && job.track !== params.track) return false;
    if (params.source !== 'all' && job.source !== params.source) return false;
    if (!q) return true;

    const haystack = [
      job.title,
      job.company,
      job.neighborhood,
      job.address,
      job.source,
      job.workMode,
      job.summary,
      ...job.keywords,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export interface ApplicationFilterParams {
  status: ApplicationStatus | 'all';
  track: JobTrack | 'all';
  query: string;
}

export const STATUS_SORT_ORDER: Record<ApplicationStatus, number> = {
  Offered: 0,
  Interviewing: 1,
  Screening: 2,
  Applied: 3,
  Saved: 4,
  Withdrawn: 5,
  Rejected: 6,
};

export function isClosedStatus(status: ApplicationStatus): boolean {
  return status === 'Rejected' || status === 'Withdrawn';
}

export function sortApplications(apps: ApplicationRow[]): ApplicationRow[] {
  return apps
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const aClosed = isClosedStatus(a.row.status) ? 1 : 0;
      const bClosed = isClosedStatus(b.row.status) ? 1 : 0;
      if (aClosed !== bClosed) return aClosed - bClosed;

      const rankDiff = STATUS_SORT_ORDER[a.row.status] - STATUS_SORT_ORDER[b.row.status];
      if (rankDiff !== 0) return rankDiff;

      return a.index - b.index;
    })
    .map((entry) => entry.row);
}

export function filterApplications(
  apps: ApplicationRow[],
  params: ApplicationFilterParams
): ApplicationRow[] {
  const q = params.query.trim().toLowerCase();
  const matched = apps.filter((row) => {
    if (params.status !== 'all' && row.status !== params.status) return false;
    if (params.track !== 'all' && row.track !== params.track) return false;
    if (!q) return true;

    const haystack = [
      row.company,
      row.role,
      row.neighborhood,
      row.source,
      row.contact,
      row.notes,
      row.resumeUsed,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
  return sortApplications(matched);
}

export function computeApplicationCounts(
  apps: ApplicationRow[]
): Record<ApplicationStatus, number> & { total: number } {
  const counts = {
    total: apps.length,
    Saved: 0,
    Applied: 0,
    Screening: 0,
    Interviewing: 0,
    Offered: 0,
    Rejected: 0,
    Withdrawn: 0,
  };

  for (const row of apps) {
    if (APPLICATION_STATUSES.includes(row.status)) {
      counts[row.status] += 1;
    }
  }
  return counts;
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function applicationsToCsv(apps: ApplicationRow[]): string {
  const headers = [
    'Company',
    'Role',
    'Track',
    'Status',
    'Date Applied',
    'Resume Used',
    'Source',
    'Salary',
    'Neighborhood',
    'URL',
    'Contact',
    'Notes',
  ];

  const rows = apps.map((a) =>
    [
      a.company,
      a.role,
      a.track.toUpperCase(),
      a.status,
      a.dateApplied,
      a.resumeUsed,
      a.source,
      a.salary,
      a.neighborhood,
      a.url,
      a.contact,
      a.notes,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getInitials(name: string): string {
  const clean = name.replace(/^Dr\.\s+/i, '').replace(/,.*$/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sortContacts<T extends { id: string }>(
  contacts: T[],
  contactedIds: readonly string[]
): T[] {
  const contactedSet = new Set(contactedIds);
  return contacts
    .map((contact, index) => ({
      contact,
      index,
      messaged: contactedSet.has(contact.id) ? 1 : 0,
    }))
    .sort((a, b) => {
      if (a.messaged !== b.messaged) return a.messaged - b.messaged;
      return a.index - b.index;
    })
    .map((entry) => entry.contact);
}

/**
 * Returns a direct LinkedIn profile URL if the user saved one (`linkedin.com/in/...`),
 * otherwise builds a live LinkedIn People Search URL targeting that role at the company in NYC
 * so clicking "Find on LinkedIn" always surfaces real employees.
 */
export function resolveLinkedInContactUrl(
  contact: { role: string; linkedinUrl: string },
  company: string
): string {
  const trimmed = (contact.linkedinUrl || '').trim();
  if (/^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(trimmed)) {
    return trimmed;
  }
  const roleShort = contact.role.split(',')[0].trim();
  const q = encodeURIComponent(`${roleShort} ${company} New York`);
  return `https://www.linkedin.com/search/results/people/?keywords=${q}`;
}

/**
 * Builds a Google Maps search link for a Manhattan job address.
 */
export function buildGoogleMapsUrl(company: string, address: string): string {
  const cleanCompany = (company || '').trim();
  const cleanAddress = (address || '').trim();
  const query = cleanAddress
    ? cleanCompany && !cleanAddress.toLowerCase().includes(cleanCompany.toLowerCase())
      ? `${cleanCompany}, ${cleanAddress}`
      : cleanAddress
    : cleanCompany || 'Manhattan, NY';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface LiveJobBoardLink {
  name: 'LinkedIn' | 'Indeed' | 'Built In NYC';
  url: string;
}

/**
 * Returns live Manhattan search URLs on major job boards tailored to the active track.
 */
export function buildManhattanJobBoardLinks(track: JobTrack | 'all'): LiveJobBoardLink[] {
  const keywordByTrack: Record<JobTrack | 'all', string> = {
    all: 'HR OR Pharmacy OR Project Product Manager OR Software Engineer OR Product Designer',
    hr: 'HR Coordinator OR People Operations',
    pharmacy: 'Pharmacy Technician OR Specialty Pharmacy Operations',
    pm: 'Project Manager OR Product Manager OR Program Manager',
    eng: 'Software Engineer OR Frontend OR Backend OR Full Stack Engineer',
    design: 'Product Designer OR UX Designer OR UI Designer',
  };
  const builtinKeywordByTrack: Record<JobTrack | 'all', string> = {
    all: 'Project Manager',
    hr: 'HR Coordinator',
    pharmacy: 'Pharmacy',
    pm: 'Project Manager',
    eng: 'Software Engineer',
    design: 'Product Designer',
  };

  const kw = keywordByTrack[track];
  const loc = 'Manhattan, NY';
  return [
    {
      name: 'LinkedIn',
      url: `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(kw)}&location=${encodeURIComponent(loc)}`,
    },
    {
      name: 'Indeed',
      url: `https://www.indeed.com/jobs?q=${encodeURIComponent(kw)}&l=${encodeURIComponent(loc)}`,
    },
    {
      name: 'Built In NYC',
      url: `https://www.builtinnyc.com/jobs?search=${encodeURIComponent(builtinKeywordByTrack[track])}`,
    },
  ];
}

