import React, { useState } from 'react';
import { FAQ_ITEMS } from '../data/content';
import { CONTACTS, CONTACT_NOTE } from '../data/contacts';
import { Plus, Phone } from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';

export const FaqSection: React.FC<{ index: string }> = ({ index }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<string>('Tous');

  const categories = ['Tous', 'Paiement & Caution', 'Réservation & Annulation', 'Prise en charge'];
  const filteredItems = activeCategory === 'Tous' ? FAQ_ITEMS : FAQ_ITEMS.filter((item) => item.category === activeCategory);

  return (
    <section id="faq" className="relative py-14 sm:py-24 bg-bone text-ink-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <SectionHeading light index={index} eyebrow="FAQ" title={<>Les questions<br />qu’on nous pose</>} />
          <div className="flex flex-wrap gap-1.5 -mt-4">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setOpenIndex(null);
                }}
                aria-pressed={activeCategory === cat}
                className={`h-10 sm:h-9 px-3.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer ${
                  activeCategory === cat ? 'bg-ink-950 text-white' : 'border border-ink-950/15 text-ink-950/60 hover:text-ink-950 hover:border-ink-950/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-10 rounded-lg bg-ink-950 text-white p-6">
            <div className="font-serif font-bold text-lg">Une question précise ?</div>
            <p className="text-sm text-white/55 mt-1">{CONTACT_NOTE}</p>
            <div className="mt-5 space-y-2">
              {CONTACTS.map((c) => (
                <a
                  key={c.phone}
                  href={`tel:${c.phone.replace(/[^0-9]/g, '')}`}
                  className="flex items-center justify-between gap-4 rounded-md border border-white/10 hover:border-ember-500 px-4 py-3 transition-colors"
                >
                  <span>
                    <span className="block text-sm font-semibold">{c.name}</span>
                    <span className="block text-[12px] text-white/50">{c.role}</span>
                  </span>
                  <span className="flex items-center gap-2 whitespace-nowrap font-mono text-ember-400">
                    <Phone className="w-4 h-4" />
                    {c.phone}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 border-t border-ink-950/15">
          {filteredItems.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="border-b border-ink-950/15">
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full py-6 text-left flex items-start justify-between gap-6 cursor-pointer group"
                >
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-ember-600 mb-1.5">{item.category}</span>
                    <span className="font-serif font-bold text-lg leading-snug group-hover:text-ember-600 transition-colors">{item.question}</span>
                  </span>
                  <span
                    className={`mt-5 w-8 h-8 shrink-0 rounded-md border flex items-center justify-center transition-all ${
                      isOpen ? 'bg-ink-950 border-ink-950 text-white rotate-45' : 'border-ink-950/20 text-ink-950/60'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </span>
                </button>
                {isOpen && <p className="pb-6 pr-14 text-[15px] text-ink-950/65 leading-relaxed animate-fadeIn">{item.answer}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
