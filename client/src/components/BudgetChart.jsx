const BudgetChart = ({ items, totalBudget }) => {
  const totalEstimated = items.reduce((sum, item) => sum + item.estimatedCost, 0);
  const totalActual = items.reduce((sum, item) => sum + item.actualCost, 0);
  const percentage = totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0;

  const colors = [
    'bg-primary-500', 'bg-accent-500', 'bg-emerald-500', 'bg-amber-500',
    'bg-rose-500', 'bg-violet-500', 'bg-cyan-500', 'bg-pink-500'
  ];

  return (
    <div className="space-y-6">
      {/* Total Budget Circle */}
      <div className="flex items-center justify-center">
        <div className="relative w-48 h-48">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="96" cy="96" r="80" fill="none" stroke="currentColor" strokeWidth="12"
              className="text-surface-800" />
            <circle cx="96" cy="96" r="80" fill="none" stroke="url(#gradient)" strokeWidth="12"
              strokeDasharray={`${percentage * 5.03} ${503}`}
              strokeLinecap="round" className="transition-all duration-1000" />
            <defs>
              <linearGradient id="gradient">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-white">{percentage}%</span>
            <span className="text-xs text-surface-400">spent</span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-xs text-surface-400">Budget</p>
          <p className="text-lg font-bold text-white">₹{totalBudget?.toLocaleString('en-IN') || '0'}</p>
        </div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-xs text-surface-400">Estimated</p>
          <p className="text-lg font-bold text-amber-400">₹{totalEstimated.toLocaleString('en-IN')}</p>
        </div>
        <div className="glass rounded-xl p-3 text-center">
          <p className="text-xs text-surface-400">Actual</p>
          <p className={`text-lg font-bold ${totalActual > totalBudget ? 'text-red-400' : 'text-emerald-400'}`}>
            ₹{totalActual.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Category Bars */}
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={item._id || i} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-surface-300">{item.category}</span>
              <span className="text-surface-400">
                ₹{item.actualCost.toLocaleString('en-IN')} / ₹{item.estimatedCost.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="h-2 bg-surface-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${colors[i % colors.length]}`}
                style={{ width: `${item.estimatedCost > 0 ? Math.min((item.actualCost / item.estimatedCost) * 100, 100) : 0}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BudgetChart;
