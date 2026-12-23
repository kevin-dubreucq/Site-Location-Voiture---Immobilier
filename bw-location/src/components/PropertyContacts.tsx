import React from 'react';
import { Phone } from 'lucide-react';
import { CONTACTS } from '../data/contacts';

/** Numéros à appeler pour visiter un bien. `light` : sur fond clair. */
export const PropertyContacts: React.FC<{ light?: boolean }> = ({ light = false }) => (
  <div className="flex flex-col sm:flex-row gap-3">
    {CONTACTS.map((c) => (
      <a
        key={c.phone}
        href={`tel:${c.phone.replace(/[^0-9]/g, '')}`}
        className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${
          light ? 'border-sand-300 text-petrol-950 hover:bg-sand-50' : 'border-white/15 text-white hover:border-white/35'
        }`}
      >
        <Phone className={`w-4 h-4 shrink-0 ${light ? 'text-ember-600' : 'text-ember-500'}`} />
        <span className="text-sm">
          <span className="font-mono font-bold">{c.phone}</span>
          <span className={`block text-xs ${light ? 'text-stone-600' : 'text-white/60'}`}>{c.name}, {c.role.toLowerCase()}</span>
        </span>
      </a>
    ))}
  </div>
);
