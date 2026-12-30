import type {
  ApplicationStatus,
  CoverLetterTone,
  JobTrack,
  ResumeTailorStyle,
} from '../types';

export type AppLanguage = 'en' | 'uk';
export type ThemeMode = 'light' | 'dark';

export function resolveInitialLanguage(
  stored: string | null | undefined,
  systemLanguages?: readonly string[]
): AppLanguage {
  if (stored === 'en' || stored === 'uk') return stored;
  if (systemLanguages && systemLanguages.length > 0) {
    for (const lang of systemLanguages) {
      if (lang.toLowerCase().startsWith('uk')) return 'uk';
    }
  }
  return 'en';
}

export function resolveInitialTheme(
  stored: string | null | undefined,
  systemPrefersDark: boolean
): ThemeMode {
  if (stored === 'light' || stored === 'dark') return stored;
  return systemPrefersDark ? 'dark' : 'light';
}

export interface Dictionary {
  brandName: string;
  nav: {
    jobs: string;
    resumes: string;
    tracker: string;
  };
  actions: {
    addListing: string;
    addApplication: string;
    switchToDark: string;
    switchToLight: string;
    switchLanguage: string;
    accentColor: string;
    cancel: string;
    save: string;
    confirm: string;
    reset: string;
    undo: string;
    delete: string;
    copy: string;
    copied: string;
    downloadPdf: string;
    originalPdf: string;
    installApp: string;
    iosInstallTitle: string;
    iosInstallDesc: string;
    iosInstallStep1: string;
    iosInstallStep2: string;
    close: string;
    offlineBanner: string;
    watchTutorial: string;
    tutorialTitle: string;
    tutorialDesc: string;
  };
  tracks: Record<JobTrack, string>;
  tracksShort: Record<JobTrack, string>;
  managerSubtypes: {
    project: string;
    product: string;
    program: string;
    operations: string;
  };
  statuses: Record<ApplicationStatus, string>;
  tones: Record<CoverLetterTone, string>;
  resumeStyles: Record<ResumeTailorStyle, string>;
  jobs: {
    heading: string;
    subtitle: string;
    visible: string;
    hidden: string;
    all: string;
    searchPlaceholder: string;
    allSources: string;
    showHidden: string;
    cards: string;
    split: string;
    map: string;
    emptyTitle: string;
    emptyFiltered: string;
    emptyAllHidden: string;
    emptyNoneTitle: string;
    emptyNoneDesc: string;
    mapEmptyTitle: string;
    mapEmptyDesc: string;
    resetFilters: string;
    peopleAt: string;
    openAndTailor: string;
    continueDraft: string;
    hide: string;
    restore: string;
    hiddenBadge: string;
    pinsInManhattan: string;
    pinInManhattan: string;
    openJobWorkspace: string;
    mapLegend: string;
    liveBoardsLabel: string;
    syncLiveJobs: string;
    syncingLiveJobs: string;
  };
  detail: {
    backToJobs: string;
    hideListing: string;
    restoreListing: string;
    openInGoogleMaps: string;
    markAppliedHide: string;
    applyOn: string;
    tracked: string;
    appliedPromptTitle: string;
    appliedPromptBody: string;
    yesApplied: string;
    notYet: string;
    roleOverview: string;
    requirements: string;
    translatingJob: string;
    showOriginalEn: string;
    showUkrainian: string;
    translateError: string;
    linkedinHeading: string;
    linkedinSubtitle: string;
    addPerson: string;
    noContactsTitle: string;
    noContacts: string;
    noDescriptionTitle: string;
    noDescriptionDesc: string;
    viewOriginalPosting: string;
    messaged: string;
    copyIntroNote: string;
    copiedNote: string;
    findOnLinkedIn: string;
    browseCompanyLinkedIn: string;
    sampleMessageLabel: string;
    copyMessage: string;
    copiedMessage: string;
    resetMessage: string;
    charsLimit: string;
    saveContact: string;
    tabResume: string;
    tabCoverLetter: string;
    tabQa: string;
    tabFormFill: string;
    baseResume: string;
    tailorToJob: string;
    retailorToJob: string;
    refineWithAi: string;
    refiningWithAi: string;
    aiPromptPlaceholder: string;
    tailorFocus: string;
    syncBase: string;
    preview: string;
    edit: string;
    tailoredNote: string;
    baseCopyNote: string;
    copyText: string;
    tone: string;
    hiringManager: string;
    regenerate: string;
    emptyCoverLetterHint: string;
    generateDraft: string;
    wordsSaved: string;
    copyLetter: string;
    downloadTxt: string;
    qaHint: string;
    addQuestion: string;
    emptyQaTitle: string;
    emptyQaDesc: string;
    restoreDefaultQa: string;
    add: string;
    formFillHint: string;
    addField: string;
    emptyFormFillTitle: string;
    emptyFormFillDesc: string;
    saveAsDefault: string;
    savedAsDefault: string;
    resetFallback: string;
    sourceJobCustom: string;
    sourceSavedDefault: string;
    sourceAutoJob: string;
    sourceEmpty: string;
  };
  resumes: {
    heading: string;
    subtitle: string;
    savedLocally: string;
    coverTemplateTab: string;
    formFillTab: string;
    formFillHeading: string;
    formFillDesc: string;
    livePreview: string;
    split: string;
    edit: string;
    restoreDefaults: string;
    templateHeading: string;
    templateDesc: string;
    templateAiPlaceholder: string;
    resumeAiPlaceholder: string;
    templateAiGenerate: string;
    templateAiGenerating: string;
    greetingDefault: string;
    openingSentence: string;
    closingParagraph: string;
    extraNote: string;
    signOff: string;
    sections: {
      headerContact: string;
      fullName: string;
      location: string;
      headline: string;
      phone: string;
      email: string;
      workAuth: string;
      linkedinUrl: string;
      about: string;
      summaryBullets: string;
      addBullet: string;
      skills: string;
      addGroup: string;
      experience: string;
      addRole: string;
      remove: string;
      education: string;
      addEducation: string;
      languages: string;
      addLanguage: string;
      emptySummary: string;
      emptySkills: string;
      emptyExperience: string;
      emptyBullets: string;
      emptyEducation: string;
      emptyLanguages: string;
    };
  };
  tracker: {
    heading: string;
    subtitle: string;
    exportCsv: string;
    total: string;
    searchPlaceholder: string;
    allStatuses: string;
    allTracks: string;
    showingOf: string;
    pickDate: string;
    emptyNoneTitle: string;
    emptyNoneDesc: string;
    emptyFilteredTitle: string;
    emptyFilteredDesc: string;
    browseJobsBtn: string;
    cols: {
      company: string;
      role: string;
      track: string;
      status: string;
      date: string;
      resume: string;
      source: string;
      salary: string;
      notes: string;
      actions: string;
    };
    addModalTitle: string;
    addModalDesc: string;
    saveRow: string;
    validationRequired: string;
  };
  addJob: {
    title: string;
    desc: string;
    jobTitle: string;
    company: string;
    track: string;
    neighborhood: string;
    workSchedule: string;
    source: string;
    salaryRange: string;
    streetAddress: string;
    postingUrl: string;
    summary: string;
    saveListing: string;
    validationRequired: string;
    quickPasteLabel: string;
    quickPastePlaceholder: string;
    autoFillBtn: string;
  };
  toasts: {
    hidden: (company: string) => string;
    markedApplied: (company: string) => string;
    loggedApplied: (company: string) => string;
    removedRow: (company: string) => string;
  };
  grind: {
    entryTitle: string;
    entrySubtitle: string;
    startBtn: string;
    continueBtn: string;
    keepGrindingBtn: string;
    todayProgress: (completed: number, goal: number) => string;
    goalHitShort: (completed: number) => string;
    exitStoryMode: string;
    finishEarly: string;
    dailyGoalLabel: string;
    stepPick: string;
    stepOutreach: string;
    stepApply: string;
    cardOf: (index: number, total: number) => string;
    passNote: string;
    skipForNow: string;
    applyNow: string;
    undoSkip: string;
    swipeHint: string;
    contactsReady: (count: number) => string;
    emptyDeckTitle: string;
    emptyDeckDesc: string;
    emptyAllDoneTitle: string;
    emptyAllDoneDesc: string;
    emptyNoJobsTitle: string;
    emptyNoJobsDesc: string;
    resetPassed: string;
    outreachTitle: string;
    outreachDesc: string;
    outreachEmptyTitle: (company: string) => string;
    outreachEmptyDesc: string;
    appliedTodayEmpty: string;
    backToDeck: string;
    skipOutreach: string;
    nextToApply: string;
    followUpTitle: (name: string) => string;
    followUpBody: string;
    yesMessagedContinue: string;
    yesMessagedStay: string;
    notYet: string;
    backToOutreach: string;
    markMovedToTracker: string;
    movedTitle: string;
    movedBody: (role: string, company: string) => string;
    goodJobTitle: string;
    goodJobSubtitle: (completed: number) => string;
    momentumTitle: (completed: number, goal: number) => string;
    momentumSubtitle: (remaining: number) => string;
    earlyWrapTitle: string;
    earlyWrapSubtitle: (completed: number) => string;
    nextRoleBtn: (nextNum: number, goal: number) => string;
    keepGoingBtn: string;
    pushToGoal: (target: number) => string;
    viewTracker: string;
    backToJobs: string;
    appliedTodayList: string;
    passStamp: string;
    applyStamp: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, Dictionary> = {
  en: {
    brandName: 'Manhattan Project',
    nav: {
      jobs: 'Jobs',
      resumes: 'Resumes',
      tracker: 'Tracker',
    },
    actions: {
      addListing: 'Add listing',
      addApplication: 'Add application',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
      switchLanguage: 'Switch language',
      accentColor: 'Accent color',
      cancel: 'Cancel',
      save: 'Save',
      confirm: 'Confirm',
      reset: 'Reset',
      undo: 'Undo',
      delete: 'Delete',
      copy: 'Copy',
      copied: 'Copied',
      downloadPdf: 'Download PDF',
      originalPdf: 'Original PDF',
      installApp: 'Install app',
      iosInstallTitle: 'Install on iPhone / iPad',
      iosInstallDesc: 'Add Manhattan Project to your home screen for full-screen access.',
      iosInstallStep1: 'Tap the Share button in the Safari toolbar.',
      iosInstallStep2: 'Scroll down and tap Add to Home Screen.',
      close: 'Close',
      offlineBanner: 'Offline mode · Using saved data',
      watchTutorial: 'Watch tutorial',
      tutorialTitle: 'Manhattan Project walkthrough',
      tutorialDesc: 'Quick tour of job discovery, map view, tailoring, outreach, and the application tracker.',
    },
    tracks: {
      hr: 'HR & Compliance',
      pharmacy: 'Pharmacy',
      pm: 'Manager',
      eng: 'Engineering',
      design: 'Design',
    },
    tracksShort: {
      hr: 'HR',
      pharmacy: 'Pharmacy',
      pm: 'Manager',
      eng: 'Engineer',
      design: 'Design',
    },
    managerSubtypes: {
      project: 'Project Manager',
      product: 'Product Manager',
      program: 'Program Manager',
      operations: 'Operations Manager',
    },
    statuses: {
      Saved: 'Saved',
      Applied: 'Applied',
      Screening: 'Screening',
      Interviewing: 'Interviewing',
      Offered: 'Offered',
      Rejected: 'Rejected',
      Withdrawn: 'Withdrawn',
    },
    tones: {
      direct: 'Direct',
      warm: 'Warm',
      executive: 'Executive',
    },
    resumeStyles: {
      balanced: 'Balanced',
      impact: 'Impact',
      keywords: 'ATS Keywords',
      concise: 'Concise',
    },
    jobs: {
      heading: 'Manhattan openings',
      subtitle:
        'Curated HR, pharmacy, and management roles (Project*, Product & Program Manager). Open any role to tailor your resume, draft a cover letter, or reach out.',
      visible: 'visible',
      hidden: 'hidden',
      all: 'All',
      searchPlaceholder: 'Search role, company, area...',
      allSources: 'All sources',
      showHidden: 'Show hidden',
      cards: 'Cards',
      split: 'Split',
      map: 'Map',
      emptyTitle: 'No matching Manhattan listings',
      emptyFiltered: 'Try clearing your search or switching the track and source filters.',
      emptyAllHidden: 'All current listings are hidden. Reveal hidden jobs or add a new opening manually.',
      emptyNoneTitle: 'No Manhattan listings yet',
      emptyNoneDesc: 'Sync live NYC openings or paste a job from LinkedIn to start tailoring.',
      mapEmptyTitle: 'No pins to show on the map',
      mapEmptyDesc: 'Clear your filters or add a Manhattan role to see office locations pinned here.',
      resetFilters: 'Reset filters',
      peopleAt: 'People at',
      openAndTailor: 'Open & tailor',
      continueDraft: 'Continue draft',
      hide: 'Hide',
      restore: 'Unhide',
      hiddenBadge: 'Hidden',
      pinsInManhattan: 'pins in Manhattan',
      pinInManhattan: 'pin in Manhattan',
      openJobWorkspace: 'Open job workspace',
      mapLegend: 'Map Legend',
      liveBoardsLabel: 'Live Manhattan job boards:',
      syncLiveJobs: 'Sync live NYC jobs',
      syncingLiveJobs: 'Syncing live jobs...',
    },
    detail: {
      backToJobs: 'Back to Manhattan jobs',
      hideListing: 'Hide listing',
      restoreListing: 'Unhide listing',
      openInGoogleMaps: 'Open in Google Maps',
      markAppliedHide: 'Mark applied & hide',
      applyOn: 'Apply on',
      tracked: 'Tracked',
      appliedPromptTitle: 'Did you submit your application?',
      appliedPromptBody: 'Confirming will mark this role as Applied in your Tracker sheet and hide it from the feed.',
      yesApplied: 'Yes, I applied',
      notYet: 'Not yet, keep open',
      roleOverview: 'Role overview',
      requirements: 'What they look for',
      translatingJob: 'Translating...',
      showOriginalEn: 'Show English',
      showUkrainian: 'Translate to UA',
      translateError: 'Could not translate right now.',
      linkedinHeading: 'LinkedIn contacts',
      linkedinSubtitle: 'Copy a tailored intro note and message manually on LinkedIn. No automated outreach.',
      addPerson: 'Add person',
      noContactsTitle: 'No referral contacts saved yet',
      noContacts: 'Search people at this company on LinkedIn or add a recruiter or hiring manager manually.',
      noDescriptionTitle: 'No role description saved yet',
      noDescriptionDesc: 'Open the original posting to read the full requirements before submitting.',
      viewOriginalPosting: 'Open original posting',
      messaged: 'Messaged',
      copyIntroNote: 'Copy intro note',
      copiedNote: 'Copied note',
      findOnLinkedIn: 'Find on LinkedIn',
      browseCompanyLinkedIn: 'Search people at company',
      sampleMessageLabel: 'Sample outreach message',
      copyMessage: 'Copy message',
      copiedMessage: 'Copied',
      resetMessage: 'Reset message',
      charsLimit: 'chars',
      saveContact: 'Save contact',
      tabResume: 'Tailored resume',
      tabCoverLetter: 'Cover letter',
      tabQa: 'Common Q&A',
      tabFormFill: 'Form fill',
      baseResume: 'Base resume:',
      tailorToJob: 'Quick tailor',
      retailorToJob: 'Re-tailor',
      refineWithAi: 'Refine with AI',
      refiningWithAi: 'Refining...',
      aiPromptPlaceholder: 'Optional AI instruction (e.g. emphasize HHAeXchange & audit accuracy)...',
      tailorFocus: 'Tailor style',
      syncBase: 'Sync base',
      preview: 'Preview',
      edit: 'Edit',
      tailoredNote: 'Tailored draft · edits stay on this job only',
      baseCopyNote: 'Using base copy · edit freely without changing your base resume',
      copyText: 'Copy text',
      tone: 'Tone',
      hiringManager: 'Hiring manager (optional)',
      regenerate: 'Regenerate',
      emptyCoverLetterHint: 'Your cover letter draft is empty. Generate a tailored version in one click.',
      generateDraft: 'Generate draft',
      wordsSaved: 'words · saved locally',
      copyLetter: 'Copy letter',
      downloadTxt: 'Download .txt',
      qaHint: 'Prepared answers for manual copy-and-paste on the application portal. Review and edit before submitting.',
      addQuestion: 'Add question',
      emptyQaTitle: 'No portal Q&A saved yet',
      emptyQaDesc: 'Add custom application questions or restore the tailored default answers for this role.',
      restoreDefaultQa: 'Restore defaults',
      add: 'Add',
      formFillHint: 'Common portal fields with 1-click copy. Edits here override only this job unless you save them as your global default; blank job-specific fields fall back automatically.',
      addField: 'Add field',
      emptyFormFillTitle: 'No form-fill fields yet',
      emptyFormFillDesc: 'Add reusable details like work authorization, LinkedIn URL, or desired salary for 1-click copy.',
      saveAsDefault: 'Save as default',
      savedAsDefault: 'Default saved',
      resetFallback: 'Reset to fallback',
      sourceJobCustom: 'Job custom',
      sourceSavedDefault: 'Saved default',
      sourceAutoJob: 'Auto from job',
      sourceEmpty: 'Fill in',
    },
    resumes: {
      heading: 'Base resumes & cover letter',
      subtitle:
        'Preview, upload, or edit your master resumes, cover letter template, and reusable form-fill profile. Every edit saves locally.',
      savedLocally: 'Saved locally',
      coverTemplateTab: 'Cover letter template',
      formFillTab: 'Form fill profile',
      formFillHeading: 'Reusable application form-fill defaults',
      formFillDesc: 'Saved locally in your browser. Every job listing inherits these fields automatically, with job-specific fallbacks for salary, commute, and source.',
      livePreview: 'Live preview',
      split: 'Split',
      edit: 'Edit',
      restoreDefaults: 'Restore defaults?',
      templateHeading: 'Default cover letter template',
      templateDesc: 'Used whenever you generate a tailored cover letter inside a job listing.',
      templateAiPlaceholder: 'Company name, role info & experience (e.g. Pfizer · Product Manager · 2+ yrs pharma & compliance)...',
      resumeAiPlaceholder: 'Company name, target role & experience to highlight in this base resume...',
      templateAiGenerate: 'Generate base',
      templateAiGenerating: 'Generating...',
      greetingDefault: 'Default greeting name',
      openingSentence: 'Opening sentence',
      closingParagraph: 'Closing paragraph',
      extraNote: 'Optional extra note (included in every letter)',
      signOff: 'Sign-off',
      sections: {
        headerContact: 'Header & contact',
        fullName: 'Full name',
        location: 'Location',
        headline: 'Headline',
        phone: 'Phone',
        email: 'Email',
        workAuth: 'Work authorization',
        linkedinUrl: 'LinkedIn URL (optional)',
        about: 'About',
        summaryBullets: 'Summary bullets',
        addBullet: 'Add bullet',
        skills: 'Skills',
        addGroup: 'Add group',
        experience: 'Experience',
        addRole: 'Add role',
        remove: 'Remove',
        education: 'Education',
        addEducation: 'Add education',
        languages: 'Languages',
        addLanguage: 'Add language',
        emptySummary: 'No summary bullets yet. Add highlights tailored to your target role.',
        emptySkills: 'No skill groups yet. Add tools, systems, or compliance skills.',
        emptyExperience: 'No work experience entries yet. Add your first role to populate the resume.',
        emptyBullets: 'No achievement bullets yet for this role.',
        emptyEducation: 'No education entries yet.',
        emptyLanguages: 'No languages listed yet.',
      },
    },
    tracker: {
      heading: 'Application tracker',
      subtitle:
        'Edit any cell inline, update statuses with custom menus, and keep Rejected or Withdrawn entries sorted at the bottom.',
      exportCsv: 'Export CSV',
      total: 'Total',
      searchPlaceholder: 'Search company, role, notes...',
      allStatuses: 'All statuses',
      allTracks: 'All tracks',
      showingOf: 'Showing',
      pickDate: 'Pick date',
      emptyNoneTitle: 'No applications logged yet',
      emptyNoneDesc: 'Mark a job as applied from the Jobs tab or add your first row manually.',
      emptyFilteredTitle: 'No matching rows',
      emptyFilteredDesc: 'Clear your filters to see all tracked applications.',
      browseJobsBtn: 'Browse Manhattan jobs',
      cols: {
        company: 'Company',
        role: 'Role',
        track: 'Track',
        status: 'Status',
        date: 'Date',
        resume: 'Resume',
        source: 'Source',
        salary: 'Salary',
        notes: 'Notes',
        actions: 'Actions',
      },
      addModalTitle: 'Add application',
      addModalDesc: 'Log a role manually to track its status alongside jobs saved from the feed.',
      saveRow: 'Save row',
      validationRequired: 'Please enter both company and role.',
    },
    addJob: {
      title: 'Add Manhattan listing',
      desc: 'Paste an opening from any job board to pin it on the map and tailor a resume and cover letter for it.',
      jobTitle: 'Job title *',
      company: 'Company *',
      track: 'Track',
      neighborhood: 'Manhattan neighborhood',
      workSchedule: 'Work schedule',
      source: 'Source',
      salaryRange: 'Salary range',
      streetAddress: 'Street address (optional)',
      postingUrl: 'Job posting URL',
      summary: 'Summary / pasted description',
      saveListing: 'Save listing',
      validationRequired: 'Please enter both a job title and company name.',
      quickPasteLabel: 'Quick paste from LinkedIn',
      quickPastePlaceholder:
        'Paste a LinkedIn job page (title, company, salary, URL, and description) to auto-fill every field below...',
      autoFillBtn: 'Auto-fill fields',
    },
    toasts: {
      hidden: (company) => `Hidden ${company} from the feed.`,
      markedApplied: (company) => `Marked ${company} as Applied and hid the listing.`,
      loggedApplied: (company) => `Logged ${company} as Applied and hid the listing.`,
      removedRow: (company) => `Removed ${company} from tracker.`,
    },
    grind: {
      entryTitle: 'Daily Grind · Story Mode',
      entrySubtitle: 'Swipe through roles, message a referral, tailor & apply — 3 a day (or push to 10+).',
      startBtn: 'Start Daily Grind',
      continueBtn: 'Continue Daily Grind',
      keepGrindingBtn: 'Keep grinding (+1)',
      todayProgress: (completed, goal) => `${completed} / ${goal} today`,
      goalHitShort: (completed) => `${completed} applied today · Goal hit`,
      exitStoryMode: 'Back to all jobs',
      finishEarly: 'Finish early',
      dailyGoalLabel: 'Daily goal',
      stepPick: '1. Pick role',
      stepOutreach: '2. Referral',
      stepApply: '3. Tailor & apply',
      cardOf: (index, total) => `Card ${index} of ${total}`,
      passNote: 'Skipping only moves to the next card — nothing is hidden or deleted.',
      skipForNow: 'Skip for now',
      applyNow: 'Apply to this one',
      undoSkip: 'Previous card',
      swipeHint: 'Drag card or use ← / → keys',
      contactsReady: (count) =>
        count === 1 ? '1 LinkedIn contact ready for referral' : `${count} LinkedIn contacts ready for referral`,
      emptyDeckTitle: 'No unapplied roles in this track',
      emptyDeckDesc: 'Switch to All tracks or add a new Manhattan listing to keep your streak going.',
      emptyAllDoneTitle: 'All caught up on current openings',
      emptyAllDoneDesc: 'Every visible role is already tracked or hidden. Sync live NYC jobs or add a new listing to keep grinding.',
      emptyNoJobsTitle: 'No openings in your queue yet',
      emptyNoJobsDesc: 'Sync live Manhattan boards or add a listing manually to start your Daily Grind.',
      resetPassed: 'Show all tracks',
      outreachTitle: 'Reach out for a quick referral',
      outreachDesc: 'Copy a short note, open someone on LinkedIn, then continue to tailor your resume.',
      outreachEmptyTitle: (company) => `No saved contacts at ${company} yet`,
      outreachEmptyDesc: 'Search people at this company on LinkedIn using the message above, add someone you find, or jump straight to applying.',
      appliedTodayEmpty: 'No applications submitted yet today — pick a role whenever you are ready.',
      backToDeck: 'Pick another role',
      skipOutreach: 'Skip referral',
      nextToApply: 'Next: Tailor & apply',
      followUpTitle: (name) => `Did you reach out to ${name} on LinkedIn?`,
      followUpBody: 'Mark them as messaged so you remember who you contacted, then jump straight into your application.',
      yesMessagedContinue: 'Yes, messaged & continue',
      yesMessagedStay: 'Yes, message another',
      notYet: 'Not yet',
      backToOutreach: 'Back to referral',
      markMovedToTracker: 'Done — Move to Tracker',
      movedTitle: 'Moved to Tracker',
      movedBody: (role, company) => `"${role}" at ${company} is now logged as Applied in your Tracker.`,
      goodJobTitle: 'Good job! Daily goal complete!',
      goodJobSubtitle: (completed) =>
        `You submitted ${completed} tailored ${completed === 1 ? 'application' : 'applications'} today. Take a well-earned break, or keep your streak going!`,
      momentumTitle: (completed, goal) => `${completed} of ${goal} done today`,
      momentumSubtitle: (remaining) =>
        `Great momentum — ${remaining} more ${remaining === 1 ? 'role' : 'roles'} to hit your daily goal. You can also wrap up early anytime.`,
      earlyWrapTitle: 'Nice session — saved your progress',
      earlyWrapSubtitle: (completed) =>
        completed > 0
          ? `You completed ${completed} ${completed === 1 ? 'application' : 'applications'} today. Everything is safely logged in your Tracker.`
          : 'No worries — jump back into Story Mode whenever you are ready.',
      nextRoleBtn: (nextNum, goal) => `Next role (${nextNum} of ${goal})`,
      keepGoingBtn: 'Keep going (+1 more role)',
      pushToGoal: (target) => `Push for ${target} today`,
      viewTracker: 'Open Tracker',
      backToJobs: 'Back to Manhattan jobs',
      appliedTodayList: 'Applied today',
      passStamp: 'SKIP',
      applyStamp: 'APPLY',
    },
  },

  uk: {
    brandName: 'Manhattan Project',
    nav: {
      jobs: 'Вакансії',
      resumes: 'Резюме',
      tracker: 'Трекер',
    },
    actions: {
      addListing: 'Додати вакансію',
      addApplication: 'Додати заявку',
      switchToDark: 'Увімкнути темну тему',
      switchToLight: 'Увімкнути світлу тему',
      switchLanguage: 'Змінити мову',
      accentColor: 'Колір акценту',
      cancel: 'Скасувати',
      save: 'Зберегти',
      confirm: 'Підтвердити',
      reset: 'Скинути',
      undo: 'Повернути',
      delete: 'Видалити',
      copy: 'Копіювати',
      copied: 'Скопійовано',
      downloadPdf: 'Завантажити PDF',
      originalPdf: 'Оригінал PDF',
      installApp: 'Встановити',
      iosInstallTitle: 'Встановити на iPhone / iPad',
      iosInstallDesc: 'Додайте Manhattan Project на головний екран для зручного доступу.',
      iosInstallStep1: 'Натисніть кнопку «Поділитися» на панелі Safari.',
      iosInstallStep2: 'Прокрутіть униз і виберіть «На початковий екран».',
      close: 'Закрити',
      offlineBanner: 'Офлайн-режим · Збережені дані',
      watchTutorial: 'Відеоогляд',
      tutorialTitle: 'Огляд Manhattan Project',
      tutorialDesc: 'Короткий тур по пошуку вакансій, карті, адаптації резюме, контактам і трекеру заявок.',
    },
    tracks: {
      hr: 'HR і комплаєнс',
      pharmacy: 'Фармація',
      pm: 'Менеджер',
      eng: 'Інженерія',
      design: 'Дизайн',
    },
    tracksShort: {
      hr: 'HR',
      pharmacy: 'Фармація',
      pm: 'Менеджер',
      eng: 'Інженер',
      design: 'Дизайн',
    },
    managerSubtypes: {
      project: 'Проєктний менеджер',
      product: 'Продакт-менеджер',
      program: 'Програмний менеджер',
      operations: 'Операційний менеджер',
    },
    statuses: {
      Saved: 'Збережено',
      Applied: 'Подано',
      Screening: 'Скринінг',
      Interviewing: 'Співбесіда',
      Offered: 'Офер',
      Rejected: 'Відмова',
      Withdrawn: 'Скасовано',
    },
    tones: {
      direct: 'Діловий',
      warm: 'Теплий',
      executive: 'Впевнений',
    },
    resumeStyles: {
      balanced: 'Баланс',
      impact: 'Результати',
      keywords: 'ATS-слова',
      concise: 'Стисло',
    },
    jobs: {
      heading: 'Вакансії на Мангеттені',
      subtitle:
        'Добірка вакансій у сферах HR, фармації та менеджменту (Project*, Product і Program Manager) для Анастасії Хальковської. Відкрийте позицію, щоб адаптувати резюме, лист або написати контактам. Ролі Project Manager найбільше відповідають реальному досвіду.',
      visible: 'активних',
      hidden: 'прихованих',
      all: 'Усі',
      searchPlaceholder: 'Пошук посади, компанії, району...',
      allSources: 'Усі джерела',
      showHidden: 'Показати приховані',
      cards: 'Картки',
      split: 'Поряд',
      map: 'Карта',
      emptyTitle: 'Вакансій за фільтром не знайдено',
      emptyFiltered: 'Спробуйте очистити пошук або змінити фільтр напряму чи джерела.',
      emptyAllHidden: 'Усі поточні вакансії приховано. Покажіть приховані або додайте нову вручну.',
      emptyNoneTitle: 'Вакансій на Мангеттені ще немає',
      emptyNoneDesc: 'Оновіть живі вакансії NYC або вставте оголошення з LinkedIn, щоб почати.',
      mapEmptyTitle: 'Немає точок для показу на карті',
      mapEmptyDesc: 'Скиньте фільтри або додайте вакансію, щоб побачити локації на карті.',
      resetFilters: 'Скинути фільтри',
      peopleAt: 'Люди в',
      openAndTailor: 'Відкрити й адаптувати',
      continueDraft: 'Продовжити чернетку',
      hide: 'Сховати',
      restore: 'Показати',
      hiddenBadge: 'Приховано',
      pinsInManhattan: 'точок на Мангеттені',
      pinInManhattan: 'точка на Мангеттені',
      openJobWorkspace: 'Відкрити вакансію',
      mapLegend: 'Легенда карти',
      liveBoardsLabel: 'Живі дошки вакансій у Мангеттені:',
      syncLiveJobs: 'Оновити живі вакансії NYC',
      syncingLiveJobs: 'Завантаження вакансій...',
    },
    detail: {
      backToJobs: 'Назад до вакансій',
      hideListing: 'Сховати вакансію',
      restoreListing: 'Показати вакансію',
      openInGoogleMaps: 'Відкрити в Google Картах',
      markAppliedHide: 'Подано і сховати',
      applyOn: 'Подати на',
      tracked: 'У трекері',
      appliedPromptTitle: 'Ви вже надіслали заявку?',
      appliedPromptBody: 'Підтвердження позначить вакансію як «Подано» у трекері та приховає її зі стрічки.',
      yesApplied: 'Так, подано',
      notYet: 'Ще ні, залишити',
      roleOverview: 'Опис вакансії',
      requirements: 'Вимоги',
      translatingJob: 'Перекладаємо...',
      showOriginalEn: 'Оригінал (EN)',
      showUkrainian: 'Переклад (UA)',
      translateError: 'Не вдалося перекласти опис.',
      linkedinHeading: 'Контакти LinkedIn',
      linkedinSubtitle: 'Скопіюйте коротке привітання та напишіть вручну в LinkedIn. Жодної автоматизації.',
      addPerson: 'Додати контакт',
      noContactsTitle: 'Контактів для реферала ще немає',
      noContacts: 'Знайдіть людей у компанії через LinkedIn або додайте рекрутера чи менеджера вручну.',
      noDescriptionTitle: 'Опис вакансії ще не додано',
      noDescriptionDesc: 'Відкрийте оригінальне оголошення, щоб переглянути повні вимоги перед подачею.',
      viewOriginalPosting: 'Відкрити оригінал вакансії',
      messaged: 'Написано',
      copyIntroNote: 'Копіювати привітання',
      copiedNote: 'Скопійовано',
      findOnLinkedIn: 'Знайти в LinkedIn',
      browseCompanyLinkedIn: 'Пошук людей у компанії',
      sampleMessageLabel: 'Зразок повідомлення для LinkedIn',
      copyMessage: 'Копіювати',
      copiedMessage: 'Скопійовано',
      resetMessage: 'Скинути',
      charsLimit: 'симв.',
      saveContact: 'Зберегти контакт',
      tabResume: 'Адаптована версія',
      tabCoverLetter: 'Супровідний лист',
      tabQa: 'Типові питання',
      tabFormFill: 'Поля анкети',
      baseResume: 'Базове резюме:',
      tailorToJob: 'Швидка адаптація',
      retailorToJob: 'Переадаптувати',
      refineWithAi: 'Покращити з AI',
      refiningWithAi: 'Покращую...',
      aiPromptPlaceholder: 'Побажання для AI (напр., підкреслити досвід HHAeXchange та аудиту)...',
      tailorFocus: 'Стиль адаптації',
      syncBase: 'Скинути до бази',
      preview: 'Перегляд',
      edit: 'Редагувати',
      tailoredNote: 'Адаптована чернетка · зміни лише для цієї вакансії',
      baseCopyNote: 'Базова копія · редагуйте вільно без змін у базовому резюме',
      copyText: 'Копіювати текст',
      tone: 'Тон',
      hiringManager: 'Менеджер з найму (необов’язково)',
      regenerate: 'Перегенерувати',
      emptyCoverLetterHint: 'Чернетка листа порожня. Згенеруйте адаптований варіант в один клік.',
      generateDraft: 'Згенерувати чернетку',
      wordsSaved: 'слів · збережено локально',
      copyLetter: 'Копіювати лист',
      downloadTxt: 'Завантажити .txt',
      qaHint: 'Готові відповіді для копіювання на портал компанії. Перевірте й відредагуйте перед подачею.',
      addQuestion: 'Додати питання',
      emptyQaTitle: 'Питань для анкети ще немає',
      emptyQaDesc: 'Додайте власне питання з порталу або відновіть готові відповіді для цієї вакансії.',
      restoreDefaultQa: 'Відновити базові',
      add: 'Додати',
      formFillHint: 'Типові поля анкет для копіювання в 1 клік. Зміни тут діють лише для цієї вакансії, або збережіть як базові; порожні поля підставляються автоматично з вакансії.',
      addField: 'Додати поле',
      emptyFormFillTitle: 'Полів для автозаповнення ще немає',
      emptyFormFillDesc: 'Додайте дані, які часто запитують в анкетах (LinkedIn, дозвіл на роботу, бажана зарплата), для копіювання в 1 клік.',
      saveAsDefault: 'Зберегти як базове',
      savedAsDefault: 'Збережено',
      resetFallback: 'Повернути базове',
      sourceJobCustom: 'Для вакансії',
      sourceSavedDefault: 'Базове',
      sourceAutoJob: 'Авто з вакансії',
      sourceEmpty: 'Заповнити',
    },
    resumes: {
      heading: 'Базові резюме та супровідний лист',
      subtitle:
        'Переглядайте або редагуйте три основні резюме Анастасії, шаблон листа та профіль автозаповнення. Усі зміни зберігаються локально.',
      savedLocally: 'Збережено локально',
      coverTemplateTab: 'Шаблон листа',
      formFillTab: 'Поля анкети',
      formFillHeading: 'Базові дані для заповнення анкет',
      formFillDesc: 'Зберігається локально в браузері. Кожна вакансія успадковує ці поля з автоматичним підставленням зарплати, району та джерела.',
      livePreview: 'Перегляд',
      split: 'Поряд',
      edit: 'Редагувати',
      restoreDefaults: 'Відновити оригінал?',
      templateHeading: 'Шаблон супровідного листа',
      templateDesc: 'Використовується під час створення супровідного листа для кожної вакансії.',
      templateAiPlaceholder: 'Компанія, роль і досвід (напр., Pfizer · Product Manager · 2+ роки у фармі та комплаєнсі)...',
      resumeAiPlaceholder: 'Компанія, цільова роль або досвід для підсилення цього базового резюме...',
      templateAiGenerate: 'Згенерувати базу',
      templateAiGenerating: 'Генерація...',
      greetingDefault: 'Привітання за замовчуванням',
      openingSentence: 'Вступне речення',
      closingParagraph: 'Заключний абзац',
      extraNote: 'Додаткова примітка (додається до кожного листа)',
      signOff: 'Підпис',
      sections: {
        headerContact: 'Заголовок і контакти',
        fullName: 'Повне ім’я',
        location: 'Локація',
        headline: 'Заголовок профілю',
        phone: 'Телефон',
        email: 'Електронна пошта',
        workAuth: 'Дозвіл на роботу',
        linkedinUrl: 'Посилання LinkedIn (необов’язково)',
        about: 'Про мене',
        summaryBullets: 'Ключові пункти',
        addBullet: 'Додати пункт',
        skills: 'Навички',
        addGroup: 'Додати групу',
        experience: 'Досвід роботи',
        addRole: 'Додати посаду',
        remove: 'Видалити',
        education: 'Освіта',
        addEducation: 'Додати освіту',
        languages: 'Мови',
        addLanguage: 'Додати мову',
        emptySummary: 'Ключових пунктів ще немає. Додайте досягнення під цільову роль.',
        emptySkills: 'Груп навичок ще немає. Додайте інструменти, системи чи навички комплаєнсу.',
        emptyExperience: 'Досвіду роботи ще немає. Додайте першу посаду для резюме.',
        emptyBullets: 'Для цієї посади ще немає пунктів досягнень.',
        emptyEducation: 'Записів про освіту ще немає.',
        emptyLanguages: 'Мови ще не додано.',
      },
    },
    tracker: {
      heading: 'Трекер заявок',
      subtitle:
        'Редагуйте клітинки напряму, змінюйте статуси через меню — відмови та скасовані заявки автоматично переміщуються вниз.',
      exportCsv: 'Експорт CSV',
      total: 'Усього',
      searchPlaceholder: 'Пошук компанії, посади, нотаток...',
      allStatuses: 'Усі статуси',
      allTracks: 'Усі напрями',
      showingOf: 'Показано',
      pickDate: 'Обрати дату',
      emptyNoneTitle: 'Заявок ще немає',
      emptyNoneDesc: 'Позначте вакансію як подану на вкладці «Вакансії» або додайте рядок вручну.',
      emptyFilteredTitle: 'Збігів не знайдено',
      emptyFilteredDesc: 'Скиньте фільтри, щоб побачити всі заявки.',
      browseJobsBtn: 'Переглянути вакансії',
      cols: {
        company: 'Компанія',
        role: 'Посада',
        track: 'Напрям',
        status: 'Статус',
        date: 'Дата',
        resume: 'Резюме',
        source: 'Джерело',
        salary: 'Зарплата',
        notes: 'Нотатки',
        actions: 'Дії',
      },
      addModalTitle: 'Додати заявку',
      addModalDesc: 'Додайте позицію вручну, щоб відстежувати статус разом зі збереженими вакансіями.',
      saveRow: 'Зберегти рядок',
      validationRequired: 'Введіть назву компанії та посаду.',
    },
    addJob: {
      title: 'Додати вакансію на Мангеттені',
      desc: 'Вставте вакансію з будь-якого сайту, щоб додати її на карту та підготувати резюме й лист.',
      jobTitle: 'Назва посади *',
      company: 'Компанія *',
      track: 'Напрям',
      neighborhood: 'Район Мангеттена',
      workSchedule: 'Формат роботи',
      source: 'Джерело',
      salaryRange: 'Зарплата',
      streetAddress: 'Адреса (необов’язково)',
      postingUrl: 'Посилання на вакансію',
      summary: 'Опис або нотатки',
      saveListing: 'Зберегти вакансію',
      validationRequired: 'Введіть назву посади та компанію.',
      quickPasteLabel: 'Швидка вставка з LinkedIn',
      quickPastePlaceholder:
        'Скопіюйте вакансію з LinkedIn (посада, компанія, зарплата, опис, посилання) і вставте сюди...',
      autoFillBtn: 'Автозаповнити',
    },
    toasts: {
      hidden: (company) => `Вакансію ${company} приховано зі стрічки.`,
      markedApplied: (company) => `${company} позначено як «Подано» та приховано.`,
      loggedApplied: (company) => `${company} додано до трекера як «Подано» та приховано.`,
      removedRow: (company) => `${company} видалено з трекера.`,
    },
    grind: {
      entryTitle: 'Щоденний ритм · Story Mode',
      entrySubtitle: 'Гортайте вакансії, напишіть контакту в LinkedIn, адаптуйте резюме й подавайтеся — 3 на день (або 10+).',
      startBtn: 'Почати Daily Grind',
      continueBtn: 'Продовжити Daily Grind',
      keepGrindingBtn: 'Ще одну (+1)',
      todayProgress: (completed, goal) => `${completed} / ${goal} сьогодні`,
      goalHitShort: (completed) => `${completed} подано сьогодні · Ціль виконано`,
      exitStoryMode: 'До всіх вакансій',
      finishEarly: 'Завершити раніше',
      dailyGoalLabel: 'Ціль на день',
      stepPick: '1. Вибір ролі',
      stepOutreach: '2. Реферал',
      stepApply: '3. Подача',
      cardOf: (index, total) => `Картка ${index} із ${total}`,
      passNote: 'Пропуск лише переходить до наступної картки — вакансія не видаляється і не ховається.',
      skipForNow: 'Пропустити',
      applyNow: 'Податися сюди',
      undoSkip: 'Попередня картка',
      swipeHint: 'Тягніть картку або клавіші ← / →',
      contactsReady: (count) => `${count} конт. LinkedIn для реферала`,
      emptyDeckTitle: 'У цьому напрямі немає активних вакансій',
      emptyDeckDesc: 'Перемкніться на «Усі» або додайте нову вакансію, щоб продовжити серію.',
      emptyAllDoneTitle: 'Усі поточні вакансії опрацьовано',
      emptyAllDoneDesc: 'Усі активні позиції вже у трекері або приховані. Оновіть живі вакансії NYC чи додайте нову.',
      emptyNoJobsTitle: 'У черзі ще немає вакансій',
      emptyNoJobsDesc: 'Оновіть живі дошки Мангеттена або додайте вакансію вручну, щоб почати Daily Grind.',
      resetPassed: 'Показати всі напрями',
      outreachTitle: 'Напишіть контакту про реферал',
      outreachDesc: 'Скопіюйте коротке повідомлення, відкрийте людину в LinkedIn і переходьте до подачі.',
      outreachEmptyTitle: (company) => `У ${company} ще немає збережених контактів`,
      outreachEmptyDesc: 'Знайдіть людей у компанії через LinkedIn із готовим повідомленням вище, додайте контакт або переходьте одразу до подачі.',
      appliedTodayEmpty: 'Сьогодні ще немає поданих заявок — оберіть вакансію, коли будете готові.',
      backToDeck: 'Обрати іншу роль',
      skipOutreach: 'Пропустити реферал',
      nextToApply: 'Далі: Резюме та подача',
      followUpTitle: (name) => `Ви вже написали ${name} у LinkedIn?`,
      followUpBody: 'Позначте контакт як «Написано», щоб не забути, і переходьте одразу до адаптації резюме.',
      yesMessagedContinue: 'Так, написано · Далі',
      yesMessagedStay: 'Так, написати ще комусь',
      notYet: 'Ще ні',
      backToOutreach: 'Назад до реферала',
      markMovedToTracker: 'Готово — У трекер',
      movedTitle: 'Переміщено до трекера',
      movedBody: (role, company) => `«${role}» у ${company} збережено в трекері зі статусом «Подано».`,
      goodJobTitle: 'Чудова робота! Денну ціль виконано!',
      goodJobSubtitle: (completed) =>
        `Ви подали ${completed} адаптованих заявок сьогодні. Можна відпочити або продовжити серію!`,
      momentumTitle: (completed, goal) => `${completed} із ${goal} виконано сьогодні`,
      momentumSubtitle: (remaining) =>
        `Чудовий темп — залишилося ${remaining} до денної цілі. За бажанням можна завершити раніше.`,
      earlyWrapTitle: 'Гарна сесія — прогрес збережено',
      earlyWrapSubtitle: (completed) =>
        completed > 0
          ? `Сьогодні подано ${completed} заявок. Усе вже збережено у вашому трекері.`
          : 'Нічого страшного — повертайтеся до Story Mode у будь-який момент.',
      nextRoleBtn: (nextNum, goal) => `Наступна роль (${nextNum} із ${goal})`,
      keepGoingBtn: 'Продовжити (+1 вакансія)',
      pushToGoal: (target) => `Підвищити ціль до ${target}`,
      viewTracker: 'Відкрити трекер',
      backToJobs: 'Назад до вакансій',
      appliedTodayList: 'Подано сьогодні',
      passStamp: 'ДАЛІ',
      applyStamp: 'ПОДАТИ',
    },
  },
};

/**
 * Returns the specific display badge for a job's track.
 * For Manager (`pm`) track roles, resolves the specific manager subtype from the job title
 * (Project Manager, Product Manager, Program Manager, or Operations Manager) so cards are easy to scan.
 */
export function getJobTrackDisplayLabel(
  job: { track: JobTrack; title: string },
  t: Dictionary
): string {
  if (job.track !== 'pm') {
    return t.tracks[job.track];
  }
  const title = (job.title || '').toLowerCase();
  if (/\bproduct\b/.test(title)) {
    return t.managerSubtypes.product;
  }
  if (/\bprogram\b/.test(title)) {
    return t.managerSubtypes.program;
  }
  if (/\b(project|scrum|delivery|implementation)\b/.test(title)) {
    return t.managerSubtypes.project;
  }
  if (/\boperations?\b/.test(title)) {
    return t.managerSubtypes.operations;
  }
  return t.tracks.pm;
}

