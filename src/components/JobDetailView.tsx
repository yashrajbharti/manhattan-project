import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Languages,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type {
  ApplicationStatus,
  CoverLetterTemplate,
  CoverLetterTone,
  FormFillField,
  JobListing,
  JobTrack,
  JobWorkspaceState,
  LinkedInContact,
  ResumeData,
  ResumeTailorStyle,
} from '../types';
import { TRACK_LABELS } from '../types';
import {
  cloneResume,
  findPlaceholders,
  generateCommonQA,
  generateCoverLetter,
  generateOutreachNote,
  generateQuickOutreachMessage,
  resumeToPlainText,
  tailorResumeForJob,
} from '../utils/tailor';
import {
  buildCoverLetterFilename,
  buildResumeFilename,
  downloadCoverLetterPdf,
  downloadResumePdf,
  downloadTextFile,
} from '../utils/pdfExport';
import {
  buildGoogleMapsUrl,
  getInitials,
  resolveLinkedInContactUrl,
  sortContacts,
} from '../utils/filters';
import type { AppLanguage, Dictionary } from '../utils/i18n';
import {
  aiRefineCoverLetter,
  aiTailorResume,
  useBrowserAiWorker,
} from '../utils/aiClient';
import {
  loadCachedJobTranslation,
  translateJobContent,
  type TranslatedJobContent,
} from '../utils/translateClient';
import { AppSelect } from './AppSelect';
import { EmptyState } from './EmptyState';
import { FormFillPanel } from './FormFillPanel';
import { IconTooltip } from './IconTooltip';
import { ResumeEditorForm } from './ResumeEditorForm';
import { ResumePreview } from './ResumePreview';
import { WorkerProgressBar } from './WorkerProgressBar';

interface JobDetailViewProps {
  job: JobListing;
  baseResumes: Record<JobTrack, ResumeData>;
  coverLetterTemplate: CoverLetterTemplate;
  baseFormFillFields: FormFillField[];
  workspace: JobWorkspaceState;
  trackerStatus?: ApplicationStatus;
  isHidden: boolean;
  focusContactId?: string;
  lang: AppLanguage;
  t: Dictionary;
  storyMode?: boolean;
  storyBackLabel?: string;
  storyCompleteLabel?: string;
  onUpdateWorkspace: (jobId: string, next: JobWorkspaceState) => void;
  onUpdateBaseFormFillFields: (next: FormFillField[]) => void;
  onMarkApplied: (job: JobListing, resumeUsed: string) => void;
  onToggleHide: (jobId: string) => void;
  onBack: () => void;
}

type KitTab = 'resume' | 'cover-letter' | 'qa' | 'form-fill';

export const JobDetailView: React.FC<JobDetailViewProps> = ({
  job,
  baseResumes,
  coverLetterTemplate,
  baseFormFillFields,
  workspace,
  trackerStatus,
  isHidden,
  focusContactId,
  lang,
  t,
  storyMode = false,
  storyBackLabel,
  storyCompleteLabel,
  onUpdateWorkspace,
  onUpdateBaseFormFillFields,
  onMarkApplied,
  onToggleHide,
  onBack,
}) => {
  const [kitTab, setKitTab] = useState<KitTab>('resume');
  const [resumeMode, setResumeMode] = useState<'preview' | 'edit'>('preview');
  const [showAppliedPrompt, setShowAppliedPrompt] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRole, setNewPersonRole] = useState('');
  const [newPersonUrl, setNewPersonUrl] = useState('');
  const [newPersonNote, setNewPersonNote] = useState('');
  const [showAddQa, setShowAddQa] = useState(false);
  const [newQaQ, setNewQaQ] = useState('');
  const [newQaA, setNewQaA] = useState('');
  const [aiResumePrompt, setAiResumePrompt] = useState('');
  const [aiResumeLoading, setAiResumeLoading] = useState(false);
  const [translatedJob, setTranslatedJob] = useState<TranslatedJobContent | null>(() =>
    lang === 'uk' ? loadCachedJobTranslation(job.id, 'uk') : null
  );
  const [translatingJob, setTranslatingJob] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [showOriginalEn, setShowOriginalEn] = useState(false);

  useEffect(() => {
    setShowOriginalEn(false);
    setTranslateError(null);
    if (lang !== 'uk') {
      setTranslatingJob(false);
      return;
    }
    const cached = loadCachedJobTranslation(job.id, 'uk');
    if (cached && cached.description.length === job.description.length) {
      setTranslatedJob(cached);
      setTranslatingJob(false);
      return;
    }
    setTranslatedJob(null);
    setTranslatingJob(true);
    let cancelled = false;
    void translateJobContent(job, 'uk')
      .then((res) => {
        if (!cancelled) {
          setTranslatedJob(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTranslateError(t.detail.translateError);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setTranslatingJob(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [job, lang, t.detail.translateError]);

  const showingUkrainian = lang === 'uk' && !showOriginalEn && Boolean(translatedJob);
  const activeDescription = showingUkrainian && translatedJob ? translatedJob.description : job.description;
  const activeRequirements = showingUkrainian && translatedJob ? translatedJob.requirements : job.requirements;
  const [aiResumeReveal, setAiResumeReveal] = useState(false);
  const [aiResumeError, setAiResumeError] = useState('');
  const [aiLetterPrompt, setAiLetterPrompt] = useState('');
  const [aiLetterLoading, setAiLetterLoading] = useState(false);
  const [aiLetterReveal, setAiLetterReveal] = useState(false);
  const [aiLetterError, setAiLetterError] = useState('');
  const aiWorker = useBrowserAiWorker();
  const resumeStyle: ResumeTailorStyle = workspace.resumeTailorStyle ?? 'balanced';

  const defaultSampleOutreach = useMemo(
    () => generateQuickOutreachMessage(job, workspace.tailoredResume.fullName),
    [job, workspace.tailoredResume.fullName]
  );
  const [sampleOutreach, setSampleOutreach] = useState(defaultSampleOutreach);

  const contactsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSampleOutreach(defaultSampleOutreach);
  }, [job.id, defaultSampleOutreach]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (focusContactId && contactsRef.current) {
      window.setTimeout(() => {
        contactsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [job.id, focusContactId]);

  const sortedContacts: LinkedInContact[] = useMemo(
    () => sortContacts([...job.contacts, ...workspace.customContacts], workspace.contactedIds),
    [job.contacts, workspace.customContacts, workspace.contactedIds]
  );

  const companyPeopleLinkedInUrl = useMemo(
    () =>
      `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
        `${job.company} New York`
      )}`,
    [job.company]
  );

  const triggerResumeReveal = () => {
    setAiResumeReveal(true);
    window.setTimeout(() => setAiResumeReveal(false), 1200);
  };

  const triggerLetterReveal = () => {
    setAiLetterReveal(true);
    window.setTimeout(() => setAiLetterReveal(false), 1200);
  };

  const placeholders = useMemo(
    () => findPlaceholders(workspace.tailoredResume),
    [workspace.tailoredResume]
  );

  const wordCount = useMemo(() => {
    const trimmed = workspace.coverLetter.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [workspace.coverLetter]);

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

  const patchWorkspace = (patch: Partial<JobWorkspaceState>) => {
    onUpdateWorkspace(job.id, {
      ...workspace,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSelectBaseTrack = (track: JobTrack) => {
    const base = baseResumes[track];
    patchWorkspace({
      selectedTrack: track,
      tailoredResume: cloneResume(base),
      isTailored: false,
      qa: generateCommonQA(base, job),
    });
  };

  const handleAutoTailor = (nextStyle?: ResumeTailorStyle) => {
    const activeStyle = nextStyle ?? resumeStyle;
    const base = baseResumes[workspace.selectedTrack];
    const tailored = tailorResumeForJob(base, job, activeStyle);
    setAiResumeError('');
    patchWorkspace({
      tailoredResume: tailored,
      isTailored: true,
      resumeTailorStyle: activeStyle,
    });
    triggerResumeReveal();
  };

  const handleAiRefineResume = async () => {
    setAiResumeLoading(true);
    setAiResumeError('');
    try {
      const tailoredResume = await aiTailorResume({
        baseResume: workspace.tailoredResume,
        job,
        style: resumeStyle,
        instruction: aiResumePrompt.trim() || undefined,
      });
      patchWorkspace({
        tailoredResume,
        isTailored: true,
        resumeTailorStyle: resumeStyle,
      });
      triggerResumeReveal();
    } catch (err) {
      setAiResumeError(err instanceof Error ? err.message : 'AI refinement failed.');
    } finally {
      setAiResumeLoading(false);
    }
  };

  const handleAiRefineLetter = async () => {
    setAiLetterLoading(true);
    setAiLetterError('');
    try {
      const base = baseResumes[workspace.selectedTrack];
      const coverLetter = await aiRefineCoverLetter({
        baseResume: base,
        job,
        currentLetter: workspace.coverLetter,
        tone: workspace.coverLetterTone,
        hiringManager: workspace.hiringManager,
        instruction: aiLetterPrompt.trim() || undefined,
      });
      patchWorkspace({ coverLetter });
      triggerLetterReveal();
    } catch (err) {
      setAiLetterError(err instanceof Error ? err.message : 'AI refinement failed.');
    } finally {
      setAiLetterLoading(false);
    }
  };

  const handleResetToBase = () => {
    const base = baseResumes[workspace.selectedTrack];
    setAiResumeError('');
    patchWorkspace({
      tailoredResume: cloneResume(base),
      isTailored: false,
    });
  };

  const handleRegenerateLetter = (tone: CoverLetterTone, hiringManager?: string) => {
    const base = baseResumes[workspace.selectedTrack];
    const nextManager = hiringManager !== undefined ? hiringManager : workspace.hiringManager;
    const letter = generateCoverLetter(base, job, coverLetterTemplate, {
      tone,
      hiringManager: nextManager,
    });
    patchWorkspace({
      coverLetterTone: tone,
      hiringManager: nextManager,
      coverLetter: letter,
    });
  };

  const handleToggleContacted = (personId: string) => {
    const exists = workspace.contactedIds.includes(personId);
    patchWorkspace({
      contactedIds: exists
        ? workspace.contactedIds.filter((id) => id !== personId)
        : [...workspace.contactedIds, personId],
    });
  };

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim() || !newPersonRole.trim()) return;
    const url = newPersonUrl.trim()
      ? newPersonUrl.trim().startsWith('http')
        ? newPersonUrl.trim()
        : `https://${newPersonUrl.trim()}`
      : `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
          `${newPersonName.trim()} ${job.company}`
        )}`;

    const added: LinkedInContact = {
      id: `custom-c-${Date.now()}`,
      name: newPersonName.trim(),
      role: newPersonRole.trim(),
      note: newPersonNote.trim() || 'Added manually',
      linkedinUrl: url,
    };
    patchWorkspace({
      customContacts: [...workspace.customContacts, added],
    });
    setNewPersonName('');
    setNewPersonRole('');
    setNewPersonUrl('');
    setNewPersonNote('');
    setShowAddPerson(false);
  };

  const handleAddQa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQaQ.trim()) return;
    patchWorkspace({
      qa: [
        ...workspace.qa,
        {
          id: `qa-custom-${Date.now()}`,
          question: newQaQ.trim(),
          answer: newQaA.trim(),
          isCustom: true,
        },
      ],
    });
    setNewQaQ('');
    setNewQaA('');
    setShowAddQa(false);
  };

  const resumeLabelForTracker = workspace.isTailored
    ? `${TRACK_LABELS[workspace.selectedTrack]} (tailored)`
    : TRACK_LABELS[workspace.selectedTrack];

  const baseOriginal = baseResumes[workspace.selectedTrack];
  const canMarkApplied = !trackerStatus || trackerStatus === 'Saved';

  const trackOptions = [
    { value: 'hr' as JobTrack, label: t.tracks.hr },
    { value: 'pharmacy' as JobTrack, label: t.tracks.pharmacy },
    { value: 'pm' as JobTrack, label: t.tracks.pm },
    { value: 'eng' as JobTrack, label: t.tracks.eng },
    { value: 'design' as JobTrack, label: t.tracks.design },
  ];

  return (
    <section aria-label={`${job.title} at ${job.company} workspace`}>
      {/* Top action bar */}
      <div className="mb-5 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {storyBackLabel ?? t.detail.backToJobs}
          </button>
          <h1 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {job.title}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{job.company}</span>
            <span aria-hidden="true">·</span>
            <IconTooltip label={t.detail.openInGoogleMaps}>
              <a
                href={buildGoogleMapsUrl(job.company, job.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground/85 underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
              >
                <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                {job.neighborhood}
              </a>
            </IconTooltip>
            <span aria-hidden="true">·</span>
            <span>{job.workMode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{job.salaryRange}</span>
            <span aria-hidden="true">·</span>
            <span>{job.source}</span>
            {trackerStatus && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-primary">
                  {t.detail.tracked}: {t.statuses[trackerStatus]}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!storyMode && (
            <Button variant="outline" size="sm" onClick={() => onToggleHide(job.id)} className="text-xs">
              {isHidden ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.detail.restoreListing}
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.detail.hideListing}
                </>
              )}
            </Button>
          )}

          {canMarkApplied && (
            <Button
              variant="outline"
              size="sm"
              data-testid={storyMode ? 'story-mark-applied-btn' : undefined}
              onClick={() => onMarkApplied(job, resumeLabelForTracker)}
              className="text-xs"
            >
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {storyCompleteLabel ?? t.detail.markAppliedHide}
            </Button>
          )}

          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setShowAppliedPrompt(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 whitespace-nowrap transition-colors"
          >
            {t.detail.applyOn} {job.source}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Inline "Did you apply?" prompt */}
      {showAppliedPrompt && canMarkApplied && (
        <div
          role="region"
          aria-label="Confirm application status"
          className="mb-5 flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/[0.04] px-4 py-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-primary/25 dark:bg-primary/[0.06]"
        >
          <p className="text-sm text-foreground">
            <strong className="font-semibold">{t.detail.appliedPromptTitle}</strong>{' '}
            {t.detail.appliedPromptBody}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => {
                setShowAppliedPrompt(false);
                onMarkApplied(job, resumeLabelForTracker);
              }}
              className="text-xs"
            >
              {t.detail.yesApplied}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAppliedPrompt(false)}
              className="text-xs"
            >
              {t.detail.notYet}
            </Button>
          </div>
        </div>
      )}

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {/* Left column: Role overview + LinkedIn contacts */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-foreground">
                {t.detail.roleOverview}
              </h2>
              {lang === 'uk' && (
                <div className="flex items-center gap-1.5">
                  {translatingJob ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-primary">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      {t.detail.translatingJob}
                    </span>
                  ) : translatedJob ? (
                    <button
                      type="button"
                      data-testid="toggle-job-translation-btn"
                      onClick={() => setShowOriginalEn((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background/60 px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      <Languages className="h-3 w-3 text-primary" aria-hidden="true" />
                      {showOriginalEn ? t.detail.showUkrainian : t.detail.showOriginalEn}
                    </button>
                  ) : null}
                </div>
              )}
            </div>
            {showingUkrainian && translatedJob?.title && translatedJob.title !== job.title && (
              <p className="mt-1 text-xs font-medium text-muted-foreground" data-testid="translated-job-title">
                {translatedJob.title}
              </p>
            )}
            <div className="mt-1.5">
              <IconTooltip label={t.detail.openInGoogleMaps}>
                <a
                  href={buildGoogleMapsUrl(job.company, job.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="job-location-map-link"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline decoration-primary/60 underline-offset-4 transition-opacity hover:opacity-80"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{job.address}</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                </a>
              </IconTooltip>
            </div>
            {translateError && lang === 'uk' && (
              <p className="mt-2 text-xs text-muted-foreground">{translateError}</p>
            )}
            {activeDescription.length === 0 && activeRequirements.length === 0 ? (
              <EmptyState
                compact
                dashed
                testId="job-description-empty"
                className="mt-4"
                icon={<FileText className="h-4 w-4" />}
                title={t.detail.noDescriptionTitle}
                description={t.detail.noDescriptionDesc}
                actions={
                  job.applyUrl ? (
                    <a
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      {t.detail.viewOriginalPosting}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div
                  data-testid="job-description-body"
                  className={`mt-3 space-y-2.5 text-sm leading-relaxed text-foreground/85 transition-opacity ${
                    translatingJob ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  {activeDescription.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
                {activeRequirements.length > 0 && (
                  <div className="mt-4 border-t border-border/70 pt-4">
                    <h3 className="text-xs font-semibold text-foreground">{t.detail.requirements}</h3>
                    <ul
                      data-testid="job-requirements-list"
                      className={`mt-2 list-disc space-y-1.5 pl-4 text-sm text-foreground/85 transition-opacity ${
                        translatingJob ? 'opacity-60' : 'opacity-100'
                      }`}
                    >
                      {activeRequirements.map((req, i) => (
                        <li key={i}>{req}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>

          {/* LinkedIn manual outreach list */}
          <div ref={contactsRef} className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-foreground">
                  {job.company} · {t.detail.linkedinHeading}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.detail.linkedinSubtitle}
                </p>
                <a
                  href={companyPeopleLinkedInUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-[13.5px] font-semibold leading-snug text-primary underline decoration-primary/70 decoration-[1.5px] underline-offset-4 transition-opacity hover:opacity-85"
                >
                  {t.detail.browseCompanyLinkedIn} ({job.company}
                  <span className="whitespace-nowrap">
                    )
                    <ExternalLink
                      className="ml-1.5 inline h-3.5 w-3.5 align-[-0.15em]"
                      aria-hidden="true"
                    />
                  </span>
                </a>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setShowAddPerson((v) => !v)}
                className="shrink-0 text-primary hover:bg-accent hover:text-accent-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.detail.addPerson}
              </Button>
            </div>

            {/* Ready-to-copy sample LinkedIn outreach message */}
            <div className="mt-3.5 rounded-md border border-border/80 bg-muted/40 p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-foreground">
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
                    data-testid="copy-sample-outreach"
                    onClick={() => copyText('sample-outreach', sampleOutreach)}
                    className="h-6 text-[11px]"
                  >
                    {copiedKey === 'sample-outreach' ? (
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
                data-testid="sample-outreach-textarea"
                value={sampleOutreach}
                onChange={(e) => setSampleOutreach(e.target.value)}
                className="min-h-0 resize-none bg-card text-xs leading-relaxed text-foreground/90"
              />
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
                    className="h-7 bg-card text-xs"
                  />
                  <Input
                    type="text"
                    required
                    aria-label="Contact role"
                    placeholder="Role / title *"
                    value={newPersonRole}
                    onChange={(e) => setNewPersonRole(e.target.value)}
                    className="h-7 bg-card text-xs"
                  />
                  <Input
                    type="url"
                    aria-label="LinkedIn profile URL"
                    placeholder="LinkedIn URL (optional)"
                    value={newPersonUrl}
                    onChange={(e) => setNewPersonUrl(e.target.value)}
                    className="h-7 bg-card text-xs"
                  />
                  <Input
                    type="text"
                    aria-label="Outreach note"
                    placeholder="Context (e.g. hiring manager)"
                    value={newPersonNote}
                    onChange={(e) => setNewPersonNote(e.target.value)}
                    className="h-7 bg-card text-xs"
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

            {sortedContacts.length === 0 ? (
              <EmptyState
                compact
                dashed
                testId="detail-contacts-empty"
                className="mt-4"
                icon={<Users className="h-4 w-4" />}
                title={t.detail.noContactsTitle}
                description={t.detail.noContacts}
                actions={
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setShowAddPerson(true)}
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.detail.addPerson}
                  </Button>
                }
              />
            ) : (
              <ul data-testid="linkedin-contacts-list" className="mt-3 divide-y divide-border/60">
                {sortedContacts.map((person) => {
                  const isContacted = workspace.contactedIds.includes(person.id);
                  const isFocused = focusContactId === person.id;
                  const noteText = generateOutreachNote(
                    person,
                    job,
                    workspace.tailoredResume.fullName
                  );
                  const linkedInHref = resolveLinkedInContactUrl(person, job.company);
                  return (
                    <li
                      key={person.id}
                      data-contact-row={person.id}
                      data-messaged={isContacted ? 'true' : 'false'}
                      className={`py-3 transition-opacity first:pt-1 last:pb-0 ${
                        isFocused ? '-mx-2 rounded-md bg-accent/60 px-2' : ''
                      } ${isContacted ? 'opacity-65' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-[11px] font-semibold ${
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

                      <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => copyText(`note-${person.id}`, noteText)}
                          className="text-[11.5px]"
                        >
                          {copiedKey === `note-${person.id}` ? (
                            <>
                              <Check className="h-3 w-3 text-primary" />
                              {t.detail.copiedNote}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              {t.detail.copyIntroNote}
                            </>
                          )}
                        </Button>
                        <a
                          href={linkedInHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-primary hover:bg-accent"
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
          </div>
        </div>

        {/* Right column: Tailored application kit */}
        <div className="rounded-lg border border-border bg-card">
          <div
            className="chips-scroll flex items-center gap-4 overflow-x-auto border-b border-border px-3 sm:gap-6 sm:px-5"
            role="tablist"
            aria-label="Application kit sections"
          >
            {(
              [
                { id: 'resume', label: t.detail.tabResume },
                { id: 'cover-letter', label: t.detail.tabCoverLetter },
                { id: 'form-fill', label: t.detail.tabFormFill },
                { id: 'qa', label: `${t.detail.tabQa} (${workspace.qa.length})` },
              ] as Array<{ id: KitTab; label: string }>
            ).map((tabItem) => {
              const active = kitTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setKitTab(tabItem.id)}
                  className={`border-b-2 py-3 text-[13px] font-medium whitespace-nowrap shrink-0 sm:py-3.5 sm:text-sm ${
                    active
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tabItem.label}
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {kitTab === 'resume' && (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {t.detail.baseResume}
                    </span>
                    <AppSelect<JobTrack>
                      id="detail-base-track"
                      value={workspace.selectedTrack}
                      onValueChange={handleSelectBaseTrack}
                      ariaLabel="Select base resume track"
                      size="sm"
                      triggerClassName="h-7 bg-background px-2 font-medium dark:bg-background"
                      options={trackOptions}
                    />

                    <IconTooltip label="Instant local keyword reorder using your base resume">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAutoTailor()}
                        className="text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        {workspace.isTailored ? t.detail.retailorToJob : t.detail.tailorToJob}
                      </Button>
                    </IconTooltip>

                    <IconTooltip label={t.detail.syncBase}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleResetToBase}
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.detail.syncBase}
                      </Button>
                    </IconTooltip>
                  </div>

                  <div className="inline-flex rounded-md bg-muted p-0.5">
                    <button
                      type="button"
                      onClick={() => setResumeMode('preview')}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium ${
                        resumeMode === 'preview'
                          ? 'bg-card text-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t.detail.preview}
                    </button>
                    <button
                      type="button"
                      onClick={() => setResumeMode('edit')}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium ${
                        resumeMode === 'edit'
                          ? 'bg-card text-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t.detail.edit}
                    </button>
                  </div>
                </div>

                {/* Resume tailor options (style pills mirroring Cover Letter tones) */}
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.detail.tailorFocus}:
                  </span>
                  <div
                    className="inline-flex flex-wrap rounded-md bg-muted p-0.5"
                    role="group"
                    aria-label={t.detail.tailorFocus}
                  >
                    {(['balanced', 'impact', 'keywords', 'concise'] as ResumeTailorStyle[]).map(
                      (style) => (
                        <button
                          key={style}
                          type="button"
                          data-testid={`resume-style-${style}`}
                          aria-pressed={resumeStyle === style}
                          onClick={() => handleAutoTailor(style)}
                          className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                            resumeStyle === style
                              ? 'bg-card text-foreground shadow-2xs'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {t.resumeStyles[style]}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* In-browser AI Refine bar for Resume */}
                <div className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.03] p-2.5 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      type="text"
                      aria-label="AI resume refinement instruction"
                      placeholder={t.detail.aiPromptPlaceholder}
                      value={aiResumePrompt}
                      onChange={(e) => setAiResumePrompt(e.target.value)}
                      className="h-8 flex-1 bg-background/55 text-xs dark:bg-background/35"
                    />
                    <Button
                      size="sm"
                      disabled={aiResumeLoading}
                      onClick={handleAiRefineResume}
                      className="h-8 shrink-0 text-xs"
                    >
                      {aiResumeLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          {t.detail.refiningWithAi}
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.detail.refineWithAi}
                        </>
                      )}
                    </Button>
                  </div>
                  <WorkerProgressBar
                    workerState={aiWorker.workerState}
                    workerProgress={aiWorker.workerProgress}
                    workerStatusText={aiWorker.workerStatusText}
                  />
                </div>

                {aiResumeError && (
                  <p
                    role="alert"
                    className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    {aiResumeError}
                  </p>
                )}

                {/* Download bar */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-y border-border/70 py-2.5 text-xs">
                  <span className="text-muted-foreground">
                    {workspace.isTailored ? t.detail.tailoredNote : t.detail.baseCopyNote}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        copyText('resume-txt', resumeToPlainText(workspace.tailoredResume))
                      }
                      className="text-xs"
                    >
                      {copiedKey === 'resume-txt' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          {t.actions.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {t.detail.copyText}
                        </>
                      )}
                    </Button>
                    <a
                      href={baseOriginal.originalPdfPath}
                      download={baseOriginal.originalPdfName}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.actions.originalPdf}
                    </a>
                    <Button
                      size="sm"
                      onClick={() =>
                        downloadResumePdf(
                          workspace.tailoredResume,
                          buildResumeFilename(workspace.tailoredResume, job.company)
                        )
                      }
                      className="text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.actions.downloadPdf}
                    </Button>
                  </div>
                </div>

                {placeholders.length > 0 && (
                  <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertCircle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-medium">
                        {placeholders.length} placeholder{placeholders.length === 1 ? '' : 's'}:
                      </strong>{' '}
                      {placeholders.slice(0, 5).join(', ')}
                    </p>
                  </div>
                )}

                <div
                  className={`relative overflow-hidden rounded-lg transition-all duration-300 ${
                    aiResumeLoading
                      ? 'ring-2 ring-primary/50'
                      : aiResumeReveal
                        ? 'ring-2 ring-primary/40'
                        : ''
                  }`}
                >
                  {resumeMode === 'preview' ? (
                    <div className="rounded-lg bg-muted/50 p-3 sm:p-4 dark:bg-muted/20">
                      <ResumePreview resume={workspace.tailoredResume} />
                    </div>
                  ) : (
                    <ResumeEditorForm
                      resume={workspace.tailoredResume}
                      onChange={(next) => patchWorkspace({ tailoredResume: next })}
                      compact
                      t={t}
                    />
                  )}

                  {/* AI Gradient Shimmer Transition Overlay while tailoring */}
                  {aiResumeLoading && (
                    <div
                      data-testid="ai-resume-shimmer"
                      aria-live="polite"
                      className="ai-shimmer-overlay pointer-events-none absolute inset-0 z-20 flex items-start justify-center pt-14 backdrop-blur-[1.5px]"
                    >
                      <div className="ai-scan-beam pointer-events-none absolute inset-x-0 top-0 h-32" />
                      <div className="relative inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card/92 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur-md">
                        <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" aria-hidden="true" />
                        <span>{t.detail.refiningWithAi}</span>
                      </div>
                    </div>
                  )}

                  {/* Brief gradient sweep reveal when tailoring completes */}
                  {!aiResumeLoading && aiResumeReveal && (
                    <div
                      data-testid="ai-resume-reveal"
                      aria-hidden="true"
                      className="ai-reveal-flash pointer-events-none absolute inset-0 z-20"
                    />
                  )}
                </div>
              </div>
            )}

            {kitTab === 'cover-letter' && (
              <div>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-muted-foreground">
                        {t.detail.tone}
                      </span>
                      <div className="inline-flex rounded-md bg-muted p-0.5">
                        {(['direct', 'warm', 'executive'] as CoverLetterTone[]).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => handleRegenerateLetter(tone)}
                            className={`rounded-sm px-3 py-1 text-xs font-medium ${
                              workspace.coverLetterTone === tone
                                ? 'bg-card text-foreground shadow-2xs'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {t.tones[tone]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cl-manager"
                        className="mb-1 block text-xs font-medium text-muted-foreground"
                      >
                        {t.detail.hiringManager}
                      </label>
                      <Input
                        id="cl-manager"
                        type="text"
                        placeholder={coverLetterTemplate.greetingDefault || 'Hiring Team'}
                        value={workspace.hiringManager}
                        onChange={(e) => patchWorkspace({ hiringManager: e.target.value })}
                        className="h-7 w-44 text-xs"
                      />
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRegenerateLetter(workspace.coverLetterTone)}
                    className="text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.detail.regenerate}
                  </Button>
                </div>

                {/* In-browser AI Refine bar for Cover Letter */}
                <div className="mb-3 rounded-lg border border-primary/20 bg-primary/[0.03] p-2.5 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      type="text"
                      aria-label="AI cover letter refinement instruction"
                      placeholder={t.detail.aiPromptPlaceholder}
                      value={aiLetterPrompt}
                      onChange={(e) => setAiLetterPrompt(e.target.value)}
                      className="h-8 flex-1 bg-background/55 text-xs dark:bg-background/35"
                    />
                    <Button
                      size="sm"
                      disabled={aiLetterLoading}
                      onClick={handleAiRefineLetter}
                      className="h-8 shrink-0 text-xs"
                    >
                      {aiLetterLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          {t.detail.refiningWithAi}
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.detail.refineWithAi}
                        </>
                      )}
                    </Button>
                  </div>
                  <WorkerProgressBar
                    workerState={aiWorker.workerState}
                    workerProgress={aiWorker.workerProgress}
                    workerStatusText={aiWorker.workerStatusText}
                  />
                </div>

                {aiLetterError && (
                  <p
                    role="alert"
                    className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    {aiLetterError}
                  </p>
                )}

                {wordCount === 0 && !aiLetterLoading && (
                  <div
                    data-testid="cover-letter-empty-hint"
                    className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground"
                  >
                    <span>{t.detail.emptyCoverLetterHint}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleRegenerateLetter(workspace.coverLetterTone)}
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      {t.detail.generateDraft}
                    </Button>
                  </div>
                )}

                <label htmlFor="cl-editor" className="sr-only">
                  Tailored cover letter
                </label>
                <div
                  className={`relative overflow-hidden rounded-lg transition-all duration-300 ${
                    aiLetterLoading ? 'ring-2 ring-primary/50' : aiLetterReveal ? 'ring-2 ring-primary/40' : ''
                  }`}
                >
                  <Textarea
                    id="cl-editor"
                    rows={18}
                    value={workspace.coverLetter}
                    onChange={(e) => patchWorkspace({ coverLetter: e.target.value })}
                    className="p-4 text-sm leading-relaxed"
                  />
                  {aiLetterLoading && (
                    <div
                      data-testid="ai-letter-shimmer"
                      aria-live="polite"
                      className="ai-shimmer-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center backdrop-blur-[1.5px]"
                    >
                      <div className="ai-scan-beam pointer-events-none absolute inset-x-0 top-0 h-28" />
                      <div className="relative inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card/92 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur-md">
                        <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" aria-hidden="true" />
                        <span>{t.detail.refiningWithAi}</span>
                      </div>
                    </div>
                  )}
                  {!aiLetterLoading && aiLetterReveal && (
                    <div
                      data-testid="ai-letter-reveal"
                      aria-hidden="true"
                      className="ai-reveal-flash pointer-events-none absolute inset-0 z-20"
                    />
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {wordCount} {t.detail.wordsSaved}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyText('cover-letter', workspace.coverLetter)}
                      className="text-xs"
                    >
                      {copiedKey === 'cover-letter' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          {t.actions.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {t.detail.copyLetter}
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadTextFile(
                          workspace.coverLetter,
                          buildCoverLetterFilename(workspace.tailoredResume, job.company, 'txt')
                        )
                      }
                      className="text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.detail.downloadTxt}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        downloadCoverLetterPdf(
                          workspace.coverLetter,
                          workspace.tailoredResume,
                          job
                        )
                      }
                      className="text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.actions.downloadPdf}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {kitTab === 'form-fill' && (
              <FormFillPanel
                baseFields={baseFormFillFields}
                job={job}
                jobOverrides={workspace.formFillOverrides ?? {}}
                t={t}
                onUpdateBaseFields={onUpdateBaseFormFillFields}
                onUpdateJobOverrides={(nextOverrides) =>
                  patchWorkspace({ formFillOverrides: nextOverrides })
                }
              />
            )}

            {kitTab === 'qa' && (
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{t.detail.qaHint}</p>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setShowAddQa((v) => !v)}
                    className="text-primary hover:bg-accent hover:text-accent-foreground"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.detail.addQuestion}
                  </Button>
                </div>

                {showAddQa && (
                  <form
                    onSubmit={handleAddQa}
                    className="mb-4 space-y-2 rounded-md border border-border bg-muted/40 p-3"
                  >
                    <Input
                      type="text"
                      required
                      aria-label="New portal question"
                      placeholder="Question from application form *"
                      value={newQaQ}
                      onChange={(e) => setNewQaQ(e.target.value)}
                      className="h-8 bg-card text-xs"
                    />
                    <Textarea
                      rows={2}
                      aria-label="Answer draft"
                      placeholder="Draft your answer..."
                      value={newQaA}
                      onChange={(e) => setNewQaA(e.target.value)}
                      className="bg-card text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setShowAddQa(false)}
                      >
                        {t.actions.cancel}
                      </Button>
                      <Button type="submit" size="xs">
                        {t.detail.add}
                      </Button>
                    </div>
                  </form>
                )}

                {workspace.qa.length === 0 ? (
                  <EmptyState
                    compact
                    dashed
                    testId="detail-qa-empty"
                    icon={<MessageSquarePlus className="h-4 w-4" />}
                    title={t.detail.emptyQaTitle}
                    description={t.detail.emptyQaDesc}
                    actions={
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            patchWorkspace({
                              qa: generateCommonQA(baseResumes[workspace.selectedTrack], job),
                            })
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.detail.restoreDefaultQa}
                        </Button>
                        <Button type="button" size="sm" onClick={() => setShowAddQa(true)}>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.detail.addQuestion}
                        </Button>
                      </>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {workspace.qa.map((item) => (
                      <div
                        key={item.id}
                        className="border-b border-border/60 pb-4 last:border-b-0 last:pb-0"
                      >
                        <div className="mb-1.5 flex items-start justify-between gap-2">
                          <label
                            htmlFor={`qa-${item.id}`}
                            className="text-[13px] font-medium text-foreground"
                          >
                            {item.question}
                          </label>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => copyText(`qa-${item.id}`, item.answer)}
                              className="text-[11px]"
                            >
                              {copiedKey === `qa-${item.id}` ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                  {t.actions.copied}
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  {t.actions.copy}
                                </>
                              )}
                            </Button>
                            {item.isCustom && (
                              <button
                                type="button"
                                aria-label={`Delete question ${item.question}`}
                                onClick={() =>
                                  patchWorkspace({
                                    qa: workspace.qa.filter((q) => q.id !== item.id),
                                  })
                                }
                                className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <Textarea
                          id={`qa-${item.id}`}
                          rows={3}
                          value={item.answer}
                          onChange={(e) =>
                            patchWorkspace({
                              qa: workspace.qa.map((q) =>
                                q.id === item.id ? { ...q, answer: e.target.value } : q
                              ),
                            })
                          }
                          className="bg-muted/30 text-[13px] leading-relaxed focus-visible:bg-card"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
