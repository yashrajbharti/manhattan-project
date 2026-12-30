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
  const trackSuffix =
    job.track === 'hr'
      ? 'Healthcare HR & Compliance'
      : job.track === 'pharmacy'
        ? 'Pharmaceutical Sciences & Pharmacy Operations'
        : 'Healthcare Operations & Pharma Delivery';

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
  if (matchedHighlights.length >= 2) {
    tailored.about = `${trimmedAbout}. Focused on bringing hands-on strengths in ${matchedHighlights.join(', ')} to ${job.company}.`;
  } else {
    tailored.about = `${trimmedAbout}.`;
  }

  return tailored;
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

  let opening = openingBase;
  if (options.tone === 'warm') {
    opening = `I was excited to see the ${job.title} opening at ${job.company} in ${job.neighborhood}. ${openingBase}`;
  } else if (options.tone === 'executive') {
    opening = `${openingBase} With a Master's in Pharmaceutical Sciences and hands-on U.S. healthcare compliance and project delivery experience, I am ready to contribute immediately to ${job.company}.`;
  }

  const bodyByTrack: Record<JobListing['track'], string[]> = {
    hr: [
      `At Astra True Care and Nurturing Angels, I managed day-to-day HR compliance and onboarding for home-care caregivers—including HRIS records, I-9, W-4, E-Verify, background checks, registry submissions, and certification tracking inside HHAeXchange. I also guided caregivers through the CDPAP-to-PCA transition and served as a calm, dependable first point of contact for orientation, benefits, and compliance questions.`,
      `Because my academic and early career background is in pharmacy and pharmaceutical projects (including a Master's in Pharmaceutical Sciences and hands-on work at ARGULE Pharmacy), I understand the clinical workflows and regulations behind every compliance file. That combination helps me partner effectively with both HR teams and frontline staff at ${job.company}.`,
    ],
    pharmacy: [
      `At ARGULE Pharmacy, I supported pharmacists directly with prescription processing, accurate data entry, primary and cautionary labeling, medication ordering, inventory checks, and removing out-of-date stock. Earlier, at Morion, I placed 50 over-the-counter drugs on the Compendium specialist publication and delivered a medication-dosage calculator app used by clinicians for Abbott, Servier, and Sandoz.`,
      `Paired with my Master's in Pharmaceutical Sciences (and current pharmacy diploma studies) plus two years of U.S. healthcare compliance work in HHAeXchange, I bring both scientific grounding and disciplined regulatory accuracy to ${job.company}'s pharmacy operations.`,
    ],
    pm: [
      `As a Project Manager at Morion, I delivered a medication-dosage calculator app end to end for Abbott, Servier, and Sandoz—from scoping and QA testing through ongoing maintenance—and coordinated the publication of 50 OTC drug profiles on Compendium for doctors and pharmacists. Those projects taught me how to keep clinical accuracy, stakeholder timelines, and quality assurance aligned.`,
      `In New York, I expanded into U.S. healthcare operations and compliance at Astra True Care and Nurturing Angels, keeping caregiver workforces compliant with federal and state rules (I-9, W-4, E-Verify, background checks) and guiding staff through the CDPAP-to-PCA transition in HHAeXchange. Combined with my Master's in Pharmaceutical Sciences, I can translate smoothly between clinicians, regulators, and operations teams at ${job.company}.`,
    ],
    eng: [
      `With 5+ years of full-stack software engineering experience in TypeScript, React, Node.js, and PostgreSQL, I have architected high-reliability web applications and APIs serving 120,000+ monthly active users.`,
      `I focus on clean architecture, automated testing, and measurable latency and conversion improvements, and I would welcome the opportunity to bring that engineering rigor to ${job.company}'s ${job.title} team.`,
    ],
    design: [
      `With 5+ years of product design experience across consumer and B2B platforms, I specialize in turning complex multi-step workflows into intuitive, WCAG-accessible experiences backed by user research.`,
      `From building scalable Figma design systems to running moderated usability studies, I partner closely with product and engineering to ship measurable improvements—and I am excited to contribute to ${job.company}.`,
    ],
  };

  const [para1, para2] = bodyByTrack[job.track];
  const closing =
    template.closingLine ||
    'I am based in Brooklyn with an easy commute into Manhattan, authorized to work in the U.S. without sponsorship, and would welcome the chance to discuss how my background can support your team.';
  const extra = template.customNote?.trim() ? `\n\n${template.customNote.trim()}` : '';

  const signOff =
    options.tone === 'warm'
      ? 'Warm regards,'
      : options.tone === 'executive'
        ? 'Best regards,'
        : template.signOff || 'Sincerely,';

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
    `${base.phone} | ${base.email}`,
  ].join('\n');
}

export function generateCommonQA(base: ResumeData, job: JobListing): QAItem[] {
  const langs = base.languages.map((l) => `${l.language} (${l.level})`).join(', ');
  const primarySkill = base.skills[0]?.items ?? '';
  const tools = base.skills[1]?.items ?? '';

  const whyRoleByTrack: Record<JobListing['track'], string> = {
    hr: `I have 2+ years of hands-on healthcare HR and compliance experience in New York (HRIS, I-9, W-4, E-Verify, background checks, onboarding, and HHAeXchange), plus a pharmacy background that helps me understand the clinical workforce behind the paperwork. ${job.company}'s ${job.title} role aligns closely with both.`,
    pharmacy: `This role brings together my Master's in Pharmaceutical Sciences, hands-on pharmacy technician work at ARGULE Pharmacy (prescription entry, labeling, inventory), and U.S. healthcare compliance discipline. I am especially drawn to ${job.company}'s standards and team in ${job.neighborhood}.`,
    pm: `I enjoy leading regulated healthcare and pharma initiatives where accuracy matters. At Morion I delivered a medication-dosage calculator app for Abbott, Servier, and Sandoz, and in NYC I managed compliance-critical HR workflows and transitions. I want to bring that mix of delivery and domain knowledge to ${job.company}.`,
    eng: `I enjoy building reliable, user-centric systems in TypeScript, React, and scalable backend services. ${job.company}'s ${job.title} role in ${job.neighborhood} aligns closely with my full-stack product engineering background.`,
    design: `I love simplifying complex workflows through research-backed interaction design and scalable Figma design systems. ${job.company}'s ${job.title} role in ${job.neighborhood} is a great match for my experience.`,
  };

  const challengeByTrack: Record<JobListing['track'], string> = {
    hr: `At Astra True Care, I helped guide caregivers through the CDPAP-to-PCA transition while keeping ongoing HRIS, background check, I-9, and E-Verify records compliant. By running structured orientation sessions and serving as a calm first point of contact in HHAeXchange, we kept caregivers informed and reduced documentation friction.`,
    pharmacy: `At ARGULE Pharmacy, maintaining accurate prescription entry, cautionary labeling, and timely removal of out-of-date stock required strict daily checks. Combining that workflow discipline with my later HHAeXchange compliance experience taught me to catch discrepancies early before they affect patient safety.`,
    pm: `At Morion, I coordinated stakeholders across medical, engineering, and marketing teams to deliver a medication-dosage calculator app for Abbott, Servier, and Sandoz from scoping and testing through ongoing maintenance, alongside publishing 50 OTC drugs on Compendium for doctors and pharmacists.`,
    eng: `At Metro Health Tech, we reduced booking drop-off by 28% and cut API p95 latency by 42% by profiling database queries, introducing targeted caching, and shipping an accessible React intake flow with full end-to-end test coverage.`,
    design: `At Flatiron Studio, I led a redesign of multi-step scheduling workflows by running 20+ usability sessions, consolidating 7 screens into 3, and shipping reusable WCAG AA Figma components that lifted completion by 31%.`,
  };

  return [
    {
      id: `${job.id}-qa-1`,
      question: 'Are you legally authorized to work in the U.S., and will you need sponsorship?',
      answer: `${base.workAuth} I do not require visa sponsorship now or in the future.`,
    },
    {
      id: `${job.id}-qa-2`,
      question: `Why are you interested in the ${job.title} role at ${job.company}?`,
      answer: whyRoleByTrack[job.track],
    },
    {
      id: `${job.id}-qa-3`,
      question: 'Tell us about a relevant project or compliance challenge you handled.',
      answer: challengeByTrack[job.track],
    },
    {
      id: `${job.id}-qa-4`,
      question: 'What relevant tools, systems, and skills do you bring?',
      answer: `Core focus: ${primarySkill}. Systems & tools: ${tools}.`,
    },
    {
      id: `${job.id}-qa-5`,
      question: 'Are you able to commute to Manhattan for this schedule?',
      answer: `Yes. I live in ${base.location} and can reliably commute to ${job.neighborhood} (${job.address}) for a ${job.workMode.toLowerCase()} schedule.`,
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
