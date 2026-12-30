import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Briefcase, FileText, Languages, Moon, Plus, Sun, Table2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import type {
  AppTab,
  ApplicationRow,
  CoverLetterTemplate,
  FormFillField,
  JobListing,
  JobTrack,
  JobWorkspaceState,
  ResumeData,
  UserPreferences,
} from './types';
import { TRACK_LABELS } from './types';
import { DEFAULT_COVER_LETTER_TEMPLATE, DEFAULT_RESUMES } from './data/defaultResumes';
import { INITIAL_APPLICATIONS, INITIAL_JOBS } from './data/initialJobs';
import { loadFromStorage, saveToStorage } from './utils/storage';
import { cloneResume, generateCommonQA, generateCoverLetter } from './utils/tailor';
import { getTodayIso } from './utils/filters';
import {
  type AppLanguage,
  type ThemeMode,
  resolveInitialLanguage,
  resolveInitialTheme,
  TRANSLATIONS,
} from './utils/i18n';
import { DEFAULT_FORM_FILL_FIELDS, mergeFormFillDefaults } from './utils/formFill';
import { type AccentColor, getAccentThemeColor, resolveInitialAccent } from './utils/accent';
import { fetchLiveManhattanJobs } from './utils/liveJobsClient';
import {
  countAppliedToday,
  DAILY_GRIND_STORAGE_KEY,
  normalizeDailyGrindRecord,
  type DailyGrindRecord,
} from './utils/dailyGrind';
import { AccentColorPicker } from './components/AccentColorPicker';
import { AppSelect } from './components/AppSelect';
import { DailyGrindMode } from './components/DailyGrindMode';
import { IconTooltip } from './components/IconTooltip';
import { JobsTab } from './components/JobsTab';
import { JobDetailView } from './components/JobDetailView';
import { ResumesTab } from './components/ResumesTab';
import { TrackerTab } from './components/TrackerTab';
import { AddJobModal } from './components/AddJobModal';
import { OnboardingPage } from './components/OnboardingPage';
import { TutorialModal } from './components/TutorialModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const STORAGE_KEYS = {
  theme: 'mdesk_theme_v1',
  accent: 'mdesk_accent_v1',
  lang: 'mdesk_lang_v1',
  userPrefs: 'mdesk_user_prefs_v1',
  resumes: 'mdesk_base_resumes_v2',
  coverTemplate: 'mdesk_cover_template_v1',
  formFill: 'mdesk_form_fill_v1',
  customJobs: 'mdesk_custom_jobs_v1',
  liveJobs: 'mdesk_live_jobs_v2',
  hiddenIds: 'mdesk_hidden_jobs_v1',
  workspaces: 'mdesk_job_workspaces_v2',
  applications: 'mdesk_applications_v5',
};

const DEFAULT_USER_PREFERENCES: UserPreferences = {
  completedOnboarding: false,
  fullName: 'John Doe',
  email: 'john.doe@example.com',
  phone: '212-555-0142',
  location: 'New York, NY',
  linkedinUrl: '',
  selectedTracks: [],
  targetRoles: [],
};

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function sanitizeOriginalPdfPath(resume: ResumeData): ResumeData {
  if (resume.originalPdfPath && resume.originalPdfPath.includes('/assets/aistudio/')) {
    return { ...resume, originalPdfPath: '' };
  }
  return resume;
}

function mergeDefaultResumes(
  saved: Partial<Record<JobTrack, ResumeData>>
): Record<JobTrack, ResumeData> {
  return {
    hr: saved.hr
      ? sanitizeOriginalPdfPath({ ...DEFAULT_RESUMES.hr, ...saved.hr })
      : cloneResume(DEFAULT_RESUMES.hr),
    pharmacy: saved.pharmacy
      ? sanitizeOriginalPdfPath({ ...DEFAULT_RESUMES.pharmacy, ...saved.pharmacy })
      : cloneResume(DEFAULT_RESUMES.pharmacy),
    pm: saved.pm
      ? sanitizeOriginalPdfPath({ ...DEFAULT_RESUMES.pm, ...saved.pm })
      : cloneResume(DEFAULT_RESUMES.pm),
    eng: saved.eng
      ? sanitizeOriginalPdfPath({ ...DEFAULT_RESUMES.eng, ...saved.eng })
      : cloneResume(DEFAULT_RESUMES.eng),
    design: saved.design
      ? sanitizeOriginalPdfPath({ ...DEFAULT_RESUMES.design, ...saved.design })
      : cloneResume(DEFAULT_RESUMES.design),
  };
}

function readStoredThemeOverride(): ThemeMode | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.theme);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

function readSystemDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function readInitialLanguage(): AppLanguage {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEYS.lang);
  } catch {
    stored = null;
  }
  const sysLangs =
    typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : [];
  return resolveInitialLanguage(stored, sysLangs);
}

function readInitialAccent(): AccentColor {
  try {
    return resolveInitialAccent(window.localStorage.getItem(STORAGE_KEYS.accent));
  } catch {
    return 'purple';
  }
}

const ManhattanBrandIcon: React.FC = () => (
  <span
    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs sm:h-8 sm:w-8"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4 sm:h-4.5 sm:w-4.5"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Stylized Manhattan skyline / spire mark */}
      <path d="M12 2.5V6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M9.5 20V8.5L12 6L14.5 8.5V20"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 20V12.5H9.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 11H19.5V20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 20H21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  </span>
);

export function App() {
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(readStoredThemeOverride);
  const [systemDark, setSystemDark] = useState<boolean>(readSystemDark);
  const [accent, setAccent] = useState<AccentColor>(readInitialAccent);
  const [lang, setLang] = useState<AppLanguage>(readInitialLanguage);
  const [activeTab, setActiveTab] = useState<AppTab>('jobs');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [storyModeOpen, setStoryModeOpen] = useState(false);
  const [focusContactId, setFocusContactId] = useState<string | undefined>(undefined);
  const [showAddJobModal, setShowAddJobModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [showAddAppModal, setShowAddAppModal] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [undoBanner, setUndoBanner] = useState<{ message: string; onUndo: () => void } | null>(
    null
  );
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() => ({
    ...DEFAULT_USER_PREFERENCES,
    ...loadFromStorage<Partial<UserPreferences>>(STORAGE_KEYS.userPrefs, {}),
  }));
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !loadFromStorage<Partial<UserPreferences>>(STORAGE_KEYS.userPrefs, {}).completedOnboarding
  );
  const [dailyGrind, setDailyGrind] = useState<DailyGrindRecord>(() =>
    normalizeDailyGrindRecord(loadFromStorage<Partial<DailyGrindRecord> | null>(DAILY_GRIND_STORAGE_KEY, null))
  );

  const [resumes, setResumes] = useState<Record<JobTrack, ResumeData>>(() =>
    mergeDefaultResumes(loadFromStorage(STORAGE_KEYS.resumes, {}))
  );

  const [coverLetterTemplate, setCoverLetterTemplate] = useState<CoverLetterTemplate>(() =>
    loadFromStorage(STORAGE_KEYS.coverTemplate, DEFAULT_COVER_LETTER_TEMPLATE)
  );

  const [formFillFields, setFormFillFields] = useState<FormFillField[]>(() =>
    mergeFormFillDefaults(loadFromStorage(STORAGE_KEYS.formFill, DEFAULT_FORM_FILL_FIELDS))
  );

  const [customJobs, setCustomJobs] = useState<JobListing[]>(() =>
    loadFromStorage(STORAGE_KEYS.customJobs, [])
  );

  const [liveJobs, setLiveJobs] = useState<JobListing[]>(() =>
    loadFromStorage(STORAGE_KEYS.liveJobs, [])
  );
  const [syncingLiveJobs, setSyncingLiveJobs] = useState(false);

  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    loadFromStorage(STORAGE_KEYS.hiddenIds, [])
  );

  const [workspaces, setWorkspaces] = useState<Record<string, JobWorkspaceState>>(() =>
    loadFromStorage(STORAGE_KEYS.workspaces, {})
  );

  const [applications, setApplications] = useState<ApplicationRow[]>(() =>
    loadFromStorage(STORAGE_KEYS.applications, INITIAL_APPLICATIONS)
  );

  const theme: ThemeMode = resolveInitialTheme(themeOverride, systemDark);
  const t = TRANSLATIONS[lang];
  const allJobs = useMemo(() => {
    const seen = new Set<string>();
    const merged: JobListing[] = [];
    for (const j of [...customJobs, ...liveJobs, ...INITIAL_JOBS]) {
      const key = `${j.company.toLowerCase()}::${j.title.toLowerCase()}`;
      if (seen.has(j.id) || seen.has(key)) continue;
      seen.add(j.id);
      seen.add(key);
      merged.push(j);
    }
    return merged;
  }, [customJobs, liveJobs]);

  // Listen to OS color scheme changes so default system theme stays reactive until overridden
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (accent === 'purple') {
      document.documentElement.removeAttribute('data-accent');
    } else {
      document.documentElement.setAttribute('data-accent', accent);
    }
    const themeColorHex = getAccentThemeColor(accent, theme);
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = themeColorHex;
  }, [accent, theme]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.userPrefs, userPrefs);
  }, [userPrefs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.resumes, resumes);
  }, [resumes]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.coverTemplate, coverLetterTemplate);
  }, [coverLetterTemplate]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.formFill, formFillFields);
  }, [formFillFields]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.customJobs, customJobs);
  }, [customJobs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.liveJobs, liveJobs);
  }, [liveJobs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.hiddenIds, hiddenIds);
  }, [hiddenIds]);

  const handleSyncLiveJobs = useCallback(async (forceRefresh = false) => {
    setSyncingLiveJobs(true);
    try {
      const existingCached = loadFromStorage<JobListing[]>(STORAGE_KEYS.liveJobs, []).length;
      const fetched = await fetchLiveManhattanJobs(forceRefresh, existingCached);
      if (!fetched || fetched.length === 0) return;

      setLiveJobs(fetched);
      setApplications((prev) => {
        const existingJobIds = new Set(prev.map((a) => a.jobId).filter(Boolean));
        const existingKeys = new Set(
          prev.map((a) => `${a.company.toLowerCase()}::${a.role.toLowerCase()}`)
        );
        const today = getTodayIso();
        const additions: ApplicationRow[] = [];
        for (const job of fetched) {
          const key = `${job.company.toLowerCase()}::${job.title.toLowerCase()}`;
          if (existingJobIds.has(job.id) || existingKeys.has(key)) continue;
          existingJobIds.add(job.id);
          existingKeys.add(key);
          additions.push({
            id: `app-${job.id}`,
            jobId: job.id,
            company: job.company,
            role: job.title,
            track: job.track,
            status: 'Saved',
            dateApplied: today,
            resumeUsed: TRACK_LABELS[job.track],
            source: job.source,
            salary: job.salaryRange,
            neighborhood: job.neighborhood,
            url: job.applyUrl,
            contact: '',
            notes: '',
          });
        }
        return additions.length > 0 ? [...additions, ...prev] : prev;
      });
    } catch {
      // Silently keep curated + cached jobs if offline
    } finally {
      setSyncingLiveJobs(false);
    }
  }, []);

  // Automatically fetch live Manhattan openings in the background on mount
  useEffect(() => {
    void handleSyncLiveJobs(false);
  }, [handleSyncLiveJobs]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.workspaces, workspaces);
  }, [workspaces]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.applications, applications);
  }, [applications]);

  useEffect(() => {
    saveToStorage(DAILY_GRIND_STORAGE_KEY, dailyGrind);
  }, [dailyGrind]);

  const completedToday = useMemo(
    () => countAppliedToday(dailyGrind, applications),
    [dailyGrind, applications]
  );

  const handleUpdateDailyGoal = (nextGoal: number) => {
    setDailyGrind((prev) => ({
      ...normalizeDailyGrindRecord(prev),
      goal: Math.max(1, Math.min(50, Math.round(nextGoal))),
    }));
  };

  const handleCompleteStoryApplication = (job: JobListing, resumeUsed: string) => {
    setDailyGrind((prev) => {
      const normalized = normalizeDailyGrindRecord(prev);
      const nextIds = normalized.completedJobIds.includes(job.id)
        ? normalized.completedJobIds
        : [...normalized.completedJobIds, job.id];
      return { ...normalized, completedJobIds: nextIds };
    });
    handleMarkApplied(job, resumeUsed);
  };

  const showToastWithUndo = useCallback((message: string, onUndo: () => void) => {
    setUndoBanner({ message, onUndo });
  }, []);

  useEffect(() => {
    if (!undoBanner) return;
    const timer = window.setTimeout(() => setUndoBanner(null), 6500);
    return () => window.clearTimeout(timer);
  }, [undoBanner]);

  const ensureWorkspace = useCallback(
    (job: JobListing): JobWorkspaceState => {
      const existing = workspaces[job.id];
      if (existing) return existing;
      const base = resumes[job.track];
      return {
        selectedTrack: job.track,
        tailoredResume: cloneResume(base),
        isTailored: false,
        coverLetter: generateCoverLetter(base, job, coverLetterTemplate, { tone: 'direct' }),
        coverLetterTone: 'direct',
        hiringManager: '',
        qa: generateCommonQA(base, job),
        contactedIds: [],
        customContacts: [],
        updatedAt: new Date().toISOString(),
      };
    },
    [workspaces, resumes, coverLetterTemplate]
  );

  const handleOpenJob = (jobId: string, contactId?: string) => {
    const job = allJobs.find((j) => j.id === jobId);
    if (!job) return;
    if (!workspaces[jobId]) {
      const created = ensureWorkspace(job);
      setWorkspaces((prev) => ({ ...prev, [jobId]: created }));
    }
    setFocusContactId(contactId);
    setSelectedJobId(jobId);
    setActiveTab('jobs');
  };

  const handleUpdateWorkspace = (jobId: string, next: JobWorkspaceState) => {
    setWorkspaces((prev) => ({ ...prev, [jobId]: next }));
  };

  const handleToggleHide = (jobId: string) => {
    const job = allJobs.find((j) => j.id === jobId);
    const wasHidden = hiddenIds.includes(jobId);
    setHiddenIds((prev) =>
      wasHidden ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
    if (!wasHidden && job) {
      showToastWithUndo(t.toasts.hidden(job.company), () => {
        setHiddenIds((prev) => prev.filter((id) => id !== jobId));
        setUndoBanner(null);
      });
    }
  };

  const handleMarkApplied = (job: JobListing, resumeUsed: string) => {
    const existingRow = applications.find((r) => r.jobId === job.id);
    const today = getTodayIso();

    if (existingRow) {
      const snapshot = { ...existingRow };
      setApplications((prev) =>
        prev.map((r) =>
          r.id === existingRow.id
            ? { ...r, status: 'Applied', dateApplied: today, resumeUsed }
            : r
        )
      );
      setHiddenIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
      setSelectedJobId(null);

      showToastWithUndo(t.toasts.markedApplied(job.company), () => {
        setApplications((prev) => prev.map((r) => (r.id === snapshot.id ? snapshot : r)));
        setHiddenIds((prev) => prev.filter((id) => id !== job.id));
        setUndoBanner(null);
      });
      return;
    }

    const newRow: ApplicationRow = {
      id: `app-${Date.now()}`,
      jobId: job.id,
      company: job.company,
      role: job.title,
      track: job.track,
      status: 'Applied',
      dateApplied: today,
      resumeUsed,
      source: job.source,
      salary: job.salaryRange,
      neighborhood: job.neighborhood,
      url: job.applyUrl,
      contact: '',
      notes: '',
    };

    setApplications((prev) => [newRow, ...prev]);
    setHiddenIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
    setSelectedJobId(null);

    showToastWithUndo(t.toasts.loggedApplied(job.company), () => {
      setApplications((prev) => prev.filter((r) => r.id !== newRow.id));
      setHiddenIds((prev) => prev.filter((id) => id !== job.id));
      setUndoBanner(null);
    });
  };

  const handleAddJob = (job: JobListing) => {
    const created = ensureWorkspace(job);
    setCustomJobs((prev) => [job, ...prev]);
    setWorkspaces((prev) => ({ ...prev, [job.id]: created }));
    setApplications((prev) => {
      if (prev.some((r) => r.jobId === job.id)) return prev;
      const savedRow: ApplicationRow = {
        id: `app-${Date.now()}`,
        jobId: job.id,
        company: job.company,
        role: job.title,
        track: job.track,
        status: 'Saved',
        dateApplied: getTodayIso(),
        resumeUsed: resumes[job.track].label,
        source: job.source,
        salary: job.salaryRange,
        neighborhood: job.neighborhood,
        url: job.applyUrl,
        contact: '',
        notes: '',
      };
      return [savedRow, ...prev];
    });
    setShowAddJobModal(false);
    setFocusContactId(undefined);
    setSelectedJobId(job.id);
    setActiveTab('jobs');
  };

  const handleUpdateResume = (track: JobTrack, next: ResumeData) => {
    setResumes((prev) => ({
      ...prev,
      [track]: { ...next, updatedAt: new Date().toISOString() },
    }));
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateCoverTemplate = (next: CoverLetterTemplate) => {
    setCoverLetterTemplate({ ...next, updatedAt: new Date().toISOString() });
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateFormFillFields = (next: FormFillField[]) => {
    setFormFillFields(next);
    setLastSavedTime(formatTimeNow());
  };

  const handleUpdateAppRow = (id: string, patch: Partial<ApplicationRow>) => {
    setApplications((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleAddAppRow = (row: Omit<ApplicationRow, 'id'>) => {
    setApplications((prev) => [{ ...row, id: `app-${Date.now()}` }, ...prev]);
  };

  const handleDeleteAppRow = (id: string) => {
    const removed = applications.find((r) => r.id === id);
    if (!removed) return;
    setApplications((prev) => prev.filter((r) => r.id !== id));
    showToastWithUndo(t.toasts.removedRow(removed.company), () => {
      setApplications((prev) => [removed, ...prev]);
      setUndoBanner(null);
    });
  };

  const selectedJob = selectedJobId
    ? allJobs.find((j) => j.id === selectedJobId) ?? null
    : null;

  const selectedJobTrackerStatus = selectedJob
    ? applications.find((a) => a.jobId === selectedJob.id)?.status
    : undefined;

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'jobs', label: t.nav.jobs, icon: <Briefcase className="h-4 w-4" aria-hidden="true" /> },
    { id: 'resumes', label: t.nav.resumes, icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
    { id: 'tracker', label: t.nav.tracker, icon: <Table2 className="h-4 w-4" aria-hidden="true" /> },
  ];

  const handleHeaderPrimaryAction = () => {
    if (activeTab === 'tracker') {
      setShowAddAppModal(true);
    } else {
      setShowAddJobModal(true);
    }
  };

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    setSelectedJobId(null);
    setStoryModeOpen(false);
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setThemeOverride(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch {
      // ignore storage errors
    }
  };

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch {
      // ignore storage errors
    }
  };

  const handleAccentChange = (nextAccent: AccentColor) => {
    setAccent(nextAccent);
    try {
      window.localStorage.setItem(STORAGE_KEYS.accent, nextAccent);
    } catch {
      // ignore storage errors
    }
  };

  const handleCompleteOnboarding = (
    prefs: UserPreferences,
    uploadedResume?: { data: ResumeData; applyTo: JobTrack | 'all' }
  ) => {
    setUserPrefs(prefs);
    setResumes((prev) => {
      const applyContact = (r: ResumeData): ResumeData => ({
        ...r,
        fullName: prefs.fullName || r.fullName,
        email: prefs.email || r.email,
        phone: prefs.phone || r.phone,
        location: prefs.location || r.location,
        linkedinUrl: prefs.linkedinUrl || r.linkedinUrl,
      });

      if (!uploadedResume) {
        return {
          hr: applyContact(prev.hr),
          pharmacy: applyContact(prev.pharmacy),
          pm: applyContact(prev.pm),
          eng: applyContact(prev.eng),
          design: applyContact(prev.design),
        };
      }

      const mapToTrack = (track: JobTrack, base: ResumeData): ResumeData => ({
        ...uploadedResume.data,
        id: track,
        label: base.label,
        shortLabel: base.shortLabel,
        fullName: prefs.fullName || uploadedResume.data.fullName,
        email: prefs.email || uploadedResume.data.email,
        phone: prefs.phone || uploadedResume.data.phone,
        location: prefs.location || uploadedResume.data.location,
        linkedinUrl: prefs.linkedinUrl || uploadedResume.data.linkedinUrl,
      });

      return {
        hr:
          uploadedResume.applyTo === 'all' || uploadedResume.applyTo === 'hr'
            ? mapToTrack('hr', prev.hr)
            : applyContact(prev.hr),
        pharmacy:
          uploadedResume.applyTo === 'all' || uploadedResume.applyTo === 'pharmacy'
            ? mapToTrack('pharmacy', prev.pharmacy)
            : applyContact(prev.pharmacy),
        pm:
          uploadedResume.applyTo === 'all' || uploadedResume.applyTo === 'pm'
            ? mapToTrack('pm', prev.pm)
            : applyContact(prev.pm),
        eng:
          uploadedResume.applyTo === 'all' || uploadedResume.applyTo === 'eng'
            ? mapToTrack('eng', prev.eng)
            : applyContact(prev.eng),
        design:
          uploadedResume.applyTo === 'all' || uploadedResume.applyTo === 'design'
            ? mapToTrack('design', prev.design)
            : applyContact(prev.design),
      };
    });

    setFormFillFields((prev) =>
      prev.map((field) => {
        if (field.id === 'ff-full-name' && prefs.fullName) return { ...field, value: prefs.fullName };
        if (field.id === 'ff-email' && prefs.email) return { ...field, value: prefs.email };
        if (field.id === 'ff-phone' && prefs.phone) return { ...field, value: prefs.phone };
        if (field.id === 'ff-city-state' && prefs.location) return { ...field, value: prefs.location };
        if (field.id === 'ff-linkedin' && prefs.linkedinUrl) return { ...field, value: prefs.linkedinUrl };
        return field;
      })
    );

    setShowOnboarding(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const lastSavedLabel = lastSavedTime
    ? `${t.resumes.savedLocally} · ${lastSavedTime}`
    : t.resumes.savedLocally;

  if (showOnboarding) {
    return (
      <OnboardingPage
        initialPreferences={userPrefs}
        defaultResumes={resumes}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  return (
    <TooltipProvider delay={180}>
      <div className="min-h-screen bg-background text-foreground transition-colors duration-150">
        {/* Clean top bar: Brand mark + Language + Theme + Primary action */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
            <button
              type="button"
              onClick={() => switchTab('jobs')}
              aria-label={t.brandName}
              className="inline-flex min-w-0 items-center gap-1.5 text-left whitespace-nowrap sm:shrink-0 sm:gap-2.5"
            >
              <ManhattanBrandIcon />
              <span className="truncate font-display text-[15px] font-bold tracking-tight text-foreground sm:text-[17px]">
                <span className="hidden min-[380px]:inline sm:hidden">Manhattan</span>
                <span className="hidden sm:inline">{t.brandName}</span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <AppSelect<AppLanguage>
                value={lang}
                onValueChange={handleLanguageChange}
                ariaLabel={t.actions.switchLanguage}
                size="default"
                align="end"
                leadingIcon={<Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
                triggerLabel={
                  <>
                    <span className="sm:hidden">{lang === 'uk' ? 'UA' : 'EN'}</span>
                    <span className="hidden sm:inline">
                      {lang === 'uk' ? 'UA · Українська' : 'EN · English'}
                    </span>
                  </>
                }
                triggerClassName="h-8 gap-1 rounded-lg border-border bg-background px-1.5 text-xs font-medium sm:gap-1.5 sm:px-2.5 dark:bg-card"
                contentClassName="min-w-[140px]"
                options={[
                  { value: 'en', label: 'EN · English' },
                  { value: 'uk', label: 'UA · Українська' },
                ]}
              />

              <IconTooltip label="Edit your name, target roles & resume setup" side="bottom">
                <Button
                  variant="outline"
                  size="default"
                  onClick={() => setShowOnboarding(true)}
                  className="h-8 gap-1.5 rounded-lg px-2.5 text-xs"
                >
                  <User className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span className="hidden md:inline max-w-[120px] truncate">
                    {userPrefs.fullName || 'Setup'}
                  </span>
                </Button>
              </IconTooltip>

              <PWAInstallButton t={t} />

              <AccentColorPicker
                value={accent}
                theme={theme}
                lang={lang}
                label={t.actions.accentColor}
                onChange={handleAccentChange}
              />

              <IconTooltip
                label={theme === 'dark' ? t.actions.switchToLight : t.actions.switchToDark}
                side="bottom"
              >
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleTheme}
                  aria-label={theme === 'dark' ? t.actions.switchToLight : t.actions.switchToDark}
                  className="h-8 w-8 shrink-0"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-white" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
                  )}
                </Button>
              </IconTooltip>

              <IconTooltip
                label={activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing}
                side="bottom"
              >
                <Button
                  size="default"
                  onClick={handleHeaderPrimaryAction}
                  aria-label={
                    activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing
                  }
                  className="h-8 w-8 px-0 text-xs whitespace-nowrap shrink-0 sm:w-auto sm:px-3"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {activeTab === 'tracker' ? t.actions.addApplication : t.actions.addListing}
                  </span>
                </Button>
              </IconTooltip>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1280px] px-4 pt-6 pb-24 sm:px-6 sm:pt-8 sm:pb-28">
          {activeTab === 'jobs' && storyModeOpen ? (
            <DailyGrindMode
              jobs={allJobs}
              hiddenIds={hiddenIds}
              applications={applications}
              userPrefs={userPrefs}
              baseResumes={resumes}
              coverLetterTemplate={coverLetterTemplate}
              baseFormFillFields={formFillFields}
              completedToday={completedToday}
              dailyGoal={dailyGrind.goal}
              syncingLiveJobs={syncingLiveJobs}
              lang={lang}
              t={t}
              getWorkspaceForJob={(job) => workspaces[job.id] ?? ensureWorkspace(job)}
              onUpdateWorkspace={handleUpdateWorkspace}
              onUpdateBaseFormFillFields={handleUpdateFormFillFields}
              onCompleteApplication={handleCompleteStoryApplication}
              onUpdateDailyGoal={handleUpdateDailyGoal}
              onOpenAddJob={() => setShowAddJobModal(true)}
              onSyncLiveJobs={() => void handleSyncLiveJobs(true)}
              onExit={() => setStoryModeOpen(false)}
              onOpenTracker={() => {
                setStoryModeOpen(false);
                setSelectedJobId(null);
                setActiveTab('tracker');
              }}
            />
          ) : activeTab === 'jobs' && selectedJob ? (
            <JobDetailView
              job={selectedJob}
              baseResumes={resumes}
              coverLetterTemplate={coverLetterTemplate}
              baseFormFillFields={formFillFields}
              workspace={workspaces[selectedJob.id] ?? ensureWorkspace(selectedJob)}
              trackerStatus={selectedJobTrackerStatus}
              isHidden={hiddenIds.includes(selectedJob.id)}
              focusContactId={focusContactId}
              lang={lang}
              t={t}
              onUpdateWorkspace={handleUpdateWorkspace}
              onUpdateBaseFormFillFields={handleUpdateFormFillFields}
              onMarkApplied={handleMarkApplied}
              onToggleHide={handleToggleHide}
              onBack={() => {
                setSelectedJobId(null);
                setFocusContactId(undefined);
              }}
            />
          ) : activeTab === 'jobs' ? (
            <JobsTab
              jobs={allJobs}
              hiddenIds={hiddenIds}
              workspaces={workspaces}
              applications={applications}
              userPrefs={userPrefs}
              syncingLiveJobs={syncingLiveJobs}
              completedToday={completedToday}
              dailyGoal={dailyGrind.goal}
              lang={lang}
              t={t}
              onOpenJob={handleOpenJob}
              onToggleHide={handleToggleHide}
              onOpenAddJob={() => setShowAddJobModal(true)}
              onSyncLiveJobs={() => void handleSyncLiveJobs(true)}
              onOpenTutorial={() => setShowTutorialModal(true)}
              onStartDailyGrind={() => {
                setSelectedJobId(null);
                setStoryModeOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : activeTab === 'resumes' ? (
            <ResumesTab
              resumes={resumes}
              userPrefs={userPrefs}
              coverLetterTemplate={coverLetterTemplate}
              formFillFields={formFillFields}
              lastSavedLabel={lastSavedLabel}
              t={t}
              onUpdateResume={handleUpdateResume}
              onUpdateCoverTemplate={handleUpdateCoverTemplate}
              onUpdateFormFillFields={handleUpdateFormFillFields}
            />
          ) : (
            <TrackerTab
              applications={applications}
              userPrefs={userPrefs}
              t={t}
              onUpdateRow={handleUpdateAppRow}
              onAddRow={handleAddAppRow}
              onDeleteRow={handleDeleteAppRow}
              onOpenLinkedJob={(jobId) => handleOpenJob(jobId)}
              onBrowseJobs={() => switchTab('jobs')}
              showAddModal={showAddAppModal}
              onSetShowAddModal={setShowAddAppModal}
            />
          )}
        </main>

        {/* Floating 3-item bottom navigation dock — Apple Liquid Glass */}
        <nav
          aria-label="Primary sections"
          role="tablist"
          data-testid="floating-bottom-nav"
          className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-hidden rounded-full border border-white/65 bg-white/40 p-1.5 ring-1 ring-black/[0.06] shadow-[0_14px_38px_-6px_rgba(15,23,42,0.18),0_2px_10px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(15,23,42,0.06)] backdrop-blur-[4px] backdrop-saturate-[1.6] transition-all dark:border-white/[0.08] dark:bg-[#13161b]/46 dark:ring-0 dark:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/50 via-white/10 to-transparent dark:from-white/[0.04] dark:via-transparent dark:to-transparent"
          />
          {navItems.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchTab(tab.id)}
                className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 sm:gap-2 sm:px-5 sm:text-[13px] ${
                  isActive
                    ? 'bg-primary/88 text-primary-foreground shadow-[0_4px_14px_-2px_color-mix(in_srgb,var(--primary)_50%,transparent),inset_0_1px_0_rgba(255,255,255,0.42)] backdrop-blur-md dark:bg-primary/82 dark:shadow-[0_4px_12px_-3px_color-mix(in_srgb,var(--primary)_30%,transparent),inset_0_1px_0_rgba(255,255,255,0.15)]'
                    : 'text-foreground/80 hover:bg-black/[0.06] hover:text-foreground dark:text-white/75 dark:hover:bg-white/[0.08] dark:hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <AddJobModal
          open={showAddJobModal}
          t={t}
          onClose={() => setShowAddJobModal(false)}
          onAdd={handleAddJob}
        />

        <TutorialModal
          open={showTutorialModal}
          t={t}
          onClose={() => setShowTutorialModal(false)}
        />

        <OfflineIndicator t={t} />

        {/* Quiet undo banner positioned above the floating dock */}
        {undoBanner && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-5 z-50 flex items-center gap-3 rounded-lg border border-border bg-foreground px-4 py-2.5 text-xs text-background shadow-lg"
          >
            <span>{undoBanner.message}</span>
            <button
              type="button"
              onClick={undoBanner.onUndo}
              className="font-semibold underline underline-offset-2 opacity-90 hover:opacity-100"
            >
              {t.actions.undo}
            </button>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

export default App;
