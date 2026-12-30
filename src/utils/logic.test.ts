import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_COVER_LETTER_TEMPLATE, DEFAULT_RESUMES } from '../data/defaultResumes';
import { INITIAL_APPLICATIONS, INITIAL_JOBS } from '../data/initialJobs';
import {
  findPlaceholders,
  generateCommonQA,
  generateCoverLetter,
  generateOutreachNote,
  generateQuickOutreachMessage,
  scoreTextRelevance,
  tailorResumeForJob,
} from './tailor';
import {
  applicationsToCsv,
  buildGoogleMapsUrl,
  buildManhattanJobBoardLinks,
  computeApplicationCounts,
  filterApplications,
  filterJobs,
  getInitials,
  isClosedStatus,
  resolveLinkedInContactUrl,
  sortApplications,
  sortContacts,
} from './filters';
import {
  getJobTrackDisplayLabel,
  resolveInitialLanguage,
  resolveInitialTheme,
  TRANSLATIONS,
} from './i18n';
import {
  DEFAULT_FORM_FILL_FIELDS,
  mergeFormFillDefaults,
  resolveFormFillFields,
} from './formFill';
import { ACCENT_PRESETS, getAccentThemeColor, resolveInitialAccent } from './accent';
import { parseResumeTextToData, reconstructPageLinesFromPdfItems } from './resumeParser';
import { cleanAiPlainText, parseCoverTemplateParts } from './aiClient';
import { applyResumeStyleToBase } from './tailor';
import { splitIntoTranslationChunks, translateTexts } from './translateClient';
import {
  buildStarterContacts,
  isNycLocation,
  LIVE_MANHATTAN_BOARDS,
} from './liveJobsClient';
import {
  buildGrindDeck,
  countAppliedToday,
  getDailyGrindStatus,
  getGrindEmptyReason,
  normalizeDailyGrindRecord,
} from './dailyGrind';
import {
  classifyJobTrack,
  extractSalaryRange,
  parseLinkedInJobPaste,
  stripHtmlToSections,
} from './jobParser';

test('default resumes contain concrete numbers and zero bracketed placeholders', () => {
  for (const track of ['hr', 'pharmacy', 'pm', 'eng', 'design'] as const) {
    const placeholders = findPlaceholders(DEFAULT_RESUMES[track]);
    assert.deepEqual(placeholders, [], `Unexpected placeholders in ${track}: ${placeholders.join(', ')}`);
    assert.ok(DEFAULT_RESUMES[track].summary.some((s) => /\d+/.test(s)));
  }
});

test('findPlaceholders detects bracketed placeholders when present in custom edits', () => {
  const sample = {
    ...DEFAULT_RESUMES.hr,
    summary: ['Managed [N] caregivers with [X%] compliance'],
  };
  const placeholders = findPlaceholders(sample);
  assert.ok(placeholders.includes('[N]'));
  assert.ok(placeholders.includes('[X%]'));
});

test('tailorResumeForJob clones without mutating base and prioritizes matching bullets', () => {
  const base = DEFAULT_RESUMES.pharmacy;
  const originalHeadline = base.headline;
  const originalAbout = base.about;
  const roJob = INITIAL_JOBS.find((j) => j.id === 'job-ro-ph')!;

  const tailored = tailorResumeForJob(base, roJob);
  assert.equal(base.headline, originalHeadline);
  assert.equal(base.about, originalAbout);
  assert.ok(tailored.headline.includes('Pharmacy Operations'));
  assert.ok(tailored.about.includes('Ro'));
  assert.notEqual(tailored.summary, base.summary);
});

test('scoreTextRelevance rewards multi-word phrase matches over single tokens', () => {
  const phrase = scoreTextRelevance('Managed drug information and dosing tools', ['drug information', 'tools']);
  const single = scoreTextRelevance('Managed general office tools', ['drug information', 'tools']);
  assert.ok(phrase > single);
});

test('generateCoverLetter interpolates company, role, hiring manager, and respects tone', () => {
  const job = INITIAL_JOBS.find((j) => j.id === 'job-vns-hr')!;
  const warm = generateCoverLetter(DEFAULT_RESUMES.hr, job, DEFAULT_COVER_LETTER_TEMPLATE, {
    tone: 'warm',
    hiringManager: 'Rachel Morales',
  });
  const exec = generateCoverLetter(DEFAULT_RESUMES.hr, job, DEFAULT_COVER_LETTER_TEMPLATE, {
    tone: 'executive',
  });

  assert.ok(warm.includes('Dear Rachel Morales,'));
  assert.ok(warm.includes('VNS Health'));
  assert.ok(warm.includes('HR Compliance & Onboarding Specialist'));
  assert.ok(warm.includes('Warm regards,'));
  assert.ok(exec.includes('Dear Hiring Team,'));
  assert.ok(exec.includes('Best regards,'));
});

test('generateCommonQA creates tailored portal answers referencing company and salary', () => {
  const job = INITIAL_JOBS.find((j) => j.id === 'job-pfizer-pm')!;
  const qa = generateCommonQA(DEFAULT_RESUMES.pm, job);
  assert.ok(qa.length >= 6);
  assert.ok(qa.some((item) => item.answer.includes('Pfizer')));
  assert.ok(qa.some((item) => item.answer.includes(job.salaryRange)));
  assert.ok(qa.some((item) => item.answer.includes('No Visa Sponsorship')));
});

test('generateOutreachNote and generateQuickOutreachMessage create concise self-starter referral messages under 300 chars', () => {
  for (const job of INITIAL_JOBS) {
    const sample = generateQuickOutreachMessage(job, 'John Doe');
    assert.ok(sample.length <= 300, `Sample too long (${sample.length}) for ${job.company}`);
    assert.ok(sample.includes('John'));
    assert.ok(sample.includes(job.company));
    assert.ok(/self-starter/i.test(sample));
    assert.ok(/day-to-day/i.test(sample));
    assert.ok(/referral/i.test(sample));
    assert.ok(/resume/i.test(sample));
    assert.ok(!sample.includes('—'), `Unexpected em dash in sample: ${sample}`);
  }
  const pmJob = INITIAL_JOBS.find((j) => j.id === 'job-pfizer-pm')!;
  const pmSample = generateQuickOutreachMessage(pmJob, 'John Doe');
  assert.ok(pmSample.includes('PM with 2+ years'));

  const job = INITIAL_JOBS[0];
  for (const person of job.contacts) {
    const note = generateOutreachNote(person, job, 'John Doe');
    assert.ok(note.length <= 300, `Note too long: ${note.length}`);
    assert.ok(note.includes(job.company));
    assert.ok(/referral/i.test(note));
    assert.ok(!note.includes('—'), `Unexpected em dash in note: ${note}`);
  }
});

test('filterJobs filters by track, source, search query, and hiddenIds', () => {
  const pharmacy = filterJobs(INITIAL_JOBS, {
    track: 'pharmacy',
    source: 'all',
    query: '',
    hiddenIds: [],
    showHidden: false,
  });
  assert.ok(pharmacy.length > 0);
  assert.ok(pharmacy.every((j) => j.track === 'pharmacy'));

  const hidden = filterJobs(INITIAL_JOBS, {
    track: 'all',
    source: 'all',
    query: '',
    hiddenIds: ['job-vns-hr'],
    showHidden: false,
  });
  assert.equal(hidden.length, INITIAL_JOBS.length - 1);

  const revealed = filterJobs(INITIAL_JOBS, {
    track: 'all',
    source: 'all',
    query: '',
    hiddenIds: ['job-vns-hr'],
    showHidden: true,
  });
  assert.equal(revealed.length, INITIAL_JOBS.length);

  const byQuery = filterJobs(INITIAL_JOBS, {
    track: 'all',
    source: 'all',
    query: 'hudson yards',
    hiddenIds: [],
    showHidden: false,
  });
  assert.ok(byQuery.length >= 1);
  assert.ok(byQuery.some((j) => j.company === 'Pfizer'));
});

test('INITIAL_APPLICATIONS seeds all 40 jobs as factual Saved entries and sortApplications pushes Rejected and Withdrawn to the bottom', () => {
  assert.equal(INITIAL_JOBS.length, 40);
  assert.equal(INITIAL_JOBS.filter((j) => j.track === 'hr').length, 8);
  assert.equal(INITIAL_JOBS.filter((j) => j.track === 'pharmacy').length, 8);
  assert.equal(INITIAL_JOBS.filter((j) => j.track === 'pm').length, 8);
  assert.equal(INITIAL_JOBS.filter((j) => j.track === 'eng').length, 8);
  assert.equal(INITIAL_JOBS.filter((j) => j.track === 'design').length, 8);

  const counts = computeApplicationCounts(INITIAL_APPLICATIONS);
  assert.equal(counts.Saved, INITIAL_JOBS.length);
  assert.equal(counts.total, INITIAL_JOBS.length);
  assert.equal(counts.Interviewing, 0);
  assert.equal(counts.Rejected, 0);

  const sorted = sortApplications([
    { ...INITIAL_APPLICATIONS[0], id: 'r1', status: 'Rejected' },
    { ...INITIAL_APPLICATIONS[0], id: 's1', status: 'Saved' },
    { ...INITIAL_APPLICATIONS[0], id: 'w1', status: 'Withdrawn' },
    { ...INITIAL_APPLICATIONS[0], id: 'i1', status: 'Interviewing' },
    { ...INITIAL_APPLICATIONS[0], id: 'o1', status: 'Offered' },
  ]);

  assert.deepEqual(
    sorted.map((r) => r.status),
    ['Offered', 'Interviewing', 'Saved', 'Withdrawn', 'Rejected']
  );
  assert.equal(isClosedStatus('Rejected'), true);
  assert.equal(isClosedStatus('Withdrawn'), true);
  assert.equal(isClosedStatus('Saved'), false);
});

test('filterApplications and CSV export work accurately', () => {
  const filtered = filterApplications(INITIAL_APPLICATIONS, {
    status: 'Saved',
    track: 'pm',
    query: 'pfizer',
  });
  assert.equal(filtered.length, 1);

  const csv = applicationsToCsv([
    {
      ...INITIAL_APPLICATIONS[0],
      notes: 'Called, said "great fit"',
    },
  ]);
  assert.ok(csv.startsWith('Company,Role,Track,Status'));
  assert.ok(csv.includes('"Called, said ""great fit"""'));
});

test('getInitials handles titles and credentials cleanly', () => {
  assert.equal(getInitials('Dr. Grace Lin, PharmD'), 'GL');
  assert.equal(getInitials('Rachel Morales'), 'RM');
});

test('resolveInitialTheme uses system preference by default and respects localStorage overwrite', () => {
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme('dark', false), 'dark');
});

test('resolveInitialLanguage detects Ukrainian system locale by default and respects localStorage overwrite', () => {
  assert.equal(resolveInitialLanguage(null, ['uk-UA', 'en-US']), 'uk');
  assert.equal(resolveInitialLanguage(null, ['en-US']), 'en');
  assert.equal(resolveInitialLanguage('en', ['uk-UA']), 'en');
  assert.equal(resolveInitialLanguage('uk', ['en-US']), 'uk');
  assert.equal(TRANSLATIONS.en.brandName, 'Manhattan Project');
  assert.equal(TRANSLATIONS.uk.nav.jobs, 'Вакансії');
});

test('resolveFormFillFields applies job override > saved profile default > job auto fallback', () => {
  const job = INITIAL_JOBS.find((j) => j.id === 'job-vns-hr')!;
  const base = DEFAULT_FORM_FILL_FIELDS.map((f) =>
    f.id === 'ff-street' ? { ...f, value: '123 Ocean Ave' } : { ...f }
  );

  const resolved = resolveFormFillFields(base, job, {
    'ff-salary': '$80,000 target',
  });

  const salary = resolved.find((r) => r.field.id === 'ff-salary')!;
  assert.equal(salary.source, 'job_override');
  assert.equal(salary.value, '$80,000 target');

  const source = resolved.find((r) => r.field.id === 'ff-source')!;
  assert.equal(source.source, 'job_auto');
  assert.equal(source.value, 'LinkedIn');

  const street = resolved.find((r) => r.field.id === 'ff-street')!;
  assert.equal(street.source, 'profile_default');
  assert.equal(street.value, '123 Ocean Ave');

  const zip = resolved.find((r) => r.field.id === 'ff-zip')!;
  assert.equal(zip.source, 'empty');
  assert.equal(zip.value, '');

  const merged = mergeFormFillDefaults([
    ...base,
    { id: 'ff-custom-1', label: 'License #', value: 'NY-123', placeholder: '', category: 'custom', isCustom: true },
  ]);
  assert.ok(merged.some((f) => f.id === 'ff-custom-1' && f.value === 'NY-123'));
});

test('Manager track includes Project, Product, and Program Manager roles', () => {
  assert.equal(TRANSLATIONS.en.tracks.pm, 'Manager');
  assert.equal(TRANSLATIONS.uk.tracks.pm, 'Менеджер');
  const managerJobs = INITIAL_JOBS.filter((j) => j.track === 'pm');
  assert.ok(managerJobs.some((j) => /Product Manager/i.test(j.title)));
  assert.ok(managerJobs.some((j) => /Program Manager/i.test(j.title)));
  assert.ok(managerJobs.some((j) => /Project Manager/i.test(j.title)));
});

test('sortContacts moves messaged contacts to the end stably and resolveLinkedInContactUrl builds working role search links', () => {
  const contacts = [
    { id: 'a', name: 'Alice', role: 'HR Manager, Ops', linkedinUrl: 'https://www.linkedin.com/search/results/people/?keywords=Alice' },
    { id: 'b', name: 'Bob', role: 'Recruiter', linkedinUrl: 'https://www.linkedin.com/in/bob-recruiter' },
    { id: 'c', name: 'Cara', role: 'Director', linkedinUrl: '' },
  ];

  const sorted = sortContacts(contacts, ['a']);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['b', 'c', 'a']
  );

  // Direct profile link stays untouched
  assert.equal(resolveLinkedInContactUrl(contacts[1], 'VNS Health'), 'https://www.linkedin.com/in/bob-recruiter');
  // Starter search link targets actual role + company + New York
  const roleUrl = resolveLinkedInContactUrl(contacts[0], 'VNS Health');
  assert.ok(roleUrl.includes('linkedin.com/search/results/people/?keywords='));
  assert.ok(decodeURIComponent(roleUrl).includes('HR Manager VNS Health New York'));
});

test('resolveInitialAccent defaults to purple and validates stored presets', () => {
  assert.equal(resolveInitialAccent(null), 'purple');
  assert.equal(resolveInitialAccent('invalid-color'), 'purple');
  assert.equal(resolveInitialAccent('emerald'), 'emerald');
  assert.ok(ACCENT_PRESETS.length >= 6);
});

test('Unhide copy, Google Maps link builder, and live Manhattan job board links work cleanly', () => {
  assert.equal(TRANSLATIONS.en.jobs.restore, 'Unhide');
  assert.equal(TRANSLATIONS.en.detail.restoreListing, 'Unhide listing');

  const mapUrl = buildGoogleMapsUrl('VNS Health', '220 East 42nd St, New York, NY 10017');
  assert.ok(mapUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(decodeURIComponent(mapUrl).includes('VNS Health, 220 East 42nd St'));

  const boards = buildManhattanJobBoardLinks('pharmacy');
  assert.equal(boards.length, 3);
  assert.ok(boards.every((b) => b.url.startsWith('https://')));
  assert.ok(decodeURIComponent(boards[0].url).includes('Manhattan, NY'));
  assert.ok(decodeURIComponent(boards[0].url).includes('Pharmacy'));

  // Built In NYC has no OR operator — verify clean single-role Project Manager query
  const builtinAll = buildManhattanJobBoardLinks('all').find((b) => b.name === 'Built In NYC')!;
  const builtinPm = buildManhattanJobBoardLinks('pm').find((b) => b.name === 'Built In NYC')!;
  assert.equal(builtinAll.url, 'https://www.builtinnyc.com/jobs?search=Project%20Manager');
  assert.equal(builtinPm.url, 'https://www.builtinnyc.com/jobs?search=Project%20Manager');
  assert.ok(!builtinAll.url.includes('OR'));
});

test('in-browser AI output parsing, cover letter placeholder copy, and ResumeTailorStyle presets work cleanly', () => {
  assert.ok(/company name/i.test(TRANSLATIONS.en.resumes.templateAiPlaceholder));
  assert.ok(/role/i.test(TRANSLATIONS.en.resumes.templateAiPlaceholder));
  assert.ok(/experience/i.test(TRANSLATIONS.en.resumes.templateAiPlaceholder));

  assert.equal(
    cleanAiPlainText('Here is the revised paragraph:\n"Healthcare PM with 2+ years experience."'),
    'Healthcare PM with 2+ years experience.'
  );

  const parsed = parseCoverTemplateParts(
    'OPENING: I am excited to apply for the Product Manager role at Pfizer.\nCLOSING: Based in Brooklyn and ready to start.\nSIGNOFF: Warm regards,',
    DEFAULT_COVER_LETTER_TEMPLATE
  );
  assert.equal(parsed.openingStyle, 'I am excited to apply for the Product Manager role at Pfizer.');
  assert.equal(parsed.closingLine, 'Based in Brooklyn and ready to start.');
  assert.equal(parsed.signOff, 'Warm regards,');

  const job = INITIAL_JOBS.find((j) => j.id === 'job-pfizer-pm')!;
  const concise = tailorResumeForJob(DEFAULT_RESUMES.pm, job, 'concise');
  assert.ok(concise.summary.length <= 3);
  assert.ok(concise.experience.every((e) => e.bullets.length <= 3));

  const keywordsStyled = tailorResumeForJob(DEFAULT_RESUMES.pm, job, 'keywords');
  assert.ok(/Pharma/i.test(keywordsStyled.headline));
  assert.ok(!/project manager \| project manager/i.test(keywordsStyled.headline));

  const baseConcise = applyResumeStyleToBase(DEFAULT_RESUMES.hr, 'concise');
  assert.ok(baseConcise.summary.length <= 3);
});

test('jobParser classifies tracks accurately, excludes engineers, extracts salaries, and parses LinkedIn pastes', () => {
  assert.equal(classifyJobTrack('Lead Product Manager (Clinical Workflows)'), 'pm');
  assert.equal(classifyJobTrack('HRIS Program Manager, Integrations'), 'hr');
  assert.equal(classifyJobTrack('Specialty Pharmacy Operations Coordinator'), 'pharmacy');
  assert.equal(classifyJobTrack('Senior Software Engineer, Backend'), 'eng');
  assert.equal(classifyJobTrack('UX Engineer, Google Workspace'), 'eng');
  assert.equal(classifyJobTrack('Design Engineer, Prototyping'), 'eng');
  assert.equal(classifyJobTrack('Applied AI Engineer'), 'eng');
  assert.equal(classifyJobTrack('Senior Product Designer'), 'design');
  assert.equal(classifyJobTrack('Staff UX Researcher'), 'design');
  assert.equal(classifyJobTrack('Content Designer'), 'design');
  assert.equal(classifyJobTrack('Account Executive, Enterprise'), null);

  assert.equal(extractSalaryRange('Base salary range: $115,000 - $145,000 per year'), '$115,000–$145,000');
  assert.equal(extractSalaryRange('Target comp $95K - $115K'), '$95,000–$115,000');
  assert.equal(extractSalaryRange('No comp listed'), 'See posting');

  const htmlParsed = stripHtmlToSections(
    '<p>Join our Manhattan clinical product team to deliver provider workflows.</p><ul><li>3+ years of product management experience in healthcare.</li></ul>'
  );
  assert.ok(htmlParsed.summary.includes('Manhattan clinical product team'));
  assert.equal(htmlParsed.requirements.length, 1);

  const pasted = parseLinkedInJobPaste(`
    Associate Product Manager
    Oscar Health · SoHo, New York, NY (Hybrid)
    $110,000 - $135,000 / yr
    https://www.linkedin.com/jobs/view/123456789
    Own patient onboarding workflows and cross-functional releases in Manhattan.
    • 2+ years of product or project management experience in healthcare.
  `);
  assert.equal(pasted.title, 'Associate Product Manager');
  assert.equal(pasted.company, 'Oscar Health');
  assert.equal(pasted.track, 'pm');
  assert.equal(pasted.neighborhood, 'SoHo');
  assert.equal(pasted.workMode, 'Hybrid');
  assert.equal(pasted.salaryRange, '$110,000–$135,000');
  assert.equal(pasted.source, 'LinkedIn');
  assert.equal(pasted.requirements.length, 1);
});

test('getJobTrackDisplayLabel resolves specific manager subtypes and subtitle reflects Project* note', () => {
  assert.equal(
    getJobTrackDisplayLabel({ track: 'pm', title: 'Sr. Product Manager' }, TRANSLATIONS.en),
    'Product Manager'
  );
  assert.equal(
    getJobTrackDisplayLabel({ track: 'pm', title: 'Healthcare Program Manager' }, TRANSLATIONS.en),
    'Program Manager'
  );
  assert.equal(
    getJobTrackDisplayLabel({ track: 'pm', title: 'Clinical Operations Project Manager' }, TRANSLATIONS.en),
    'Project Manager'
  );
  assert.equal(
    getJobTrackDisplayLabel({ track: 'pm', title: 'Clinical Operations Manager' }, TRANSLATIONS.en),
    'Operations Manager'
  );
  assert.equal(
    getJobTrackDisplayLabel({ track: 'hr', title: 'HR Compliance Specialist' }, TRANSLATIONS.en),
    'HR & Compliance'
  );
  assert.equal(
    TRANSLATIONS.en.jobs.subtitle,
    'Curated HR, Pharmacy, Management, Engineering, and Design roles across Manhattan. Open any role to tailor your resume, draft a cover letter, or reach out.'
  );
});

test('splitIntoTranslationChunks splits long job descriptions along sentence boundaries within limit', () => {
  const shortChunks = splitIntoTranslationChunks('Own onboarding documentation for Manhattan staff.', 420);
  assert.equal(shortChunks.length, 1);

  const longPara = [
    'We are building the next-generation healthcare operations platform in Manhattan for clinics and hospitals.',
    'You will coordinate onboarding compliance, I-9 and E-Verify audits, and state DOH licensing workflows.',
    'You will also partner closely with clinical leadership, pharmacy operations, and people partners every week.',
    'Candidates with strong organizational skills and healthcare compliance background thrive in this role.',
  ].join(' ');
  const chunks = splitIntoTranslationChunks(longPara, 220);
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 220, `chunk exceeded limit: ${chunk.length}`);
  }
  assert.equal(chunks.join(' '), longPara);
});

test('getAccentThemeColor resolves light/dark accent hex for meta theme-color and Ukraine uses UA label', () => {
  assert.equal(getAccentThemeColor('purple', 'light'), '#7C3AED');
  assert.equal(getAccentThemeColor('purple', 'dark'), '#8B5CF6');
  assert.equal(getAccentThemeColor('emerald', 'light'), '#059669');
  assert.equal(getAccentThemeColor('rose', 'dark'), '#F43F5E');
  assert.equal(TRANSLATIONS.en.detail.showUkrainian, 'Translate to UA');
  assert.equal(TRANSLATIONS.uk.detail.showUkrainian, 'Переклад (UA)');
});

test('client-side liveJobsClient validates NYC locations, board configs, and starter contacts', async () => {
  assert.equal(isNycLocation('New York, NY'), true);
  assert.equal(isNycLocation('Manhattan - Hybrid'), true);
  assert.equal(isNycLocation('Brooklyn, NY'), true);
  assert.equal(isNycLocation('Rochester, NY'), false);
  assert.equal(isNycLocation('San Francisco, CA'), false);
  assert.ok(LIVE_MANHATTAN_BOARDS.length >= 30);
  assert.ok(LIVE_MANHATTAN_BOARDS.every((b) => b.ats === 'greenhouse' || b.ats === 'ashby'));

  const contacts = buildStarterContacts('Oscar Health', 'hr', 'test-oscar');
  assert.equal(contacts.length, 2);
  assert.ok(contacts[0].linkedinUrl.includes('Oscar%20Health'));

  const sameLang = await translateTexts(['Hello Manhattan'], 'en', 'en');
  assert.deepEqual(sameLang, ['Hello Manhattan']);
});

test('Daily Grind deck moves skipped jobs to the back without hiding them and tracks daily goals accurately', () => {
  const today = '2026-12-29';
  const fresh = normalizeDailyGrindRecord({ date: '2026-12-28', goal: 5, completedJobIds: ['a'] }, today);
  assert.equal(fresh.date, today);
  assert.equal(fresh.goal, 5);
  assert.deepEqual(fresh.completedJobIds, []);

  const sameDay = normalizeDailyGrindRecord({ date: today, goal: 3, completedJobIds: ['job-1', 'job-1'] }, today);
  assert.deepEqual(sameDay.completedJobIds, ['job-1']);

  const deckInitial = buildGrindDeck(INITIAL_JOBS, {
    hiddenIds: [],
    applications: INITIAL_APPLICATIONS,
    passedIds: [],
    track: 'all',
  });
  assert.equal(deckInitial.length, INITIAL_JOBS.length);
  const firstId = deckInitial[0].id;
  const secondId = deckInitial[1].id;

  // Passing the first card moves it to the back — it is NOT deleted or hidden
  const deckAfterPass = buildGrindDeck(INITIAL_JOBS, {
    hiddenIds: [],
    applications: INITIAL_APPLICATIONS,
    passedIds: [firstId],
    track: 'all',
  });
  assert.equal(deckAfterPass.length, INITIAL_JOBS.length);
  assert.equal(deckAfterPass[0].id, secondId);
  assert.equal(deckAfterPass[deckAfterPass.length - 1].id, firstId);

  // Applying to a job removes it from the deck and increments today's count
  const appliedApps = INITIAL_APPLICATIONS.map((a) =>
    a.jobId === firstId ? { ...a, status: 'Applied' as const, dateApplied: today } : a
  );
  const deckAfterApply = buildGrindDeck(INITIAL_JOBS, {
    hiddenIds: [firstId],
    applications: appliedApps,
    passedIds: [],
    track: 'all',
  });
  assert.equal(deckAfterApply.length, INITIAL_JOBS.length - 1);
  assert.equal(deckAfterApply.some((j) => j.id === firstId), false);

  const count = countAppliedToday(
    { date: today, goal: 3, completedJobIds: [firstId] },
    appliedApps,
    today
  );
  assert.equal(count, 1);

  assert.deepEqual(getDailyGrindStatus(2, 3), {
    completed: 2,
    goal: 3,
    remaining: 1,
    goalReached: false,
    progressPct: 67,
  });
  assert.deepEqual(getDailyGrindStatus(3, 3), {
    completed: 3,
    goal: 3,
    remaining: 0,
    goalReached: true,
    progressPct: 100,
  });
  assert.deepEqual(getDailyGrindStatus(10, 3), {
    completed: 10,
    goal: 3,
    remaining: 0,
    goalReached: true,
    progressPct: 100,
  });
});

test('getGrindEmptyReason classifies no_jobs, track_empty, and all_done accurately', () => {
  assert.equal(
    getGrindEmptyReason([], { hiddenIds: [], applications: [], track: 'all' }),
    'no_jobs'
  );

  // Hide all pharmacy jobs while HR/PM jobs remain -> track_empty for pharmacy
  const pharmacyIds = INITIAL_JOBS.filter((j) => j.track === 'pharmacy').map((j) => j.id);
  assert.equal(
    getGrindEmptyReason(INITIAL_JOBS, {
      hiddenIds: pharmacyIds,
      applications: [],
      track: 'pharmacy',
    }),
    'track_empty'
  );

  // Hide all jobs -> all_done even when filtered by a specific track
  const allIds = INITIAL_JOBS.map((j) => j.id);
  assert.equal(
    getGrindEmptyReason(INITIAL_JOBS, {
      hiddenIds: allIds,
      applications: [],
      track: 'pharmacy',
    }),
    'all_done'
  );

  // Both EN and UA empty-state labels are populated
  for (const dict of [TRANSLATIONS.en, TRANSLATIONS.uk]) {
    assert.ok(dict.jobs.emptyNoneTitle.length > 0);
    assert.ok(dict.jobs.mapEmptyTitle.length > 0);
    assert.ok(dict.detail.noContactsTitle.length > 0);
    assert.ok(dict.detail.emptyQaTitle.length > 0);
    assert.ok(dict.detail.emptyFormFillTitle.length > 0);
    assert.ok(dict.grind.emptyAllDoneTitle.length > 0);
    assert.ok(dict.grind.outreachEmptyTitle('Pfizer').includes('Pfizer'));
    assert.ok(dict.resumes.sections.emptyExperience.length > 0);
  }
});

test('parseResumeTextToData converts raw resume text into structured Manhattan ResumeData format', () => {
  const sampleResume = `
Jane Smith
Senior Product Manager | Healthcare Platforms
New York, NY | 212-555-0199 | jane.smith@example.com | linkedin.com/in/janesmith

SUMMARY
Product leader with 6+ years building clinical workflow and patient-facing healthcare apps.
- Launched an EHR scheduling module used by 40+ clinics across NYC.
- Reduced patient intake drop-off by 24% through mobile-first onboarding.

SKILLS
Product: Roadmapping, A/B Testing, SQL, Figma
Compliance: HIPAA, SOC 2, Clinical Workflows

EXPERIENCE
Senior Product Manager | Oscar Health | 03/2023 - Present
- Led a cross-functional squad of 8 engineers and designers on member care navigation.
- Increased digital self-service completion by 31% year-over-year.

Product Manager | Zocdoc | 01/2020 - 02/2023
- Shipped real-time insurance verification for 15,000+ provider profiles.

EDUCATION
B.S. in Health Informatics, New York University, 2018

LANGUAGES
English (Native), Spanish (Conversational)
  `;

  const parsed = parseResumeTextToData(sampleResume, { track: 'pm' });
  assert.equal(parsed.fullName, 'Jane Smith');
  assert.equal(parsed.headline, 'Senior Product Manager | Healthcare Platforms');
  assert.equal(parsed.location, 'New York, NY');
  assert.equal(parsed.phone, '212-555-0199');
  assert.equal(parsed.email, 'jane.smith@example.com');
  assert.equal(parsed.linkedinUrl, 'https://linkedin.com/in/janesmith');
  assert.ok(parsed.about.includes('6+ years'));
  assert.equal(parsed.summary.length, 2);
  assert.equal(parsed.skills.length, 2);
  assert.equal(parsed.skills[0].label, 'Product');
  assert.equal(parsed.experience.length, 2);
  assert.equal(parsed.experience[0].role, 'Senior Product Manager');
  assert.equal(parsed.experience[0].company, 'Oscar Health');
  assert.equal(parsed.experience[0].dates, '03/2023 - Present');
  assert.equal(parsed.experience[0].bullets.length, 2);
  assert.equal(parsed.education.length, 1);
  assert.equal(parsed.education[0].year, '2018');
  assert.equal(parsed.languages.length, 2);
  assert.equal(parsed.languages[0].language, 'English');
});

test('parseResumeTextToData generalizes across company-first headers, wrapped bullets, ALL CAPS names, multi-line education, projects, and overrides fallbackName', () => {
  const realWorldResume = `
ALEX RIVERA
alex.rivera@gmail.com • (646) 555-0188 • Brooklyn, NY • github.com/alexrivera • linkedin.com/in/alexrivera

W O R K   E X P E R I E N C E
Stripe, New York, NY | Jan 2022 – Present
Senior Software Engineer
• Architected a distributed ledger pipeline processing 2.5M daily events across
  multi-region clusters with 99.99% reliability.
• Cut checkout API p95 latency by 38% through query optimization and Redis caching.

Datadog — New York, NY   06/2019 - Dec 2021
Software Engineer
- Built real-time log ingestion dashboards used by 12,000+ enterprise engineers.

PROJECTS
OpenMetrics CLI | 2023 - Present
- Open-source TypeScript observability tool with 1,800+ GitHub stars.

TECHNICAL SKILLS
Languages: TypeScript, Go, Python, SQL
Infrastructure: Kubernetes, AWS, Terraform, PostgreSQL, Redis

EDUCATION
Columbia University, New York, NY
B.S. in Computer Science, 2015 – 2019
GPA: 3.9/4.0, Magna Cum Laude

CERTIFICATIONS
AWS Solutions Architect Associate (2024)

Languages: English (Native), Spanish (Fluent)
  `;

  // Even when fallbackName is "John Doe", the extracted name "Alex Rivera" must win!
  const parsed = parseResumeTextToData(realWorldResume, {
    track: 'eng',
    fallbackName: 'John Doe',
    fallbackEmail: 'john.doe@example.com',
  });

  assert.equal(parsed.fullName, 'Alex Rivera');
  assert.equal(parsed.email, 'alex.rivera@gmail.com');
  assert.equal(parsed.phone, '(646) 555-0188');
  assert.equal(parsed.location, 'Brooklyn, NY');
  assert.equal(parsed.linkedinUrl, 'https://linkedin.com/in/alexrivera');
  assert.ok(parsed.headline.includes('Senior Software Engineer'));
  assert.ok(parsed.about.includes('Stripe'));

  // Company-first 2-line headers + trailing location stripped + wrapped bullet joined + project kept
  assert.equal(parsed.experience.length, 3);
  assert.equal(parsed.experience[0].role, 'Senior Software Engineer');
  assert.equal(parsed.experience[0].company, 'Stripe');
  assert.equal(parsed.experience[0].dates, 'Jan 2022 – Present');
  assert.equal(parsed.experience[0].bullets.length, 2);
  assert.ok(parsed.experience[0].bullets[0].includes('multi-region clusters'));
  assert.equal(parsed.experience[1].role, 'Software Engineer');
  assert.equal(parsed.experience[1].company, 'Datadog');
  assert.equal(parsed.experience[2].focus, 'Project');

  // Multi-line education grouped into 1 degree + 1 certification
  assert.equal(parsed.education.length, 2);
  assert.ok(parsed.education[0].degree.includes('B.S. in Computer Science'));
  assert.ok(parsed.education[0].degree.includes('GPA: 3.9/4.0'));
  assert.ok(parsed.education[0].institution.includes('Columbia University'));
  assert.equal(parsed.education[0].year, '2015 – 2019');
  assert.equal(parsed.education[1].degree, 'AWS Solutions Architect Associate');
  assert.equal(parsed.education[1].year, '2024');

  // Inline Languages heading parsed
  assert.equal(parsed.languages.length, 2);
  assert.equal(parsed.languages[1].language, 'Spanish');

  // Cover letter & Q&A dynamically use the uploaded candidate's real resume instead of hardcoded demo companies
  const engJob = INITIAL_JOBS.find((j) => j.track === 'eng')!;
  const letter = generateCoverLetter(parsed, engJob, DEFAULT_COVER_LETTER_TEMPLATE, {
    tone: 'executive',
  });
  assert.ok(letter.includes('Stripe'));
  assert.ok(letter.includes('Alex Rivera'));
  assert.ok(!letter.includes('Pharmaceutical Sciences'));
  assert.ok(!letter.includes('Astra True Care'));

  const qa = generateCommonQA(parsed, engJob);
  assert.ok(qa.some((item) => item.answer.includes('Stripe')));
});

test('reconstructPageLinesFromPdfItems separates two-column PDF resumes cleanly without interleaving', () => {
  const twoColItems = [
    // Full-width top header
    { str: 'TAYLOR CHEN — Senior Product Designer', x: 140, y: 740, width: 320, height: 16 },
    // Left sidebar column (x: 40..180)
    { str: 'SKILLS', x: 40, y: 620, width: 50, height: 11 },
    { str: 'Figma, Design Systems', x: 40, y: 600, width: 120, height: 10 },
    { str: 'WCAG Accessibility', x: 40, y: 580, width: 110, height: 10 },
    { str: 'EDUCATION', x: 40, y: 540, width: 70, height: 11 },
    { str: 'SVA New York, 2019', x: 40, y: 520, width: 110, height: 10 },
    // Right main column (x: 240..540)
    { str: 'EXPERIENCE', x: 240, y: 620, width: 80, height: 11 },
    { str: 'Lead Designer | Notion | 2022 - Present', x: 240, y: 600, width: 220, height: 10 },
    { str: '- Shipped unified workspace navigation.', x: 240, y: 580, width: 230, height: 10 },
    { str: 'Product Designer | Figma | 2019 - 2022', x: 240, y: 540, width: 210, height: 10 },
    { str: '- Designed multiplayer commenting flows.', x: 240, y: 520, width: 230, height: 10 },
  ];

  const lines = reconstructPageLinesFromPdfItems(twoColItems, 612, 792);
  assert.equal(lines[0], 'TAYLOR CHEN — Senior Product Designer');
  const skillsIdx = lines.indexOf('SKILLS');
  const expIdx = lines.indexOf('EXPERIENCE');
  assert.ok(skillsIdx > 0 && expIdx > skillsIdx);
  // Left column entries stay grouped before right column EXPERIENCE begins
  assert.ok(lines.indexOf('SVA New York, 2019') < expIdx);
  assert.ok(lines.indexOf('- Shipped unified workspace navigation.') > expIdx);
});

test('parseResumeTextToData handles FlowCV formatting: (+91) phones, no-space bullets, Role/Team/Company commas, mid-sentence capital wraps, CGPA, wrapped skills, and Extracurriculars', () => {
  const flowCvSample = `
Samira Patel
samira.patel@gmail.com (+91) 9876543210

About Me
UX Engineer focused on inclusive and accessible web design.

Experience
UX Engineer, Workspace, Google 01/2026 – Present
Work across frontend architecture and design systems for Google Workspace. Architect experiences across Google
Meet, including Material 3 Expressive initiatives across Chrome and the web ecosystem.

UX Lead, Open Source, Example Org 05/2022 – Present
•Authored Chrome AI Auto-Captions and wrote explainers.
•Designed Scratching
Head and Winking Shush emojis with 100% alignment to standards.

Education
Master and Bachelor of Technology, IIT (BHU) Varanasi 2023
CGPA 9.0

Skills
HTML, CSS, TypeScript, React, WCAG, User
Experience, Figma, Node

Extracurricular
•VIP invitee to Google I/O 2025 for authoring web explainers.
•Awarded Spotlight Contributor by Mozilla for documenting 300+ web APIs.
  `;

  const parsed = parseResumeTextToData(flowCvSample, {
    track: 'eng',
    fallbackName: 'John Doe',
    fallbackPhone: '212-555-0142',
  });

  assert.equal(parsed.fullName, 'Samira Patel');
  assert.equal(parsed.phone, '(+91) 9876543210');
  assert.ok(!parsed.headline.includes('9876543210'));
  assert.ok(parsed.headline.includes('UX Engineer'));
  assert.equal(parsed.experience.length, 2);
  assert.equal(parsed.experience[0].role, 'UX Engineer');
  assert.equal(parsed.experience[0].focus, 'Workspace');
  assert.equal(parsed.experience[0].company, 'Google');
  assert.equal(parsed.experience[0].bullets.length, 1);
  assert.ok(parsed.experience[0].bullets[0].includes('Google Meet'));
  assert.equal(parsed.experience[1].bullets.length, 2);
  assert.ok(!parsed.experience[1].bullets[0].startsWith('•'));
  assert.ok(parsed.experience[1].bullets[1].includes('Scratching Head'));
  assert.equal(parsed.education.length, 1);
  assert.ok(parsed.education[0].degree.includes('CGPA 9.0'));
  assert.ok(parsed.skills[0].items.includes('User Experience'));
  assert.ok(!parsed.skills[0].items.includes('User, Experience'));
  assert.equal(parsed.summary.length, 2);
  assert.ok(parsed.summary[0].includes('Google I/O 2025'));
});







