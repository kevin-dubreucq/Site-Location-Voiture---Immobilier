import React from 'react';
import { Star } from 'lucide-react';

/** Note en lecture seule (1 à 5 étoiles). */
export const StarRow: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => (
  <span role="img" aria-label={`${value} sur 5`} className={`flex items-center gap-0.5 ${className}`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} className={`w-3.5 h-3.5 ${n <= value ? 'fill-ember-500 text-ember-500' : 'text-stone-400'}`} />
    ))}
  </span>
);

/** Choix d'une note : de vrais boutons radio, utilisables au clavier. */
export const StarInput: React.FC<{ label: string; name: string; value: number; onChange: (n: number) => void }> = ({
  label,
  name,
  value,
  onChange,
}) => (
  <fieldset className="flex items-center justify-between gap-3">
    <legend className="float-left text-xs font-semibold text-petrol-950">{label}</legend>
    <div className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="p-1 cursor-pointer rounded-md has-focus-visible:outline-2 has-focus-visible:outline-ember-600">
          <input
            type="radio"
            name={name}
            value={n}
            checked={value === n}
            onChange={() => onChange(n)}
            className="sr-only"
            aria-label={`${n} sur 5`}
          />
          <Star className={`w-6 h-6 ${n <= value ? 'fill-ember-500 text-ember-500' : 'text-stone-400'}`} />
        </label>
      ))}
    </div>
  </fieldset>
);
