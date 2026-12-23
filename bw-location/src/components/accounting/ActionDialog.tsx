import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useBackToClose } from '../../utils/useBackToClose';

export interface DialogField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  value?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  min?: number;
  max?: number | string;
}

export interface DialogConfig {
  title: string;
  description?: string;
  submitLabel: string;
  fields: DialogField[]; // le nom de l'employé est toujours ajouté à la fin
  onSubmit: (values: Record<string, string>) => Promise<void>;
}

const EMPLOYEE_KEY = 'bw_accounting_employee';
const inputClass = 'mt-1 w-full h-11 px-3 rounded-lg border border-sand-300 bg-white text-stone-800 text-sm';

/** Petite fenêtre de saisie commune à toutes les écritures comptables. */
export const ActionDialog: React.FC<{ config: DialogConfig; onClose: () => void }> = ({ config, onClose }) => {
  useBackToClose(true, onClose);
  const fields: DialogField[] = [...config.fields, { name: 'by', label: 'Employé', type: 'text', value: localStorage.getItem(EMPLOYEE_KEY) ?? '' }];
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value ?? ''])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      localStorage.setItem(EMPLOYEE_KEY, values.by.trim());
      await config.onSubmit(values);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="action-title">
      <form onSubmit={submit} className="bg-white text-stone-700 rounded-2xl w-full max-w-md max-h-full overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="-mx-5 -mt-5 sm:-mx-6 sm:-mt-6 px-5 sm:px-6 py-3 bg-ink-950 flex items-center justify-between gap-3">
          <Logo className="h-10! shrink-0" />
          <h2 id="action-title" className="flex-1 min-w-0 text-base font-bold font-serif text-white">{config.title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-11 h-11 -mr-2 shrink-0 inline-flex items-center justify-center rounded-lg text-white hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        {config.description && <p className="text-sm">{config.description}</p>}
        {fields.map((f) => {
          const common = {
            name: f.name,
            required: !f.optional,
            value: values[f.name],
            className: inputClass,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [f.name]: e.target.value })),
          };
          return (
            <label key={f.name} className="block text-xs font-semibold text-stone-600">
              {f.label}
              {f.type === 'select' ? (
                <select {...common}>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <input {...common} type={f.type} min={f.min} max={f.max} step={f.type === 'number' ? 1 : undefined} maxLength={f.type === 'text' ? 200 : undefined} />
              )}
            </label>
          );
        })}
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <button type="submit" disabled={saving} className="h-11 px-5 rounded-lg bg-ember-500 hover:bg-ember-400 disabled:opacity-60 text-ink-950 text-sm font-bold cursor-pointer">
          {saving ? 'Enregistrement…' : config.submitLabel}
        </button>
      </form>
    </div>
  );
};
