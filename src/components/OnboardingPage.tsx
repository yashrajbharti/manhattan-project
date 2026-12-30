import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { JobTrack, ResumeData, UserPreferences } from '../types';
import { TRACK_LABELS } from '../types';

interface OnboardingPageProps {
  initialPreferences: UserPreferences;
  defaultResumes?: Record<JobTrack, ResumeData>;
  onComplete: (prefs: UserPreferences) => void;
}

const ROLE_SUGGESTIONS: Record<JobTrack, string[]> = {
  hr: ['HR Specialist', 'People Operations', 'HRIS', 'Compliance', 'Talent Acquisition'],
  pharmacy: ['Pharmacy Operations', 'Pharmacy Technician', 'Pharmacovigilance', 'Medication Safety'],
  pm: ['Project Manager', 'Product Manager', 'Program Manager', 'Clinical Operations'],
  eng: ['Software Engineer', 'Frontend Engineer', 'Backend Engineer', 'Full-Stack Engineer', 'Data Engineer'],
  design: ['Product Designer', 'UX Designer', 'UI Designer', 'Design Systems'],
};

const TRACK_DESCRIPTIONS: Record<JobTrack, string> = {
  hr: 'People Ops, HRIS, onboarding, I-9/E-Verify & compliance roles',
  pharmacy: 'Pharmacy ops, technician, drug safety & clinical pharmacy roles',
  pm: 'Project, Product, Program & Healthcare Operations Manager roles',
  eng: 'Software, Frontend, Backend, Full-Stack & Data Engineering roles',
  design: 'Product, UX/UI, Interaction & Design Systems roles',
};

const ALL_TRACKS: JobTrack[] = ['hr', 'pharmacy', 'pm', 'eng', 'design'];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  initialPreferences,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Name & optional contact details
  const [fullName, setFullName] = useState(
    initialPreferences.fullName && initialPreferences.fullName !== 'John Doe'
      ? initialPreferences.fullName
      : ''
  );
  const [showContactDetails, setShowContactDetails] = useState(false);
  const [location, setLocation] = useState(initialPreferences.location || 'New York, NY');
  const [email, setEmail] = useState(initialPreferences.email || '');
  const [phone, setPhone] = useState(initialPreferences.phone || '');
  const [linkedinUrl, setLinkedinUrl] = useState(initialPreferences.linkedinUrl || '');

  // Step 2: Role preferences (all unselected by default on first setup)
  const [selectedTracks, setSelectedTracks] = useState<JobTrack[]>(
    initialPreferences.completedOnboarding ? initialPreferences.selectedTracks : []
  );
  const [targetRoles, setTargetRoles] = useState<string[]>(initialPreferences.targetRoles || []);
  const [roleInput, setRoleInput] = useState('');

  const toggleTrack = (track: JobTrack) => {
    setSelectedTracks((prev) =>
      prev.includes(track) ? prev.filter((t) => t !== track) : [...prev, track]
    );
  };

  const addRoleTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setTargetRoles((prev) =>
      prev.some((r) => r.toLowerCase() === cleaned.toLowerCase()) ? prev : [...prev, cleaned]
    );
    setRoleInput('');
  };

  const removeRoleTag = (role: string) => {
    setTargetRoles((prev) => prev.filter((r) => r !== role));
  };

  const finishSetup = () => {
    const resolvedName = fullName.trim() || 'John Doe';
    onComplete({
      completedOnboarding: true,
      fullName: resolvedName,
      email: email.trim() || 'john.doe@example.com',
      phone: phone.trim() || '212-555-0142',
      location: location.trim() || 'New York, NY',
      linkedinUrl: linkedinUrl.trim() || '',
      selectedTracks,
      targetRoles,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUseDemo = () => {
    onComplete({
      completedOnboarding: true,
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phone: '212-555-0142',
      location: 'New York, NY',
      linkedinUrl: '',
      selectedTracks: ['hr', 'pharmacy', 'pm', 'eng', 'design'],
      targetRoles: [],
      updatedAt: new Date().toISOString(),
    });
  };

  const suggestedTags = (selectedTracks.length > 0 ? selectedTracks : ALL_TRACKS).flatMap(
    (tr) => ROLE_SUGGESTIONS[tr]
  );

  return (
    <div className="flex min-h-screen flex-col justify-center bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="mx-auto w-full max-w-xl">
        {/* Top brand + skip */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
              aria-hidden="true"
            >
              <Briefcase className="h-4.5 w-4.5" />
            </span>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-foreground">
                Manhattan Project
              </h1>
              <p className="text-xs text-muted-foreground">Step {step} of 2</p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleUseDemo}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Skip &amp; explore as John Doe
          </Button>
        </div>

        {/* Clean 2-segment progress bar */}
        <div className="mb-6 grid grid-cols-2 gap-2" aria-hidden="true">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        {/* Main setup card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <User className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  What&apos;s your name?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  We&apos;ll personalize your workspace, cover letters, and resume header. You can upload your own resume anytime in the Resumes tab.
                </p>
              </div>

              <div>
                <label htmlFor="onboard-name" className="mb-1.5 block text-xs font-medium text-foreground">
                  Full name
                </label>
                <Input
                  id="onboard-name"
                  autoFocus
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setStep(2);
                    }
                  }}
                  placeholder="John Doe"
                  className="h-11 text-base"
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowContactDetails((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {showContactDetails ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Add contact details (optional)
                </button>

                {showContactDetails && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="onboard-location" className="mb-1 block text-xs font-medium text-muted-foreground">
                        Location
                      </label>
                      <Input
                        id="onboard-location"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="New York, NY"
                        className="h-9 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="onboard-email" className="mb-1 block text-xs font-medium text-muted-foreground">
                        Email
                      </label>
                      <Input
                        id="onboard-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john.doe@example.com"
                        className="h-9 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="onboard-phone" className="mb-1 block text-xs font-medium text-muted-foreground">
                        Phone
                      </label>
                      <Input
                        id="onboard-phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="212-555-0142"
                        className="h-9 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="onboard-linkedin" className="mb-1 block text-xs font-medium text-muted-foreground">
                        LinkedIn URL
                      </label>
                      <Input
                        id="onboard-linkedin"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="button" size="lg" onClick={() => setStep(2)}>
                  Next
                  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  What kind of roles do you want to see?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pick one or more tracks and optionally add specific titles you&apos;re targeting.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {ALL_TRACKS.map((track) => {
                  const active = selectedTracks.includes(track);
                  return (
                    <button
                      key={track}
                      type="button"
                      onClick={() => toggleTrack(track)}
                      aria-pressed={active}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-primary bg-primary/8 ring-1 ring-primary/30'
                          : 'border-border bg-background hover:border-primary/40'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-foreground">
                          {TRACK_LABELS[track]}
                        </span>
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                            active
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/40'
                          }`}
                        >
                          {active && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                        </span>
                      </div>
                      <span className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
                        {TRACK_DESCRIPTIONS[track]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label htmlFor="onboard-role-input" className="mb-1.5 block text-xs font-medium text-foreground">
                  Specific role titles or keywords (optional)
                </label>
                <div className="flex gap-2">
                  <Input
                    id="onboard-role-input"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addRoleTag(roleInput);
                      }
                    }}
                    placeholder="e.g. Product Manager, HRIS, Clinical Ops..."
                    className="h-9 text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addRoleTag(roleInput)}
                    className="h-9 shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </Button>
                </div>

                {targetRoles.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {targetRoles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-medium text-primary"
                      >
                        {role}
                        <button
                          type="button"
                          onClick={() => removeRoleTag(role)}
                          aria-label={`Remove ${role}`}
                          className="rounded-full p-0.5 hover:bg-primary/20"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">Suggestions:</span>
                  {suggestedTags
                    .filter((tag) => !targetRoles.some((r) => r.toLowerCase() === tag.toLowerCase()))
                    .slice(0, 6)
                    .map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => addRoleTag(tag)}
                        className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                      >
                        + {tag}
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
                <Button type="button" size="lg" onClick={finishSetup}>
                  Open Workspace
                  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
