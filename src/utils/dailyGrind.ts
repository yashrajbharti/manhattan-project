import type { ApplicationRow, JobListing, JobTrack } from '../types';
import { getTodayIso } from './filters';

export const DAILY_GRIND_STORAGE_KEY = 'mdesk_daily_grind_v1';
export const DEFAULT_DAILY_GOAL = 3;
export const DAILY_GOAL_OPTIONS = [3, 5, 10] as const;

export interface DailyGrindRecord {
  date: string;
  goal: number;
  completedJobIds: string[];
}

export interface DailyGrindStatus {
  completed: number;
  goal: number;
  remaining: number;
  goalReached: boolean;
  progressPct: number;
}

export function createFreshDailyGrindRecord(
  today: string = getTodayIso(),
  goal: number = DEFAULT_DAILY_GOAL
): DailyGrindRecord {
  return {
    date: today,
    goal: Math.max(1, Math.min(50, Math.round(goal) || DEFAULT_DAILY_GOAL)),
    completedJobIds: [],
  };
}

export function normalizeDailyGrindRecord(
  raw: Partial<DailyGrindRecord> | null | undefined,
  today: string = getTodayIso()
): DailyGrindRecord {
  const goal =
    typeof raw?.goal === 'number' && Number.isFinite(raw.goal) && raw.goal >= 1
      ? Math.min(50, Math.round(raw.goal))
      : DEFAULT_DAILY_GOAL;

  if (!raw || raw.date !== today) {
    return createFreshDailyGrindRecord(today, goal);
  }

  const completedJobIds = Array.isArray(raw.completedJobIds)
    ? Array.from(new Set(raw.completedJobIds.filter((id): id is string => typeof id === 'string')))
    : [];

  return {
    date: today,
    goal,
    completedJobIds,
  };
}

/**
 * Counts unique applications completed today across both Story Mode and regular applies.
 */
export function countAppliedToday(
  record: DailyGrindRecord,
  applications: ApplicationRow[],
  today: string = getTodayIso()
): number {
  const ids = new Set<string>(record.date === today ? record.completedJobIds : []);
  for (const app of applications) {
    if (app.status === 'Applied' && app.dateApplied === today) {
      ids.add(app.jobId || app.id);
    }
  }
  return ids.size;
}

export function getDailyGrindStatus(completed: number, goal: number): DailyGrindStatus {
  const safeGoal = Math.max(1, Math.round(goal) || DEFAULT_DAILY_GOAL);
  const safeCompleted = Math.max(0, Math.round(completed));
  const remaining = Math.max(0, safeGoal - safeCompleted);
  const goalReached = safeCompleted >= safeGoal;
  const progressPct = Math.min(100, Math.round((safeCompleted / safeGoal) * 100));
  return {
    completed: safeCompleted,
    goal: safeGoal,
    remaining,
    goalReached,
    progressPct,
  };
}

/**
 * Builds the Story Mode Tinder-style deck:
 * - Excludes hidden listings and jobs already moved past 'Saved' in the tracker
 * - Respects optional track filter
 * - Moves session-passed jobs to the back of the deck without ever hiding or deleting them
 */
export function buildGrindDeck(
  jobs: JobListing[],
  opts: {
    hiddenIds: string[];
    applications: ApplicationRow[];
    passedIds: string[];
    track: JobTrack | 'all';
  }
): JobListing[] {
  const hiddenSet = new Set(opts.hiddenIds);
  const doneJobIds = new Set<string>();
  for (const app of opts.applications) {
    if (app.jobId && app.status !== 'Saved') {
      doneJobIds.add(app.jobId);
    }
  }

  const eligible = jobs
    .filter((job) => {
      if (hiddenSet.has(job.id)) return false;
      if (doneJobIds.has(job.id)) return false;
      if (opts.track !== 'all' && job.track !== opts.track) return false;
      return true;
    })
    .sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);

  if (opts.passedIds.length === 0) return eligible;

  const passedOrder = new Map<string, number>();
  opts.passedIds.forEach((id, idx) => passedOrder.set(id, idx));

  const fresh: JobListing[] = [];
  const passed: JobListing[] = [];
  for (const job of eligible) {
    if (passedOrder.has(job.id)) {
      passed.push(job);
    } else {
      fresh.push(job);
    }
  }

  // Keep passed cards at the back in the order they were passed so user can keep cycling
  passed.sort((a, b) => (passedOrder.get(a.id) ?? 0) - (passedOrder.get(b.id) ?? 0));
  return [...fresh, ...passed];
}

export type GrindEmptyReason = 'track_empty' | 'all_done' | 'no_jobs';

/**
 * Explains why the current Story Mode deck has zero cards so the UI shows
 * the right empty-state copy and recovery buttons.
 */
export function getGrindEmptyReason(
  jobs: JobListing[],
  opts: {
    hiddenIds: string[];
    applications: ApplicationRow[];
    track: JobTrack | 'all';
  }
): GrindEmptyReason {
  if (jobs.length === 0) return 'no_jobs';
  if (opts.track !== 'all') {
    const anyAcrossAll = buildGrindDeck(jobs, {
      hiddenIds: opts.hiddenIds,
      applications: opts.applications,
      passedIds: [],
      track: 'all',
    });
    if (anyAcrossAll.length > 0) return 'track_empty';
  }
  return 'all_done';
}

