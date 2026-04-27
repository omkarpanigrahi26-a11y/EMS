import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

const ConflictBanner = ({ conflicts }) => {
  if (!conflicts || conflicts.length === 0) return null;

  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-xl mb-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="p-2 bg-red-100 text-red-600 rounded-lg">
          <ShieldAlert size={24} />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-red-800 mb-1">Critical Scheduling Conflicts Detected</h3>
          <p className="text-red-700 text-sm mb-4">
            The system has identified severe errors in the pending schedule. Final approval is disabled until these conflicts are resolved by the Coordinator or via Force Overrides.
          </p>
          
          <ul className="space-y-2">
            {conflicts.map((conflict, idx) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-red-600 font-medium">
                <AlertTriangle size={14} className="flex-shrink-0" />
                <span>{conflict}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ConflictBanner;
