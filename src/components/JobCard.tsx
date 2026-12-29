import React from 'react';
import { ArrowUpRight, Check, Eye, EyeOff, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { ApplicationStatus, JobListing, LinkedInContact } from '../types';
import { getInitials, sortContacts } from '../utils/filters';
import { getJobTrackDisplayLabel, type Dictionary } from '../utils/i18n';
import { IconTooltip } from './IconTooltip';

interface JobCardProps {
  job: JobListing;
  allContacts: LinkedInContact[];
  contactedIds: string[];
  trackerStatus?: ApplicationStatus;
  isHidden: boolean;
  isActive?: boolean;
  hasTailoredDraft?: boolean;
  translatedSummary?: string;
  t: Dictionary;
  onOpen: (jobId: string, focusContactId?: string) => void;
  onToggleHide: (jobId: string) => void;
  onHover?: (jobId: string | null) => void;
}

const STATUS_TEXT_CLS: Record<ApplicationStatus, string> = {
  Saved: 'text-primary',
  Applied: 'text-sky-700 dark:text-sky-400',
  Screening: 'text-amber-700 dark:text-amber-400',
  Interviewing: 'text-purple-700 dark:text-purple-400',
  Offered: 'text-emerald-700 dark:text-emerald-400',
  Rejected: 'text-rose-700 dark:text-rose-400',
  Withdrawn: 'text-muted-foreground',
};

export const JobCard: React.FC<JobCardProps> = ({
  job,
  allContacts,
  contactedIds,
  trackerStatus,
  isHidden,
  isActive = false,
  hasTailoredDraft = false,
  translatedSummary,
  t,
  onOpen,
  onToggleHide,
  onHover,
}) => {
  const contactedSet = new Set(contactedIds);
  const sortedContacts = sortContacts(allContacts, contactedIds);

  return (
    <Card
      role="button"
      tabIndex={0}
      data-testid={`job-card-${job.id}`}
      onClick={() => onOpen(job.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen(job.id);
        }
      }}
      onMouseEnter={() => onHover?.(job.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group/card flex cursor-pointer flex-col justify-between gap-0 rounded-lg border bg-card p-5 ring-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 ${
        isActive
          ? 'border-primary'
          : isHidden
            ? 'border-border opacity-75 hover:border-primary/40'
            : 'border-border hover:border-primary/50 hover:bg-card/95'
      }`}
    >
      <div>
        {/* Quiet 1-line unboxed metadata kicker */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-medium text-primary">{getJobTrackDisplayLabel(job, t)}</span>
            <span aria-hidden="true">·</span>
            <span>{job.workMode}</span>
            <span aria-hidden="true">·</span>
            <span>{job.source}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{job.postedLabel}</span>
          </div>
          {trackerStatus && (
            <span className={`text-xs font-medium ${STATUS_TEXT_CLS[trackerStatus]}`}>
              {t.statuses[trackerStatus]}
            </span>
          )}
          {!trackerStatus && isHidden && (
            <span className="text-xs font-medium text-muted-foreground">
              {t.jobs.hiddenBadge}
            </span>
          )}
        </div>

        {/* Title & Company */}
        <h3 className="mt-2 font-display text-[16px] font-semibold leading-snug text-foreground">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(job.id);
            }}
            className="text-left transition-colors group-hover/card:text-primary hover:text-primary"
          >
            {job.title}
          </button>
        </h3>

        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{job.company}</span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
            {job.neighborhood}
          </span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {job.salaryRange}
          </span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
          {translatedSummary || job.summary}
        </p>

        {/* Horizontal scrolling LinkedIn people chips for manual outreach */}
        {sortedContacts.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">
              {t.jobs.peopleAt} {job.company} ({sortedContacts.length})
            </p>
            <div
              className="chips-scroll flex items-center gap-2 overflow-x-auto pb-1.5"
              role="region"
              aria-label={`LinkedIn contacts at ${job.company}`}
              onClick={(e) => e.stopPropagation()}
            >
              {sortedContacts.map((person) => {
                const isContacted = contactedSet.has(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    data-contact-id={person.id}
                    data-messaged={isContacted ? 'true' : 'false'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(job.id, person.id);
                    }}
                    title={`${person.name} — ${person.role} (${person.note})`}
                    className={`group inline-flex shrink-0 items-center gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                      isContacted
                        ? 'border-primary/35 bg-accent/65 text-foreground opacity-75'
                        : 'border-border bg-muted/60 text-foreground hover:border-primary/50 hover:bg-accent'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-[10px] font-semibold ${
                        isContacted
                          ? 'bg-primary/15 text-primary'
                          : 'bg-secondary text-foreground/80 group-hover:bg-primary group-hover:text-primary-foreground'
                      }`}
                      aria-hidden="true"
                    >
                      {getInitials(person.name)}
                    </span>
                    <span className="max-w-[165px] leading-tight">
                      <span className="block truncate text-xs font-medium text-foreground">
                        {person.name}
                      </span>
                      <span className="block truncate text-[10.5px] text-muted-foreground">
                        {person.role}
                      </span>
                    </span>
                    {isContacted && (
                      <span
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                        aria-label={t.detail.messaged}
                      >
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(job.id);
          }}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:opacity-80 whitespace-nowrap"
        >
          {hasTailoredDraft ? t.jobs.continueDraft : t.jobs.openAndTailor}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <IconTooltip label={isHidden ? t.jobs.restore : t.jobs.hide}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleHide(job.id);
            }}
            aria-label={
              isHidden
                ? `Unhide ${job.title} at ${job.company}`
                : `Hide ${job.title} at ${job.company}`
            }
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground whitespace-nowrap"
          >
            {isHidden ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {t.jobs.restore}
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                {t.jobs.hide}
              </>
            )}
          </button>
        </IconTooltip>
      </div>
    </Card>
  );
};
