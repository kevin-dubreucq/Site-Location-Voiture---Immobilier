import React from 'react';
import { LEGAL_UPDATED, type TextSection } from '../data/legal';

interface TextPageProps {
  title: React.ReactNode;
  intro: string;
  sections: TextSection[];
}

/** Pages « Mentions légales » (#mentions-legales) et « Conditions de réservation » (#conditions). Textes dans src/data/legal.ts. */
export const TextPage: React.FC<TextPageProps> = ({ title, intro, sections }) => (
  <section className="py-10 sm:py-20 bg-ink-900 text-bone min-h-[70vh]">
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="font-display text-[32px] sm:text-5xl text-white">{title}</h1>
      <p className="mt-5 max-w-2xl text-white/65 leading-relaxed">{intro}</p>
      <p className="mt-3 text-sm text-white/60">Mise à jour : {LEGAL_UPDATED}</p>
      <div className="mt-12 space-y-12">
        {sections.map((section) => (
          <div key={section.title}>
            <h2 className="font-serif font-bold text-2xl text-white">{section.title}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className="mt-3 text-white/65 leading-relaxed">{text}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  </section>
);
