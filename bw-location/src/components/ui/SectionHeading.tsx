import React from 'react';

interface SectionHeadingProps {
  index: string;
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  light?: boolean;
  aside?: React.ReactNode;
}

/** En-tête de section commun : numéro, sur-titre, grand titre large et texte d’intro. */
export const SectionHeading: React.FC<SectionHeadingProps> = ({ index, eyebrow, title, intro, light = false, aside }) => (
  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-12">
    <div className="max-w-3xl">
      <div className={`flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] mb-5 ${light ? 'text-ink-950/55' : 'text-white/50'}`}>
        <span className={`font-mono ${light ? 'text-ember-600' : 'text-ember-500'}`}>{index}</span>
        <span className={`w-8 h-px ${light ? 'bg-ink-950/20' : 'bg-white/20'}`} />
        {eyebrow}
      </div>
      <h2 className={`font-display text-[32px] sm:text-5xl lg:text-6xl ${light ? 'text-ink-950' : 'text-white'}`}>{title}</h2>
      {intro && (
        <p className={`mt-5 text-base sm:text-lg leading-relaxed max-w-2xl ${light ? 'text-ink-950/60' : 'text-white/55'}`}>{intro}</p>
      )}
    </div>
    {aside && <div className="shrink-0">{aside}</div>}
  </div>
);
