import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flame,
  Languages,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type {
  ApplicationRow,
  CoverLetterTemplate,
  FormFillField,
  JobListing,
  JobTrack,
  JobWorkspaceState,
  LinkedInContact,
  ResumeData,
} from '../types';
import {
  buildGrindDeck,
  DAILY_GOAL_OPTIONS,
  getDailyGrindStatus,
  getGrindEmptyReason,
} from '../utils/dailyGrind';
import {
  buildGoogleMapsUrl,
  getInitials,
  getTodayIso,
  resolveLinkedInContactUrl,
  sortContacts,
} from '../utils/filters';
import {
  getJobTrackDisplayLabel,
  type AppLanguage,
  type Dictionary,
} from '../utils/i18n';
import {
  generateOutreachNote,
  generateQuickOutreachMessage,
} from '../utils/tailor';
import {
  loadCachedJobTranslation,
  translateJobContent,
  type TranslatedJobContent,
} from '../utils/translateClient';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';
import { JobDetailView } from './JobDetailView';

type StoryStep = 'pick' | 'outreach' | 'apply' | 'celebrate' | 'summary';

interface DailyGrindModeProps {
  jobs: JobListing[];
  hiddenIds: string[];
  applications: ApplicationRow[];
  baseResumes: Record<JobTrack, ResumeData>;
  coverLetterTemplate: CoverLetterTemplate;
  baseFormFillFields: FormFillField[];
  completedToday: number;
  dailyGoal: number;
  syncingLiveJobs?: boolean;
  lang: AppLanguage;
  t: Dictionary;
  getWorkspaceForJob: (job: JobListing) => JobWorkspaceState;
  onUpdateWorkspace: (jobId: string, next: JobWorkspaceState) => void;
  onUpdateBaseFormFillFields: (next: FormFillField[]) => void;
  onCompleteApplication: (job: JobListing, resumeUsed: string) => void;
  onUpdateDailyGoal: (nextGoal: number) => void;
  onOpenAddJob?: () => void;
  onSyncLiveJobs?: () => void;
  onExit: () => void;
  onOpenTracker: () => void;
}

export const DailyGrindMode: React.FC<DailyGrindModeProps> = ({
  jobs,
  hiddenIds,
  applications,
  baseResumes,
  coverLetterTemplate,
  baseFormFillFields,
  completedToday,
  dailyGoal,
  syncingLiveJobs = false,
  lang,
  t,
  getWorkspaceForJob,
  onUpdateWorkspace,
  onUpdateBaseFormFillFields,
  onCompleteApplication,
  onUpdateDailyGoal,
  onOpenAddJob,
  onSyncLiveJobs,
  onExit,
  onOpenTracker,
}) => {
  const [step, setStep] = useState<StoryStep>('pick');
  const [trackFilter, setTrackFilter] = useState<JobTrack | 'all'>('all');
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [lastCompletedJob, setLastCompletedJob] = useState<JobListing | null>(null);

  // Tinder card swipe & exit animation state
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Step 1 Ukrainian translation state for the top card
  const [translatedCard, setTranslatedCard] = useState<TranslatedJobContent | null>(null);
  const [translatingCard, setTranslatingCard] = useState(false);
  const [showOriginalEn, setShowOriginalEn] = useState(false);

  // Step 2 outreach state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pendingFollowUpContact, setPendingFollowUpContact] = useState<{
    id?: string;
    name: string;
  } | null>(null);
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRole, setNewPersonRole] = useState('');
  const [newPersonUrl, setNewPersonUrl] = useState('');
  const [newPersonNote, setNewPersonNote] = useState('');

  const deck = useMemo(
    () =>
      buildGrindDeck(jobs, {
        hiddenIds,
        applications,
        passedIds,
        track: trackFilter,
      }),
    [jobs, hiddenIds, applications, passedIds, trackFilter]
  );

  const currentDeckJob = deck[0] ?? null;
  const nextDeckJob = deck[1] ?? null;

  const emptyDeckReason = useMemo(
    () =>
      getGrindEmptyReason(jobs, {
        hiddenIds,
        applications,
        track: trackFilter,
      }),
    [jobs, hiddenIds, applications, trackFilter]
  );

  const activeJob = useMemo(() => {
    if (!activeJobId) return null;
    return jobs.find((j) => j.id === activeJobId) ?? null;
  }, [activeJobId, jobs]);

  const activeWorkspace = useMemo(
    () => (activeJob ? getWorkspaceForJob(activeJob) : null),
    [activeJob, getWorkspaceForJob]
  );

  const status = useMemo(
    () => getDailyGrindStatus(completedToday, dailyGoal),
    [completedToday, dailyGoal]
  );

  const appliedTodayRows = useMemo(() => {
    const today = getTodayIso();
    return applications.filter((row) => row.status === 'Applied' && row.dateApplied === today);
  }, [applications]);

  // Translate top Tinder card automatically when UA language is selected
  useEffect(() => {
    setShowOriginalEn(false);
    if (step !== 'pick' || !currentDeckJob || lang !== 'uk') {
      setTranslatedCard(null);
      setTranslatingCard(false);
      return;
    }
    const cached = loadCachedJobTranslation(currentDeckJob.id, 'uk');
    if (cached && cached.description.length === currentDeckJob.description.length) {
      setTranslatedCard(cached);
      setTranslatingCard(false);
      return;
    }
    setTranslatedCard(null);
    setTranslatingCard(true);
    let cancelled = false;
    void translateJobContent(currentDeckJob, 'uk')
      .then((res) => {
        if (!cancelled) setTranslatedCard(res);
      })
      .catch(() => {
        // Keep English gracefully
      })
      .finally(() => {
        if (!cancelled) setTranslatingCard(false);
      });
    return () => {
      cancelled = true;
    };
  }, [step, currentDeckJob, lang]);

  // Sample LinkedIn referral message for Step 2
  const defaultSampleOutreach = useMemo(() => {
    if (!activeJob || !activeWorkspace) return '';
    return generateQuickOutreachMessage(activeJob, activeWorkspace.tailoredResume.fullName);
  }, [activeJob, activeWorkspace]);

  const [sampleOutreach, setSampleOutreach] = useState(defaultSampleOutreach);

  useEffect(() => {
    setSampleOutreach(defaultSampleOutreach);
    setPendingFollowUpContact(null);
    setShowAddPerson(false);
  }, [activeJobId, defaultSampleOutreach]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const handlePassCard = useCallback(() => {
    if (!currentDeckJob || exitDirection) return;
    setExitDirection('left');
    window.setTimeout(() => {
      setPassedIds((prev) => [...prev.filter((id) => id !== currentDeckJob.id), currentDeckJob.id]);
      setExitDirection(null);
      setDragOffset({ x: 0, y: 0 });
    }, 180);
  }, [currentDeckJob, exitDirection]);

  const handleSelectCard = useCallback(() => {
    if (!currentDeckJob || exitDirection) return;
    setExitDirection('right');
    window.setTimeout(() => {
      setActiveJobId(currentDeckJob.id);
      setStep('outreach');
      setExitDirection(null);
      setDragOffset({ x: 0, y: 0 });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 180);
  }, [currentDeckJob, exitDirection]);

  const handleUndoPass = () => {
    setPassedIds((prev) => prev.slice(0, -1));
  };

  // Keyboard navigation in Step 1 (Left = skip, Right = select)
  useEffect(() => {
    if (step !== 'pick') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePassCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, handlePassCard, handleSelectCard]);

  // Pointer drag handlers for Tinder-style card
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, [data-no-drag="true"]')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = (e.clientY - dragStartRef.current.y) * 0.25;
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    if (dragOffset.x <= -90) {
      handlePassCard();
    } else if (dragOffset.x >= 90) {
      handleSelectCard();
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const handleMarkContacted = (contactId: string) => {
    if (!activeJob || !activeWorkspace) return;
    if (activeWorkspace.contactedIds.includes(contactId)) return;
    onUpdateWorkspace(activeJob.id, {
      ...activeWorkspace,
      contactedIds: [...activeWorkspace.contactedIds, contactId],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleContacted = (contactId: string) => {
    if (!activeJob || !activeWorkspace) return;
    const exists = activeWorkspace.contactedIds.includes(contactId);
    onUpdateWorkspace(activeJob.id, {
      ...activeWorkspace,
      contactedIds: exists
        ? activeWorkspace.contactedIds.filter((id) => id !== contactId)
        : [...activeWorkspace.contactedIds, contactId],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeJob || !activeWorkspace || !newPersonName.trim() || !newPersonRole.trim()) return;
    const person: LinkedInContact = {
      id: `custom-c-${Date.now()}`,
      name: newPersonName.trim(),
      role: newPersonRole.trim(),
      linkedinUrl: newPersonUrl.trim(),
      note: newPersonNote.trim(),
    };
    onUpdateWorkspace(activeJob.id, {
      ...activeWorkspace,
      customContacts: [...activeWorkspace.customContacts, person],
      updatedAt: new Date().toISOString(),
    });
    setNewPersonName('');
    setNewPersonRole('');
    setNewPersonUrl('');
    setNewPersonNote('');
    setShowAddPerson(false);
  };

  const handleStoryApplied = (job: JobListing, resumeUsed: string) => {
    onCompleteApplication(job, resumeUsed);
    setLastCompletedJob(job);
    setActiveJobId(null);
    setStep('celebrate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextRoleFromCelebrate = () => {
    setLastCompletedJob(null);
    setActiveJobId(null);
    setStep('pick');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const trackFilters: Array<{ value: JobTrack | 'all'; label: string }> = [
    { value: 'all', label: t.jobs.all },
    { value: 'hr', label: t.tracksShort.hr },
    { value: 'pharmacy', label: t.tracksShort.pharmacy },
    { value: 'pm', label: t.tracks.pm },
  ];

  const sortedContacts: LinkedInContact[] = useMemo(() => {
    if (!activeJob || !activeWorkspace) return [];
    return sortContacts(
      [...activeJob.contacts, ...activeWorkspace.customContacts],
      activeWorkspace.contactedIds
    );
  }, [activeJob, activeWorkspace]);

  const companyPeopleLinkedInUrl = useMemo(() => {
    if (!activeJob) return '';
    return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
      `${activeJob.company} New York`
    )}`;
  }, [activeJob]);

  const showingCardUa = lang === 'uk' && !showOriginalEn && Boolean(translatedCard);
  const cardTitle = showingCardUa && translatedCard ? translatedCard.title : currentDeckJob?.title ?? '';
  const cardSummary =
    showingCardUa && translatedCard ? translatedCard.summary : currentDeckJob?.summary ?? '';
  const cardDescription =
    showingCardUa && translatedCard
      ? translatedCard.description
      : currentDeckJob?.description ?? [];
  const cardRequirements =
    showingCardUa && translatedCard
      ? translatedCard.requirements
      : currentDeckJob?.requirements ?? [];

  const cardTransformClass =
    exitDirection === 'left'
      ? '-translate-x-24 -rotate-6 opacity-0'
      : exitDirection === 'right'
        ? 'translate-x-24 rotate-6 opacity-0'
        : dragOffset.x <= -75
          ? '-translate-x-10 -rotate-3'
          : dragOffset.x <= -28
            ? '-translate-x-4 -rotate-1'
            : dragOffset.x >= 75
              ? 'translate-x-10 rotate-3'
              : dragOffset.x >= 28
                ? 'translate-x-4 rotate-1'
                : '';

  const showPassStamp = !exitDirection && dragOffset.x <= -40;
  const showApplyStamp = !exitDirection && dragOffset.x >= 40;

  const stepItems: Array<{ id: 'pick' | 'outreach' | 'apply'; label: string }> = [
    { id: 'pick', label: t.grind.stepPick },
    { id: 'outreach', label: t.grind.stepOutreach },
    { id: 'apply', label: t.grind.stepApply },
  ];
  const currentStepIndex =
    step === 'pick' ? 0 : step === 'outreach' ? 1 : step === 'apply' ? 2 : 3;

  return (
    <section aria-label={t.grind.entryTitle} data-testid="daily-grind-mode" className="pb-6">
      {/* Compact Story Mode top progress bar */}
      <div className="mb-4 rounded-xl border border-primary/20 bg-primary/[0.03] px-3.5 py-2.5 backdrop-blur-md sm:px-4 sm:py-3 dark:border-primary/25 dark:bg-primary/[0.04]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.grind.exitStoryMode}
            </button>
            <span className="text-border" aria-hidden="true">
              |
            </span>
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-foreground whitespace-nowrap">
              <Flame className="h-4 w-4 text-primary" aria-hidden="true" />
              {t.grind.entryTitle}
            </span>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-between gap-2 sm:flex-none sm:justify-end sm:gap-3">
            {/* Daily progress segments */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: Math.min(status.goal, 10) }).map((_, idx) => {
                  const filled = idx < status.completed;
                  return (
                    <span
                      key={idx}
                      className={`h-2 rounded-full transition-all duration-200 ${
                        status.goal > 5 ? 'w-2.5 sm:w-3' : 'w-5 sm:w-6'
                      } ${filled ? 'bg-primary' : 'bg-primary/20 dark:bg-primary/25'}`}
                    />
                  );
                })}
              </div>
              <span
                data-testid="daily-grind-counter"
                className="font-mono text-xs font-medium text-foreground tabular-nums whitespace-nowrap"
              >
                {t.grind.todayProgress(status.completed, status.goal)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Goal switcher (3 / 5 / 10) */}
              <div
                className="inline-flex items-center gap-0.5 rounded-md bg-background/70 p-0.5 text-[11px] dark:bg-card/60"
                role="group"
                aria-label={t.grind.dailyGoalLabel}
              >
                {DAILY_GOAL_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={dailyGoal === opt}
                    onClick={() => onUpdateDailyGoal(opt)}
                    className={`rounded-xs px-2 py-0.5 font-mono font-medium tabular-nums transition-colors ${
                      dailyGoal === opt
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {step !== 'summary' && step !== 'celebrate' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setStep('summary')}
                  className="text-muted-foreground hover:text-foreground whitespace-nowrap"
                >
                  {t.grind.finishEarly}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* 3-step indicator */}
        {(step === 'pick' || step === 'outreach' || step === 'apply') && (
          <div className="mt-2.5 flex items-center gap-2 border-t border-primary/15 pt-2 text-xs">
            {stepItems.map((item, idx) => {
              const isCurrent = idx === currentStepIndex;
              const isDone = idx < currentStepIndex;
              return (
                <React.Fragment key={item.id}>
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap font-medium ${
                      isCurrent
                        ? 'text-primary'
                        : isDone
                          ? 'text-foreground'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {isDone && <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
                    {item.label}
                  </span>
                  {idx < stepItems.length - 1 && (
                    <span className="h-px flex-1 bg-primary/15" aria-hidden="true" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* STEP 1: Tinder-style Job Picker */}
      {step === 'pick' && (
        <div className="mx-auto max-w-2xl">
          {/* Track filter & deck counter */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div
              className="chips-scroll inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5"
              role="group"
              aria-label="Filter story deck by track"
            >
              {trackFilters.map((opt) => {
                const active = trackFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTrackFilter(opt.value)}
                    className={`rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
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

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {passedIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleUndoPass}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {t.grind.undoSkip}
                </Button>
              )}
              {deck.length > 0 && (
                <span className="font-mono tabular-nums">
                  {t.grind.cardOf(1, deck.length)}
                </span>
              )}
            </div>
          </div>

          {!currentDeckJob ? (
            <EmptyState
              testId="grind-empty-deck"
              icon={
                emptyDeckReason === 'all_done' ? (
                  <Trophy className="h-5 w-5" />
                ) : (
                  <Briefcase className="h-5 w-5" />
                )
              }
              title={
                emptyDeckReason === 'track_empty'
                  ? t.grind.emptyDeckTitle
                  : emptyDeckReason === 'no_jobs'
                    ? t.grind.emptyNoJobsTitle
                    : t.grind.emptyAllDoneTitle
              }
              description={
                emptyDeckReason === 'track_empty'
                  ? t.grind.emptyDeckDesc
                  : emptyDeckReason === 'no_jobs'
                    ? t.grind.emptyNoJobsDesc
                    : t.grind.emptyAllDoneDesc
              }
              actions={
                <>
                  {emptyDeckReason === 'track_empty' && trackFilter !== 'all' && (
                    <Button type="button" size="sm" onClick={() => setTrackFilter('all')}>
                      {t.grind.resetPassed}
                    </Button>
                  )}
                  {onSyncLiveJobs && (
                    <Button
                      type="button"
                      variant={emptyDeckReason === 'track_empty' ? 'outline' : 'default'}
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
                  )}
                  {onOpenAddJob && (
                    <Button type="button" variant="outline" size="sm" onClick={onOpenAddJob}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.actions.addListing}
                    </Button>
                  )}
                  <Button type="button" variant="ghost" size="sm" onClick={onExit}>
                    {t.grind.backToJobs}
                  </Button>
                </>
              }
            />
          ) : (
            <div>
              {/* Card stack container (only wraps the swipeable card + stacked edge) */}
              <div className="relative">
                {nextDeckJob && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 -bottom-2 h-6 rounded-b-xl border border-border/70 bg-card/70"
                  />
                )}

                {/* Active swipeable Tinder-style job card */}
                <div
                  data-testid="grind-job-card"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`relative select-none rounded-xl border border-border bg-card p-4 shadow-xs transition-[transform,opacity] duration-150 ease-out sm:p-5 ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  } ${cardTransformClass}`}
                >
                  {/* Drag stamp overlays */}
                  {showPassStamp && (
                    <div className="pointer-events-none absolute right-5 top-5 z-20 rotate-12 rounded-md border-2 border-muted-foreground/70 bg-background/90 px-3 py-1 font-display text-sm font-bold tracking-wider text-muted-foreground">
                      {t.grind.passStamp}
                    </div>
                  )}
                  {showApplyStamp && (
                    <div className="pointer-events-none absolute left-5 top-5 z-20 -rotate-12 rounded-md border-2 border-primary bg-primary/10 px-3 py-1 font-display text-sm font-bold tracking-wider text-primary">
                      {t.grind.applyStamp}
                    </div>
                  )}

                  {/* Quiet top metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-primary">
                        {getJobTrackDisplayLabel(currentDeckJob, t)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentDeckJob.workMode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentDeckJob.source}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentDeckJob.postedLabel}</span>
                    </div>
                    {lang === 'uk' && (
                      <div data-no-drag="true" className="flex items-center gap-2">
                        {translatingCard ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-primary">
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            {t.detail.translatingJob}
                          </span>
                        ) : translatedCard ? (
                          <button
                            type="button"
                            onClick={() => setShowOriginalEn((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            <Languages className="h-3 w-3" aria-hidden="true" />
                            {showOriginalEn ? t.detail.showUkrainian : t.detail.showOriginalEn}
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* Job title & company */}
                  <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                    {cardTitle}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span className="font-medium text-foreground">{currentDeckJob.company}</span>
                    <span className="text-border" aria-hidden="true">
                      ·
                    </span>
                    <a
                      data-no-drag="true"
                      href={buildGoogleMapsUrl(
                        currentDeckJob.company,
                        currentDeckJob.address || `${currentDeckJob.neighborhood}, Manhattan, NY`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-primary"
                    >
                      <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {currentDeckJob.neighborhood}
                    </a>
                    <span className="text-border" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-xs text-foreground/90 tabular-nums">
                      {currentDeckJob.salaryRange}
                    </span>
                  </div>

                  {/* Scrollable job description & requirements */}
                  <div
                    data-no-drag="true"
                    className="mt-3 max-h-[215px] space-y-2.5 overflow-y-auto pr-1.5 text-[13.5px] leading-relaxed text-foreground/90 sm:max-h-[245px]"
                  >
                    {(() => {
                      const cleanSummaryPrefix = cardSummary.replace(/\.{2,}$/, '').trim();
                      const firstDescDuplicatesSummary =
                        cardDescription.length > 0 &&
                        cleanSummaryPrefix.length > 20 &&
                        cardDescription[0].trim().startsWith(cleanSummaryPrefix.slice(0, 48));
                      return (
                        <>
                          {!firstDescDuplicatesSummary && cardSummary && <p>{cardSummary}</p>}
                          {cardDescription
                            .filter((p) => p.trim() && p.trim() !== cardSummary.trim())
                            .map((para, idx) => (
                              <p key={idx} className="text-[13.5px] text-foreground/85">
                                {para}
                              </p>
                            ))}
                        </>
                      );
                    })()}
                    {cardRequirements.length > 0 && (
                      <div className="pt-1">
                        <h3 className="text-xs font-semibold text-foreground">
                          {t.detail.requirements}
                        </h3>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] text-muted-foreground">
                          {cardRequirements.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Contacts preview line */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      {t.grind.contactsReady(currentDeckJob.contacts.length)}
                    </span>
                    <span className="hidden sm:inline">{t.grind.swipeHint}</span>
                  </div>
                </div>
              </div>

              {/* Action buttons below Tinder card */}
              <div className="mt-5 flex flex-col items-center gap-2">
                <div className="flex w-full items-center justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    data-testid="grind-skip-btn"
                    onClick={handlePassCard}
                    className="h-10 flex-1 gap-2 rounded-full text-sm sm:h-11 sm:max-w-[210px]"
                  >
                    <X className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    {t.grind.skipForNow}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    data-testid="grind-select-btn"
                    onClick={handleSelectCard}
                    className="h-10 flex-1 gap-2 rounded-full text-sm sm:h-11 sm:max-w-[240px]"
                  >
                    {t.grind.applyNow}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
                <p className="text-center text-xs text-muted-foreground">{t.grind.passNote}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: LinkedIn Referral Outreach */}
      {step === 'outreach' && activeJob && activeWorkspace && (
        <div className="mx-auto max-w-2xl">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            {/* Selected job mini header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
              <div>
                <p className="text-xs font-medium text-primary">
                  {activeJob.company} · {activeJob.neighborhood} · {activeJob.salaryRange}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold text-foreground sm:text-xl">
                  {t.grind.outreachTitle}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.grind.outreachDesc}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setStep('pick')}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {t.grind.backToDeck}
              </Button>
            </div>

            {/* Interactive follow-up confirmation shown right after clicking LinkedIn link */}
            {pendingFollowUpContact && (
              <div
                data-testid="grind-outreach-followup"
                className="mt-4 rounded-lg border border-primary/25 bg-primary/[0.05] p-4 backdrop-blur-md dark:border-primary/30 dark:bg-primary/[0.07]"
              >
                <p className="text-sm font-semibold text-foreground">
                  {t.grind.followUpTitle(pendingFollowUpContact.name)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{t.grind.followUpBody}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    data-testid="grind-followup-yes-continue"
                    onClick={() => {
                      if (pendingFollowUpContact.id) {
                        handleMarkContacted(pendingFollowUpContact.id);
                      }
                      setPendingFollowUpContact(null);
                      setStep('apply');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.grind.yesMessagedContinue}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (pendingFollowUpContact.id) {
                        handleMarkContacted(pendingFollowUpContact.id);
                      }
                      setPendingFollowUpContact(null);
                    }}
                  >
                    {t.grind.yesMessagedStay}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPendingFollowUpContact(null)}
                  >
                    {t.grind.notYet}
                  </Button>
                </div>
              </div>
            )}

            {/* Quick copy referral message */}
            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/[0.03] p-3.5 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {t.detail.sampleMessageLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-[10.5px] tabular-nums ${
                      sampleOutreach.length > 300
                        ? 'font-medium text-amber-600 dark:text-amber-400'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {sampleOutreach.length}/300 {t.detail.charsLimit}
                  </span>
                  {sampleOutreach !== defaultSampleOutreach && (
                    <IconTooltip label={t.detail.resetMessage}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t.detail.resetMessage}
                        onClick={() => setSampleOutreach(defaultSampleOutreach)}
                        className="h-6 w-6 text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </IconTooltip>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => copyText('grind-sample', sampleOutreach)}
                    className="h-6 bg-background/70 text-[11px] dark:bg-card/60"
                  >
                    {copiedKey === 'grind-sample' ? (
                      <>
                        <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                        {t.detail.copiedMessage}
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        {t.detail.copyMessage}
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <Textarea
                rows={3}
                aria-label={t.detail.sampleMessageLabel}
                value={sampleOutreach}
                onChange={(e) => setSampleOutreach(e.target.value)}
                className="min-h-0 resize-none bg-background/80 text-xs leading-relaxed text-foreground/90 dark:bg-card/60"
              />
            </div>

            {/* Company LinkedIn search & Add Person */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <a
                href={companyPeopleLinkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setPendingFollowUpContact({ name: `someone at ${activeJob.company}` })}
                className="inline-block text-[13.5px] font-semibold leading-snug text-primary underline decoration-primary/70 decoration-[1.5px] underline-offset-4 transition-opacity hover:opacity-85"
              >
                {t.detail.browseCompanyLinkedIn} ({activeJob.company}
                <span className="whitespace-nowrap">
                  )
                  <ExternalLink
                    className="ml-1.5 inline h-3.5 w-3.5 align-[-0.15em]"
                    aria-hidden="true"
                  />
                </span>
              </a>

              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setShowAddPerson((v) => !v)}
                className="shrink-0 text-primary hover:bg-accent hover:text-accent-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.detail.addPerson}
              </Button>
            </div>

            {showAddPerson && (
              <form
                onSubmit={handleAddPerson}
                className="mt-3 space-y-2 rounded-md border border-border bg-muted/40 p-3"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    type="text"
                    required
                    aria-label="Contact full name"
                    placeholder="Full name *"
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    className="h-8 bg-card text-xs"
                  />
                  <Input
                    type="text"
                    required
                    aria-label="Contact role"
                    placeholder="Role / title *"
                    value={newPersonRole}
                    onChange={(e) => setNewPersonRole(e.target.value)}
                    className="h-8 bg-card text-xs"
                  />
                  <Input
                    type="url"
                    aria-label="LinkedIn profile URL"
                    placeholder="LinkedIn URL (optional)"
                    value={newPersonUrl}
                    onChange={(e) => setNewPersonUrl(e.target.value)}
                    className="h-8 bg-card text-xs"
                  />
                  <Input
                    type="text"
                    aria-label="Outreach note"
                    placeholder="Context (e.g. hiring manager)"
                    value={newPersonNote}
                    onChange={(e) => setNewPersonNote(e.target.value)}
                    className="h-8 bg-card text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setShowAddPerson(false)}
                  >
                    {t.actions.cancel}
                  </Button>
                  <Button type="submit" size="xs">
                    {t.detail.saveContact}
                  </Button>
                </div>
              </form>
            )}

            {/* Contacts list or empty state */}
            {sortedContacts.length === 0 ? (
              <EmptyState
                compact
                dashed
                testId="grind-outreach-empty"
                className="mt-4"
                icon={<Users className="h-4 w-4" />}
                title={t.grind.outreachEmptyTitle(activeJob.company)}
                description={t.grind.outreachEmptyDesc}
                actions={
                  <>
                    <a
                      href={companyPeopleLinkedInUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        setPendingFollowUpContact({ name: `someone at ${activeJob.company}` })
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      {t.detail.browseCompanyLinkedIn}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowAddPerson(true)}
                      className="h-8 text-xs"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.detail.addPerson}
                    </Button>
                  </>
                }
              />
            ) : (
              <ul className="mt-3 divide-y divide-border/60">
                {sortedContacts.map((person) => {
                  const isContacted = activeWorkspace.contactedIds.includes(person.id);
                  const noteText = generateOutreachNote(
                    person,
                    activeJob,
                    activeWorkspace.tailoredResume.fullName
                  );
                  const linkedInHref = resolveLinkedInContactUrl(person, activeJob.company);
                  return (
                    <li
                      key={person.id}
                      className={`py-3.5 first:pt-2 last:pb-1 ${isContacted ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-xs font-semibold ${
                              isContacted
                                ? 'bg-primary/15 text-primary'
                                : 'bg-secondary text-foreground/80'
                            }`}
                            aria-hidden="true"
                          >
                            {getInitials(person.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{person.name}</p>
                            <p className="text-xs text-muted-foreground">{person.role}</p>
                            {person.note && (
                              <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                                {person.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isContacted}
                          onClick={() => handleToggleContacted(person.id)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            isContacted
                              ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                              : 'border-border bg-muted/40 text-muted-foreground hover:border-primary/50 hover:bg-accent hover:text-foreground'
                          }`}
                        >
                          {isContacted ? (
                            <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <span
                              className="h-3 w-3 shrink-0 rounded-full border border-muted-foreground/50"
                              aria-hidden="true"
                            />
                          )}
                          {t.detail.messaged}
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-10">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => copyText(`grind-note-${person.id}`, noteText)}
                          className="text-xs"
                        >
                          {copiedKey === `grind-note-${person.id}` ? (
                            <>
                              <Check className="h-3 w-3 text-primary" aria-hidden="true" />
                              {t.detail.copiedNote}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              {t.detail.copyIntroNote}
                            </>
                          )}
                        </Button>
                        <a
                          href={linkedInHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`grind-linkedin-link-${person.id}`}
                          onClick={() =>
                            setPendingFollowUpContact({ id: person.id, name: person.name })
                          }
                          className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
                        >
                          {t.detail.findOnLinkedIn}
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Step 2 footer actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep('apply');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                {t.grind.skipOutreach}
              </Button>
              <Button
                type="button"
                size="sm"
                data-testid="grind-next-to-apply"
                onClick={() => {
                  setStep('apply');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {t.grind.nextToApply}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Reuse full JobDetailView for tailoring, cover letter, form fill, Q&A & applying */}
      {step === 'apply' && activeJob && activeWorkspace && (
        <JobDetailView
          job={activeJob}
          baseResumes={baseResumes}
          coverLetterTemplate={coverLetterTemplate}
          baseFormFillFields={baseFormFillFields}
          workspace={activeWorkspace}
          trackerStatus={applications.find((a) => a.jobId === activeJob.id)?.status}
          isHidden={hiddenIds.includes(activeJob.id)}
          lang={lang}
          t={t}
          storyMode
          storyBackLabel={t.grind.backToOutreach}
          storyCompleteLabel={t.grind.markMovedToTracker}
          onUpdateWorkspace={onUpdateWorkspace}
          onUpdateBaseFormFillFields={onUpdateBaseFormFillFields}
          onMarkApplied={handleStoryApplied}
          onToggleHide={() => undefined}
          onBack={() => {
            setStep('outreach');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* STEP 4: Moved to Tracker + Daily Goal Celebration / Checkpoint */}
      {(step === 'celebrate' || step === 'summary') && (
        <div className="mx-auto max-w-xl">
          <div
            data-testid="grind-celebrate-card"
            className="rounded-xl border border-primary/25 bg-card p-6 text-center sm:p-8"
          >
            {/* Confirmation banner when arriving directly after applying */}
            {step === 'celebrate' && lastCompletedJob && (
              <div className="mb-5 inline-flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>{t.grind.movedTitle}:</strong>{' '}
                  {t.grind.movedBody(lastCompletedJob.title, lastCompletedJob.company)}
                </span>
              </div>
            )}

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/12 text-primary">
              {status.goalReached ? (
                <Trophy className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Flame className="h-6 w-6" aria-hidden="true" />
              )}
            </div>

            <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-foreground">
              {step === 'summary' && !status.goalReached
                ? t.grind.earlyWrapTitle
                : status.goalReached
                  ? t.grind.goodJobTitle
                  : t.grind.momentumTitle(status.completed, status.goal)}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {step === 'summary' && !status.goalReached
                ? t.grind.earlyWrapSubtitle(status.completed)
                : status.goalReached
                  ? t.grind.goodJobSubtitle(status.completed)
                  : t.grind.momentumSubtitle(status.remaining)}
            </p>

            {/* Visual daily progress meter */}
            <div className="mx-auto mt-6 max-w-sm">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t.grind.dailyGoalLabel}</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {t.grind.todayProgress(status.completed, status.goal)}
                </span>
              </div>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: Math.min(status.goal, 10) }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 flex-1 rounded-full transition-colors duration-200 ${
                      idx < status.completed ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Today's submitted list or calm empty note */}
            {appliedTodayRows.length > 0 ? (
              <div className="mt-6 rounded-lg border border-border/80 bg-muted/30 p-3.5 text-left">
                <p className="text-xs font-semibold text-foreground">
                  {t.grind.appliedTodayList} ({appliedTodayRows.length})
                </p>
                <ul className="mt-2 divide-y divide-border/50 text-xs">
                  {appliedTodayRows.slice(0, 10).map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="truncate font-medium text-foreground">
                        {row.company}{' '}
                        <span className="font-normal text-muted-foreground">· {row.role}</span>
                      </span>
                      <span className="shrink-0 text-emerald-600 dark:text-emerald-400">
                        {t.statuses.Applied}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div
                data-testid="grind-applied-today-empty"
                className="mt-6 rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-3 text-xs text-muted-foreground"
              >
                {t.grind.appliedTodayEmpty}
              </div>
            )}

            {/* Next actions */}
            <div className="mt-6 flex flex-col items-center gap-2.5">
              {!status.goalReached ? (
                <Button
                  type="button"
                  size="lg"
                  data-testid="grind-next-role-btn"
                  onClick={handleNextRoleFromCelebrate}
                  className="w-full gap-2 sm:w-auto sm:min-w-[240px]"
                >
                  {t.grind.nextRoleBtn(status.completed + 1, status.goal)}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    size="lg"
                    data-testid="grind-keep-going-btn"
                    onClick={handleNextRoleFromCelebrate}
                    className="gap-2"
                  >
                    <Flame className="h-4 w-4" aria-hidden="true" />
                    {t.grind.keepGoingBtn}
                  </Button>
                  {dailyGoal < 10 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        onUpdateDailyGoal(dailyGoal < 5 ? 5 : 10);
                        handleNextRoleFromCelebrate();
                      }}
                    >
                      {t.grind.pushToGoal(dailyGoal < 5 ? 5 : 10)}
                    </Button>
                  )}
                </div>
              )}

              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={onOpenTracker}>
                  {t.grind.viewTracker}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={onExit}>
                  {t.grind.backToJobs}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
