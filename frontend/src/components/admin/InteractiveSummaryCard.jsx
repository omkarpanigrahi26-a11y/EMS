import React from 'react';

const InteractiveSummaryCard = ({ icon: Icon, title, total, details, colorClass, iconClass, detailRenderer }) => {
  return (
    <div className="relative group bg-white rounded-xl shadow-sm hover:shadow-md border border-slate-200 p-6 overflow-hidden transition-all duration-300 h-40">
      {/* Default State Content */}
      <div className="flex items-start justify-between absolute inset-0 p-6 transition-all duration-300 group-hover:-translate-y-full group-hover:opacity-0">
        <div>
          <h3 className="text-sm font-medium text-slate-500 mb-1">{title}</h3>
          <p className="text-4xl font-bold text-slate-800">{total}</p>
        </div>
        <div className={`p-3 rounded-xl ${colorClass} ${iconClass}`}>
          <Icon size={28} />
        </div>
      </div>

      {/* Hover State Content */}
      <div className="absolute inset-0 p-6 bg-white opacity-0 translate-y-full group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-center">
        <h4 className="text-sm font-semibold text-slate-700 mb-2 border-b border-slate-100 pb-1">Details</h4>
        <ul className="space-y-2 overflow-y-auto max-h-[100px] pr-2 custom-scrollbar text-sm text-slate-600">
          {details && details.length > 0 ? (
            details.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${colorClass.replace('bg-', 'bg-').split(' ')[0]}`}></span>
                <span className="truncate">{detailRenderer(item)}</span>
              </li>
            ))
          ) : (
            <li className="text-slate-400 italic">No recent data available.</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default InteractiveSummaryCard;
