import React, { useState } from 'react';
import { FAQ_ITEMS } from '../data/content';
import { ChevronDown, HelpCircle, Sparkles, MessageCircle } from 'lucide-react';

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<string>('Tous');

  const categories = ['Tous', 'Paiement & Caution', 'Réservation & Annulation', 'Prise en charge', 'Assurances'];

  const filteredItems = activeCategory === 'Tous'
    ? FAQ_ITEMS
    : FAQ_ITEMS.filter(item => item.category === activeCategory);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 bg-sand-50 border-b border-sand-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-200 text-petrol-900 text-xs font-semibold uppercase tracking-wider mb-3">
            <HelpCircle className="w-3.5 h-3.5 text-terracotta-600" />
            Questions Fréquentes
          </div>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-petrol-950">
            Tout savoir sur notre fonctionnement
          </h2>
          <p className="mt-3 text-stone-600 text-sm sm:text-base">
            Des réponses claires et sans jargon sur nos locations et nos services B & W.
          </p>

          {/* Categories Tab */}
          <div className="flex items-center justify-center gap-2 flex-wrap mt-6">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setOpenIndex(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-petrol-900 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-sand-300 hover:bg-sand-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filteredItems.map((item, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-sand-300/80 overflow-hidden transition-all shadow-2xs"
              >
                <button
                  onClick={() => toggle(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-sand-50/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta-600 bg-terracotta-50 px-2 py-0.5 rounded">
                      {item.category}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-petrol-950 font-serif">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-stone-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-terracotta-600' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-sand-100 animate-fadeIn">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Direct Contact assistance callout */}
        <div className="mt-12 bg-white rounded-2xl p-6 border border-sand-200 text-center flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            <h4 className="font-serif font-bold text-base text-petrol-950">Vous avez une question spécifique ?</h4>
            <p className="text-xs text-stone-500 mt-0.5">Nos experts en agence vous répondent 7j/7 de 06h à 23h.</p>
          </div>
          <a
            href="tel:0800942026"
            className="px-5 py-2.5 rounded-xl bg-petrol-900 text-white text-xs font-semibold hover:bg-petrol-800 transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-terracotta-400" />
            <span>Appeler le 0800 94 20 26</span>
          </a>
        </div>

      </div>
    </section>
  );
};
