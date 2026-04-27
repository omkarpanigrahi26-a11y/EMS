import React from 'react';
import { ArrowRight } from 'lucide-react';

const phases = [
  { id: 1, label: 'Data Ingestion' },
  { id: 2, label: 'Preferences' },
  { id: 3, label: 'Allocation' },
  { id: 4, label: 'Exceptions' }
];

const PhaseIndicator = ({ currentPhase }) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto py-2">
      {phases.map((phase, index) => {
        const isActive = phase.id === currentPhase;
        const isPast = phase.id < currentPhase;

        let badgeClass = 'border border-slate-200 bg-slate-100 text-slate-500';
        if (isActive) badgeClass = 'border border-emerald-200 bg-emerald-100 text-emerald-700'; // emerald
        if (isPast) badgeClass = 'border border-amber-200 bg-amber-100 text-amber-700';   // gold (done)

        return (
          <React.Fragment key={phase.id}>
            <div className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide whitespace-nowrap ${badgeClass} ${isActive ? 'shadow-sm' : ''}`}>
              {phase.id}. {phase.label}
            </div>
            {index < phases.length - 1 && (
              <ArrowRight size={14} className={isPast ? 'text-amber-400' : 'text-slate-300'} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default PhaseIndicator;
