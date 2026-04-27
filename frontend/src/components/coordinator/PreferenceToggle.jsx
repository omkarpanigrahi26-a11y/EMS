import React from 'react';

const PreferenceToggle = ({ isOpen, onToggle, loading }) => {
  return (
    <div className="flex items-center gap-4">
      <button
        onClick={() => onToggle(!isOpen)}
        disabled={loading}
        className={`relative px-6 py-2 flex items-center justify-center rounded-lg font-bold text-sm transition-all duration-300 disabled:opacity-50
          ${isOpen 
            ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' 
            : 'bg-emerald-600 text-white border border-emerald-500 hover:bg-emerald-700 shadow-sm'
          }`}
      >
        {isOpen ? 'Close Window & Run Allocation' : 'Open Preference Window'}
      </button>
    </div>
  );
};

export default PreferenceToggle;
