import React from 'react';

const ReviewMetricCard = ({ title, metric, icon: Icon, detailsTitle, detailsList, colorClass, iconBgClass }) => {
  return (
    <div className="relative group bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-300 min-h-[140px] flex flex-col justify-center">
      {/* Default State */}
      <div className="flex items-center justify-between group-hover:opacity-0 transition-opacity duration-300">
        <div>
          <h4 className="text-sm font-medium text-slate-500 mb-2">{title}</h4>
          <p className="text-3xl font-bold text-slate-800">{metric}</p>
        </div>
        <div className={`p-3 rounded-xl ${iconBgClass} ${colorClass}`}>
          <Icon size={24} />
        </div>
      </div>

      {/* Hover Details State */}
      <div className="absolute inset-0 p-6 bg-white rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col pointer-events-none group-hover:pointer-events-auto">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 pb-2 border-b border-gray-100">{detailsTitle}</h4>
        <ul className="space-y-2 overflow-y-auto custom-scrollbar flex-1 pr-2 text-sm text-slate-700">
          {detailsList && detailsList.length > 0 ? (
            detailsList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className={`w-1.5 h-1.5 mt-1.5 rounded-full ${colorClass.replace('text-', 'bg-').split(' ')[0]}`} />
                <span className="flex-1">{item}</span>
              </li>
            ))
          ) : (
            <li className="text-slate-400 italic">All optimal. No issues detected.</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default ReviewMetricCard;
