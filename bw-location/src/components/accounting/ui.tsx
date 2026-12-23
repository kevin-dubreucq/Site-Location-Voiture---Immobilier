import React from 'react';

export const Card: React.FC<{ label: string; value: string; note?: string }> = ({ label, value, note }) => (
  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-sand-200 min-w-0">
    <div className="text-xs font-semibold text-stone-500">{label}</div>
    <div className="mt-1 text-xl sm:text-3xl font-bold font-serif text-petrol-950 break-words">{value}</div>
    {note && <div className="mt-1 text-[11px] text-stone-500">{note}</div>}
  </div>
);

export const Section: React.FC<{ title: string; action?: React.ReactNode; empty?: string; children?: React.ReactNode }> = ({ title, action, empty, children }) => (
  <section className="bg-white rounded-2xl border border-sand-200 overflow-hidden">
    <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-sand-200">
      <h3 className="text-sm font-bold text-petrol-950">{title}</h3>
      {action}
    </div>
    {empty ? <p className="p-6 text-center text-sm text-stone-600">{empty}</p> : children}
  </section>
);

export const Rows: React.FC<{ children: React.ReactNode }> = ({ children }) => <ul className="divide-y divide-sand-200">{children}</ul>;

export const Row: React.FC<{ title: React.ReactNode; details: React.ReactNode[]; amount: string; actions?: React.ReactNode }> = ({ title, details, amount, actions }) => (
  <li className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
    <div className="min-w-0 flex-1 basis-48 text-xs text-stone-600 space-y-0.5">
      <div className="text-sm font-bold text-petrol-950 break-words">{title}</div>
      {details.filter(Boolean).map((d, i) => <div key={i} className="break-words">{d}</div>)}
    </div>
    <div className="flex items-center gap-3 ml-auto">
      <strong className="text-sm text-petrol-950 whitespace-nowrap">{amount}</strong>
      {actions}
    </div>
  </li>
);

const TONES = {
  gold: 'bg-ember-500 hover:bg-ember-400 text-ink-950 font-bold',
  light: 'border border-sand-300 bg-white hover:bg-sand-50 text-stone-700 font-semibold',
};
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONES }> = ({ tone = 'light', className = '', ...props }) => (
  <button type="button" {...props} className={`h-11 sm:h-9 px-3.5 rounded-lg text-xs whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${TONES[tone]} ${className}`} />
);
