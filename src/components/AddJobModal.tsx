import React, { useMemo, useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { JobListing, JobSource, JobTrack, WorkMode } from '../types';
import { JOB_SOURCES, MANHATTAN_NEIGHBORHOODS } from '../types';
import type { Dictionary } from '../utils/i18n';
import { parseLinkedInJobPaste } from '../utils/jobParser';
import { AppSelect } from './AppSelect';

interface AddJobModalProps {
  open: boolean;
  t: Dictionary;
  onClose: () => void;
  onAdd: (job: JobListing) => void;
}

const labelCls = 'block text-xs font-medium text-foreground mb-1';
const fieldSelectCls = 'h-8 w-full bg-background px-2.5 text-sm dark:bg-input/30';

export const AddJobModal: React.FC<AddJobModalProps> = ({ open, t, onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [track, setTrack] = useState<JobTrack>('hr');
  const [neighborhood, setNeighborhood] = useState('Midtown East');
  const [address, setAddress] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [salaryRange, setSalaryRange] = useState('');
  const [source, setSource] = useState<JobSource>('LinkedIn');
  const [applyUrl, setApplyUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [parsedReqs, setParsedReqs] = useState<string[]>([]);
  const [parsedDesc, setParsedDesc] = useState<string[]>([]);
  const [error, setError] = useState('');

  const trackOptions = useMemo(
    () => [
      { value: 'hr' as JobTrack, label: t.tracks.hr },
      { value: 'pharmacy' as JobTrack, label: t.tracks.pharmacy },
      { value: 'pm' as JobTrack, label: t.tracks.pm },
      { value: 'eng' as JobTrack, label: t.tracks.eng },
      { value: 'design' as JobTrack, label: t.tracks.design },
    ],
    [t.tracks]
  );

  const neighborhoodOptions = useMemo(
    () => MANHATTAN_NEIGHBORHOODS.map((n) => ({ value: n.name, label: n.name })),
    []
  );

  const workModeOptions = useMemo(
    () => [
      { value: 'Hybrid' as WorkMode, label: 'Hybrid' },
      { value: 'On-site' as WorkMode, label: 'On-site' },
      { value: 'Remote' as WorkMode, label: 'Remote' },
    ],
    []
  );

  const sourceOptions = useMemo(
    () => JOB_SOURCES.map((s) => ({ value: s, label: s })),
    []
  );

  const reset = () => {
    setTitle('');
    setCompany('');
    setTrack('hr');
    setNeighborhood('Midtown East');
    setAddress('');
    setWorkMode('Hybrid');
    setSalaryRange('');
    setSource('LinkedIn');
    setApplyUrl('');
    setSummary('');
    setPasteText('');
    setParsedReqs([]);
    setParsedDesc([]);
    setError('');
  };

  const handleAutoFillFromPaste = () => {
    if (!pasteText.trim()) return;
    const parsed = parseLinkedInJobPaste(pasteText);
    if (parsed.title) setTitle(parsed.title);
    if (parsed.company) setCompany(parsed.company);
    setTrack(parsed.track);
    setNeighborhood(parsed.neighborhood);
    setWorkMode(parsed.workMode);
    setSource(parsed.source);
    if (parsed.salaryRange) setSalaryRange(parsed.salaryRange);
    if (parsed.applyUrl) setApplyUrl(parsed.applyUrl);
    if (parsed.summary) setSummary(parsed.summary);
    setParsedDesc(parsed.description);
    setParsedReqs(parsed.requirements);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !company.trim()) {
      setError(t.addJob.validationRequired);
      return;
    }

    const hood =
      MANHATTAN_NEIGHBORHOODS.find((n) => n.name === neighborhood) ??
      MANHATTAN_NEIGHBORHOODS[0];

    const safeUrl = applyUrl.trim()
      ? applyUrl.trim().startsWith('http')
        ? applyUrl.trim()
        : `https://${applyUrl.trim()}`
      : `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(`${company} ${title}`)}&location=Manhattan%2C+NY`;

    const newJob: JobListing = {
      id: `job-custom-${Date.now()}`,
      title: title.trim(),
      company: company.trim(),
      track,
      neighborhood: hood.name,
      address: address.trim() || `${hood.name}, New York, NY`,
      lat: hood.lat,
      lng: hood.lng,
      workMode,
      salaryRange: salaryRange.trim() || 'Not listed',
      employmentType: 'Full-time',
      source,
      postedLabel: 'Just added',
      postedDaysAgo: 0,
      applyUrl: safeUrl,
      summary:
        summary.trim() ||
        `${title.trim()} opportunity at ${company.trim()} in ${hood.name}, Manhattan.`,
      description:
        parsedDesc.length > 0
          ? parsedDesc
          : summary.trim()
            ? summary
                .trim()
                .split(/\n+/)
                .filter(Boolean)
            : ['Paste or review full details from the external job listing.'],
      requirements: parsedReqs,
      keywords: [track, ...title.toLowerCase().split(/\s+/).filter((w) => w.length > 2)],
      contacts: [],
      isCustom: true,
    };

    reset();
    onAdd(newJob);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">{t.addJob.title}</DialogTitle>
          <DialogDescription>{t.addJob.desc}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {/* 1-click LinkedIn paste auto-filler */}
          <div className="rounded-lg border border-primary/20 bg-primary/[0.03] p-3 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="nj-quick-paste"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {t.addJob.quickPasteLabel}
              </label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="linkedin-autofill-btn"
                disabled={!pasteText.trim()}
                onClick={handleAutoFillFromPaste}
                className="h-6 bg-background/60 text-[11px] dark:bg-background/35"
              >
                {t.addJob.autoFillBtn}
              </Button>
            </div>
            <Textarea
              id="nj-quick-paste"
              data-testid="linkedin-quick-paste"
              rows={2}
              placeholder={t.addJob.quickPastePlaceholder}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="min-h-0 bg-background/55 text-xs dark:bg-background/35"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-title">
                {t.addJob.jobTitle}
              </label>
              <Input
                id="nj-title"
                type="text"
                required
                placeholder="e.g. HR Compliance Coordinator"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-company">
                {t.addJob.company}
              </label>
              <Input
                id="nj-company"
                type="text"
                required
                placeholder="e.g. Northwell Health"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  setError('');
                }}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-track">
                {t.addJob.track}
              </label>
              <AppSelect<JobTrack>
                id="nj-track"
                value={track}
                onValueChange={setTrack}
                ariaLabel={t.addJob.track}
                triggerClassName={fieldSelectCls}
                options={trackOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-hood">
                {t.addJob.neighborhood}
              </label>
              <AppSelect<string>
                id="nj-hood"
                value={neighborhood}
                onValueChange={setNeighborhood}
                ariaLabel={t.addJob.neighborhood}
                triggerClassName={fieldSelectCls}
                options={neighborhoodOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-mode">
                {t.addJob.workSchedule}
              </label>
              <AppSelect<WorkMode>
                id="nj-mode"
                value={workMode}
                onValueChange={setWorkMode}
                ariaLabel={t.addJob.workSchedule}
                triggerClassName={fieldSelectCls}
                options={workModeOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-source">
                {t.addJob.source}
              </label>
              <AppSelect<JobSource>
                id="nj-source"
                value={source}
                onValueChange={setSource}
                ariaLabel={t.addJob.source}
                triggerClassName={fieldSelectCls}
                options={sourceOptions}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="nj-salary">
                {t.addJob.salaryRange}
              </label>
              <Input
                id="nj-salary"
                type="text"
                placeholder="e.g. $70,000–$82,000"
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-address">
                {t.addJob.streetAddress}
              </label>
              <Input
                id="nj-address"
                type="text"
                placeholder="e.g. 220 E 42nd St, New York, NY"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-url">
                {t.addJob.postingUrl}
              </label>
              <Input
                id="nj-url"
                type="url"
                placeholder="https://..."
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="nj-summary">
                {t.addJob.summary}
              </label>
              <Textarea
                id="nj-summary"
                rows={3}
                placeholder="Paste the job summary or key notes for resume & cover letter tailoring..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              {t.actions.cancel}
            </Button>
            <Button type="submit">{t.addJob.saveListing}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
