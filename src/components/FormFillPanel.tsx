import React, { useMemo, useState } from 'react';
import { BookmarkCheck, Check, ClipboardList, Copy, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { FormFillField, JobListing } from '../types';
import { type FormFillValueSource, resolveFormFillFields } from '../utils/formFill';
import type { Dictionary } from '../utils/i18n';
import { EmptyState } from './EmptyState';
import { IconTooltip } from './IconTooltip';

interface FormFillPanelProps {
  baseFields: FormFillField[];
  t: Dictionary;
  onUpdateBaseFields: (next: FormFillField[]) => void;
  // When provided, renders in per-job override + fallback mode
  job?: JobListing;
  jobOverrides?: Record<string, string>;
  onUpdateJobOverrides?: (next: Record<string, string>) => void;
}

const SOURCE_BADGE_CLS: Record<FormFillValueSource, string> = {
  job_override:
    'border-purple-300/80 bg-purple-50 text-purple-800 dark:border-purple-700/70 dark:bg-purple-950/60 dark:text-purple-200',
  job_auto:
    'border-sky-300/80 bg-sky-50 text-sky-800 dark:border-sky-700/70 dark:bg-sky-950/60 dark:text-sky-300',
  profile_default:
    'border-border bg-muted/70 text-muted-foreground',
  empty:
    'border-amber-300/70 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300',
};

export const FormFillPanel: React.FC<FormFillPanelProps> = ({
  baseFields,
  t,
  onUpdateBaseFields,
  job,
  jobOverrides = {},
  onUpdateJobOverrides,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedDefaultId, setSavedDefaultId] = useState<string | null>(null);
  const [showAddField, setShowAddField] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');

  const isJobMode = Boolean(job && onUpdateJobOverrides);

  const resolvedRows = useMemo(() => {
    if (job) {
      return resolveFormFillFields(baseFields, job, jobOverrides);
    }
    return baseFields.map((field) => ({
      field,
      value: field.value,
      source: (field.value.trim() ? 'profile_default' : 'empty') as FormFillValueSource,
      fallbackValue: field.value,
    }));
  }, [baseFields, job, jobOverrides]);

  const copyValue = async (id: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const handleFieldChange = (fieldId: string, nextVal: string) => {
    if (isJobMode && onUpdateJobOverrides) {
      onUpdateJobOverrides({
        ...jobOverrides,
        [fieldId]: nextVal,
      });
    } else {
      onUpdateBaseFields(
        baseFields.map((f) => (f.id === fieldId ? { ...f, value: nextVal } : f))
      );
    }
  };

  const handleResetJobOverride = (fieldId: string) => {
    if (!onUpdateJobOverrides) return;
    const next = { ...jobOverrides };
    delete next[fieldId];
    onUpdateJobOverrides(next);
  };

  const handleSaveAsGlobalDefault = (fieldId: string, val: string) => {
    onUpdateBaseFields(
      baseFields.map((f) => (f.id === fieldId ? { ...f, value: val } : f))
    );
    if (onUpdateJobOverrides && Object.prototype.hasOwnProperty.call(jobOverrides, fieldId)) {
      const next = { ...jobOverrides };
      delete next[fieldId];
      onUpdateJobOverrides(next);
    }
    setSavedDefaultId(fieldId);
    window.setTimeout(
      () => setSavedDefaultId((prev) => (prev === fieldId ? null : prev)),
      1800
    );
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const field: FormFillField = {
      id: `ff-custom-${Date.now()}`,
      label: newLabel.trim(),
      value: newValue.trim(),
      placeholder: 'Enter value...',
      category: 'custom',
      isCustom: true,
    };
    onUpdateBaseFields([...baseFields, field]);
    setNewLabel('');
    setNewValue('');
    setShowAddField(false);
  };

  const handleDeleteCustomField = (fieldId: string) => {
    onUpdateBaseFields(baseFields.filter((f) => f.id !== fieldId));
    if (onUpdateJobOverrides && Object.prototype.hasOwnProperty.call(jobOverrides, fieldId)) {
      const next = { ...jobOverrides };
      delete next[fieldId];
      onUpdateJobOverrides(next);
    }
  };

  const sourceLabel = (src: FormFillValueSource): string => {
    switch (src) {
      case 'job_override':
        return t.detail.sourceJobCustom;
      case 'job_auto':
        return t.detail.sourceAutoJob;
      case 'profile_default':
        return t.detail.sourceSavedDefault;
      case 'empty':
        return t.detail.sourceEmpty;
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {isJobMode ? t.detail.formFillHint : t.resumes.formFillDesc}
        </p>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setShowAddField((v) => !v)}
          className="text-primary hover:bg-accent hover:text-accent-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {t.detail.addField}
        </Button>
      </div>

      {showAddField && (
        <form
          onSubmit={handleAddCustomField}
          className="mb-4 space-y-2 rounded-md border border-border bg-muted/40 p-3"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              type="text"
              required
              aria-label="Custom field label"
              placeholder="Field label (e.g. Portfolio, License #, Reference) *"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="h-8 bg-card text-xs"
            />
            <Input
              type="text"
              aria-label="Custom field default value"
              placeholder="Default answer (saved locally)"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="h-8 bg-card text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="xs" onClick={() => setShowAddField(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" size="xs">
              {t.detail.add}
            </Button>
          </div>
        </form>
      )}

      {resolvedRows.length === 0 ? (
        <EmptyState
          compact
          dashed
          testId="form-fill-empty"
          icon={<ClipboardList className="h-4 w-4" />}
          title={t.detail.emptyFormFillTitle}
          description={t.detail.emptyFormFillDesc}
          actions={
            <Button type="button" size="sm" onClick={() => setShowAddField(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.detail.addField}
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-border/60 rounded-lg border border-border bg-card">
        {resolvedRows.map(({ field, value, source }) => {
          const hasJobOverride =
            isJobMode && Object.prototype.hasOwnProperty.call(jobOverrides, field.id);

          return (
            <div
              key={field.id}
              data-form-fill-id={field.id}
              data-form-fill-source={source}
              className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:gap-3"
            >
              <div className="min-w-0 sm:w-52 sm:shrink-0">
                <label
                  htmlFor={`ff-input-${isJobMode ? job?.id : 'base'}-${field.id}`}
                  className="block text-xs font-medium text-foreground"
                >
                  {field.label}
                </label>
                {isJobMode && (
                  <span
                    className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none ${SOURCE_BADGE_CLS[source]}`}
                  >
                    {sourceLabel(source)}
                  </span>
                )}
              </div>

              <div className="flex flex-1 items-center gap-1.5">
                <Input
                  id={`ff-input-${isJobMode ? job?.id : 'base'}-${field.id}`}
                  type="text"
                  value={value}
                  placeholder={field.placeholder}
                  onChange={(e) => handleFieldChange(field.id, e.target.value)}
                  className="h-8 bg-background/60 text-xs focus-visible:bg-card"
                />

                <IconTooltip label={copiedId === field.id ? t.actions.copied : t.actions.copy}>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    disabled={!value.trim()}
                    aria-label={`Copy ${field.label}`}
                    onClick={() => copyValue(field.id, value)}
                    className="h-8 w-8 shrink-0"
                  >
                    {copiedId === field.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </IconTooltip>

                {hasJobOverride && (
                  <>
                    <IconTooltip
                      label={
                        savedDefaultId === field.id
                          ? t.detail.savedAsDefault
                          : t.detail.saveAsDefault
                      }
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Save ${field.label} as default`}
                        onClick={() => handleSaveAsGlobalDefault(field.id, value)}
                        className="h-8 w-8 shrink-0 text-primary hover:bg-accent"
                      >
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      </Button>
                    </IconTooltip>

                    <IconTooltip label={t.detail.resetFallback}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Reset ${field.label} to fallback`}
                        onClick={() => handleResetJobOverride(field.id)}
                        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    </IconTooltip>
                  </>
                )}

                {field.isCustom && (
                  <IconTooltip label={t.actions.delete}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${field.label}`}
                      onClick={() => handleDeleteCustomField(field.id)}
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </IconTooltip>
                )}
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
};
