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
  UserPreferences,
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
  userPrefs?: UserPreferences;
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
  userPrefs,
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
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextCardRef = useRef<HTMLDivElement | null>(null);
  const passStampRef = useRef<HTMLDivElement | null>(null);
  const applyStampRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    dx: number;
    dy: number;
    vx: number;
    samples: Array<{ x: number; t: number }>;
    lock: 'none' | 'horizontal' | 'vertical';
    scrollEl: HTMLElement | null;
    threshold: number;
    captured: boolean;
  }>({
    active: false,
    pointerId: -1,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    samples: [],
    lock: 'none',
    scrollEl: null,
    threshold: 100,
    captured: false,
  });
  const currentDeckJobIdRef = useRef<string | null>(null);
  const exitDirectionRef = useRef<'left' | 'right' | null>(null);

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

  const preferredTrackSet = useMemo(
    () =>
      userPrefs && userPrefs.selectedTracks.length > 0
        ? new Set(userPrefs.selectedTracks)
        : null,
    [userPrefs]
  );

  const scopedJobs = useMemo(
    () => (preferredTrackSet ? jobs.filter((j) => preferredTrackSet.has(j.track)) : jobs),
    [jobs, preferredTrackSet]
  );

  const deck = useMemo(
    () =>
      buildGrindDeck(scopedJobs, {
        hiddenIds,
        applications,
        passedIds,
        track: trackFilter,
      }),
    [scopedJobs, hiddenIds, applications, passedIds, trackFilter]
  );

  const currentDeckJob = deck[0] ?? null;
  const nextDeckJob = deck[1] ?? null;

  const emptyDeckReason = useMemo(
    () =>
      getGrindEmptyReason(scopedJobs, {
        hiddenIds,
        applications,
        track: trackFilter,
      }),
    [scopedJobs, hiddenIds, applications, trackFilter]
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

  const applyCardVisuals = useCallback(
    (x: number, y: number, threshold: number, opts?: { animate?: boolean; exit?: 'left' | 'right' | null }) => {
      const card = cardRef.current;
      const nextCard = nextCardRef.current;
      const passStamp = passStampRef.current;
      const applyStamp = applyStampRef.current;
      const exit = opts?.exit ?? null;
      const animate = opts?.animate ?? false;

      const rawProgress = threshold > 0 ? x / threshold : 0;
      const progress = Math.max(-1, Math.min(1, rawProgress));
      const absProgress = Math.abs(progress);

      if (card) {
        if (exit) {
          const direction = exit === 'right' ? 1 : -1;
          const exitDist = Math.max(520, Math.round(window.innerWidth * 0.68));
          const tx = direction * Math.max(Math.abs(x) + 220, exitDist);
          const ty = y + 28;
          const rot = direction * 18;
          card.style.transition =
            'transform 240ms cubic-bezier(0.32, 0, 0.67, 0), opacity 220ms ease-out';
          card.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg)`;
          card.style.opacity = '0';
          card.style.willChange = 'transform, opacity';
        } else {
          const clampedY = Math.max(-44, Math.min(44, y));
          const rot = Math.max(-15, Math.min(15, x / 18));
          card.style.transition = animate
            ? 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, border-color 180ms ease, box-shadow 180ms ease'
            : 'none';
          card.style.transform = `translate3d(${x}px, ${clampedY}px, 0) rotate(${rot}deg)`;
          card.style.opacity = '1';
          card.style.willChange = x !== 0 ? 'transform' : 'auto';
          if (progress > 0.12) {
            const strength = Math.min(1, (progress - 0.12) / 0.88);
            card.style.borderColor = `color-mix(in srgb, var(--primary) ${Math.round(
              22 + strength * 58
            )}%, var(--border))`;
            card.style.boxShadow = `0 16px 36px -14px color-mix(in srgb, var(--primary) ${Math.round(
              strength * 28
            )}%, transparent)`;
          } else if (progress < -0.12) {
            const strength = Math.min(1, (absProgress - 0.12) / 0.88);
            card.style.borderColor = `color-mix(in srgb, var(--muted-foreground) ${Math.round(
              20 + strength * 45
            )}%, var(--border))`;
            card.style.boxShadow = `0 16px 36px -14px rgba(0, 0, 0, ${(0.08 + strength * 0.12).toFixed(2)})`;
          } else {
            card.style.borderColor = '';
            card.style.boxShadow = '';
          }
        }
      }

      if (passStamp) {
        const p = exit === 'left' ? 1 : Math.max(0, Math.min(1, (-rawProgress - 0.18) / 0.62));
        passStamp.style.transition = exit
          ? 'opacity 100ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
          : animate
            ? 'opacity 160ms ease, transform 200ms ease'
            : 'none';
        passStamp.style.opacity = p.toFixed(3);
        passStamp.style.transform = `scale(${(0.86 + p * 0.14).toFixed(3)}) rotate(12deg)`;
      }

      if (applyStamp) {
        const p = exit === 'right' ? 1 : Math.max(0, Math.min(1, (rawProgress - 0.18) / 0.62));
        applyStamp.style.transition = exit
          ? 'opacity 100ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
          : animate
            ? 'opacity 160ms ease, transform 200ms ease'
            : 'none';
        applyStamp.style.opacity = p.toFixed(3);
        applyStamp.style.transform = `scale(${(0.86 + p * 0.14).toFixed(3)}) rotate(-12deg)`;
      }

      if (nextCard) {
        const lift = exit ? 1 : absProgress;
        const scale = 0.96 + lift * 0.04;
        const ty = 10 * (1 - lift);
        const opacity = 0.68 + lift * 0.32;
        nextCard.style.transition =
          animate || exit
            ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease'
            : 'none';
        nextCard.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        nextCard.style.opacity = opacity.toFixed(3);
      }
    },
    []
  );

  currentDeckJobIdRef.current = currentDeckJob?.id ?? null;
  exitDirectionRef.current = exitDirection;

  // Cancel any pending card exit animation on unmount or when leaving step 1
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, []);

  // Reset inline card visuals cleanly whenever the top card changes
  useEffect(() => {
    applyCardVisuals(0, 0, dragRef.current.threshold, { animate: false, exit: null });
    dragRef.current.dx = 0;
    dragRef.current.dy = 0;
    dragRef.current.vx = 0;
    dragRef.current.active = false;
    dragRef.current.lock = 'none';
    dragRef.current.captured = false;
    setIsDragging(false);
  }, [currentDeckJob?.id, applyCardVisuals]);

  const handlePassCard = useCallback(
    (startX = 0, startY = 0) => {
      const jobId = currentDeckJobIdRef.current;
      if (!jobId || exitDirectionRef.current) return;
      dragRef.current.active = false;
      dragRef.current.lock = 'none';
      exitDirectionRef.current = 'left';
      setExitDirection('left');
      setIsDragging(false);
      applyCardVisuals(startX, startY, dragRef.current.threshold, { exit: 'left' });
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        setPassedIds((prev) => [...prev.filter((id) => id !== jobId), jobId]);
        exitDirectionRef.current = null;
        setExitDirection(null);
      }, 240);
    },
    [applyCardVisuals]
  );

  const handleSelectCard = useCallback(
    (startX = 0, startY = 0) => {
      const jobId = currentDeckJobIdRef.current;
      if (!jobId || exitDirectionRef.current) return;
      dragRef.current.active = false;
      dragRef.current.lock = 'none';
      exitDirectionRef.current = 'right';
      setExitDirection('right');
      setIsDragging(false);
      applyCardVisuals(startX, startY, dragRef.current.threshold, { exit: 'right' });
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        setActiveJobId(jobId);
        setStep('outreach');
        exitDirectionRef.current = null;
        setExitDirection(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 240);
    },
    [applyCardVisuals]
  );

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

  // Pointer drag handlers for smooth Tinder-style card swiping with directional intent locking
  useEffect(() => {
    if (step !== 'pick') return;

    const finalizeGesture = (e?: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active) return;
      if (e && e.pointerId !== drag.pointerId) return;

      const card = cardRef.current;
      if (drag.captured && card && card.hasPointerCapture?.(drag.pointerId)) {
        try {
          card.releasePointerCapture(drag.pointerId);
        } catch {
          // Ignore if already released
        }
      }

      const wasHorizontal = drag.lock === 'horizontal';
      const dx = drag.dx;
      const dy = drag.dy;
      const vx = drag.vx;
      const threshold = drag.threshold;

      drag.active = false;
      drag.lock = 'none';
      drag.captured = false;
      drag.scrollEl = null;
      drag.samples = [];
      drag.dx = 0;
      drag.dy = 0;
      drag.vx = 0;
      setIsDragging(false);

      if (!wasHorizontal) return;

      // Suppress trailing click event caused by releasing a horizontal swipe drag
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);

      const isFlickLeft = vx < -0.55 && dx < -32;
      const isFlickRight = vx > 0.55 && dx > 32;

      if (dx <= -threshold || isFlickLeft) {
        handlePassCard(dx, dy);
      } else if (dx >= threshold || isFlickRight) {
        handleSelectCard(dx, dy);
      } else {
        applyCardVisuals(0, 0, threshold, { animate: true, exit: null });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || e.pointerId !== drag.pointerId || exitDirectionRef.current) return;

      const rawDx = e.clientX - drag.startX;
      const rawDy = e.clientY - drag.startY;

      if (drag.lock === 'none') {
        const dist = Math.hypot(rawDx, rawDy);
        if (dist < 6) return;

        const absX = Math.abs(rawDx);
        const absY = Math.abs(rawDy);
        const canScrollVertically =
          drag.scrollEl !== null && drag.scrollEl.scrollHeight > drag.scrollEl.clientHeight + 2;

        if (canScrollVertically ? absY > absX * 0.9 : absY > absX * 1.15) {
          drag.lock = 'vertical';
          drag.active = false;
          return;
        }

        drag.lock = 'horizontal';
        setIsDragging(true);
        const card = cardRef.current;
        if (card && !drag.captured && card.setPointerCapture) {
          try {
            card.setPointerCapture(drag.pointerId);
            drag.captured = true;
          } catch {
            // Fall back to window listeners seamlessly
          }
        }
      }

      if (drag.lock !== 'horizontal') return;

      if (e.cancelable) {
        e.preventDefault();
      }

      const now = performance.now();
      drag.samples.push({ x: e.clientX, t: now });
      while (drag.samples.length > 5 && now - drag.samples[0].t > 120) {
        drag.samples.shift();
      }
      if (drag.samples.length >= 2) {
        const first = drag.samples[0];
        const last = drag.samples[drag.samples.length - 1];
        const dt = last.t - first.t;
        drag.vx = dt > 8 ? (last.x - first.x) / dt : 0;
      }

      drag.dx = rawDx;
      drag.dy = rawDy * 0.28;
      applyCardVisuals(drag.dx, drag.dy, drag.threshold, { animate: false, exit: null });
    };

    const onPointerUp = (e: PointerEvent) => finalizeGesture(e);
    const onPointerCancel = (e: PointerEvent) => finalizeGesture(e);

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [step, applyCardVisuals, handlePassCard, handleSelectCard]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDirectionRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, [data-no-drag="true"]')) return;

    const scrollEl = target.closest('[data-card-scroll="true"]') as HTMLElement | null;
    const cardWidth = cardRef.current?.offsetWidth ?? 560;
    const threshold = Math.min(110, Math.max(72, Math.round(cardWidth * 0.26)));

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      vx: 0,
      samples: [{ x: e.clientX, t: performance.now() }],
      lock: 'none',
      scrollEl,
      threshold,
      captured: false,
    };
  };

  const handleCardClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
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

  const allTrackFilters: Array<{ value: JobTrack | 'all'; label: string }> = [
    { value: 'all', label: t.jobs.all },
    { value: 'hr', label: t.tracksShort.hr },
    { value: 'pharmacy', label: t.tracksShort.pharmacy },
    { value: 'pm', label: t.tracks.pm },
    { value: 'eng', label: t.tracksShort.eng },
    { value: 'design', label: t.tracksShort.design },
  ];

  const trackFilters = useMemo(
    () =>
      preferredTrackSet
        ? allTrackFilters.filter(
            (item) => item.value === 'all' || preferredTrackSet.has(item.value)
          )
        : allTrackFilters,
    [preferredTrackSet, t.jobs.all, t.tracksShort, t.tracks.pm]
  );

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

  const stepItems: Array<{ id: 'pick' | 'outreach' | 'apply'; label: string }> = [
    { id: 'pick', label: t.grind.stepPick },
    { id: 'outreach', label: t.grind.stepOutreach },
    { id: 'apply', label: t.grind.stepApply },
  ];
  const currentStepIndex =
    step === 'pick' ? 0 : step === 'outreach' ? 1 : step === 'apply' ? 2 : 3;

  return (
    <section aria-label={t.grind.entryTitle} data-testid="daily-grind-mode" className="overflow-x-clip pb-6">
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
              {/* Card stack container (only wraps the swipeable card + stacked preview) */}
              <div className="relative pt-1 pb-2.5">
                {nextDeckJob && (
                  <div
                    ref={nextCardRef}
                    aria-hidden="true"
                    style={{
                      transform: 'translate3d(0, 10px, 0) scale(0.96)',
                      opacity: 0.68,
                    }}
                    className="pointer-events-none absolute inset-x-0 top-1 bottom-2.5 overflow-hidden rounded-xl border border-border/80 bg-card/90 p-4 shadow-2xs sm:p-5"
                  >
                    <div className="flex items-center gap-x-2 text-xs text-muted-foreground">
                      <span className="font-medium text-primary/80">
                        {getJobTrackDisplayLabel(nextDeckJob, t)}
                      </span>
                      <span>·</span>
                      <span>{nextDeckJob.workMode}</span>
                    </div>
                    <p className="mt-2 truncate font-display text-lg font-semibold tracking-tight text-foreground/85 sm:text-xl">
                      {nextDeckJob.title}
                    </p>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {nextDeckJob.company} · {nextDeckJob.neighborhood}
                    </p>
                  </div>
                )}

                {/* Active swipeable Tinder-style job card */}
                <div
                  key={currentDeckJob.id}
                  ref={cardRef}
                  data-testid="grind-job-card"
                  onPointerDown={handlePointerDown}
                  onClickCapture={handleCardClickCapture}
                  className={`relative z-10 select-none touch-pan-y rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5 ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  {/* Drag stamp overlays (smoothly faded & scaled in sync with drag) */}
                  <div
                    ref={passStampRef}
                    aria-hidden="true"
                    style={{ opacity: 0, transform: 'scale(0.86) rotate(12deg)' }}
                    className="pointer-events-none absolute right-5 top-5 z-20 rounded-md border-2 border-muted-foreground/80 bg-background/95 px-3 py-1 font-display text-sm font-bold tracking-wider text-muted-foreground shadow-xs"
                  >
                    {t.grind.passStamp}
                  </div>
                  <div
                    ref={applyStampRef}
                    aria-hidden="true"
                    style={{ opacity: 0, transform: 'scale(0.86) rotate(-12deg)' }}
                    className="pointer-events-none absolute left-5 top-5 z-20 rounded-md border-2 border-primary bg-primary/12 px-3 py-1 font-display text-sm font-bold tracking-wider text-primary shadow-xs backdrop-blur-xs"
                  >
                    {t.grind.applyStamp}
                  </div>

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

                  {/* Scrollable job description & requirements (horizontal drags still swipe the card) */}
                  <div
                    data-card-scroll="true"
                    className="mt-3 max-h-[215px] space-y-2.5 overflow-y-auto overscroll-y-contain touch-pan-y pr-1.5 text-[13.5px] leading-relaxed text-foreground/90 sm:max-h-[245px]"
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
                    onClick={() => handlePassCard()}
                    className="h-10 flex-1 gap-2 rounded-full text-sm sm:h-11 sm:max-w-[210px]"
                  >
                    <X className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    {t.grind.skipForNow}
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    data-testid="grind-select-btn"
                    onClick={() => handleSelectCard()}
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
