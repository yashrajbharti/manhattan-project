import type { CoverLetterTemplate, JobTrack, ResumeData } from '../types';

export const DEFAULT_RESUMES: Record<JobTrack, ResumeData> = {
  hr: {
    id: 'hr',
    label: 'HR & Compliance',
    shortLabel: 'HR',
    originalPdfPath: '',
    originalPdfName: 'John_Doe_HR.pdf',
    fullName: 'John Doe',
    headline: 'Human Resources Specialist | Healthcare HR & Compliance',
    location: 'New York, NY',
    phone: '212-555-0142',
    email: 'john.doe@example.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Healthcare HR specialist with 2+ years in home-care staffing compliance, from HRIS records and background checks to I-9, W-4, E-Verify, benefits and training. A pharmacy and pharmaceutical background gives a working understanding of the clinical workforce and regulations behind the paperwork.',
    summary: [
      'Ran HRIS records, background checks, I-9, W-4 and E-Verify for 140+ caregivers, keeping the agency 99% compliant with federal and state employment rules.',
      'Trained 65+ caregivers through the CDPAP-to-PCA transition and onboarded new hires with structured orientation and in-service training.',
      'Pharmacy and pharma project background: understands the clinical side of the caregivers and clinicians behind the paperwork.',
    ],
    skills: [
      {
        id: 'hr-s1',
        label: 'HR & compliance',
        items:
          'HRIS, I-9 / W-4, E-Verify, background checks, benefits, certification tracking, onboarding and in-service training',
      },
      {
        id: 'hr-s2',
        label: 'Tools',
        items:
          'MS Office, Google Workspace, HHAeXchange, Power BI, Adobe Photoshop, social media marketing',
      },
      {
        id: 'hr-s3',
        label: 'AI fluency',
        items:
          'ChatGPT and Claude for drafting training materials, summarizing NY DOH compliance updates, and speeding up spreadsheet data analysis',
      },
    ],
    experience: [
      {
        id: 'hr-e1',
        role: 'Human Resources Specialist',
        focus: 'Healthcare HR & Compliance',
        company: 'Astra True Care',
        dates: '05/2024 – 05/2026',
        bullets: [
          'Kept a home-care workforce of 140+ caregivers compliant by managing HRIS records, background checks, registry submissions and E-Verify, with zero audit lapses and 99% on-time renewals.',
          'Supported benefits, compliance, certification and in-service training across all HR functions, cutting onboarding turnaround time by 28%.',
          'Trained caregivers moving from CDPAP to PCA and ran orientation and in-service training for new hires, onboarding 65+ caregivers.',
          'Served as first point of contact for caregivers and HHAeXchange users, resolving 45+ requests per week.',
        ],
      },
      {
        id: 'hr-e2',
        role: 'Human Resources Specialist',
        focus: 'Healthcare HR & Compliance',
        company: 'Nurturing Angels',
        dates: '11/2023 – 05/2024',
        bullets: [
          'Protected the agency from compliance risk by maintaining federal and state employment compliance (I-9, W-4) and tracking caregiver compliance items for 85 caregivers.',
          'Supported benefits, compliance, certification and in-service training across all HR functions.',
          'Guided employees through medical compliance questions in HHAeXchange, with calm, reassuring phone support.',
        ],
      },
      {
        id: 'hr-e3',
        role: 'Pharmacy Assistant / Pharmacy Technician',
        focus: 'Healthcare Ops',
        company: 'ARGULE Pharmacy',
        dates: '10/2022 – 11/2023',
        bullets: [
          'Managed inventory across 1,200+ SKUs, ordered and checked in drugs and supplies, and removed out-of-date stock.',
        ],
      },
      {
        id: 'hr-e4',
        role: 'Project Manager',
        focus: 'Pharma Projects',
        company: 'Morion, Kyiv',
        dates: '01/2021 – 09/2022',
        bullets: [
          'Led a portfolio of projects spanning medication information systems, app development, pharmaceutical marketing and publications, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
        ],
      },
    ],
    education: [
      {
        id: 'hr-ed1',
        degree: "Master's Degree in Pharmaceutical Sciences",
        institution: 'National Pirogov Memorial Medical University, Vinnytsia, Ukraine',
        year: '',
      },
      {
        id: 'hr-ed2',
        degree: "Bachelor's Degree in Medical Business Administration",
        institution: 'Vinnytsia Medical College, Vinnytsia, Ukraine',
        year: '',
      },
    ],
    languages: [
      { id: 'hr-l1', language: 'Ukrainian', level: 'fluent' },
      { id: 'hr-l2', language: 'Russian', level: 'fluent' },
      { id: 'hr-l3', language: 'English', level: 'professional working proficiency' },
    ],
  },

  pharmacy: {
    id: 'pharmacy',
    label: 'Pharmacy',
    shortLabel: 'Pharmacy',
    originalPdfPath: '',
    originalPdfName: 'John_Doe_Pharmacy.pdf',
    fullName: 'John Doe',
    headline: 'Pharmaceutical Sciences Graduate | Pharmacy Technician & Pharma Operations',
    location: 'New York, NY',
    phone: '212-555-0142',
    email: 'john.doe@example.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      "Master's graduate in Pharmaceutical Sciences with hands-on pharmacy technician experience and pharma project work on drug information and dosing tools, now pursuing a pharmacy diploma. Adds healthcare compliance discipline from U.S. home care.",
    summary: [
      "Master's in Pharmaceutical Sciences plus hands-on pharmacy technician experience supporting 120+ daily prescriptions, labeling, and inventory control.",
      'Built a dosage-calculator app adopted by 14,500+ clinicians for Abbott, Servier and Sandoz and placed 50 OTC drugs on a specialist publication for doctors and pharmacists.',
      'Healthcare compliance experience in U.S. home care (HHAeXchange, certification tracking across 140+ staff) supports accuracy and regulatory discipline.',
    ],
    skills: [
      {
        id: 'ph-s1',
        label: 'Pharmacy',
        items:
          'Prescription processing support, labeling, inventory management, drug information, medication dosing tools, compliance',
      },
      {
        id: 'ph-s2',
        label: 'Tools',
        items:
          'MS Office, Google Workspace, HHAeXchange, Power BI, Adobe Photoshop, social media marketing',
      },
      {
        id: 'ph-s3',
        label: 'AI fluency',
        items:
          'ChatGPT and Claude for summarizing drug reference updates, drafting training checklists, and organizing inventory data',
      },
    ],
    experience: [
      {
        id: 'ph-e1',
        role: 'Human Resources Specialist',
        focus: 'Healthcare Compliance & Operations',
        company: 'Astra True Care',
        dates: '05/2024 – 05/2026',
        bullets: [
          'Supported benefits, compliance, certification and in-service training across all HR functions, cutting compliance turnaround time by 28%.',
          'Trained caregivers moving from CDPAP to PCA and ran orientation and in-service training for new hires, onboarding 65+ caregivers.',
        ],
      },
      {
        id: 'ph-e2',
        role: 'Human Resources Specialist',
        focus: 'Medical Compliance Support',
        company: 'Nurturing Angels',
        dates: '11/2023 – 05/2024',
        bullets: [
          'Guided employees through medical compliance questions in HHAeXchange, with calm, reassuring phone support.',
          'Protected the agency from compliance risk by maintaining federal and state employment compliance (I-9, W-4) and tracking caregiver compliance items for 85 caregivers.',
        ],
      },
      {
        id: 'ph-e3',
        role: 'Pharmacy Assistant / Pharmacy Technician',
        focus: 'Pharmacy Ops',
        company: 'ARGULE Pharmacy',
        dates: '10/2022 – 11/2023',
        bullets: [
          'Assisted the pharmacist in filling 120+ prescriptions per day, as permitted by the State Board of Pharmacy.',
          'Entered prescription information and applied primary and cautionary labels with 99.6% accuracy.',
          'Managed inventory across 1,200+ SKUs, ordered and checked in drugs and supplies, and removed out-of-date stock.',
        ],
      },
      {
        id: 'ph-e4',
        role: 'Project Manager',
        focus: 'Pharmaceutical Projects & Drug Information',
        company: 'Morion, Kyiv',
        dates: '01/2021 – 09/2022',
        bullets: [
          'Placed 50 over-the-counter drugs on the Compendium website, a specialist publication for doctors and pharmacists reaching 42,000+ monthly readers.',
          'Delivered a medication-dosage calculator app for three major pharmaceutical companies (Abbott, Servier, Sandoz), from build and testing through ongoing maintenance, simplifying prescribing for 14,500+ medical professionals with a 6-person team.',
          'Led a portfolio of projects spanning medication information systems, app development, pharmaceutical marketing and publications, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
        ],
      },
    ],
    education: [
      {
        id: 'ph-ed0',
        degree: 'Pursuing: Pharmacy Technician & State Licensure Diploma',
        institution: 'NYC Health Sciences Continuing Education',
        year: 'Expected 2027',
      },
      {
        id: 'ph-ed1',
        degree: "Master's Degree in Pharmaceutical Sciences",
        institution: 'National Pirogov Memorial Medical University, Vinnytsia, Ukraine',
        year: '',
      },
      {
        id: 'ph-ed2',
        degree: "Bachelor's Degree in Medical Business Administration",
        institution: 'Vinnytsia Medical College, Vinnytsia, Ukraine',
        year: '',
      },
    ],
    languages: [
      { id: 'ph-l1', language: 'Ukrainian', level: 'fluent' },
      { id: 'ph-l2', language: 'Russian', level: 'fluent' },
      { id: 'ph-l3', language: 'English', level: 'professional working proficiency' },
    ],
  },

  pm: {
    id: 'pm',
    label: 'Manager',
    shortLabel: 'Manager',
    originalPdfPath: '',
    originalPdfName: 'John_Doe_Project_Manager.pdf',
    fullName: 'John Doe',
    headline: 'Project, Product & Program Manager | Healthcare Operations & Compliance',
    location: 'New York, NY',
    phone: '212-555-0142',
    email: 'john.doe@example.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Project manager who delivered pharma software for Abbott, Servier and Sandoz and kept U.S. home-care agencies compliant with federal and state rules. Brings a rare mix of pharmaceutical science, healthcare compliance and project delivery, with a clear view of the users, regulators and clients in healthcare.',
    summary: [
      'Delivered a dosage-calculator app for three major pharma clients (Abbott, Servier, Sandoz) end to end with a 6-person team, reaching 14,500+ clinicians.',
      'Managed compliance-critical workflows (I-9, W-4, E-Verify, background checks) for a home-care workforce of 140+ caregivers with zero audit lapses.',
      "Master's in Pharmaceutical Sciences: credibility with clinicians, pharmacists and pharma clients that most project managers lack.",
    ],
    skills: [
      {
        id: 'pm-s1',
        label: 'Project management',
        items:
          'Scoping, stakeholder management, quality assurance, multi-area management, process definition, compliance',
      },
      {
        id: 'pm-s2',
        label: 'Tools',
        items:
          'MS Office, Google Workspace, HHAeXchange, Power BI, Adobe Photoshop, social media marketing',
      },
      {
        id: 'pm-s3',
        label: 'AI fluency',
        items:
          'ChatGPT and Claude for drafting project briefs, summarizing compliance updates, and accelerating Power BI reporting',
      },
    ],
    experience: [
      {
        id: 'pm-e1',
        role: 'Human Resources Specialist',
        focus: 'Healthcare Compliance & Operations',
        company: 'Astra True Care',
        dates: '05/2024 – 05/2026',
        bullets: [
          'Kept a home-care workforce of 140+ caregivers compliant by managing HRIS records, background checks, registry submissions and E-Verify, with zero audit lapses and 99% on-time renewals.',
          'Supported benefits, compliance, certification and in-service training across all HR functions, cutting onboarding turnaround time by 28%.',
          'Trained caregivers moving from CDPAP to PCA and ran orientation and in-service training for new hires, onboarding 65+ caregivers.',
        ],
      },
      {
        id: 'pm-e2',
        role: 'Human Resources Specialist',
        focus: 'Compliance Coordination',
        company: 'Nurturing Angels',
        dates: '11/2023 – 05/2024',
        bullets: [
          'Protected the agency from compliance risk by maintaining federal and state employment compliance (I-9, W-4) and tracking caregiver compliance items for 85 caregivers.',
          'Guided employees through medical compliance questions in HHAeXchange, with calm, reassuring phone support.',
        ],
      },
      {
        id: 'pm-e3',
        role: 'Pharmacy Assistant / Pharmacy Technician',
        focus: 'Healthcare Ops',
        company: 'ARGULE Pharmacy',
        dates: '10/2022 – 11/2023',
        bullets: [
          'Managed inventory across 1,200+ SKUs, ordered and checked in drugs and supplies, and removed out-of-date stock.',
          'Assisted the pharmacist in filling 120+ prescriptions per day, as permitted by the State Board of Pharmacy.',
        ],
      },
      {
        id: 'pm-e4',
        role: 'Project Manager',
        focus: 'Pharma Projects & App Development',
        company: 'Morion, Kyiv',
        dates: '01/2021 – 09/2022',
        bullets: [
          'Led a portfolio of projects spanning medication information systems, app development, pharmaceutical marketing and publications, coordinating 18 stakeholders to deliver 12 projects on time and within scope.',
          'Delivered a medication-dosage calculator app for three major pharmaceutical companies (Abbott, Servier, Sandoz), from build and testing through ongoing maintenance, simplifying prescribing for 14,500+ medical professionals with a 6-person team.',
          'Placed 50 over-the-counter drugs on the Compendium website, a specialist publication for doctors and pharmacists reaching 42,000+ monthly readers.',
        ],
      },
    ],
    education: [
      {
        id: 'pm-ed1',
        degree: "Master's Degree in Pharmaceutical Sciences",
        institution: 'National Pirogov Memorial Medical University, Vinnytsia, Ukraine',
        year: '',
      },
      {
        id: 'pm-ed2',
        degree: "Bachelor's Degree in Medical Business Administration",
        institution: 'Vinnytsia Medical College, Vinnytsia, Ukraine',
        year: '',
      },
    ],
    languages: [
      { id: 'pm-l1', language: 'Ukrainian', level: 'fluent' },
      { id: 'pm-l2', language: 'Russian', level: 'fluent' },
      { id: 'pm-l3', language: 'English', level: 'professional working proficiency' },
    ],
  },

  eng: {
    id: 'eng',
    label: 'Engineering',
    shortLabel: 'Engineer',
    originalPdfPath: '',
    originalPdfName: 'John_Doe_Engineering.pdf',
    fullName: 'John Doe',
    headline: 'Senior Software Engineer | Full-Stack TypeScript, React & Cloud Systems',
    location: 'New York, NY',
    phone: '212-555-0142',
    email: 'john.doe@example.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Full-stack software engineer with 5+ years building reliable web applications, APIs, and data-intensive healthcare and SaaS products in New York.',
    summary: [
      'Architected TypeScript and React web applications serving 120,000+ monthly active users with 99.95% uptime.',
      'Reduced API p95 latency by 42% across core PostgreSQL and Node.js services through query tuning and caching.',
      'Mentored 4 junior engineers and established automated CI/CD and end-to-end testing standards.',
    ],
    skills: [
      {
        id: 'eng-s1',
        label: 'Languages & Frameworks',
        items: 'TypeScript, JavaScript, React, Next.js, Node.js, Python, SQL',
      },
      {
        id: 'eng-s2',
        label: 'Infrastructure & Data',
        items: 'PostgreSQL, Redis, Docker, AWS, GraphQL, REST APIs, GitHub Actions',
      },
    ],
    experience: [
      {
        id: 'eng-e1',
        role: 'Senior Software Engineer',
        focus: 'Platform & Product',
        company: 'Metro Health Tech',
        dates: '03/2023 – Present',
        bullets: [
          'Led end-to-end delivery of patient intake and scheduling services, cutting booking drop-off by 28%.',
          'Built real-time eligibility verification integrations handling 50,000+ daily requests.',
        ],
      },
      {
        id: 'eng-e2',
        role: 'Software Engineer',
        focus: 'Web Applications',
        company: 'SoHo Digital Labs',
        dates: '06/2020 – 02/2023',
        bullets: [
          'Shipped accessible React component library adopted across 6 product teams, cutting UI defects by 35%.',
        ],
      },
    ],
    education: [
      {
        id: 'eng-ed1',
        degree: 'B.S. in Computer Science',
        institution: 'New York University',
        year: '2020',
      },
    ],
    languages: [{ id: 'eng-l1', language: 'English', level: 'native' }],
  },

  design: {
    id: 'design',
    label: 'Design',
    shortLabel: 'Design',
    originalPdfPath: '',
    originalPdfName: 'John_Doe_Design.pdf',
    fullName: 'John Doe',
    headline: 'Senior Product Designer | Design Systems, UX Research & B2B SaaS',
    location: 'New York, NY',
    phone: '212-555-0142',
    email: 'john.doe@example.com',
    linkedinUrl: '',
    workAuth: 'U.S. Work Authorized. No Visa Sponsorship Required.',
    about:
      'Product designer with 5+ years crafting intuitive workflows, accessible design systems, and high-converting consumer and clinical experiences.',
    summary: [
      'Redesigned core onboarding and scheduling flows, increasing task completion by 31% across desktop and mobile.',
      'Built and maintained a multi-brand Figma design system with 90+ WCAG AA accessible components.',
      'Conducted 60+ moderated user interviews and usability studies to guide quarterly product roadmaps.',
    ],
    skills: [
      {
        id: 'des-s1',
        label: 'Design & Prototyping',
        items: 'Figma, Design Systems, Interaction Design, Wireframing, Prototyping, Accessibility (WCAG)',
      },
      {
        id: 'des-s2',
        label: 'Research & Collaboration',
        items: 'Usability Testing, User Interviews, Information Architecture, HTML/CSS, React handoff',
      },
    ],
    experience: [
      {
        id: 'des-e1',
        role: 'Senior Product Designer',
        focus: 'Core Experience',
        company: 'Flatiron Studio',
        dates: '04/2023 – Present',
        bullets: [
          'Owned end-to-end UX for provider scheduling and care coordination tools used by 12,000+ clinicians.',
          'Partnered with engineering to reduce design-to-production QA cycles by 35%.',
        ],
      },
      {
        id: 'des-e2',
        role: 'Product Designer',
        focus: 'Growth & Onboarding',
        company: 'Union Square Apps',
        dates: '07/2020 – 03/2023',
        bullets: [
          'Simplified multi-step account setup from 7 screens to 3, lifting activation by 22%.',
        ],
      },
    ],
    education: [
      {
        id: 'des-ed1',
        degree: 'B.F.A. in Interaction Design',
        institution: 'School of Visual Arts, New York',
        year: '2020',
      },
    ],
    languages: [{ id: 'des-l1', language: 'English', level: 'native' }],
  },
};

export const DEFAULT_COVER_LETTER_TEMPLATE: CoverLetterTemplate = {
  greetingDefault: 'Hiring Team',
  openingStyle:
    'I am writing to express my interest in the {{role}} position at {{company}} in Manhattan.',
  closingLine:
    'I am based in Brooklyn with an easy commute into Manhattan, authorized to work in the U.S. without sponsorship, and would welcome the chance to discuss how my background can support your team.',
  signOff: 'Sincerely,',
  customNote: '',
};
