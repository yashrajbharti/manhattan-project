import type {
  CoverLetterTemplate,
  CoverLetterTone,
  JobListing,
  LinkedInContact,
  QAItem,
  ResumeData,
  ResumeTailorStyle,
} from '../types';

const PLACEHOLDER_REGEX = /\[[^\]]+\]/g;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have',
  'across', 'into', 'our', 'are', 'you', 'all', 'and', 'plus', 'strong', 'work',
  'role', 'team', 'years', 'year', 'new', 'york', 'manhattan', 'nyc', 'preferred',
  'experience', 'skills', 'ability', 'support', 'using', 'based', 'high', 'other',
]);

export function findPlaceholders(resume: ResumeData): string[] {
  const found = new Set<string>();
  const scan = (text: string) => {
    const matches = text.match(PLACEHOLDER_REGEX);
    if (!matches) return;
    for (const m of matches) {
      found.add(m.trim());
    }
  };

  scan(resume.headline);
  scan(resume.about);
  resume.summary.forEach(scan);
  resume.skills.forEach((s) => {
    scan(s.label);
    scan(s.items);
  });
  resume.experience.forEach((e) => {
    scan(e.role);
    scan(e.focus);
    scan(e.company);
    scan(e.dates);
    e.bullets.forEach(scan);
  });
  resume.education.forEach((ed) => {
    scan(ed.degree);
    scan(ed.institution);
    scan(ed.year);
  });
  resume.languages.forEach((l) => {
    scan(l.language);
    scan(l.level);
  });

  return Array.from(found);
}

export function extractJobKeywords(job: JobListing): string[] {
  const set = new Set<string>();
  for (const kw of job.keywords) {
    const cleaned = kw.trim().toLowerCase();
    if (cleaned.length >= 2) set.add(cleaned);
  }
  const blob = [job.title, job.summary, ...job.requirements].join(' ').toLowerCase();
  const tokens = blob.match(/[a-z0-9][a-z0-9-]{2,}/g) ?? [];
  for (const tok of tokens) {
    if (!STOP_WORDS.has(tok) && !/^\d+$/.test(tok)) {
      set.add(tok);
    }
  }
  return Array.from(set);
}

export function scoreTextRelevance(text: string, keywords: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (!kw) continue;
    if (kw.includes(' ')) {
      if (lower.includes(kw)) score += 3;
    } else if (lower.includes(kw)) {
      score += 1;
    }
  }
  return score;
}

function scoreMetricImpact(text: string): number {
  let bonus = 0;
  if (/\d+\s*%/.test(text)) bonus += 4;
  if (/\d+\+/.test(text)) bonus += 3;
  if (/\bzero\b|\b100%\b|\b99%\b|\baudit|\breduced|\bcut|\bdelivered|\bsaved/i.test(text)) {
    bonus += 3;
  }
  if (/\b\d[\d,]*\b/.test(text)) bonus += 2;
  return bonus;
}

function stableSortByStyle(
  items: string[],
  keywords: string[],
  style: ResumeTailorStyle,
  exactJobKeywords: string[] = []
): string[] {
  return items
    .map((text, index) => {
      const rel = scoreTextRelevance(text, keywords);
      const exactBonus =
        style === 'keywords' ? scoreTextRelevance(text, exactJobKeywords) * 2 : 0;
      const impactBonus = style === 'impact' ? scoreMetricImpact(text) : 0;
      const conciseBonus = style === 'concise' && text.length <= 145 ? 1 : 0;
      return { text, index, score: rel + exactBonus + impactBonus + conciseBonus };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index))
    .map((item) => item.text);
}

export function cloneResume(resume: ResumeData): ResumeData {
  return {
    ...resume,
    summary: [...resume.summary],
    skills: resume.skills.map((s) => ({ ...s })),
    experience: resume.experience.map((e) => ({ ...e, bullets: [...e.bullets] })),
    education: resume.education.map((ed) => ({ ...ed })),
    languages: resume.languages.map((l) => ({ ...l })),
  };
}

export function applyResumeStyleToBase(
  base: ResumeData,
  style: ResumeTailorStyle
): ResumeData {
  const next = cloneResume(base);
  const skillTokens = next.skills
    .flatMap((s) => s.items.split(/[,/]/))
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 3);

  next.summary = stableSortByStyle(next.summary, skillTokens, style, skillTokens);
  next.experience = next.experience.map((exp) => {
    const sorted = stableSortByStyle(exp.bullets, skillTokens, style, skillTokens);
    return {
      ...exp,
      bullets: style === 'concise' ? sorted.slice(0, 3) : sorted,
    };
  });
  if (style === 'concise' && next.summary.length > 3) {
    next.summary = next.summary.slice(0, 3);
  }
  return next;
}

export function tailorResumeForJob(
  base: ResumeData,
  job: JobListing,
  style: ResumeTailorStyle = 'balanced'
): ResumeData {
  const tailored = cloneResume(base);
  const keywords = extractJobKeywords(job);
  const exactKeywords = job.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean);

  // Refine headline to align cleanly with target role while preserving truthfulness
  const roleShort = job.title.split(',')[0].trim();
  const trackSuffixByTrack: Record<JobListing['track'], string> = {
    hr: 'HR Operations & Compliance',
    pharmacy: 'Pharmacy Operations & Clinical Accuracy',
    pm: 'Program, Product & Operations Delivery',
    eng: 'Software Engineering & Scalable Systems',
    design: 'Product Design & User Experience',
  };
  const baseFocus = base.headline.includes('|')
    ? base.headline.split('|').slice(1).join('|').trim()
    : '';
  const trackSuffix = baseFocus || trackSuffixByTrack[job.track];

  const roleLower = roleShort.toLowerCase();
  const distinctKeywords = job.keywords
    .filter((k) => !roleLower.includes(k.trim().toLowerCase()))
    .slice(0, 2)
    .map((k) =>
      k
        .trim()
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length <= 5 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ')
    );
  const topExact = distinctKeywords.join(' · ');
  tailored.headline =
    style === 'keywords' && topExact
      ? `${roleShort} | ${topExact}`
      : `${roleShort} | ${trackSuffix}`;

  // Sort summary bullets according to selected focus style
  const sortedSummary = stableSortByStyle(tailored.summary, keywords, style, exactKeywords);
  tailored.summary = style === 'concise' ? sortedSummary.slice(0, 3) : sortedSummary;

  // Keep chronological experience order, but prioritize the strongest bullets within each role
  tailored.experience = tailored.experience.map((exp) => {
    const sorted = stableSortByStyle(exp.bullets, keywords, style, exactKeywords);
    return {
      ...exp,
      bullets: style === 'concise' ? sorted.slice(0, 3) : sorted,
    };
  });

  // Append a concise, truthful bridge clause to About if company/role isn't already mentioned
  const matchedHighlights = job.keywords
    .filter((kw) => {
      const fullBase = [
        base.about,
        ...base.summary,
        ...base.skills.map((s) => s.items),
        ...base.experience.flatMap((e) => e.bullets),
      ]
        .join(' ')
        .toLowerCase();
      return fullBase.includes(kw.toLowerCase());
    })
    .slice(0, 3);

  const trimmedAbout = base.about.trim().replace(/\.$/, '');
  if (trimmedAbout) {
    if (matchedHighlights.length >= 2) {
      tailored.about = `${trimmedAbout}. Focused on bringing hands-on strengths in ${matchedHighlights.join(', ')} to ${job.company}.`;
    } else {
      tailored.about = `${trimmedAbout}.`;
    }
  } else if (matchedHighlights.length >= 2) {
    tailored.about = `Focused on bringing hands-on strengths in ${matchedHighlights.join(', ')} to the ${job.title} role at ${job.company}.`;
  }

  return tailored;
}

function rankExperiencesForJob(base: ResumeData, job: JobListing) {
  const keywords = extractJobKeywords(job);
  return base.experience
    .map((exp, index) => {
      const sortedBullets = stableSortByStyle(exp.bullets, keywords, 'balanced', job.keywords);
      const relevance =
        scoreTextRelevance(`${exp.role} ${exp.focus} ${exp.company}`, keywords) * 2 +
        sortedBullets.slice(0, 2).reduce((sum, b) => sum + scoreTextRelevance(b, keywords), 0);
      return { exp: { ...exp, bullets: sortedBullets }, index, relevance };
    })
    .sort((a, b) => (b.relevance !== a.relevance ? b.relevance - a.relevance : a.index - b.index))
    .map((item) => item.exp);
}

function lowerFirstClause(text: string): string {
  const clean = text.trim().replace(/\.$/, '');
  if (!clean) return '';
  // Preserve acronyms (e.g. "HRIS", "SQL", "API") at start
  if (/^[A-Z]{2,}\b/.test(clean)) return clean;
  return clean.charAt(0).toLowerCase() + clean.slice(1);
}

export function generateCoverLetter(
  base: ResumeData,
  job: JobListing,
  template: CoverLetterTemplate,
  options: { tone: CoverLetterTone; hiringManager?: string }
): string {
  const manager = options.hiringManager?.trim() || template.greetingDefault || 'Hiring Team';
  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const openingBase = (
    template.openingStyle ||
    'I am writing to express my interest in the {{role}} position at {{company}} in Manhattan.'
  )
    .replace(/\{\{role\}\}/g, job.title)
    .replace(/\{\{company\}\}/g, job.company);

  const rankedExp = rankExperiencesForJob(base, job);
  const topExp = rankedExp[0];
  const secondExp = rankedExp[1];
  const primarySkills = base.skills
    .slice(0, 2)
    .map((s) => s.items)
    .filter(Boolean)
    .join('; ');
  const topEdu = base.education[0];
  const locationLabel = base.location?.trim() || 'the New York area';

  let opening = openingBase;
  if (options.tone === 'warm') {
    opening = `I was excited to see the ${job.title} opening at ${job.company} in ${job.neighborhood}. ${openingBase}`;
  } else if (options.tone === 'executive') {
    const headlineSummary = base.headline?.trim()
      ? `Bringing a track record in ${base.headline.split('|').pop()?.trim() || base.headline.trim()}`
      : 'Bringing a track record of measurable execution';
    opening = `${openingBase} ${headlineSummary}, I am ready to contribute immediately to ${job.company}.`;
  }

  let para1 = '';
  if (topExp) {
    const highlight1 = topExp.bullets[0] ? lowerFirstClause(topExp.bullets[0]) : '';
    const highlight2 = topExp.bullets[1] ? lowerFirstClause(topExp.bullets[1]) : '';
    const roleAtCompany = topExp.company
      ? `As a ${topExp.role} at ${topExp.company}`
      : `In my role as ${topExp.role}`;
    if (highlight1 && highlight2) {
      para1 = `${roleAtCompany}, I ${highlight1}. In addition, I ${highlight2}.`;
    } else if (highlight1) {
      para1 = `${roleAtCompany}, I ${highlight1}, aligning closely with what ${job.company} is looking for in a ${job.title}.`;
    } else {
      para1 = `${roleAtCompany}, I delivered core initiatives relevant to the ${job.title} role at ${job.company}.`;
    }
  } else if (base.about.trim()) {
    para1 = base.about.trim();
  } else {
    para1 = `My background aligns closely with the ${job.title} responsibilities at ${job.company}, with a focus on quality execution and cross-functional collaboration.`;
  }

  let para2 = '';
  if (secondExp && secondExp.bullets[0]) {
    const secondClause = lowerFirstClause(secondExp.bullets[0]);
    const roleRef = secondExp.company
      ? `Previously as ${secondExp.role} at ${secondExp.company}`
      : `Previously as ${secondExp.role}`;
    const eduClause = topEdu?.degree ? ` Paired with my ${topEdu.degree},` : '';
    para2 = `${roleRef}, I ${secondClause}.${eduClause} I bring hands-on strengths across ${primarySkills || 'core team workflows'} that translate directly to ${job.company}'s team in ${job.neighborhood}.`;
  } else if (primarySkills) {
    const eduClause = topEdu?.degree
      ? ` Combined with my ${topEdu.degree}${topEdu.institution ? ` (${topEdu.institution})` : ''},`
      : '';
    para2 = `My core toolkit includes ${primarySkills}.${eduClause} I look forward to applying this experience to support ${job.company}'s goals in ${job.neighborhood}.`;
  } else {
    para2 = `I would welcome the opportunity to bring my skills, adaptability, and focus on results to ${job.company}'s ${job.title} team.`;
  }

  const defaultClosing = `I am based in ${locationLabel} with an easy commute to ${job.neighborhood}, ${
    base.workAuth ? base.workAuth.replace(/\.$/, '') : 'authorized to work in the U.S.'
  }, and would welcome the chance to discuss how my background can support your team.`;
  const closing = template.closingLine?.trim() || defaultClosing;
  const extra = template.customNote?.trim() ? `\n\n${template.customNote.trim()}` : '';

  const signOff =
    options.tone === 'warm'
      ? 'Warm regards,'
      : options.tone === 'executive'
        ? 'Best regards,'
        : template.signOff || 'Sincerely,';

  const contactLine = [base.phone, base.email].filter((p) => p?.trim()).join(' | ');

  return [
    today,
    `${job.company} — ${job.neighborhood}, New York, NY`,
    '',
    `Dear ${manager},`,
    '',
    opening,
    '',
    para1,
    '',
    para2,
    '',
    `${closing}${extra}`,
    '',
    signOff,
    base.fullName,
    contactLine,
  ]
    .filter((line, idx, arr) => !(idx === arr.length - 1 && !line))
    .join('\n');
}

export function generateCommonQA(base: ResumeData, job: JobListing): QAItem[] {
  const langs =
    base.languages.length > 0
      ? base.languages.map((l) => `${l.language} (${l.level})`).join(', ')
      : 'English';
  const primarySkill = base.skills[0]?.items ?? '';
  const tools = base.skills[1]?.items ?? '';
  const rankedExp = rankExperiencesForJob(base, job);
  const topExp = rankedExp[0];

  const aboutSummary = base.about.trim() || base.headline.trim();
  const whyRole = aboutSummary
    ? `${aboutSummary.replace(/\.$/, '')}. ${job.company}'s ${job.title} role in ${job.neighborhood} aligns closely with my background and the impact I want to deliver next.`
    : `${job.company}'s ${job.title} role in ${job.neighborhood} matches my experience and core strengths in ${primarySkill || job.track}.`;

  const challengeAnswer = topExp
    ? `At ${topExp.company || 'my recent organization'} (${topExp.role}), I ${lowerFirstClause(
        topExp.bullets[0] || 'led key team workflows and delivered measurable improvements'
      )}.${topExp.bullets[1] ? ` I also ${lowerFirstClause(topExp.bullets[1])}.` : ''}`
    : base.summary[0]
      ? base.summary[0]
      : `I regularly coordinate cross-functional priorities, identify workflow bottlenecks early, and deliver reliable outcomes under tight timelines.`;

  const skillsAnswer = [
    primarySkill ? `Core focus: ${primarySkill}.` : '',
    tools ? `Systems & tools: ${tools}.` : '',
  ]
    .filter(Boolean)
    .join(' ') || 'Adaptable across modern team tools and domain workflows.';

  return [
    {
      id: `${job.id}-qa-1`,
      question: 'Are you legally authorized to work in the U.S., and will you need sponsorship?',
      answer: `${base.workAuth || 'U.S. Work Authorized.'} I do not require visa sponsorship now or in the future.`,
    },
    {
      id: `${job.id}-qa-2`,
      question: `Why are you interested in the ${job.title} role at ${job.company}?`,
      answer: whyRole,
    },
    {
      id: `${job.id}-qa-3`,
      question: 'Tell us about a relevant project or challenge you handled.',
      answer: challengeAnswer,
    },
    {
      id: `${job.id}-qa-4`,
      question: 'What relevant tools, systems, and skills do you bring?',
      answer: skillsAnswer,
    },
    {
      id: `${job.id}-qa-5`,
      question: 'Are you able to commute to Manhattan for this schedule?',
      answer: `Yes. I live in ${base.location || 'the New York metro area'} and can reliably commute to ${job.neighborhood} (${job.address}) for a ${job.workMode.toLowerCase()} schedule.`,
    },
    {
      id: `${job.id}-qa-6`,
      question: 'What are your salary expectations?',
      answer: `I am targeting a base salary within the posted range of ${job.salaryRange}, depending on total compensation, benefits, and scope of the role.`,
    },
    {
      id: `${job.id}-qa-7`,
      question: 'What languages do you speak?',
      answer: langs,
    },
  ];
}

function getTrackRolePitch(track: JobListing['track']): string {
  if (track === 'hr') return 'an HR & compliance specialist with 2+ years of experience';
  if (track === 'pharmacy') return 'a pharmacy operations specialist with 2+ years of experience';
  if (track === 'eng') return 'a software engineer with full-stack experience';
  if (track === 'design') return 'a product designer focused on UX and design systems';
  return 'a PM with 2+ years of experience';
}

export function generateQuickOutreachMessage(
  job: JobListing,
  candidateName: string,
  recipientFirstName?: string
): string {
  const senderFirst = (candidateName || 'John').trim().split(/\s+/)[0] || 'John';
  const greeting = recipientFirstName ? `Hi ${recipientFirstName},` : 'Hi!';
  const pitch = getTrackRolePitch(job.track);
  const full = `${greeting} I'm ${senderFirst}, ${pitch} and a self-starter. I'd love to hear about your day-to-day at ${job.company} and see if you'd be open to a referral. Happy to share my resume and background!`;
  if (full.length <= 300) return full;
  const compact = `${greeting} I'm ${senderFirst}, ${pitch} & a self-starter. Would love to hear your day-to-day at ${job.company} and see if you're open to a referral. Happy to share my resume!`;
  return compact.length <= 300 ? compact : `${compact.slice(0, 297)}...`;
}

export function generateOutreachNote(
  person: LinkedInContact,
  job: JobListing,
  candidateName: string
): string {
  const firstName = person.name.replace(/^Dr\.\s+/i, '').split(' ')[0];
  return generateQuickOutreachMessage(job, candidateName, firstName);
}

export function resumeToPlainText(resume: ResumeData): string {
  const lines: string[] = [
    resume.fullName,
    resume.headline,
    `${resume.location} | ${resume.phone} | ${resume.email}`,
    resume.workAuth,
    '',
    'ABOUT',
    resume.about,
    '',
    'SUMMARY',
    ...resume.summary.map((b) => `• ${b}`),
    '',
    'SKILLS',
    ...resume.skills.map((s) => `${s.label}: ${s.items}`),
    '',
    'EXPERIENCE',
    ...resume.experience.flatMap((e) => [
      `${e.role} | ${e.focus}, ${e.company} (${e.dates})`,
      ...e.bullets.map((b) => `• ${b}`),
      '',
    ]),
    'EDUCATION',
    ...resume.education.map((ed) =>
      `${ed.degree}, ${ed.institution}${ed.year ? ` (${ed.year})` : ''}`
    ),
    '',
    'LANGUAGES',
    resume.languages.map((l) => `${l.language} (${l.level})`).join('   '),
  ];
  return lines.join('\n').trim();
}
