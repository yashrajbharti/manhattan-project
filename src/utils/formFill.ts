import type { FormFillField, JobListing } from '../types';

export const DEFAULT_FORM_FILL_FIELDS: FormFillField[] = [
  {
    id: 'ff-full-name',
    label: 'Full legal name',
    value: 'Anastasiia Khalkovska',
    placeholder: 'Full legal name',
    category: 'personal',
  },
  {
    id: 'ff-email',
    label: 'Email address',
    value: 'khalkovska2497@gmail.com',
    placeholder: 'you@example.com',
    category: 'personal',
  },
  {
    id: 'ff-phone',
    label: 'Phone number',
    value: '347-438-7865',
    placeholder: '347-000-0000',
    category: 'personal',
  },
  {
    id: 'ff-street',
    label: 'Street address',
    value: '',
    placeholder: 'Add your street & apartment (saved locally)',
    category: 'personal',
  },
  {
    id: 'ff-city-state',
    label: 'City & State',
    value: 'Brooklyn, NY',
    placeholder: 'Brooklyn, NY',
    category: 'personal',
  },
  {
    id: 'ff-zip',
    label: 'ZIP / Postal code',
    value: '',
    placeholder: 'Add Brooklyn ZIP code (e.g. 11225)',
    category: 'personal',
  },
  {
    id: 'ff-linkedin',
    label: 'LinkedIn URL',
    value: '',
    placeholder: 'https://linkedin.com/in/...',
    category: 'personal',
  },
  {
    id: 'ff-work-auth',
    label: 'Authorized to work in the U.S.?',
    value: 'Yes — U.S. Work Authorized',
    placeholder: 'Yes / No',
    category: 'work_auth',
  },
  {
    id: 'ff-visa',
    label: 'Will you now or in the future require visa sponsorship?',
    value: 'No — No Visa Sponsorship Required',
    placeholder: 'No',
    category: 'work_auth',
  },
  {
    id: 'ff-education',
    label: 'Highest level of education',
    value: "Master's Degree in Pharmaceutical Sciences — National Pirogov Memorial Medical University",
    placeholder: 'Degree & school',
    category: 'experience',
  },
  {
    id: 'ff-recent-employer',
    label: 'Current / most recent employer & title',
    value: 'Astra True Care — Human Resources Specialist (05/2024 – 05/2026)',
    placeholder: 'Company — Title',
    category: 'experience',
  },
  {
    id: 'ff-languages',
    label: 'Languages spoken',
    value: 'Ukrainian (Fluent), Russian (Fluent), English (Professional working proficiency)',
    placeholder: 'Languages',
    category: 'experience',
  },
  {
    id: 'ff-years',
    label: 'Relevant years of experience',
    value: '',
    placeholder: 'Auto-filled by track if blank',
    category: 'experience',
    dynamicFallback: 'track_years',
  },
  {
    id: 'ff-start-date',
    label: 'Earliest start date / notice period',
    value: '2 weeks notice (flexible)',
    placeholder: 'e.g. Immediate / 2 weeks',
    category: 'job_specific',
  },
  {
    id: 'ff-salary',
    label: 'Desired salary / compensation',
    value: '',
    placeholder: 'Auto-uses job range when blank',
    category: 'job_specific',
    dynamicFallback: 'desired_salary',
  },
  {
    id: 'ff-commute',
    label: 'Able to commute to Manhattan office?',
    value: '',
    placeholder: 'Auto-uses job neighborhood & schedule',
    category: 'job_specific',
    dynamicFallback: 'commute_answer',
  },
  {
    id: 'ff-source',
    label: 'How did you hear about this position?',
    value: '',
    placeholder: 'Auto-uses listing source when blank',
    category: 'job_specific',
    dynamicFallback: 'referral_source',
  },
];

export type FormFillValueSource = 'job_override' | 'profile_default' | 'job_auto' | 'empty';

export interface ResolvedFormFillField {
  field: FormFillField;
  value: string;
  source: FormFillValueSource;
  fallbackValue: string;
}

export function computeJobAutoValue(
  field: FormFillField,
  job: JobListing,
  allFields: FormFillField[]
): string {
  if (!field.dynamicFallback) return '';
  switch (field.dynamicFallback) {
    case 'desired_salary':
      return job.salaryRange && job.salaryRange !== 'Not listed'
        ? `${job.salaryRange} (open to discuss based on total compensation)`
        : 'Open to discuss based on role scope and benefits';
    case 'referral_source':
      return job.source || 'Company Careers Page';
    case 'target_role':
      return job.title;
    case 'commute_answer': {
      const city =
        allFields.find((f) => f.id === 'ff-city-state')?.value.trim() || 'Brooklyn, NY';
      return `Yes — commuting from ${city} to ${job.neighborhood} (${job.workMode})`;
    }
    case 'track_years':
      if (job.track === 'hr') {
        return '2+ years in Healthcare HR & Compliance (5+ years total healthcare & pharma)';
      }
      if (job.track === 'pharmacy') {
        return "1+ year Pharmacy Technician + 2 years Pharma Projects + Master's in Pharmaceutical Sciences";
      }
      return '2 years Pharma Project Management + 2+ years U.S. Healthcare Operations';
    default:
      return '';
  }
}

/**
 * Resolves each form-fill field using a strict fallback chain:
 * 1) Explicit per-job override (`overrides[id]`)
 * 2) Saved global Form Fill Profile value (`field.value`)
 * 3) Smart job-based automatic fallback (`computeJobAutoValue`)
 * 4) Empty string
 */
export function resolveFormFillFields(
  baseFields: FormFillField[],
  job: JobListing,
  overrides: Record<string, string> = {}
): ResolvedFormFillField[] {
  return baseFields.map((field) => {
    const autoValue = computeJobAutoValue(field, job, baseFields);
    const profileValue = field.value.trim();
    const fallbackValue = profileValue || autoValue;

    const hasOverride =
      Object.prototype.hasOwnProperty.call(overrides, field.id) &&
      overrides[field.id] !== undefined;

    if (hasOverride) {
      const overrideVal = overrides[field.id];
      return {
        field,
        value: overrideVal,
        source: overrideVal.trim() ? 'job_override' : 'empty',
        fallbackValue,
      };
    }

    if (profileValue) {
      return {
        field,
        value: field.value,
        source: 'profile_default',
        fallbackValue,
      };
    }

    if (autoValue) {
      return {
        field,
        value: autoValue,
        source: 'job_auto',
        fallbackValue,
      };
    }

    return {
      field,
      value: '',
      source: 'empty',
      fallbackValue: '',
    };
  });
}

export function mergeFormFillDefaults(saved: FormFillField[]): FormFillField[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return DEFAULT_FORM_FILL_FIELDS.map((f) => ({ ...f }));
  }
  const byId = new Map(saved.map((f) => [f.id, f]));
  const mergedDefaults = DEFAULT_FORM_FILL_FIELDS.map((def) => {
    const existing = byId.get(def.id);
    return existing ? { ...def, ...existing } : { ...def };
  });
  const defaultIds = new Set(DEFAULT_FORM_FILL_FIELDS.map((d) => d.id));
  const customFields = saved.filter((f) => !defaultIds.has(f.id));
  return [...mergedDefaults, ...customFields];
}
