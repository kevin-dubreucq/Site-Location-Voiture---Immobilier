import React from 'react';
import { TuningSpecs } from '../types';
import { Zap, Gauge, Disc, ArrowDownUp } from 'lucide-react';

interface GtaTuningBadgeProps {
  tuning: TuningSpecs;
  compact?: boolean;
}

export const GtaTuningBadge: React.FC<GtaTuningBadgeProps> = ({ tuning, compact = false }) => {
  // Helper to render 5 level bars
  const renderBars = (level: number, colorClass: string) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((lvl) => (
          <div
            key={lvl}
            className={`h-2 rounded-xs transition-all ${
              lvl <= level
                ? `${colorClass} shadow-xs`
                : 'bg-stone-200'
            } ${compact ? 'w-2 h-1.5' : 'w-4 h-2'}`}
          />
        ))}
      </div>
    );
  };

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 bg-sand-100/80 p-2 rounded-xl border border-sand-200 text-[10px]">
        {/* Moteur */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-semibold text-stone-600 flex items-center gap-1">
            <Zap className="w-3 h-3 text-terracotta-600" />
            Moteur :
          </span>
          <div className="flex items-center gap-1">
            {renderBars(tuning.engineLevel, 'bg-terracotta-600')}
            <span className="font-bold text-petrol-950 font-mono text-[9px]">Nv.{tuning.engineLevel}</span>
          </div>
        </div>

        {/* Transmission */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-semibold text-stone-600 flex items-center gap-1">
            <Gauge className="w-3 h-3 text-amber-600" />
            Trans. :
          </span>
          <div className="flex items-center gap-1">
            {renderBars(tuning.transmissionLevel, 'bg-amber-600')}
            <span className="font-bold text-petrol-950 font-mono text-[9px]">Nv.{tuning.transmissionLevel}</span>
          </div>
        </div>

        {/* Freins */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-semibold text-stone-600 flex items-center gap-1">
            <Disc className="w-3 h-3 text-rose-600" />
            Freins :
          </span>
          <div className="flex items-center gap-1">
            {renderBars(tuning.brakesLevel, 'bg-rose-600')}
            <span className="font-bold text-petrol-950 font-mono text-[9px]">Nv.{tuning.brakesLevel}</span>
          </div>
        </div>

        {/* Suspension */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-semibold text-stone-600 flex items-center gap-1">
            <ArrowDownUp className="w-3 h-3 text-emerald-600" />
            Susp. :
          </span>
          <div className="flex items-center gap-1">
            {renderBars(tuning.suspensionLevel, 'bg-emerald-600')}
            <span className="font-bold text-petrol-950 font-mono text-[9px]">Nv.{tuning.suspensionLevel}</span>
          </div>
        </div>
      </div>
    );
  }

  // Full Detailed View for Modals
  return (
    <div className="bg-petrol-950 text-white p-4 rounded-2xl border border-petrol-800 space-y-3">
      <div className="flex items-center justify-between border-b border-petrol-800/80 pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-sand-200 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-terracotta-500 animate-pulse"></span>
          Configurations Los Santos Customs (Niveau 1 à 5)
        </span>
        {tuning.turbo && (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-terracotta-500 text-white uppercase tracking-wider">
            Turbo Équipé
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {/* Moteur */}
        <div className="bg-petrol-900/90 p-2.5 rounded-xl border border-petrol-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-terracotta-500/20 text-terracotta-400 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] text-sand-400 block">Moteur EMS</span>
              <strong className="text-sand-100 font-bold">Niveau {tuning.engineLevel} / 5</strong>
            </div>
          </div>
          {renderBars(tuning.engineLevel, 'bg-terracotta-500')}
        </div>

        {/* Transmission */}
        <div className="bg-petrol-900/90 p-2.5 rounded-xl border border-petrol-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] text-sand-400 block">Transmission</span>
              <strong className="text-sand-100 font-bold">Niveau {tuning.transmissionLevel} / 5</strong>
            </div>
          </div>
          {renderBars(tuning.transmissionLevel, 'bg-amber-400')}
        </div>

        {/* Freins */}
        <div className="bg-petrol-900/90 p-2.5 rounded-xl border border-petrol-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Disc className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] text-sand-400 block">Freins de course</span>
              <strong className="text-sand-100 font-bold">Niveau {tuning.brakesLevel} / 5</strong>
            </div>
          </div>
          {renderBars(tuning.brakesLevel, 'bg-rose-500')}
        </div>

        {/* Suspension */}
        <div className="bg-petrol-900/90 p-2.5 rounded-xl border border-petrol-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ArrowDownUp className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] text-sand-400 block">Suspension</span>
              <strong className="text-sand-100 font-bold">Niveau {tuning.suspensionLevel} / 5</strong>
            </div>
          </div>
          {renderBars(tuning.suspensionLevel, 'bg-emerald-400')}
        </div>
      </div>
    </div>
  );
};
