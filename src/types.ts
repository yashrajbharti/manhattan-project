export type JobTrack = 'hr' | 'pharmacy' | 'pm' | 'eng' | 'design';

export type AppTab = 'jobs' | 'resumes' | 'tracker';

export type JobsViewMode = 'list' | 'split' | 'map';

export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export type JobSource =
  | 'LinkedIn'
  | 'Indeed'
  | 'Greenhouse'
  | 'Lever'
  | 'Built In NYC'
  | 'Hospital Portal'
  | 'Direct';

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Screening'
  | 'Interviewing'
  | 'Offered'
  | 'Rejected'
  | 'Withdrawn';

export type CoverLetterTone = 'direct' | 'warm' | 'executive';

export type ResumeTailorStyle = 'balanced' | 'impact' | 'keywords' | 'concise';

export interface LinkedInContact {
  id: string;
  name: string;
  role: string;
  note: string;
  linkedinUrl: string;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  track: JobTrack;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  workMode: WorkMode;
  salaryRange: string;
  employmentType: string;
  source: JobSource;
  postedLabel: string;
  postedDaysAgo: number;
  applyUrl: string;
  summary: string;
  description: string[];
  requirements: string[];
  keywords: string[];
  contacts: LinkedInContact[];
  isCustom?: boolean;
}

export interface ResumeSkillGroup {
  id: string;
  label: string;
  items: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  focus: string;
  company: string;
  dates: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  degree: string;
  institution: string;
  year: string;
}

export interface ResumeLanguage {
  id: string;
  language: string;
  level: string;
}

export interface ResumeData {
  id: JobTrack;
  label: string;
  shortLabel: string;
  originalPdfPath: string;
  originalPdfName: string;
  fullName: string;
  headline: string;
  location: string;
  phone: string;
  email: string;
  linkedinUrl: string;
  workAuth: string;
  about: string;
  summary: string[];
  skills: ResumeSkillGroup[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  languages: ResumeLanguage[];
  updatedAt?: string;
}

export interface CoverLetterTemplate {
  greetingDefault: string;
  openingStyle: string;
  closingLine: string;
  signOff: string;
  customNote: string;
  updatedAt?: string;
}

export interface QAItem {
  id: string;
  question: string;
  answer: string;
  isCustom?: boolean;
}

export type FormFillCategory =
  | 'personal'
  | 'work_auth'
  | 'experience'
  | 'job_specific'
  | 'custom';

export type FormFillDynamicKey =
  | 'target_role'
  | 'desired_salary'
  | 'referral_source'
  | 'commute_answer'
  | 'track_years';

export interface FormFillField {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  category: FormFillCategory;
  dynamicFallback?: FormFillDynamicKey;
  isCustom?: boolean;
}

export interface JobWorkspaceState {
  selectedTrack: JobTrack;
  tailoredResume: ResumeData;
  isTailored: boolean;
  resumeTailorStyle?: ResumeTailorStyle;
  coverLetter: string;
  coverLetterTone: CoverLetterTone;
  hiringManager: string;
  qa: QAItem[];
  formFillOverrides?: Record<string, string>;
  contactedIds: string[];
  customContacts: LinkedInContact[];
  updatedAt: string;
}

export interface ApplicationRow {
  id: string;
  jobId?: string;
  company: string;
  role: string;
  track: JobTrack;
  status: ApplicationStatus;
  dateApplied: string;
  resumeUsed: string;
  source: string;
  salary: string;
  neighborhood: string;
  url: string;
  contact: string;
  notes: string;
}

export interface UserPreferences {
  completedOnboarding: boolean;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  selectedTracks: JobTrack[];
  targetRoles: string[];
  updatedAt?: string;
}

export const TRACK_LABELS: Record<JobTrack, string> = {
  hr: 'HR & Compliance',
  pharmacy: 'Pharmacy',
  pm: 'Manager',
  eng: 'Engineering',
  design: 'Design',
};

export const TRACK_SHORT_LABELS: Record<JobTrack, string> = {
  hr: 'HR',
  pharmacy: 'Pharmacy',
  pm: 'Manager',
  eng: 'Engineer',
  design: 'Design',
};

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Screening',
  'Interviewing',
  'Offered',
  'Rejected',
  'Withdrawn',
];

export const JOB_SOURCES: JobSource[] = [
  'LinkedIn',
  'Indeed',
  'Greenhouse',
  'Lever',
  'Built In NYC',
  'Hospital Portal',
  'Direct',
];

export const MANHATTAN_NEIGHBORHOODS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Midtown East', lat: 40.7549, lng: -73.9712 },
  { name: 'Midtown West', lat: 40.7590, lng: -73.9896 },
  { name: 'Hudson Yards', lat: 40.7536, lng: -74.0019 },
  { name: 'Upper East Side', lat: 40.7736, lng: -73.9566 },
  { name: 'Kips Bay', lat: 40.7423, lng: -73.9760 },
  { name: 'Flatiron', lat: 40.7411, lng: -73.9897 },
  { name: 'Chelsea', lat: 40.7465, lng: -74.0014 },
  { name: 'SoHo', lat: 40.7233, lng: -74.0030 },
  { name: 'Financial District', lat: 40.7075, lng: -74.0113 },
  { name: 'Union Square', lat: 40.7359, lng: -73.9911 },
  { name: 'Upper West Side', lat: 40.7870, lng: -73.9754 },
  { name: 'Washington Heights', lat: 40.8417, lng: -73.9393 },
];
