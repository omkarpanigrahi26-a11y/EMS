import React from 'react';

const StatCard = ({ title, value, icon: Icon, color = 'emerald', subtext }) => {
  const isGold = color === 'gold';

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-start justify-between hover:shadow-md transition-shadow`}>
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-slate-800">{value}</h3>
        {subtext && <p className="text-xs text-slate-500 mt-2">{subtext}</p>}
      </div>
      {Icon && (
        <div className={`p-3 rounded-lg ${isGold ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
          <Icon size={24} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
