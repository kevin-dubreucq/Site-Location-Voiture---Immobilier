import React from 'react';
import { TESTIMONIALS } from '../data/content';
import { PublicReviews } from '../types';
import { Star } from 'lucide-react';
import { StarRow } from './ui/Stars';

interface CustomerReviewsProps {
  data: PublicReviews;
  onLeaveReview: () => void;
}

/** Avis de l'accueil : les vrais avis dès qu'il y en a un avec un commentaire, sinon les textes de présentation. */
export const CustomerReviews: React.FC<CustomerReviewsProps> = ({ data, onLeaveReview }) => {
  const real = data.reviews
    .filter((r) => r.comment)
    .slice(0, 5)
    .map((r) => ({
      id: r.id,
      name: r.author,
      meta: new Date(r.createdAt).toLocaleDateString('fr-FR'),
      rating: r.serviceRating,
      comment: r.comment,
      carModel: r.carName,
    }));
  const items = real.length
    ? real
    : TESTIMONIALS.map((t) => ({ id: t.id, name: t.name, meta: t.city, rating: t.rating, comment: t.comment, carModel: t.carModel }));
  const [first, ...others] = items;

  return (
    <section className="relative py-14 sm:py-24 bg-ink-950 text-bone border-b border-white/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50 mb-10">
          <span className="font-mono text-ember-500">05</span>
          <span className="w-8 h-px bg-white/20" />
          Avis clients
          <div className="ml-auto flex items-center gap-4 normal-case tracking-normal text-xs">
            {data.serviceRating && (
              <span className="flex items-center gap-1.5 text-white/60">
                <Star className="w-3.5 h-3.5 fill-ember-500 text-ember-500" />
                <span className="font-mono text-white">{data.serviceRating.rating.toLocaleString('fr-FR')}</span> / 5 · {data.serviceRating.count} avis
              </span>
            )}
            <button
              onClick={onLeaveReview}
              className="h-9 px-4 rounded-md border border-white/20 hover:border-ember-500 text-white font-semibold cursor-pointer"
            >
              Noter ma location
            </button>
          </div>
        </div>

        {first && (
          <figure className="max-w-5xl">
            <blockquote className="font-serif font-bold text-2xl sm:text-4xl leading-tight text-white break-words">
              <span className="text-ember-500">“</span>
              {first.comment}
              <span className="text-ember-500">”</span>
            </blockquote>
            <figcaption className="mt-6 text-sm text-white/55">
              <span className="text-white font-semibold">{first.name}</span> · {first.meta} · a loué {first.carModel}
            </figcaption>
          </figure>
        )}

        {others.length > 0 && (
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-4">
            {others.map((t) => (
              <figure key={t.id} className="rounded-lg border border-white/10 p-7 bg-ink-900/60">
                <StarRow value={t.rating} className="mb-4" />
                <blockquote className="text-[15px] text-white/75 leading-relaxed break-words">« {t.comment} »</blockquote>
                <figcaption className="mt-5 pt-5 border-t border-white/10 text-[13px] text-white/50">
                  <span className="text-white font-semibold">{t.name}</span> · {t.meta}
                  <span className="block text-[12px] text-ember-400 mt-0.5">A loué {t.carModel}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
