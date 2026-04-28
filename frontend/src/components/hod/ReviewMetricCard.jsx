import React from 'react';

const ReviewMetricCard = ({ title, metric, icon: Icon, detailsTitle, detailsList, colorClass, iconBgClass }) => {
  return (
    <div className="relative group bg-white border border-stone-200/60 rounded-2xl p-8 shadow-card hover:shadow-soft-warm transition-all duration-500 min-h-[160px] flex flex-col justify-center overflow-hidden">
      {/* Default State */}
      <div className="flex items-center justify-between group-hover:translate-y-[-20%] group-hover:opacity-0 transition-all duration-500 ease-in-out">
        <div>
          <h4 className="text-[11px] font-black text-stone-400 uppercase tracking-[0.2em] mb-3">{title}</h4>
          <p className="text-4xl font-black text-stone-800 tracking-tight">{metric}</p>
        </div>
        <div className={`p-4 rounded-2xl ${iconBgClass} ${colorClass} shadow-inner border border-stone-100`}>
          <Icon size={28} />
        </div>
      </div>

      {/* Hover Details State */}
      <div className="absolute inset-0 p-8 bg-white opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-500 ease-out flex flex-col pointer-events-none group-hover:pointer-events-auto">
        <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-[0.2em] mb-4 pb-2 border-b border-stone-100">{detailsTitle}</h4>
        <ul className="space-y-3 overflow-y-auto custom-scrollbar flex-1 pr-2 text-sm text-stone-600 font-medium">
          {detailsList && detailsList.length > 0 ? (
            detailsList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className={`w-2 h-2 mt-1.5 rounded-full ${colorClass.replace('text-', 'bg-').split(' ')[0]} shadow-sm`} />
                <span className="flex-1 leading-tight">{item}</span>
              </li>
            ))
          ) : (
            <li className="text-stone-300 italic font-normal">All optimal. No issues detected.</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default ReviewMetricCard;
