import React from 'react';

// Champs et boutons communs aux fenêtres de comptes de l'admin
export const INPUT =
  'w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-base sm:text-sm text-stone-800 focus:outline-hidden focus:border-ember-600';
export const PRIMARY =
  'h-11 px-5 rounded-lg bg-ember-500 hover:bg-ember-400 disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed text-ink-950 text-sm font-bold cursor-pointer';
export const SECONDARY =
  'h-11 px-4 rounded-lg border border-sand-300 text-sm font-semibold text-stone-700 hover:bg-sand-50 inline-flex items-center gap-2 cursor-pointer';

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue.');

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-sm font-semibold text-stone-700">{label}</span>
    {children}
  </label>
);

export const ErrorText: React.FC<{ children: string | null }> = ({ children }) =>
  children && <p role="alert" className="text-sm text-rose-700">{children}</p>;
