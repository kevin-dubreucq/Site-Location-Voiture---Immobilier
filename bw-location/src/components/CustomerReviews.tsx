import React from 'react';
import { TESTIMONIALS } from '../data/content';
import { Star, Quote, CheckCircle2 } from 'lucide-react';

export const CustomerReviews: React.FC = () => {
  return (
    <section className="py-20 bg-white border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-200 text-petrol-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            Note moyenne : 4.93 / 5 sur 1 420+ avis
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
            Ils ont roulé avec B & W
          </h2>
          <p className="mt-3 text-stone-600 text-sm sm:text-base">
            Découvrez les retours d'expérience de nos clients à travers Los Santos et Blaine County.
          </p>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.id}
              className="bg-sand-50/70 rounded-2xl p-6 sm:p-7 border border-sand-200 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between relative"
            >
              <Quote className="w-8 h-8 text-terracotta-300/40 absolute top-6 right-6 pointer-events-none" />

              <div>
                {/* Rating Stars */}
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-xs text-stone-400 ml-2">{t.date}</span>
                </div>

                <p className="text-stone-700 text-xs sm:text-sm leading-relaxed mb-6 italic">
                  « {t.comment} »
                </p>
              </div>

              <div className="pt-4 border-t border-sand-200 flex items-center gap-3">
                <img
                  src={t.avatar}
                  alt={t.name}
                  className="w-11 h-11 rounded-full object-cover border border-sand-300"
                />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-petrol-950 flex items-center gap-1">
                    {t.name}
                    <span title="Client vérifié">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    </span>
                  </h4>
                  <p className="text-[11px] text-stone-500">{t.role} • {t.city}</p>
                  <span className="text-[10px] font-semibold text-terracotta-700">
                    Modèle loué : {t.carModel}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
