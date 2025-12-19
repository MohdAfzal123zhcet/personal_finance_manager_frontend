import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { BarChart3, TrendingUp, Calendar, AlertTriangle } from 'lucide-react';
import { calculateOverviewAnalytics, formatCurrency } from '../../utils/reportAnalytics';

const OverviewReport = ({ transactions, formatCurrency: customFormatCurrency }) => {
  const analytics = useMemo(() => {
    return calculateOverviewAnalytics(transactions);
  }, [transactions]);

  const formatCurrencyValue = customFormatCurrency || formatCurrency;

  if (!transactions || transactions.length === 0) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
          <div className="text-center py-16">
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 rounded-full">
                <BarChart3 className="h-12 w-12 text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-4">Overview Report</h2>
            <p className="text-gray-600">No transaction data available for the selected period.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2 flex items-center">
              <BarChart3 className="mr-3 text-purple-600" />
              Overview Report
            </h2>
            <p className="text-gray-600">Complete financial overview for the selected period</p>
          </div>
        </div>

        {/* Monthly Trend Chart */}
        <div className="mb-8">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Monthly Income vs Expense Trend</h3>
            <div className="relative">
              <MonthlyTrendChart data={analytics.monthlyData} formatCurrency={formatCurrencyValue} />
            </div>
          </div>
        </div>

        {/* Key Insights Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <InsightCard
            title="Total Expenses"
            value={formatCurrencyValue(analytics.totalExpenses)}
            icon="💸"
            color="from-red-400 to-red-600"
          />
          <InsightCard
            title="Monthly Average"
            value={formatCurrencyValue(analytics.averageMonthly || 0)}
            icon="📊"
            color="from-blue-400 to-blue-600"
          />
          {analytics.highestMonth && (
            <InsightCard
              title="Peak Month"
              value={formatCurrencyValue(analytics.highestMonth.expenses)}
              subtitle={formatMonthYear(analytics.highestMonth.month)}
              icon="🔥"
              color="from-orange-400 to-orange-600"
            />
          )}
          <InsightCard
            title="Growth Rate"
            value={`${analytics.growthRate >= 0 ? '+' : ''}${analytics.growthRate.toFixed(1)}%`}
            icon={analytics.growthRate >= 0 ? "📈" : "📉"}
            color={analytics.growthRate >= 0 ? "from-green-400 to-green-600" : "from-red-400 to-red-600"}
          />
        </div>

        {/* Quick Stats Summary */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Period Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatItem label="Total Months" value={analytics.monthlyData.length} />
            <StatItem label="Total Transactions" value={transactions.filter(t => t.isExpense).length} />
            <StatItem label="Daily Average" value={formatCurrencyValue(analytics.averageMonthly / 30)} />
            <StatItem 
              label="Consistency" 
              value={`${calculateConsistency(analytics.monthlyData)}%`}
              tooltip={`${calculateActiveDays(transactions)} active transaction days`}
            />
          </div>
        </div>

        {/* Insights */}
        {analytics.insights && analytics.insights.length > 0 && (
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Key Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics.insights.map((insight, index) => (
                <InsightItem key={index} insight={insight} formatCurrency={formatCurrencyValue} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const MonthlyTrendChart = ({ data, formatCurrency }) => {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No data available for chart
      </div>
    );
  }

  // Calculate max values for scaling
  const maxExpense = Math.max(...data.map(d => d.expenses));
  const maxIncome = Math.max(...data.map(d => d.income || 0));
  const maxValue = Math.max(maxExpense, maxIncome);
  
  return (
    <div className="space-y-4">
      {data.map((month, index) => {
        const expensePercentage = maxValue > 0 ? (month.expenses / maxValue) * 100 : 0;
        const incomePercentage = maxValue > 0 ? ((month.income || 0) / maxValue) * 100 : 0;
        
        return (
          <div key={month.month} className="space-y-1">
            <div className="flex items-center">
              <div className="w-16 text-sm text-gray-600 mr-4">
                {formatMonthYear(month.month).split(' ')[0]}
              </div>
              <div className="flex-1 space-y-1">
                {/* Income Bar */}
                <div className="flex items-center">
                  <div className="w-14 text-xs text-green-600 mr-2 font-medium">Income</div>
                  <div className="flex-1 bg-gray-200 rounded-full h-5 relative">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-500 h-5 rounded-full transition-all duration-1000"
                      style={{ width: `${incomePercentage}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700">
                      {formatCurrency(month.income || 0)}
                    </span>
                  </div>
                </div>
                {/* Expense Bar */}
                <div className="flex items-center">
                  <div className="w-14 text-xs text-purple-600 mr-2 font-medium">Expense</div>
                  <div className="flex-1 bg-gray-200 rounded-full h-5 relative">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-5 rounded-full transition-all duration-1000"
                      style={{ width: `${expensePercentage}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700">
                      {formatCurrency(month.expenses)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const InsightCard = ({ title, value, subtitle, icon, color }) => {
  return (
    <div className={`bg-gradient-to-br ${color} rounded-2xl p-6 text-white transform hover:scale-105 transition-transform duration-300`}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-2xl">{icon}</div>
        <div className="text-right">
          <p className="text-white/80 text-sm font-medium">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          {subtitle && <p className="text-white/80 text-xs mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
};

const StatItem = ({ label, value, tooltip }) => {
  return (
    <div className="text-center relative group">
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-sm text-gray-600 cursor-help">{label}</p>
      {tooltip && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 text-xs text-white bg-gray-800 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10 shadow-lg">
          {tooltip}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
        </div>
      )}
    </div>
  );
};

const InsightItem = ({ insight, formatCurrency }) => {
  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <div className="flex items-start">
        <span className="text-2xl mr-3">{insight.icon}</span>
        <div>
          <h4 className="font-semibold text-gray-800">{insight.title}</h4>
          <p className="text-sm text-gray-600 mb-1">{insight.message}</p>
          {typeof insight.value === 'number' && (
            <p className="font-bold text-purple-600">
              {insight.type.includes('growth') ? 
                `${insight.value > 0 ? '+' : ''}${insight.value.toFixed(1)}%` :
                formatCurrency(insight.value)
              }
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const formatMonthYear = (monthKey) => {
  if (!monthKey || typeof monthKey !== 'string') {
    return 'Invalid Date';
  }
  
  const [year, month] = monthKey.split('-');
  
  // Validate year and month
  const yearNum = parseInt(year, 10);
  const monthNum = parseInt(month, 10);
  
  if (isNaN(yearNum) || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
    return 'Invalid Date';
  }
  
  const date = new Date(yearNum, monthNum - 1);
  
  // Check if the date is valid
  if (isNaN(date.getTime())) {
    return 'Invalid Date';
  }
  
  return format(date, 'MMMM yyyy');
};

const calculateActiveDays = (transactions) => {
  const uniqueDates = new Set();
  transactions.forEach(transaction => {
    if (transaction.transactionDateTime) {
      const date = new Date(transaction.transactionDateTime).toDateString();
      uniqueDates.add(date);
    }
  });
  return uniqueDates.size;
};

const calculateConsistency = (monthlyData) => {
  if (monthlyData.length < 2) return 100;
  
  const amounts = monthlyData.map(m => m.expenses);
  const average = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const variance = amounts.reduce((sum, amount) => sum + Math.pow(amount - average, 2), 0) / amounts.length;
  const stdDev = Math.sqrt(variance);
  const coefficient = average > 0 ? (stdDev / average) : 0;
  
  return Math.max(0, Math.min(100, Math.round((1 - coefficient) * 100)));
};

export default OverviewReport;