import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Columns2,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  LayoutGrid,
  Map as MapIcon,
  Play,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  SearchX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type {
  ApplicationRow,
  JobListing,
  JobSource,
  JobTrack,
  JobWorkspaceState,
  JobsViewMode,
  UserPreferences,
} from '../types';
import { JOB_SOURCES } from '../types';
import { buildManhattanJobBoardLinks, filterJobs } from '../utils/filters';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import {
  loadAllCachedJobTranslations,
  translateJobCardSummaries,
} from '../utils/translateClient';
import { AppSelect } from './AppSelect';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';
import { JobCard } from './JobCard';
import { ManhattanMap } from './ManhattanMap';

interface JobsTabProps {
  jobs: JobListing[];
  hiddenIds: string[];
  workspaces: Record<string, JobWorkspaceState>;
  applications: ApplicationRow[];
  userPrefs?: UserPreferences;
  syncingLiveJobs: boolean;
  completedToday: number;
  dailyGoal: number;
  lang: AppLanguage;
  t: Dictionary;
  onOpenJob: (jobId: string, focusContactId?: string) => void;
  onToggleHide: (jobId: string) => void;
  onOpenAddJob: () => void;
  onSyncLiveJobs: () => void;
  onOpenTutorial: () => void;
  onOpenSetup?: () => void;
  onStartDailyGrind: () => void;
}

export const JobsTab: React.FC<JobsTabProps> = ({
  jobs,
  hiddenIds,
  workspaces,
  applications,
  userPrefs,
  syncingLiveJobs,
  completedToday,
  dailyGoal,
  lang,
  t,
  onOpenJob,
  onToggleHide,
  onOpenAddJob,
  onSyncLiveJobs,
  onOpenTutorial,
  onOpenSetup,
  onStartDailyGrind,
}) => {
  const [track, setTrack] = useState<JobTrack | 'all'>('all');
  const [source, setSource] = useState<JobSource | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [viewMode, setViewMode] = useState<JobsViewMode>('list');
  const [hoveredJobId, setHoveredJobId] = useState<string | null>(null);
  const [useRolePrefs, setUseRolePrefs] = useState(true);

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const statusByJobId = useMemo(() => {
    const map = new Map<string, ApplicationRow['status']>();
    for (const app of applications) {
      if (app.jobId) map.set(app.jobId, app.status);
    }
    return map;
  }, [applications]);

  const hasCustomPrefs = Boolean(
    userPrefs &&
      (userPrefs.selectedTracks.length > 0 || userPrefs.targetRoles.length > 0)
  );

  const filteredJobs = useMemo(() => {
    const base = filterJobs(jobs, { track, source, query, hiddenIds, showHidden });
    const prefTracks =
      useRolePrefs && userPrefs && userPrefs.selectedTracks.length > 0 && track === 'all'
        ? new Set(userPrefs.selectedTracks)
        : null;
    const trackScoped = prefTracks ? base.filter((j) => prefTracks.has(j.track)) : base;

    const targetTokens =
      useRolePrefs && userPrefs && userPrefs.targetRoles.length > 0
        ? userPrefs.targetRoles.map((r) => r.toLowerCase())
        : [];

    return [...trackScoped].sort((a, b) => {
      if (targetTokens.length > 0) {
        const hayA = `${a.title} ${a.summary} ${a.keywords.join(' ')}`.toLowerCase();
        const hayB = `${b.title} ${b.summary} ${b.keywords.join(' ')}`.toLowerCase();
        const scoreA = targetTokens.filter((tok) => hayA.includes(tok)).length;
        const scoreB = targetTokens.filter((tok) => hayB.includes(tok)).length;
        if (scoreA !== scoreB) return scoreB - scoreA;
      }
      return a.postedDaysAgo - b.postedDaysAgo;
    });
  }, [jobs, track, source, query, hiddenIds, showHidden, useRolePrefs, userPrefs]);

  // Translated card summaries when viewing in Ukrainian (cached locally + batched on demand)
  const [ukSummaries, setUkSummaries] = useState<Record<string, string>>(() => {
    const cached = loadAllCachedJobTranslations('uk');
    const out: Record<string, string> = {};
    for (const [id, item] of Object.entries(cached)) {
      if (item.summary) out[id] = item.summary;
    }
    return out;
  });
  const completedSummaryIdsRef = useRef<Set<string>>(new Set(Object.keys(ukSummaries)));

  useEffect(() => {
    if (lang !== 'uk') return;
    // Sync any newly cached full-job translations from detail views
    const cached = loadAllCachedJobTranslations('uk');
    setUkSummaries((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [id, item] of Object.entries(cached)) {
        if (item.summary && next[id] !== item.summary) {
          next[id] = item.summary;
          completedSummaryIdsRef.current.add(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });

    const missing = filteredJobs
      .filter((j) => !cached[j.id]?.summary && !completedSummaryIdsRef.current.has(j.id))
      .slice(0, 12);
    if (missing.length === 0) return;

    let cancelled = false;
    void translateJobCardSummaries(missing, 'uk')
      .then((batch) => {
        if (cancelled) return;
        setUkSummaries((prev) => {
          const next = { ...prev };
          for (const [id, val] of Object.entries(batch)) {
            next[id] = val.summary;
            completedSummaryIdsRef.current.add(id);
          }
          return next;
        });
      })
      .catch(() => {
        // Silent fallback to original English summary if translation fails
      });

    return () => {
      cancelled = true;
    };
  }, [lang, filteredJobs]);

  const activeOpenCount = jobs.filter((j) => !hiddenSet.has(j.id)).length;
  const hiddenCount = jobs.length - activeOpenCount;
  const hasActiveFilters = track !== 'all' || source !== 'all' || query.trim() !== '';

  const allTrackFilters: Array<{ value: JobTrack | 'all'; label: string }> = [
    { value: 'all', label: t.jobs.all },
    { value: 'hr', label: t.tracksShort.hr },
    { value: 'pharmacy', label: t.tracksShort.pharmacy },
    { value: 'pm', label: t.tracks.pm },
    { value: 'eng', label: t.tracksShort.eng },
    { value: 'design', label: t.tracksShort.design },
  ];

  const trackFilters = useMemo(() => {
    if (useRolePrefs && userPrefs && userPrefs.selectedTracks.length > 0) {
      const allowed = new Set<JobTrack>(userPrefs.selectedTracks);
      return allTrackFilters.filter(
        (item) => item.value === 'all' || allowed.has(item.value)
      );
    }
    return allTrackFilters;
  }, [useRolePrefs, userPrefs, t.jobs.all, t.tracksShort, t.tracks.pm]);

  useEffect(() => {
    if (track !== 'all' && !trackFilters.some((f) => f.value === track)) {
      setTrack('all');
    }
  }, [track, trackFilters]);

  const sourceOptions = useMemo(
    () => [
      { value: 'all' as const, label: t.jobs.allSources },
      ...JOB_SOURCES.map((s) => ({ value: s as JobSource | 'all', label: s })),
    ],
    [t.jobs.allSources]
  );

  return (
    <section aria-label={t.jobs.heading}>
      {/* Page intro strip */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              {t.jobs.heading}
            </h1>
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-testid="watch-tutorial-btn"
              onClick={onOpenTutorial}
              className="h-7 gap-1.5 rounded-full border-primary/25 bg-primary/[0.04] px-2.5 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary dark:border-primary/30 dark:bg-primary/[0.08]"
            >
              <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t.actions.watchTutorial}
            </Button>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {userPrefs?.fullName && userPrefs.fullName !== 'John Doe'
              ? `Personalized for ${userPrefs.fullName}. `
              : ''}
            {t.jobs.subtitle}
          </p>
          {hasCustomPrefs && userPrefs && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setUseRolePrefs((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium transition-colors ${
                  useRolePrefs
                    ? 'border-primary/30 bg-primary/10 text-primary'
                    : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                }`}
              >
                {useRolePrefs ? 'Showing your role preferences' : 'Showing all roles'}
                {userPrefs.targetRoles.length > 0 && ` (${userPrefs.targetRoles.join(', ')})`}
              </button>
              {onOpenSetup && (
                <button
                  type="button"
                  onClick={onOpenSetup}
                  className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  Edit preferences
                </button>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          <span className="font-mono font-medium text-foreground">{activeOpenCount}</span>{' '}
          {t.jobs.visible}
          {hiddenCount > 0 && (
            <>
              {' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono">{hiddenCount}</span> {t.jobs.hidden}
            </>
          )}
        </p>
      </div>

      {/* Daily Grind / Story Mode launch bar right below subtitle */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/[0.03] px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-primary/25 dark:bg-primary/[0.04]">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary sm:mt-0"
          >
            <Flame className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-display text-sm font-semibold text-foreground">
                {t.grind.entryTitle}
              </span>
              <span aria-hidden="true" className="text-muted-foreground/60">
                ·
              </span>
              <span
                data-testid="jobs-daily-progress"
                className={`font-mono text-xs font-medium tabular-nums ${
                  completedToday >= dailyGoal
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-primary'
                }`}
              >
                {completedToday >= dailyGoal
                  ? t.grind.goalHitShort(completedToday)
                  : t.grind.todayProgress(completedToday, dailyGoal)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.grind.entrySubtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-1 md:flex" aria-hidden="true">
            {Array.from({ length: Math.min(dailyGoal, 10) }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  dailyGoal > 5 ? 'w-2.5' : 'w-5'
                } ${idx < completedToday ? 'bg-primary' : 'bg-primary/20 dark:bg-primary/25'}`}
              />
            ))}
          </div>
          <Button
            type="button"
            size="sm"
            data-testid="start-daily-grind-btn"
            onClick={onStartDailyGrind}
            className="h-9 w-full gap-1.5 px-4 text-xs font-semibold whitespace-nowrap sm:w-auto"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {completedToday >= dailyGoal
              ? t.grind.keepGrindingBtn
              : completedToday > 0
                ? t.grind.continueBtn
                : t.grind.startBtn}
          </Button>
        </div>
      </div>

      {/* Filter & view toolbar */}
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Track segmented filter */}
          <div
            className="chips-scroll flex w-full max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 sm:inline-flex sm:w-auto"
            role="group"
            aria-label="Filter by career track"
          >
            {trackFilters.map((opt) => {
              const active = track === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTrack(opt.value)}
                  className={`rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors sm:px-3 ${
                    active
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:w-60 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label={t.jobs.searchPlaceholder}
              placeholder={t.jobs.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8 bg-background pl-8 text-xs"
            />
          </div>

          {/* Custom source select */}
          <AppSelect<JobSource | 'all'>
            value={source}
            onValueChange={setSource}
            ariaLabel="Filter by job source"
            size="sm"
            triggerClassName="h-8 bg-background px-2.5 dark:bg-background"
            options={sourceOptions}
          />

          {hiddenCount > 0 && (
            <label className="inline-flex items-center gap-1.5 px-1 text-xs text-muted-foreground select-none">
              <input
                type="checkbox"
                checked={showHidden}
                onChange={(e) => setShowHidden(e.target.checked)}
                className="h-3.5 w-3.5 rounded-xs border-input accent-primary"
              />
              {t.jobs.showHidden} ({hiddenCount})
            </label>
          )}
        </div>

        {/* View switcher: Cards / Split / Map */}
        <div
          className="inline-flex self-start items-center gap-0.5 rounded-md bg-muted p-0.5 lg:self-auto"
          role="group"
          aria-label="Switch layout view"
        >
          <IconTooltip label={t.jobs.cards}>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.cards}
            </button>
          </IconTooltip>
          <IconTooltip label={t.jobs.split}>
            <button
              type="button"
              aria-pressed={viewMode === 'split'}
              onClick={() => setViewMode('split')}
              className={`hidden items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap lg:inline-flex ${
                viewMode === 'split'
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.split}
            </button>
          </IconTooltip>
          <IconTooltip label={t.jobs.map}>
            <button
              type="button"
              aria-pressed={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                viewMode === 'map'
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.jobs.map}
            </button>
          </IconTooltip>
        </div>
      </div>

      {/* Live Manhattan job boards + live ATS sync strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-medium text-foreground/80">{t.jobs.liveBoardsLabel}</span>
          {buildManhattanJobBoardLinks(track).map((board) => (
            <a
              key={board.name}
              href={board.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-opacity hover:opacity-80"
            >
              {board.name}
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="xs"
          data-testid="sync-live-jobs-btn"
          disabled={syncingLiveJobs}
          onClick={onSyncLiveJobs}
          className="h-7 gap-1.5 text-xs"
        >
          <RefreshCw
            className={`h-3 w-3 ${syncingLiveJobs ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {syncingLiveJobs ? t.jobs.syncingLiveJobs : t.jobs.syncLiveJobs}
        </Button>
      </div>

      {/* Empty state */}
      {filteredJobs.length === 0 ? (
        <EmptyState
          testId="jobs-empty-state"
          icon={
            hasActiveFilters ? (
              <SearchX className="h-5 w-5" />
            ) : jobs.length === 0 ? (
              <Briefcase className="h-5 w-5" />
            ) : (
              <EyeOff className="h-5 w-5" />
            )
          }
          title={
            jobs.length === 0 && !hasActiveFilters ? t.jobs.emptyNoneTitle : t.jobs.emptyTitle
          }
          description={
            hasActiveFilters
              ? t.jobs.emptyFiltered
              : jobs.length === 0
                ? t.jobs.emptyNoneDesc
                : t.jobs.emptyAllHidden
          }
          actions={
            <>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTrack('all');
                    setSource('all');
                    setQuery('');
                  }}
                >
                  {t.jobs.resetFilters}
                </Button>
              )}
              {hiddenCount > 0 && !showHidden && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHidden(true)}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.jobs.showHidden} ({hiddenCount})
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={syncingLiveJobs}
                onClick={onSyncLiveJobs}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncingLiveJobs ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {syncingLiveJobs ? t.jobs.syncingLiveJobs : t.jobs.syncLiveJobs}
              </Button>
              <Button type="button" size="sm" onClick={onOpenAddJob}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.actions.addListing}
              </Button>
            </>
          }
        />
      ) : viewMode === 'map' ? (
        <ManhattanMap
          jobs={filteredJobs}
          activeJobId={hoveredJobId}
          t={t}
          onSelectJob={(id) => onOpenJob(id)}
          heightClass="h-[620px]"
        />
      ) : viewMode === 'split' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4">
            {filteredJobs.map((job) => {
              const ws = workspaces[job.id];
              const allContacts = [...job.contacts, ...(ws?.customContacts ?? [])];
              return (
                <JobCard
                  key={job.id}
                  job={job}
                  allContacts={allContacts}
                  contactedIds={ws?.contactedIds ?? []}
                  trackerStatus={statusByJobId.get(job.id)}
                  isHidden={hiddenSet.has(job.id)}
                  isActive={hoveredJobId === job.id}
                  hasTailoredDraft={Boolean(ws?.isTailored)}
                  translatedSummary={lang === 'uk' ? ukSummaries[job.id] : undefined}
                  t={t}
                  onOpen={onOpenJob}
                  onToggleHide={onToggleHide}
                  onHover={setHoveredJobId}
                />
              );
            })}
          </div>
          <div className="lg:sticky lg:top-20">
            <ManhattanMap
              jobs={filteredJobs}
              activeJobId={hoveredJobId}
              t={t}
              onSelectJob={(id) => onOpenJob(id)}
              heightClass="h-[calc(100vh-190px)] min-h-[480px]"
            />
          </div>
        </div>
      ) : (
        <div data-testid="jobs-grid" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredJobs.map((job) => {
            const ws = workspaces[job.id];
            const allContacts = [...job.contacts, ...(ws?.customContacts ?? [])];
            return (
              <JobCard
                key={job.id}
                job={job}
                allContacts={allContacts}
                contactedIds={ws?.contactedIds ?? []}
                trackerStatus={statusByJobId.get(job.id)}
                isHidden={hiddenSet.has(job.id)}
                hasTailoredDraft={Boolean(ws?.isTailored)}
                translatedSummary={lang === 'uk' ? ukSummaries[job.id] : undefined}
                t={t}
                onOpen={onOpenJob}
                onToggleHide={onToggleHide}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
