import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Columns2,
  Download,
  Eye,
  FileUp,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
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
import type {
  CoverLetterTemplate,
  FormFillField,
  JobTrack,
  ResumeData,
  ResumeTailorStyle,
  UserPreferences,
} from '../types';
import { DEFAULT_COVER_LETTER_TEMPLATE, DEFAULT_RESUMES } from '../data/defaultResumes';
import { DEFAULT_FORM_FILL_FIELDS } from '../utils/formFill';
import { applyResumeStyleToBase, findPlaceholders } from '../utils/tailor';
import { extractTextFromResumeFile, parseResumeFileToData, parseResumeTextToData } from '../utils/resumeParser';
import {
  buildCoverLetterTemplateText,
  buildResumeFilename,
  downloadCoverLetterTemplatePdf,
  downloadResumePdf,
  downloadTextFile,
} from '../utils/pdfExport';
import type { Dictionary } from '../utils/i18n';
import {
  aiEnhanceParsedResume,
  aiGenerateCoverTemplate,
  aiRefineBaseResume,
  useBrowserAiWorker,
} from '../utils/aiClient';
import { FormFillPanel } from './FormFillPanel';
import { IconTooltip } from './IconTooltip';
import { ResumeEditorForm } from './ResumeEditorForm';
import { ResumePreview } from './ResumePreview';
import { WorkerProgressBar } from './WorkerProgressBar';

interface ResumesTabProps {
  resumes: Record<JobTrack, ResumeData>;
  userPrefs?: UserPreferences;
  coverLetterTemplate: CoverLetterTemplate;
  formFillFields: FormFillField[];
  lastSavedLabel: string;
  t: Dictionary;
  onUpdateResume: (track: JobTrack, next: ResumeData) => void;
  onUpdateCoverTemplate: (next: CoverLetterTemplate) => void;
  onUpdateFormFillFields: (next: FormFillField[]) => void;
}

type StudioSection = JobTrack | 'cover-template' | 'form-fill';
type ResumeViewMode = 'preview' | 'split' | 'edit';

export const ResumesTab: React.FC<ResumesTabProps> = ({
  resumes,
  userPrefs,
  coverLetterTemplate,
  formFillFields,
  lastSavedLabel,
  t,
  onUpdateResume,
  onUpdateCoverTemplate,
  onUpdateFormFillFields,
}) => {
  const allResumeTracks: JobTrack[] = ['hr', 'pharmacy', 'pm', 'eng', 'design'];
  const visibleTracks = useMemo<JobTrack[]>(
    () =>
      userPrefs && userPrefs.selectedTracks.length > 0
        ? allResumeTracks.filter((tr) => userPrefs.selectedTracks.includes(tr))
        : allResumeTracks,
    [userPrefs]
  );

  const defaultTrack: JobTrack = visibleTracks[0] ?? 'hr';
  const [active, setActive] = useState<StudioSection>(defaultTrack);

  useEffect(() => {
    if (
      active !== 'cover-template' &&
      active !== 'form-fill' &&
      !visibleTracks.includes(active)
    ) {
      setActive(visibleTracks[0] ?? 'hr');
    }
  }, [active, visibleTracks]);
  const [viewMode, setViewMode] = useState<ResumeViewMode>('preview');
  const [confirmReset, setConfirmReset] = useState(false);
  const [tplPrompt, setTplPrompt] = useState('');
  const [tplLoading, setTplLoading] = useState(false);
  const [tplReveal, setTplReveal] = useState(false);
  const [tplError, setTplError] = useState('');
  const [resumeStyle, setResumeStyle] = useState<ResumeTailorStyle>('balanced');
  const [resumePrompt, setResumePrompt] = useState('');
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeReveal, setResumeReveal] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [parseNotice, setParseNotice] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteResumeText, setPasteResumeText] = useState('');
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const aiWorker = useBrowserAiWorker();

  const summarizeParsed = (parsed: ResumeData) =>
    `Imported ${parsed.fullName} — ${parsed.experience.length} ${
      parsed.experience.length === 1 ? 'role' : 'roles'
    }, ${parsed.skills.length} skill ${parsed.skills.length === 1 ? 'group' : 'groups'}, ${
      parsed.education.length
    } education ${parsed.education.length === 1 ? 'entry' : 'entries'}. Review or edit anytime.`;

  const applyParsedResume = async (parsed: ResumeData, rawText?: string) => {
    if (!isResumeTrack) return;
    onUpdateResume(active, parsed);
    setParseNotice(summarizeParsed(parsed));
    setResumeReveal(true);
    window.setTimeout(() => setResumeReveal(false), 1200);

    if (rawText) {
      try {
        const enhanced = await aiEnhanceParsedResume(parsed, rawText);
        if (enhanced !== parsed) {
          onUpdateResume(active, enhanced);
        }
      } catch {
        // Keep deterministic parse if browser AI is unavailable
      }
    }
  };

  const handleUploadResumeFile = async (file: File | undefined) => {
    if (!file || !isResumeTrack) return;
    setUploadingResume(true);
    setResumeError('');
    setParseNotice('');
    try {
      const opts = {
        track: active,
        fallbackName: resumes[active].fullName,
        fallbackEmail: resumes[active].email,
        fallbackPhone: resumes[active].phone,
        fallbackLocation: resumes[active].location,
        fallbackLinkedin: resumes[active].linkedinUrl,
      };
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = await parseResumeFileToData(file, opts);
        await applyParsedResume(parsed);
      } else {
        const rawText = await extractTextFromResumeFile(file);
        const parsed = parseResumeTextToData(rawText, { ...opts, fileName: file.name });
        await applyParsedResume(parsed, rawText);
      }
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : 'Could not parse uploaded resume.');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleImportPastedText = async () => {
    if (!pasteResumeText.trim() || !isResumeTrack) return;
    setResumeError('');
    setParseNotice('');
    const opts = {
      track: active,
      fallbackName: resumes[active].fullName,
      fallbackEmail: resumes[active].email,
      fallbackPhone: resumes[active].phone,
      fallbackLocation: resumes[active].location,
      fallbackLinkedin: resumes[active].linkedinUrl,
    };
    const rawText = pasteResumeText.trim();
    const parsed = parseResumeTextToData(rawText, opts);
    setShowPasteModal(false);
    setPasteResumeText('');
    await applyParsedResume(parsed, rawText);
  };

  const isResumeTrack =
    active === 'hr' ||
    active === 'pharmacy' ||
    active === 'pm' ||
    active === 'eng' ||
    active === 'design';
  const primaryResume = resumes[defaultTrack] ?? resumes.hr;
  const activeResume = isResumeTrack ? resumes[active] : primaryResume;
  const placeholders = useMemo(() => findPlaceholders(activeResume), [activeResume]);

  const handleApplyBaseStyle = (style: ResumeTailorStyle) => {
    setResumeStyle(style);
    if (!isResumeTrack) return;
    const styled = applyResumeStyleToBase(resumes[active], style);
    onUpdateResume(active, styled);
    setResumeReveal(true);
    window.setTimeout(() => setResumeReveal(false), 1100);
  };

  const handleRefineBaseResume = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isResumeTrack) return;
    setResumeLoading(true);
    setResumeError('');
    try {
      const nextResume = await aiRefineBaseResume({
        baseResume: resumes[active],
        style: resumeStyle,
        instruction: resumePrompt.trim() || undefined,
      });
      onUpdateResume(active, nextResume);
      setResumeReveal(true);
      window.setTimeout(() => setResumeReveal(false), 1200);
    } catch (err) {
      setResumeError(err instanceof Error ? err.message : 'Could not refine base resume.');
    } finally {
      setResumeLoading(false);
    }
  };

  const handleGenerateCoverTemplate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!tplPrompt.trim()) return;
    setTplLoading(true);
    setTplError('');
    try {
      const nextTemplate = await aiGenerateCoverTemplate({
        currentTemplate: coverLetterTemplate,
        instruction: tplPrompt.trim(),
      });
      onUpdateCoverTemplate(nextTemplate);
      setTplReveal(true);
      window.setTimeout(() => setTplReveal(false), 1200);
    } catch (err) {
      setTplError(err instanceof Error ? err.message : 'Could not generate cover letter template.');
    } finally {
      setTplLoading(false);
    }
  };

  const handleReset = () => {
    if (active === 'cover-template') {
      onUpdateCoverTemplate({ ...DEFAULT_COVER_LETTER_TEMPLATE });
      setTplError('');
    } else if (active === 'form-fill') {
      onUpdateFormFillFields(DEFAULT_FORM_FILL_FIELDS.map((f) => ({ ...f })));
    } else {
      onUpdateResume(active, { ...DEFAULT_RESUMES[active] });
    }
    setConfirmReset(false);
  };

  return (
    <section aria-label={t.resumes.heading}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            {t.resumes.heading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.resumes.subtitle}</p>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {lastSavedLabel}
        </span>
      </div>

      {/* Selector & action bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div
          className="chips-scroll flex w-full max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 sm:inline-flex sm:w-auto"
          role="tablist"
          aria-label="Select base document"
        >
          {[
            ...visibleTracks.map((tr) => ({
              id: tr as StudioSection,
              label: t.tracks[tr],
            })),
            { id: 'cover-template' as StudioSection, label: t.resumes.coverTemplateTab },
            { id: 'form-fill' as StudioSection, label: t.resumes.formFillTab },
          ].map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActive(item.id);
                  setConfirmReset(false);
                }}
                className={`rounded-sm px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isResumeTrack && (
            <div
              className="inline-flex items-center gap-0.5 rounded-md bg-muted p-0.5"
              role="group"
              aria-label="Resume view mode"
            >
              <IconTooltip label={t.resumes.livePreview}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'preview'}
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    viewMode === 'preview'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.livePreview}
                </button>
              </IconTooltip>
              <IconTooltip label={t.resumes.split}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'split'}
                  onClick={() => setViewMode('split')}
                  className={`hidden items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap xl:inline-flex ${
                    viewMode === 'split'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.split}
                </button>
              </IconTooltip>
              <IconTooltip label={t.resumes.edit}>
                <button
                  type="button"
                  aria-pressed={viewMode === 'edit'}
                  onClick={() => setViewMode('edit')}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    viewMode === 'edit'
                      ? 'bg-card text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resumes.edit}
                </button>
              </IconTooltip>
            </div>
          )}

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">{t.resumes.restoreDefaults}</span>
              <Button variant="destructive" size="sm" onClick={handleReset}>
                {t.actions.confirm}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmReset(false)}>
                {t.actions.cancel}
              </Button>
            </div>
          ) : (
            <IconTooltip label={t.resumes.restoreDefaults}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t.actions.reset}
              </Button>
            </IconTooltip>
          )}

          {isResumeTrack && (
            <>
              <input
                ref={uploadInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,.rtf,.json"
                className="hidden"
                onChange={(e) => {
                  void handleUploadResumeFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <IconTooltip label="Upload .pdf, .docx, .txt, .md, .rtf, or .json resume">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingResume}
                  onClick={() => uploadInputRef.current?.click()}
                  className="text-xs"
                >
                  {uploadingResume ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Upload resume
                </Button>
              </IconTooltip>
              <IconTooltip label="Paste raw text from any resume, LinkedIn profile, or Google Doc">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPasteModal(true)}
                  className="text-xs"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  Paste text
                </Button>
              </IconTooltip>
              {activeResume.originalPdfPath && (
                <IconTooltip label={t.actions.originalPdf}>
                  <a
                    href={activeResume.originalPdfPath}
                    download={activeResume.originalPdfName}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted whitespace-nowrap transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.actions.originalPdf}
                  </a>
                </IconTooltip>
              )}
              <IconTooltip label={t.actions.downloadPdf}>
                <Button
                  size="sm"
                  onClick={() =>
                    downloadResumePdf(activeResume, buildResumeFilename(activeResume))
                  }
                  className="text-xs"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.actions.downloadPdf}
                </Button>
              </IconTooltip>
            </>
          )}

          {active === 'cover-template' && (
            <>
              <IconTooltip label={t.detail.downloadTxt}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadTextFile(
                      buildCoverLetterTemplateText(coverLetterTemplate, primaryResume),
                      `${(primaryResume.fullName || 'john_doe').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_cover_letter_template.txt`
                    )
                  }
                  className="text-xs"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.detail.downloadTxt}
                </Button>
              </IconTooltip>
              <IconTooltip label={t.actions.downloadPdf}>
                <Button
                  size="sm"
                  onClick={() =>
                    downloadCoverLetterTemplatePdf(coverLetterTemplate, primaryResume)
                  }
                  className="text-xs"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.actions.downloadPdf}
                </Button>
              </IconTooltip>
            </>
          )}
        </div>
      </div>

      {active === 'form-fill' ? (
        <div className="mx-auto max-w-3xl rounded-lg border border-border bg-card p-6">
          <h2 className="font-display text-base font-semibold text-foreground">
            {t.resumes.formFillHeading}
          </h2>
          <div className="mt-2">
            <FormFillPanel
              baseFields={formFillFields}
              t={t}
              onUpdateBaseFields={onUpdateFormFillFields}
            />
          </div>
        </div>
      ) : active === 'cover-template' ? (
        <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-6">
          <h2 className="font-display text-base font-semibold text-foreground">
            {t.resumes.templateHeading}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.resumes.templateDesc}{' '}
            <code className="font-mono text-[11px] text-foreground">{'{{role}}'}</code> /{' '}
            <code className="font-mono text-[11px] text-foreground">{'{{company}}'}</code>.
          </p>

          <div className="mt-4">
            <form
              onSubmit={handleGenerateCoverTemplate}
              className="rounded-lg border border-primary/20 bg-primary/[0.03] p-2.5 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  type="text"
                  aria-label="Company name, role info, and experience to generate base cover letter"
                  data-testid="cover-template-ai-input"
                  placeholder={t.resumes.templateAiPlaceholder}
                  value={tplPrompt}
                  onChange={(e) => setTplPrompt(e.target.value)}
                  className="h-8 flex-1 bg-background/55 text-xs dark:bg-background/35"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={tplLoading || !tplPrompt.trim()}
                  className="h-8 shrink-0 text-xs"
                >
                  {tplLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      {t.resumes.templateAiGenerating}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.resumes.templateAiGenerate}
                    </>
                  )}
                </Button>
              </div>
              <WorkerProgressBar
                workerState={aiWorker.workerState}
                workerProgress={aiWorker.workerProgress}
                workerStatusText={aiWorker.workerStatusText}
              />
            </form>
            {tplError && (
              <p
                role="alert"
                className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {tplError}
              </p>
            )}
          </div>

          <div
            className={`relative mt-5 space-y-4 overflow-hidden rounded-lg p-1 transition-all ${
              tplLoading ? 'ring-2 ring-primary/40' : tplReveal ? 'ring-2 ring-primary/35' : ''
            }`}
          >
            <div>
              <label htmlFor="tpl-greeting" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.greetingDefault}
              </label>
              <Input
                id="tpl-greeting"
                type="text"
                value={coverLetterTemplate.greetingDefault}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, greetingDefault: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-opening" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.openingSentence}
              </label>
              <Textarea
                id="tpl-opening"
                rows={2}
                value={coverLetterTemplate.openingStyle}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, openingStyle: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-closing" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.closingParagraph}
              </label>
              <Textarea
                id="tpl-closing"
                rows={3}
                value={coverLetterTemplate.closingLine}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, closingLine: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-extra" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.extraNote}
              </label>
              <Textarea
                id="tpl-extra"
                rows={2}
                placeholder="e.g. Available for immediate start or hybrid schedule; happy to share portfolio/references on request."
                value={coverLetterTemplate.customNote}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, customNote: e.target.value })
                }
              />
            </div>

            <div>
              <label htmlFor="tpl-signoff" className="mb-1 block text-xs font-medium text-foreground">
                {t.resumes.signOff}
              </label>
              <Input
                id="tpl-signoff"
                type="text"
                value={coverLetterTemplate.signOff}
                onChange={(e) =>
                  onUpdateCoverTemplate({ ...coverLetterTemplate, signOff: e.target.value })
                }
                className="w-48"
              />
            </div>

            {tplLoading && (
              <div
                aria-live="polite"
                className="ai-shimmer-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg backdrop-blur-[1.5px]"
              >
                <div className="ai-scan-beam pointer-events-none absolute inset-x-0 top-0 h-28" />
                <div className="relative inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card/92 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" aria-hidden="true" />
                  <span>{t.resumes.templateAiGenerating}</span>
                </div>
              </div>
            )}

            {!tplLoading && tplReveal && (
              <div
                aria-hidden="true"
                className="ai-reveal-flash pointer-events-none absolute inset-0 z-20 rounded-lg"
              />
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Base resume tailor options + in-browser AI bar */}
          <div className="mb-4 rounded-lg border border-primary/20 bg-primary/[0.03] p-3 backdrop-blur-md dark:border-primary/25 dark:bg-primary/[0.04]">
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t.detail.tailorFocus}:
              </span>
              <div
                className="inline-flex flex-wrap rounded-md bg-muted/70 p-0.5"
                role="group"
                aria-label={t.detail.tailorFocus}
              >
                {(['balanced', 'impact', 'keywords', 'concise'] as ResumeTailorStyle[]).map(
                  (style) => (
                    <button
                      key={style}
                      type="button"
                      data-testid={`base-resume-style-${style}`}
                      aria-pressed={resumeStyle === style}
                      onClick={() => handleApplyBaseStyle(style)}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                        resumeStyle === style
                          ? 'bg-card text-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {t.resumeStyles[style]}
                    </button>
                  )
                )}
              </div>
            </div>
            <form
              onSubmit={handleRefineBaseResume}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <Input
                type="text"
                aria-label="Prompt to refine base resume"
                data-testid="base-resume-ai-input"
                placeholder={t.resumes.resumeAiPlaceholder}
                value={resumePrompt}
                onChange={(e) => setResumePrompt(e.target.value)}
                className="h-8 flex-1 bg-background/55 text-xs dark:bg-background/35"
              />
              <Button
                type="submit"
                size="sm"
                disabled={resumeLoading}
                className="h-8 shrink-0 text-xs"
              >
                {resumeLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {t.detail.refiningWithAi}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.detail.refineWithAi}
                  </>
                )}
              </Button>
            </form>
            <WorkerProgressBar
              workerState={aiWorker.workerState}
              workerProgress={aiWorker.workerProgress}
              workerStatusText={aiWorker.workerStatusText}
            />
            {parseNotice && (
              <p
                role="status"
                className="mt-2 flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{parseNotice}</span>
              </p>
            )}
            {resumeError && (
              <p
                role="alert"
                className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {resumeError}
              </p>
            )}
          </div>

          {placeholders.length > 0 && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <p>
                <strong className="font-medium">
                  {placeholders.length} placeholder{placeholders.length === 1 ? '' : 's'}:
                </strong>{' '}
                {placeholders.join(', ')}.
              </p>
            </div>
          )}

          <div
            className={`relative overflow-hidden rounded-xl transition-all ${
              resumeLoading ? 'ring-2 ring-primary/40' : resumeReveal ? 'ring-2 ring-primary/35' : ''
            }`}
          >
            {viewMode === 'preview' ? (
              <div className="rounded-xl border border-border bg-muted/50 p-4 sm:p-8 dark:bg-muted/20">
                <ResumePreview resume={activeResume} />
              </div>
            ) : viewMode === 'edit' ? (
              <div className="mx-auto max-w-3xl rounded-lg border border-border bg-card p-6">
                <ResumeEditorForm
                  resume={activeResume}
                  onChange={(next) => onUpdateResume(active, next)}
                  t={t}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
                <div className="rounded-lg border border-border bg-card p-5">
                  <ResumeEditorForm
                    resume={activeResume}
                    onChange={(next) => onUpdateResume(active, next)}
                    t={t}
                  />
                </div>
                <div className="xl:sticky xl:top-20">
                  <ResumePreview resume={activeResume} />
                </div>
              </div>
            )}

            {resumeLoading && (
              <div
                aria-live="polite"
                className="ai-shimmer-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl backdrop-blur-[1.5px]"
              >
                <div className="ai-scan-beam pointer-events-none absolute inset-x-0 top-0 h-32" />
                <div className="relative inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card/92 px-4 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" aria-hidden="true" />
                  <span>{t.detail.refiningWithAi}</span>
                </div>
              </div>
            )}

            {!resumeLoading && resumeReveal && (
              <div
                aria-hidden="true"
                className="ai-reveal-flash pointer-events-none absolute inset-0 z-20 rounded-xl"
              />
            )}
          </div>
        </>
      )}

      <Dialog open={showPasteModal} onOpenChange={(next) => !next && setShowPasteModal(false)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Paste resume text</DialogTitle>
            <DialogDescription>
              Paste plain text from a PDF, Google Doc, Word doc, or LinkedIn profile to convert it
              into structured sections for your {activeResume.label} resume.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={12}
            value={pasteResumeText}
            onChange={(e) => setPasteResumeText(e.target.value)}
            placeholder="Paste your full resume text here (name, contact info, summary, skills, experience, education)..."
            className="font-mono text-xs"
          />
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowPasteModal(false)}>
              {t.actions.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!pasteResumeText.trim()}
              onClick={() => void handleImportPastedText()}
            >
              Parse &amp; import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};
