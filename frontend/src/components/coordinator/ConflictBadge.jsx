import React from 'react';
import { AlertCircle } from 'lucide-react';

const ConflictBadge = ({ message, count }) => {
  if (!count && !message) return null;
  
  return (
    <div className="flex items-start gap-2 p-3 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 text-sm">
      <AlertCircle size={18} className="shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold">{count ? `${count} Conflicts Found` : 'Conflict Found'}</p>
        {message && <p className="text-red-400/80 mt-1">{message}</p>}
      </div>
    </div>
  );
};

export default ConflictBadge;
