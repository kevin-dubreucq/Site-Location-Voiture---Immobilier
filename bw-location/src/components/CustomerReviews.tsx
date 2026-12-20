import React from 'react';
import { TESTIMONIALS } from '../data/content';
import { Star } from 'lucide-react';

export const CustomerReviews: React.FC = () => {
  const [first, ...others] = TESTIMONIALS;

  return (
    <section className="relative py-24 bg-ink-950 text-bone border-b border-white/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50 mb-10">
          <span className="font-mono text-ember-500">05</span>
          <span className="w-8 h-px bg-white/20" />
          Avis clients
          <span className="ml-auto flex items-center gap-1.5 normal-case tracking-normal text-white/60 text-xs">
            <Star className="w-3.5 h-3.5 fill-ember-500 text-ember-500" />
            <span className="font-mono text-white">4.93</span> / 5 · 1 420+ avis
          </span>
        </div>

        {first && (
          <figure className="max-w-5xl">
            <blockquote className="font-serif font-bold text-2xl sm:text-4xl leading-tight text-white">
              <span className="text-ember-500">“</span>
              {first.comment}
              <span className="text-ember-500">”</span>
            </blockquote>
            <figcaption className="mt-6 text-sm text-white/55">
              <span className="text-white font-semibold">{first.name}</span> · {first.city} · a loué {first.carModel}
            </figcaption>
          </figure>
        )}

        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-4">
          {others.map((t) => (
            <figure key={t.id} className="rounded-lg border border-white/10 p-7 bg-ink-900/60">
              <div className="flex items-center gap-0.5 mb-4">
                {[...Array(t.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-ember-500 text-ember-500" />
                ))}
                <span className="text-xs text-white/35 ml-2">{t.date}</span>
              </div>
              <blockquote className="text-[15px] text-white/75 leading-relaxed">« {t.comment} »</blockquote>
              <figcaption className="mt-5 pt-5 border-t border-white/10 text-[13px] text-white/50">
                <span className="text-white font-semibold">{t.name}</span> · {t.city}
                <span className="block text-[12px] text-ember-400 mt-0.5">A loué {t.carModel}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};
