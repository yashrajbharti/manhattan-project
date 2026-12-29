import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import type { ResumeData } from '../types';
import { type Dictionary, TRANSLATIONS } from '../utils/i18n';

interface ResumeEditorFormProps {
  resume: ResumeData;
  onChange: (next: ResumeData) => void;
  compact?: boolean;
  t?: Dictionary;
}

const labelCls = 'block text-xs font-medium text-muted-foreground mb-1';

export const ResumeEditorForm: React.FC<ResumeEditorFormProps> = ({
  resume,
  onChange,
  compact = false,
  t = TRANSLATIONS.en,
}) => {
  const s = t.resumes.sections;
  const update = (patch: Partial<ResumeData>) => onChange({ ...resume, ...patch });

  return (
    <div className={compact ? 'space-y-6' : 'space-y-7'}>
      {/* Header */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-foreground">{s.headerContact}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor={`res-name-${resume.id}`}>
              {s.fullName}
            </label>
            <Input
              id={`res-name-${resume.id}`}
              type="text"
              value={resume.fullName}
              onChange={(e) => update({ fullName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-loc-${resume.id}`}>
              {s.location}
            </label>
            <Input
              id={`res-loc-${resume.id}`}
              type="text"
              value={resume.location}
              onChange={(e) => update({ location: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor={`res-headline-${resume.id}`}>
              {s.headline}
            </label>
            <Input
              id={`res-headline-${resume.id}`}
              type="text"
              value={resume.headline}
              onChange={(e) => update({ headline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-phone-${resume.id}`}>
              {s.phone}
            </label>
            <Input
              id={`res-phone-${resume.id}`}
              type="text"
              value={resume.phone}
              onChange={(e) => update({ phone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-email-${resume.id}`}>
              {s.email}
            </label>
            <Input
              id={`res-email-${resume.id}`}
              type="email"
              value={resume.email}
              onChange={(e) => update({ email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-auth-${resume.id}`}>
              {s.workAuth}
            </label>
            <Input
              id={`res-auth-${resume.id}`}
              type="text"
              value={resume.workAuth}
              onChange={(e) => update({ workAuth: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor={`res-li-${resume.id}`}>
              {s.linkedinUrl}
            </label>
            <Input
              id={`res-li-${resume.id}`}
              type="url"
              placeholder="linkedin.com/in/..."
              value={resume.linkedinUrl}
              onChange={(e) => update({ linkedinUrl: e.target.value })}
            />
          </div>
        </div>
      </section>

      <Separator />

      {/* About */}
      <section>
        <label
          className="mb-2 block text-sm font-semibold text-foreground"
          htmlFor={`res-about-${resume.id}`}
        >
          {s.about}
        </label>
        <Textarea
          id={`res-about-${resume.id}`}
          rows={3}
          className="leading-relaxed"
          value={resume.about}
          onChange={(e) => update({ about: e.target.value })}
        />
      </section>

      <Separator />

      {/* Summary */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.summaryBullets}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => update({ summary: [...resume.summary, ''] })}
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addBullet}
          </Button>
        </div>
        {resume.summary.length === 0 ? (
          <div
            data-testid="resume-empty-summary"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptySummary}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => update({ summary: [''] })}
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addBullet}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {resume.summary.map((bullet, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <Textarea
                  aria-label={`Summary bullet ${idx + 1}`}
                  rows={2}
                  className="min-h-12 leading-snug"
                  value={bullet}
                  onChange={(e) => {
                    const next = [...resume.summary];
                    next[idx] = e.target.value;
                    update({ summary: next });
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove summary bullet ${idx + 1}`}
                  onClick={() =>
                    update({ summary: resume.summary.filter((_, i) => i !== idx) })
                  }
                  className="mt-1 rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Skills */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.skills}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                skills: [
                  ...resume.skills,
                  { id: `sk-${Date.now()}`, label: 'Category', items: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addGroup}
          </Button>
        </div>
        {resume.skills.length === 0 ? (
          <div
            data-testid="resume-empty-skills"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptySkills}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  skills: [{ id: `sk-${Date.now()}`, label: 'Category', items: '' }],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addGroup}
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {resume.skills.map((group, idx) => (
              <div key={group.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_1fr_auto]">
                <Input
                  aria-label={`Skill category ${idx + 1}`}
                  type="text"
                  value={group.label}
                  onChange={(e) => {
                    const next = resume.skills.map((sk) =>
                      sk.id === group.id ? { ...sk, label: e.target.value } : sk
                    );
                    update({ skills: next });
                  }}
                />
                <Input
                  aria-label={`Skills in ${group.label}`}
                  type="text"
                  value={group.items}
                  onChange={(e) => {
                    const next = resume.skills.map((sk) =>
                      sk.id === group.id ? { ...sk, items: e.target.value } : sk
                    );
                    update({ skills: next });
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove skill group ${group.label}`}
                  onClick={() =>
                    update({ skills: resume.skills.filter((sk) => sk.id !== group.id) })
                  }
                  className="justify-self-end rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Experience */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.experience}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                experience: [
                  ...resume.experience,
                  {
                    id: `exp-${Date.now()}`,
                    role: 'Role title',
                    focus: '',
                    company: 'Company',
                    dates: 'MM/YYYY – Present',
                    bullets: [''],
                  },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addRole}
          </Button>
        </div>
        {resume.experience.length === 0 ? (
          <div
            data-testid="resume-empty-experience"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyExperience}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  experience: [
                    {
                      id: `exp-${Date.now()}`,
                      role: 'Role title',
                      focus: '',
                      company: 'Company',
                      dates: 'MM/YYYY – Present',
                      bullets: [''],
                    },
                  ],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addRole}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {resume.experience.map((exp, eIdx) => (
              <div
                key={exp.id}
                className="space-y-2.5 border-b border-border/60 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    #{eIdx + 1} · {exp.company || 'Untitled'}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove role ${exp.role} at ${exp.company}`}
                    onClick={() =>
                      update({ experience: resume.experience.filter((x) => x.id !== exp.id) })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {s.remove}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Input
                    aria-label={`Role title ${eIdx + 1}`}
                    type="text"
                    placeholder="Role title"
                    value={exp.role}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, role: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={`Focus ${eIdx + 1}`}
                    type="text"
                    placeholder="Focus (optional)"
                    value={exp.focus}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, focus: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={`Company ${eIdx + 1}`}
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, company: e.target.value } : x
                        ),
                      })
                    }
                  />
                  <Input
                    aria-label={`Dates ${eIdx + 1}`}
                    type="text"
                    placeholder="Dates"
                    value={exp.dates}
                    onChange={(e) =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, dates: e.target.value } : x
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5 pt-1">
                  {exp.bullets.length === 0 && (
                    <p className="rounded-md border border-dashed border-border/80 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                      {s.emptyBullets}
                    </p>
                  )}
                  {exp.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <Textarea
                        aria-label={`${exp.company} bullet ${bIdx + 1}`}
                        rows={2}
                        className="min-h-12 text-[13px] leading-snug"
                        value={bullet}
                        onChange={(e) => {
                          const nextBullets = [...exp.bullets];
                          nextBullets[bIdx] = e.target.value;
                          update({
                            experience: resume.experience.map((x) =>
                              x.id === exp.id ? { ...x, bullets: nextBullets } : x
                            ),
                          });
                        }}
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${exp.company} bullet ${bIdx + 1}`}
                        onClick={() =>
                          update({
                            experience: resume.experience.map((x) =>
                              x.id === exp.id
                                ? { ...x, bullets: x.bullets.filter((_, i) => i !== bIdx) }
                                : x
                            ),
                          })
                        }
                        className="mt-1 rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        experience: resume.experience.map((x) =>
                          x.id === exp.id ? { ...x, bullets: [...x.bullets, ''] } : x
                        ),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Plus className="h-3 w-3" />
                    {s.addBullet}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Education */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.education}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                education: [
                  ...resume.education,
                  { id: `ed-${Date.now()}`, degree: '', institution: '', year: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addEducation}
          </Button>
        </div>
        {resume.education.length === 0 ? (
          <div
            data-testid="resume-empty-education"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyEducation}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  education: [
                    { id: `ed-${Date.now()}`, degree: '', institution: '', year: '' },
                  ],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addEducation}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {resume.education.map((ed, idx) => (
              <div key={ed.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_110px_auto]">
                <Input
                  aria-label={`Degree ${idx + 1}`}
                  type="text"
                  placeholder="Degree"
                  value={ed.degree}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, degree: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={`Institution ${idx + 1}`}
                  type="text"
                  placeholder="Institution"
                  value={ed.institution}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, institution: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={`Year ${idx + 1}`}
                  type="text"
                  placeholder="Year"
                  value={ed.year}
                  onChange={(e) =>
                    update({
                      education: resume.education.map((x) =>
                        x.id === ed.id ? { ...x, year: e.target.value } : x
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  aria-label={`Remove education ${idx + 1}`}
                  onClick={() =>
                    update({ education: resume.education.filter((x) => x.id !== ed.id) })
                  }
                  className="justify-self-end rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Separator />

      {/* Languages */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">{s.languages}</h3>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              update({
                languages: [
                  ...resume.languages,
                  { id: `lang-${Date.now()}`, language: '', level: '' },
                ],
              })
            }
            className="text-primary hover:bg-accent hover:text-accent-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
            {s.addLanguage}
          </Button>
        </div>
        {resume.languages.length === 0 ? (
          <div
            data-testid="resume-empty-languages"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/90 bg-muted/20 px-3.5 py-3 text-xs text-muted-foreground"
          >
            <span>{s.emptyLanguages}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                update({
                  languages: [{ id: `lang-${Date.now()}`, language: '', level: '' }],
                })
              }
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {s.addLanguage}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {resume.languages.map((l, idx) => (
              <div key={l.id} className="flex items-center gap-1.5">
                <Input
                  aria-label={`Language ${idx + 1}`}
                  type="text"
                  placeholder="Language"
                  value={l.language}
                  onChange={(e) =>
                    update({
                      languages: resume.languages.map((x) =>
                        x.id === l.id ? { ...x, language: e.target.value } : x
                      ),
                    })
                  }
                />
                <Input
                  aria-label={`${l.language || 'Language'} level`}
                  type="text"
                  placeholder="Level"
                  value={l.level}
                  onChange={(e) =>
                    update({
                      languages: resume.languages.map((x) =>
                        x.id === l.id ? { ...x, level: e.target.value } : x
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  aria-label={`Remove ${l.language || 'language'}`}
                  onClick={() =>
                    update({ languages: resume.languages.filter((x) => x.id !== l.id) })
                  }
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
