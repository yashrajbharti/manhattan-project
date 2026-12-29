import React from 'react';
import type { ResumeData } from '../types';

interface ResumePreviewProps {
  resume: ResumeData;
  highlightPlaceholders?: boolean;
}

function renderTextWithPlaceholders(text: string, highlight: boolean): React.ReactNode {
  if (!highlight) return text;
  const parts = text.split(/(\[[^\]]+\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[') && part.endsWith(']') ? (
      <mark
        key={idx}
        className="rounded-xs bg-amber-100 px-0.5 text-amber-900"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({
  resume,
  highlightPlaceholders = true,
}) => {
  const contactParts = [resume.location, resume.phone, resume.email, resume.linkedinUrl]
    .map((v) => v.trim())
    .filter(Boolean);

  return (
    <article
      aria-label={`${resume.fullName} resume preview`}
      className="mx-auto w-full max-w-[780px] rounded-lg border border-slate-200 bg-white px-7 py-8 text-[12px] leading-[1.45] text-slate-900 shadow-sm dark:border-slate-700/80 dark:shadow-lg sm:px-10 sm:py-10"
    >
      <header className="mb-4">
        <h2 className="font-display text-[22px] font-bold tracking-tight text-[#1B567C] leading-tight">
          {resume.fullName}
        </h2>
        <p className="mt-1 text-[12.5px] font-semibold text-[#1B567C]">
          {renderTextWithPlaceholders(resume.headline, highlightPlaceholders)}
        </p>
        <p className="mt-1 text-[11px] text-slate-600">{contactParts.join('  |  ')}</p>
        {resume.workAuth.trim() && (
          <p className="mt-0.5 text-[11px] text-slate-800">{resume.workAuth}</p>
        )}
      </header>

      {resume.about.trim() && (
        <section className="mb-3.5">
          <h3 className="mb-1.5 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            About
          </h3>
          <p>{renderTextWithPlaceholders(resume.about, highlightPlaceholders)}</p>
        </section>
      )}

      {resume.summary.some((b) => b.trim()) && (
        <section className="mb-3.5">
          <h3 className="mb-1.5 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            Summary
          </h3>
          <ul className="list-disc space-y-1 pl-4">
            {resume.summary
              .filter((b) => b.trim())
              .map((bullet, idx) => (
                <li key={idx}>{renderTextWithPlaceholders(bullet, highlightPlaceholders)}</li>
              ))}
          </ul>
        </section>
      )}

      {resume.skills.some((s) => s.label.trim() || s.items.trim()) && (
        <section className="mb-3.5">
          <h3 className="mb-1.5 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            Skills
          </h3>
          <div className="space-y-1">
            {resume.skills
              .filter((s) => s.label.trim() || s.items.trim())
              .map((group) => (
                <p key={group.id}>
                  <strong className="font-semibold text-slate-900">{group.label}:</strong>{' '}
                  {renderTextWithPlaceholders(group.items, highlightPlaceholders)}
                </p>
              ))}
          </div>
        </section>
      )}

      {resume.experience.length > 0 && (
        <section className="mb-3.5">
          <h3 className="mb-2 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            Experience
          </h3>
          <div className="space-y-2.5">
            {resume.experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[12px]">
                    <strong className="font-semibold text-slate-900">{exp.role}</strong>
                    {exp.focus ? (
                      <>
                        {' '}
                        <span className="text-slate-400">|</span> {exp.focus},{' '}
                      </>
                    ) : (
                      ', '
                    )}
                    <em className="italic">{exp.company}</em>
                  </p>
                  <span className="text-[11px] tabular-nums text-slate-600">{exp.dates}</span>
                </div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {exp.bullets
                    .filter((b) => b.trim())
                    .map((bullet, idx) => (
                      <li key={idx}>
                        {renderTextWithPlaceholders(bullet, highlightPlaceholders)}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {resume.education.length > 0 && (
        <section className="mb-3.5">
          <h3 className="mb-1.5 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            Education
          </h3>
          <div className="space-y-1">
            {resume.education.map((ed) => (
              <div key={ed.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <p>
                  <strong className="font-semibold text-slate-900">{ed.degree}</strong>
                  {ed.institution ? (
                    <>
                      ,{' '}
                      <em className="italic">
                        {renderTextWithPlaceholders(ed.institution, highlightPlaceholders)}
                      </em>
                    </>
                  ) : null}
                </p>
                {ed.year.trim() && (
                  <span className="text-[11px] tabular-nums text-slate-600">
                    {renderTextWithPlaceholders(ed.year, highlightPlaceholders)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {resume.languages.some((l) => l.language.trim()) && (
        <section>
          <h3 className="mb-1.5 bg-[#EEF3F7] py-0.5 text-center text-[11.5px] font-semibold text-[#1B567C]">
            Languages
          </h3>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {resume.languages
              .filter((l) => l.language.trim())
              .map((l) => (
                <span key={l.id}>
                  <strong className="font-semibold text-slate-900">{l.language}</strong> (
                  {renderTextWithPlaceholders(l.level, highlightPlaceholders)})
                </span>
              ))}
          </p>
        </section>
      )}
    </article>
  );
};
