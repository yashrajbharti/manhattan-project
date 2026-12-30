import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  ClipboardList,
  Download,
  ExternalLink,
  Plus,
  Search,
  SearchX,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ApplicationRow, ApplicationStatus, JobTrack, UserPreferences } from '../types';
import { APPLICATION_STATUSES, TRACK_LABELS } from '../types';
import {
  applicationsToCsv,
  computeApplicationCounts,
  filterApplications,
  getTodayIso,
  isClosedStatus,
} from '../utils/filters';
import { downloadTextFile } from '../utils/pdfExport';
import type { Dictionary } from '../utils/i18n';
import { AppSelect } from './AppSelect';
import { DatePickerField } from './DatePickerField';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';

interface TrackerTabProps {
  applications: ApplicationRow[];
  userPrefs?: UserPreferences;
  t: Dictionary;
  onUpdateRow: (id: string, patch: Partial<ApplicationRow>) => void;
  onAddRow: (row: Omit<ApplicationRow, 'id'>) => void;
  onDeleteRow: (id: string) => void;
  onOpenLinkedJob: (jobId: string) => void;
  onBrowseJobs?: () => void;
  showAddModal: boolean;
  onSetShowAddModal: (open: boolean) => void;
}

const STATUS_PILL_CLS: Record<ApplicationStatus, string> = {
  Saved:
    'border-purple-300/80 bg-purple-50 text-purple-800 hover:bg-purple-100/80 dark:border-purple-700/70 dark:bg-purple-950/60 dark:text-purple-200 dark:hover:bg-purple-950/80',
  Applied:
    'border-sky-300/80 bg-sky-50 text-sky-800 hover:bg-sky-100/80 dark:border-sky-700/70 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-950/80',
  Screening:
    'border-amber-300/80 bg-amber-50 text-amber-900 hover:bg-amber-100/80 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950/80',
  Interviewing:
    'border-violet-300/80 bg-violet-100 text-violet-900 hover:bg-violet-200/70 dark:border-violet-600/70 dark:bg-violet-950/75 dark:text-violet-200 dark:hover:bg-violet-900/70',
  Offered:
    'border-emerald-300/80 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950/80',
  Rejected:
    'border-rose-300/80 bg-rose-50 text-rose-800 hover:bg-rose-100/80 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950/80',
  Withdrawn:
    'border-zinc-300/80 bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800',
};

/* Matches ManhattanMap TRACK_COLORS (hr: #8B5CF6, pharmacy: #0D9488, pm: #EA580C) */
const TRACK_PILL_CLS: Record<JobTrack, string> = {
  hr: 'border-violet-400/50 bg-violet-500/10 text-violet-800 hover:bg-violet-500/18 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200 dark:hover:bg-violet-500/24',
  pharmacy:
    'border-teal-500/45 bg-teal-500/10 text-teal-800 hover:bg-teal-500/18 dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-teal-200 dark:hover:bg-teal-500/24',
  pm: 'border-orange-500/45 bg-orange-500/10 text-orange-800 hover:bg-orange-500/18 dark:border-orange-400/35 dark:bg-orange-500/15 dark:text-orange-200 dark:hover:bg-orange-500/24',
  eng: 'border-blue-500/45 bg-blue-500/10 text-blue-800 hover:bg-blue-500/18 dark:border-blue-400/35 dark:bg-blue-500/15 dark:text-blue-200 dark:hover:bg-blue-500/24',
  design:
    'border-pink-500/45 bg-pink-500/10 text-pink-800 hover:bg-pink-500/18 dark:border-pink-400/35 dark:bg-pink-500/15 dark:text-pink-200 dark:hover:bg-pink-500/24',
};

const TRACK_DOT_CLS: Record<JobTrack, string> = {
  hr: 'bg-[#8B5CF6]',
  pharmacy: 'bg-[#0D9488]',
  pm: 'bg-[#EA580C]',
  eng: 'bg-[#2563EB]',
  design: 'bg-[#DB2777]',
};

export const TrackerTab: React.FC<TrackerTabProps> = ({
  applications,
  userPrefs,
  t,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onOpenLinkedJob,
  onBrowseJobs,
  showAddModal,
  onSetShowAddModal,
}) => {
  const defaultTrack: JobTrack = userPrefs?.selectedTracks?.[0] ?? 'hr';
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [trackFilter, setTrackFilter] = useState<JobTrack | 'all'>('all');
  const [query, setQuery] = useState('');

  // Add-row modal state
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [track, setTrack] = useState<JobTrack>(defaultTrack);
  const [status, setStatus] = useState<ApplicationStatus>('Saved');
  const [dateApplied, setDateApplied] = useState(getTodayIso());
  const [resumeUsed, setResumeUsed] = useState(TRACK_LABELS[defaultTrack]);
  const [source, setSource] = useState('LinkedIn');
  const [salary, setSalary] = useState('');
  const [neighborhood, setNeighborhood] = useState('Midtown East');
  const [url, setUrl] = useState('');
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const preferredTrackSet = useMemo(
    () =>
      userPrefs && userPrefs.selectedTracks.length > 0
        ? new Set(userPrefs.selectedTracks)
        : null,
    [userPrefs]
  );

  const prefScopedApps = useMemo(
    () =>
      preferredTrackSet
        ? applications.filter((row) => preferredTrackSet.has(row.track))
        : applications,
    [applications, preferredTrackSet]
  );

  useEffect(() => {
    if (trackFilter !== 'all' && preferredTrackSet && !preferredTrackSet.has(trackFilter)) {
      setTrackFilter('all');
    }
  }, [trackFilter, preferredTrackSet]);

  const counts = useMemo(() => computeApplicationCounts(prefScopedApps), [prefScopedApps]);

  const filteredRows = useMemo(
    () => filterApplications(prefScopedApps, { status: statusFilter, track: trackFilter, query }),
    [prefScopedApps, statusFilter, trackFilter, query]
  );

  const statusOptions = useMemo(
    () => APPLICATION_STATUSES.map((s) => ({ value: s, label: t.statuses[s] })),
    [t.statuses]
  );

  const statusFilterOptions = useMemo(
    () => [{ value: 'all' as const, label: t.tracker.allStatuses }, ...statusOptions],
    [t.tracker.allStatuses, statusOptions]
  );

  const trackFullOptions = useMemo(
    () => [
      { value: 'hr' as JobTrack, label: t.tracks.hr },
      { value: 'pharmacy' as JobTrack, label: t.tracks.pharmacy },
      { value: 'pm' as JobTrack, label: t.tracks.pm },
      { value: 'eng' as JobTrack, label: t.tracks.eng },
      { value: 'design' as JobTrack, label: t.tracks.design },
    ],
    [t.tracks]
  );

  const trackShortOptions = useMemo(
    () => [
      { value: 'hr' as JobTrack, label: t.tracksShort.hr },
      { value: 'pharmacy' as JobTrack, label: t.tracksShort.pharmacy },
      { value: 'pm' as JobTrack, label: t.tracksShort.pm },
      { value: 'eng' as JobTrack, label: t.tracksShort.eng },
      { value: 'design' as JobTrack, label: t.tracksShort.design },
    ],
    [t.tracksShort]
  );

  const trackFilterOptions = useMemo(() => {
    const allowed = preferredTrackSet
      ? trackFullOptions.filter((opt) => preferredTrackSet.has(opt.value))
      : trackFullOptions;
    return [{ value: 'all' as const, label: t.tracker.allTracks }, ...allowed];
  }, [t.tracker.allTracks, trackFullOptions, preferredTrackSet]);

  const resetForm = () => {
    setCompany('');
    setRole('');
    setTrack(defaultTrack);
    setStatus('Saved');
    setDateApplied(getTodayIso());
    setResumeUsed(TRACK_LABELS[defaultTrack]);
    setSource('LinkedIn');
    setSalary('');
    setNeighborhood('Midtown East');
    setUrl('');
    setContact('');
    setNotes('');
    setFormError('');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      setFormError(t.tracker.validationRequired);
      return;
    }
    const safeUrl = url.trim()
      ? url.trim().startsWith('http')
        ? url.trim()
        : `https://${url.trim()}`
      : '';

    onAddRow({
      company: company.trim(),
      role: role.trim(),
      track,
      status,
      dateApplied: dateApplied || getTodayIso(),
      resumeUsed: resumeUsed.trim() || TRACK_LABELS[track],
      source: source.trim() || 'Direct',
      salary: salary.trim(),
      neighborhood: neighborhood.trim() || 'Manhattan',
      url: safeUrl,
      contact: contact.trim(),
      notes: notes.trim(),
    });
    resetForm();
    onSetShowAddModal(false);
  };

  const handleExportCsv = () => {
    const csv = applicationsToCsv(filteredRows);
    downloadTextFile(
      csv,
      `manhattan_applications_${getTodayIso()}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const summaryItems: Array<{ label: string; value: number; filter: ApplicationStatus | 'all' }> = [
    { label: t.tracker.total, value: counts.total, filter: 'all' },
    { label: t.statuses.Saved, value: counts.Saved, filter: 'Saved' },
    { label: t.statuses.Applied, value: counts.Applied, filter: 'Applied' },
    { label: t.statuses.Screening, value: counts.Screening, filter: 'Screening' },
    { label: t.statuses.Interviewing, value: counts.Interviewing, filter: 'Interviewing' },
    { label: t.statuses.Offered, value: counts.Offered, filter: 'Offered' },
    { label: t.statuses.Rejected, value: counts.Rejected, filter: 'Rejected' },
  ];

  const firstClosedIndex = useMemo(
    () => filteredRows.findIndex((r) => isClosedStatus(r.status)),
    [filteredRows]
  );

  return (
    <section aria-label={t.tracker.heading}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {t.tracker.heading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.tracker.subtitle}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={prefScopedApps.length === 0}
          className="text-xs"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {t.tracker.exportCsv}
        </Button>
      </div>

      {/* Flat unboxed summary strip */}
      <div className="mb-5 grid grid-cols-3 gap-x-5 gap-y-3 border-y border-border py-3.5 sm:grid-cols-7">
        {summaryItems.map((item) => {
          const active = statusFilter === item.filter;
          return (
            <button
              key={item.filter}
              type="button"
              onClick={() => setStatusFilter(item.filter)}
              className={`text-left transition-opacity ${
                active ? 'opacity-100' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span
                className={`block text-xs ${
                  active ? 'font-semibold text-primary' : 'text-muted-foreground'
                }`}
              >
                {item.label}
              </span>
              <span className="mt-0.5 block font-mono text-xl font-medium tabular-nums text-foreground">
                {item.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-60">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search applications"
              placeholder={t.tracker.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8 bg-card pl-8 text-xs"
            />
          </div>

          <AppSelect<ApplicationStatus | 'all'>
            value={statusFilter}
            onValueChange={setStatusFilter}
            ariaLabel="Filter tracker by status"
            size="default"
            triggerClassName="h-8 px-2.5"
            options={statusFilterOptions}
          />

          <AppSelect<JobTrack | 'all'>
            value={trackFilter}
            onValueChange={setTrackFilter}
            ariaLabel="Filter tracker by track"
            size="default"
            triggerClassName="h-8 px-2.5"
            options={trackFilterOptions}
          />
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          {t.tracker.showingOf}{' '}
          <span className="font-mono font-medium text-foreground">{filteredRows.length}</span> /{' '}
          <span className="font-mono">{prefScopedApps.length}</span>
        </p>
      </div>

      {/* Sheet table */}
      {filteredRows.length === 0 ? (
        <EmptyState
          testId="tracker-empty-state"
          icon={
            prefScopedApps.length === 0 ? (
              <ClipboardList className="h-5 w-5" />
            ) : (
              <SearchX className="h-5 w-5" />
            )
          }
          title={
            prefScopedApps.length === 0 ? t.tracker.emptyNoneTitle : t.tracker.emptyFilteredTitle
          }
          description={
            prefScopedApps.length === 0 ? t.tracker.emptyNoneDesc : t.tracker.emptyFilteredDesc
          }
          actions={
            <>
              {prefScopedApps.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('all');
                    setTrackFilter('all');
                    setQuery('');
                  }}
                >
                  {t.jobs.resetFilters}
                </Button>
              )}
              {applications.length === 0 && onBrowseJobs && (
                <Button type="button" variant="outline" size="sm" onClick={onBrowseJobs}>
                  <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.tracker.browseJobsBtn}
                </Button>
              )}
              <Button type="button" size="sm" onClick={() => onSetShowAddModal(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.actions.addApplication}
              </Button>
            </>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table className="min-w-[1060px] table-fixed text-xs">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/60 hover:bg-muted/60">
                <TableHead className="h-9 w-[14%] px-2.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.company}
                </TableHead>
                <TableHead className="h-9 w-[20%] px-2 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.role}
                </TableHead>
                <TableHead className="h-9 w-[12%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.status}
                </TableHead>
                <TableHead className="h-9 w-[10%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.date}
                </TableHead>
                <TableHead className="h-9 w-[11%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.track}
                </TableHead>
                <TableHead className="h-9 w-[8%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.source}
                </TableHead>
                <TableHead className="h-9 w-[11%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.salary}
                </TableHead>
                <TableHead className="h-9 w-[10%] px-1.5 text-[11px] font-medium text-muted-foreground">
                  {t.tracker.cols.notes}
                </TableHead>
                <TableHead className="sticky right-0 h-9 w-[4%] bg-muted/90 px-1.5 text-right shadow-[-1px_0_0_var(--border)]">
                  <span className="sr-only">{t.tracker.cols.actions}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map((row, idx) => {
                const closed = isClosedStatus(row.status);
                const isFirstClosedDivider = firstClosedIndex > 0 && idx === firstClosedIndex;
                const rowBg =
                  idx % 2 === 0
                    ? 'bg-card'
                    : 'bg-slate-50/90 dark:bg-[#1B1F25]';
                const stickyBg =
                  idx % 2 === 0
                    ? 'bg-card group-hover:bg-accent/40'
                    : 'bg-slate-50 dark:bg-[#1B1F25] group-hover:bg-accent/40';

                return (
                  <TableRow
                    key={row.id}
                    data-status={row.status}
                    className={`group border-b border-border/70 transition-colors hover:bg-accent/40 ${rowBg} ${
                      closed ? 'opacity-70 hover:opacity-100' : ''
                    } ${isFirstClosedDivider ? 'border-t-2 border-t-border' : ''}`}
                  >
                    <TableCell className="px-1.5 py-1.5">
                      <input
                        type="text"
                        title={row.company}
                        aria-label={`Company for ${row.role}`}
                        value={row.company}
                        onChange={(e) => onUpdateRow(row.id, { company: e.target.value })}
                        className="w-full truncate rounded-xs bg-transparent px-1 py-1 text-xs font-medium text-foreground hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary"
                      />
                    </TableCell>

                    <TableCell className="px-1.5 py-1.5">
                      <div className="flex items-center gap-0.5">
                        <input
                          type="text"
                          title={row.role}
                          aria-label={`Role at ${row.company}`}
                          value={row.role}
                          onChange={(e) => onUpdateRow(row.id, { role: e.target.value })}
                          className="w-full truncate rounded-xs bg-transparent px-1 py-1 text-xs text-foreground/90 hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary"
                        />
                        {row.jobId && (
                          <IconTooltip label={t.jobs.openJobWorkspace}>
                            <button
                              type="button"
                              aria-label={`Open workspace for ${row.role} at ${row.company}`}
                              onClick={() => onOpenLinkedJob(row.jobId!)}
                              className="shrink-0 rounded-xs p-1 text-muted-foreground hover:text-primary"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </button>
                          </IconTooltip>
                        )}
                      </div>
                    </TableCell>

                    {/* Custom Pill UI status selector */}
                    <TableCell className="px-1.5 py-1.5">
                      <AppSelect<ApplicationStatus>
                        value={row.status}
                        onValueChange={(next) => onUpdateRow(row.id, { status: next })}
                        ariaLabel={`Status for ${row.role} at ${row.company}`}
                        size="sm"
                        triggerClassName={`h-6 w-auto max-w-full rounded-full border py-0.5 pl-2.5 pr-2 text-[11px] font-medium leading-tight shadow-none ${STATUS_PILL_CLS[row.status]}`}
                        iconClassName="text-current"
                        contentClassName="min-w-[140px]"
                        options={statusOptions}
                      />
                    </TableCell>

                    <TableCell className="px-1 py-1.5">
                      <DatePickerField
                        compact
                        value={row.dateApplied}
                        onChange={(iso) => onUpdateRow(row.id, { dateApplied: iso })}
                        ariaLabel={`Date applied for ${row.company}`}
                        placeholder={t.tracker.pickDate}
                      />
                    </TableCell>

                    {/* Map-color-coded Track selector (replaces redundant Resume column) */}
                    <TableCell className="px-1.5 py-1.5">
                      <AppSelect<JobTrack>
                        value={row.track}
                        onValueChange={(next) =>
                          onUpdateRow(row.id, { track: next, resumeUsed: TRACK_LABELS[next] })
                        }
                        ariaLabel={`Track for ${row.role} at ${row.company}`}
                        size="sm"
                        leadingIcon={
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${TRACK_DOT_CLS[row.track]}`}
                            aria-hidden="true"
                          />
                        }
                        triggerClassName={`h-6 w-auto max-w-full rounded-full border py-0.5 pl-2 pr-2 text-[11px] font-medium leading-tight shadow-none ${TRACK_PILL_CLS[row.track]}`}
                        iconClassName="text-current"
                        contentClassName="min-w-[126px]"
                        options={trackShortOptions}
                      />
                    </TableCell>

                    <TableCell className="px-1 py-1.5">
                      <input
                        type="text"
                        title={row.source}
                        aria-label={`Source for ${row.company}`}
                        value={row.source}
                        onChange={(e) => onUpdateRow(row.id, { source: e.target.value })}
                        className="w-full truncate rounded-xs bg-transparent px-1 py-1 text-xs text-muted-foreground hover:bg-background/80 focus:bg-background focus:text-foreground focus:outline-1 focus:outline-primary"
                      />
                    </TableCell>

                    <TableCell className="px-1 py-1.5">
                      <input
                        type="text"
                        title={row.salary}
                        aria-label={`Salary for ${row.company}`}
                        value={row.salary}
                        placeholder="—"
                        onChange={(e) => onUpdateRow(row.id, { salary: e.target.value })}
                        className="w-full truncate rounded-xs bg-transparent px-1 py-1 font-mono text-[11px] tabular-nums text-muted-foreground hover:bg-background/80 focus:bg-background focus:text-foreground focus:outline-1 focus:outline-primary"
                      />
                    </TableCell>

                    <TableCell className="px-1 py-1.5">
                      <input
                        type="text"
                        title={row.notes}
                        aria-label={`Notes for ${row.company}`}
                        value={row.notes}
                        placeholder="..."
                        onChange={(e) => onUpdateRow(row.id, { notes: e.target.value })}
                        className="w-full truncate rounded-xs bg-transparent px-1 py-1 text-xs text-foreground/90 hover:bg-background/80 focus:bg-background focus:outline-1 focus:outline-primary"
                      />
                    </TableCell>

                    <TableCell
                      className={`sticky right-0 px-1.5 py-1.5 text-right whitespace-nowrap shadow-[-1px_0_0_var(--border)] ${stickyBg}`}
                    >
                      <IconTooltip label={t.actions.delete} side="left">
                        <button
                          type="button"
                          aria-label={`Delete application for ${row.role} at ${row.company}`}
                          onClick={() => onDeleteRow(row.id)}
                          className="rounded-xs p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </IconTooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* shadcn Dialog for adding manual row */}
      <Dialog
        open={showAddModal}
        onOpenChange={(open) => {
          if (!open) resetForm();
          onSetShowAddModal(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">{t.tracker.addModalTitle}</DialogTitle>
            <DialogDescription>{t.tracker.addModalDesc}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddSubmit} className="space-y-3" noValidate>
            {formError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="aa-company" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.company} *
                </label>
                <Input
                  id="aa-company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    setFormError('');
                  }}
                  placeholder="e.g. ColumbiaDoctors"
                />
              </div>
              <div>
                <label htmlFor="aa-role" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.role} *
                </label>
                <Input
                  id="aa-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value);
                    setFormError('');
                  }}
                  placeholder="e.g. HR Specialist"
                />
              </div>
              <div>
                <label htmlFor="aa-track" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.track}
                </label>
                <AppSelect<JobTrack>
                  id="aa-track"
                  value={track}
                  onValueChange={(next) => {
                    setTrack(next);
                    setResumeUsed(TRACK_LABELS[next]);
                  }}
                  ariaLabel={t.tracker.cols.track}
                  triggerClassName="h-8 w-full bg-background px-2.5 text-sm dark:bg-input/30"
                  options={trackFullOptions}
                />
              </div>
              <div>
                <label htmlFor="aa-status" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.status}
                </label>
                <AppSelect<ApplicationStatus>
                  id="aa-status"
                  value={status}
                  onValueChange={setStatus}
                  ariaLabel={t.tracker.cols.status}
                  triggerClassName="h-8 w-full bg-background px-2.5 text-sm dark:bg-input/30"
                  options={statusOptions}
                />
              </div>
              <div>
                <label htmlFor="aa-date" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.date}
                </label>
                <DatePickerField
                  id="aa-date"
                  value={dateApplied}
                  onChange={setDateApplied}
                  ariaLabel={t.tracker.cols.date}
                  placeholder={t.tracker.pickDate}
                />
              </div>
              <div>
                <label htmlFor="aa-resume" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.resume}
                </label>
                <Input
                  id="aa-resume"
                  type="text"
                  value={resumeUsed}
                  onChange={(e) => setResumeUsed(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="aa-source" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.source}
                </label>
                <Input
                  id="aa-source"
                  type="text"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="LinkedIn, Indeed..."
                />
              </div>
              <div>
                <label htmlFor="aa-salary" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.salary}
                </label>
                <Input
                  id="aa-salary"
                  type="text"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder="$70,000–$82,000"
                />
              </div>
              <div>
                <label htmlFor="aa-hood" className="mb-1 block text-xs font-medium text-foreground">
                  {t.addJob.neighborhood}
                </label>
                <Input
                  id="aa-hood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="aa-contact" className="mb-1 block text-xs font-medium text-foreground">
                  Contact / referral
                </label>
                <Input
                  id="aa-contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="aa-url" className="mb-1 block text-xs font-medium text-foreground">
                  {t.addJob.postingUrl}
                </label>
                <Input
                  id="aa-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="aa-notes" className="mb-1 block text-xs font-medium text-foreground">
                  {t.tracker.cols.notes}
                </label>
                <Textarea
                  id="aa-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Next steps, recruiter info..."
                />
              </div>
            </div>

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm();
                  onSetShowAddModal(false);
                }}
              >
                {t.actions.cancel}
              </Button>
              <Button type="submit">{t.tracker.saveRow}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};
