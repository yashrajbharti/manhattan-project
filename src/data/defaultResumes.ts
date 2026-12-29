import type { CoverLetterTemplate, JobTrack, ResumeData } from '../types';

export const DEFAULT_RESUMES: Record<JobTrack, ResumeData> = {
  hr: {
    id: 'hr',
    label: 'HR & Compliance',
    shortLabel: 'HR',
    originalPdfPath: '/assets/aistudio/Khalkovska_Anastasiia_HR_ad09698a.pdf',
    originalPdfName: 'Khalkovska_Anastasiia_HR.pdf',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Human Resources Specialist | Healthcare HR & Compliance',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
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
    originalPdfPath: '/assets/aistudio/Khalkovska_Anastasiia_Pharmacy_e7a3908e.pdf',
    originalPdfName: 'Khalkovska_Anastasiia_Pharmacy.pdf',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Pharmaceutical Sciences Graduate | Pharmacy Technician & Pharma Operations',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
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
    originalPdfPath: '/assets/aistudio/Khalkovska_Anastasiia_Project_Manager_7c2e1bc0.pdf',
    originalPdfName: 'Khalkovska_Anastasiia_Project_Manager.pdf',
    fullName: 'Anastasiia Khalkovska',
    headline: 'Project, Product & Program Manager | Healthcare Operations & Compliance',
    location: 'Brooklyn, NY',
    phone: '347-438-7865',
    email: 'khalkovska2497@gmail.com',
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
