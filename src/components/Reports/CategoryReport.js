import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Eye, PieChart, ChevronUp, ChevronDown } from 'lucide-react';
import { calculateCategoryAnalytics, formatCurrency } from '../../utils/reportAnalytics';

// Helper function to convert date input to Date object
const convertToDate = (dateTimeInput) => {
  if (!dateTimeInput) return new Date(0);

  try {
    // Handle array format from Spring Boot LocalDateTime serialization
    // Format: [year, month, day, hour, minute] or [year, month, day, hour, minute, second]
    if (Array.isArray(dateTimeInput)) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = dateTimeInput;
      // Note: JavaScript month is 0-indexed, but Spring Boot sends 1-indexed month
      return new Date(year, month - 1, day, hour, minute, second);
    }
    // Handle string formats
    else if (typeof dateTimeInput === 'string') {
      // Handle ISO format (2023-12-01T10:30:00)
      if (dateTimeInput.includes('T')) {
        return new Date(dateTimeInput);
      }
      // Handle date-only format (2023-12-01)
      else if (dateTimeInput.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return new Date(dateTimeInput + 'T00:00:00');
      }
      // Handle other formats
      else {
        return new Date(dateTimeInput);
      }
    } else {
      // If it's already a Date object or number
      return new Date(dateTimeInput);
    }
  } catch (error) {
    console.error('Error converting date:', dateTimeInput, error);
    return new Date(0);
  }
};

// Helper function to format date from array or string format
const formatDate = (dateTimeInput) => {
  if (!dateTimeInput) {
    return 'N/A';
  }

  try {
    const date = convertToDate(dateTimeInput);

    if (isNaN(date.getTime())) {
      return 'No Date';
    }

    return format(date, 'dd MMM yyyy');
  } catch (error) {
    console.error('Error formatting date:', dateTimeInput, error);
    return 'No Date';
  }
};

const CategoryReport = ({ transactions, databaseCategories, formatCurrency: customFormatCurrency }) => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showDrillDown, setShowDrillDown] = useState(false);

  const analytics = useMemo(() => {
    return calculateCategoryAnalytics(transactions, databaseCategories);
  }, [transactions, databaseCategories]);

  const formatCurrencyValue = customFormatCurrency || formatCurrency;

  if (!transactions || transactions.length === 0) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
          <div className="text-center py-16">
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 rounded-full">
                <PieChart className="h-12 w-12 text-white" />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-4">Category Analysis</h2>
            <p className="text-gray-600">No transaction data available for the selected period.</p>
          </div>
        </div>
      </div>
    );
  }

  const handleCategoryClick = (category) => {
    setSelectedCategory(category);
    setShowDrillDown(true);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
        {/* Header */}
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2 flex items-center">
              <PieChart className="mr-3 text-purple-600" />
              Category Analysis
            </h2>
            <p className="text-gray-600">Detailed breakdown of spending by category</p>
          </div>
        </div>

        {/* Category Breakdown Chart */}
        <div className="mb-8">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Category Breakdown</h3>
            <CategoryBreakdownChart 
              data={analytics.categoryBreakdown} 
              formatCurrency={formatCurrencyValue}
              onCategoryClick={handleCategoryClick}
            />
          </div>
        </div>

        {/* Insight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {analytics.topCategory && (
            <InsightCard
              title="Top Category"
              value={formatCurrencyValue(analytics.topCategory.amount)}
              subtitle={`${analytics.topCategory.name} (${analytics.topCategory.percentage}%)`}
              icon={analytics.topCategory.icon}
              color="from-red-400 to-red-600"
            />
          )}
          <InsightCard
            title="Categories Used"
            value={analytics.categoryBreakdown.length}
            subtitle="Active categories"
            icon="📊"
            color="from-blue-400 to-blue-600"
          />
          <InsightCard
            title="Total Categorized"
            value={formatCurrencyValue(analytics.totalCategorized)}
            subtitle={`${((analytics.totalCategorized / (analytics.totalCategorized + analytics.uncategorizedAmount)) * 100).toFixed(1)}% of total`}
            icon="✅"
            color="from-green-400 to-green-600"
          />
          {analytics.uncategorizedAmount > 0 && (
            <InsightCard
              title="Uncategorized"
              value={formatCurrencyValue(analytics.uncategorizedAmount)}
              subtitle="Needs categorization"
              icon="❓"
              color="from-orange-400 to-orange-600"
            />
          )}
        </div>

        {/* Detailed Category Table */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Detailed Breakdown</h3>
          <CategoryDetailTable 
            categories={analytics.categoryBreakdown}
            formatCurrency={formatCurrencyValue}
            onCategoryClick={handleCategoryClick}
          />
        </div>

        {/* Insights */}
        {analytics.insights && analytics.insights.length > 0 && (
          <div className="mt-8 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Category Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics.insights.map((insight, index) => (
                <InsightItem key={index} insight={insight} formatCurrency={formatCurrencyValue} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Drill Down Modal */}
      {showDrillDown && selectedCategory && (
        <CategoryDrillDownModal
          category={selectedCategory}
          transactions={transactions}
          onClose={() => {
            setShowDrillDown(false);
            setSelectedCategory(null);
          }}
          formatCurrency={formatCurrencyValue}
        />
      )}
    </div>
  );
};

const CategoryBreakdownChart = ({ data, formatCurrency, onCategoryClick }) => {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No category data available
      </div>
    );
  }

  // Calculate max amount for scaling
  const maxAmount = Math.max(...data.map(cat => cat.amount));

  // Prepare display categories: Uncategorized first, then top 10 regular categories
  const uncategorized = data.find(cat => cat.id === 'uncategorized');
  const regularCategories = data.filter(cat => cat.id !== 'uncategorized').slice(0, 10);
  const displayCategories = uncategorized ? [uncategorized, ...regularCategories] : regularCategories;

  return (
    <div className="space-y-3">
      {displayCategories.map((category) => {
        const percentage = maxAmount > 0 ? (category.amount / maxAmount) * 100 : 0;
        return (
          <div 
            key={category.id} 
            className="flex items-center cursor-pointer hover:bg-white/50 rounded-lg p-2 transition-colors"
            onClick={() => onCategoryClick(category)}
          >
            <div className="flex items-center w-48 mr-4">
              <span className="text-xl mr-2">{category.icon}</span>
              <span className="text-sm font-medium text-gray-700 truncate">
                {category.name}
              </span>
            </div>
            <div className="flex-1 bg-gray-200 rounded-full h-6 relative mr-4">
              <div
                className="h-6 rounded-full transition-all duration-1000"
                style={{ 
                  width: `${percentage}%`, 
                  backgroundColor: category.color 
                }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700">
                {formatCurrency(category.amount)}
              </span>
            </div>
            <div className="w-16 text-right">
              <span className="text-sm font-bold text-gray-800">
                {category.percentage}%
              </span>
            </div>
            <div className="w-8 flex justify-center ml-2">
              <Eye className="h-4 w-4 text-gray-400" />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const CategoryDetailTable = ({ categories, formatCurrency, onCategoryClick }) => {
  const [sortField, setSortField] = useState('amount');
  const [sortDirection, setSortDirection] = useState('desc');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field === 'amount' || field === 'count' || field === 'averagePerTransaction' || field === 'percentage' ? 'desc' : 'asc');
    }
  };

  const sortedCategories = useMemo(() => {
    const sortableCategories = [...categories];

    return sortableCategories.sort((a, b) => {
      let aValue, bValue;

      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'amount':
          aValue = a.amount;
          bValue = b.amount;
          break;
        case 'count':
          aValue = a.count;
          bValue = b.count;
          break;
        case 'averagePerTransaction':
          aValue = a.averagePerTransaction;
          bValue = b.averagePerTransaction;
          break;
        case 'percentage':
          aValue = parseFloat(a.percentage);
          bValue = parseFloat(b.percentage);
          break;
        default:
          return 0;
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  }, [categories, sortField, sortDirection]);

  const getSortIcon = (field) => {
    if (sortField !== field) {
      return <ChevronUp className="h-4 w-4 text-gray-300" />;
    }
    return sortDirection === 'asc' ?
      <ChevronUp className="h-4 w-4 text-purple-600" /> :
      <ChevronDown className="h-4 w-4 text-purple-600" />;
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th
              className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
              onClick={() => handleSort('name')}
            >
              <div className="flex items-center">
                Category
                <span className="ml-1">{getSortIcon('name')}</span>
              </div>
            </th>
            <th
              className="text-right py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
              onClick={() => handleSort('amount')}
            >
              <div className="flex items-center justify-end">
                Amount
                <span className="ml-1">{getSortIcon('amount')}</span>
              </div>
            </th>
            <th
              className="text-right py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
              onClick={() => handleSort('count')}
            >
              <div className="flex items-center justify-end">
                Transactions
                <span className="ml-1">{getSortIcon('count')}</span>
              </div>
            </th>
            <th
              className="text-right py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
              onClick={() => handleSort('averagePerTransaction')}
            >
              <div className="flex items-center justify-end">
                Avg/Transaction
                <span className="ml-1">{getSortIcon('averagePerTransaction')}</span>
              </div>
            </th>
            <th
              className="text-right py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors select-none"
              onClick={() => handleSort('percentage')}
            >
              <div className="flex items-center justify-end">
                % Total
                <span className="ml-1">{getSortIcon('percentage')}</span>
              </div>
            </th>
            <th className="text-center py-3 px-4 font-semibold text-gray-700">Action</th>
          </tr>
        </thead>
        <tbody>
          {sortedCategories.map((category) => (
            <tr key={category.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 px-4">
                <div className="flex items-center">
                  <span className="text-lg mr-2">{category.icon}</span>
                  <span className="font-medium text-gray-800">{category.name}</span>
                </div>
              </td>
              <td className="text-right py-3 px-4 font-semibold text-gray-800">
                {formatCurrency(category.amount)}
              </td>
              <td className="text-right py-3 px-4 text-gray-600">
                {category.count}
              </td>
              <td className="text-right py-3 px-4 text-gray-600">
                {formatCurrency(category.averagePerTransaction)}
              </td>
              <td className="text-right py-3 px-4 font-medium text-purple-600">
                {category.percentage}%
              </td>
              <td className="text-center py-3 px-4">
                <button
                  onClick={() => onCategoryClick(category)}
                  className="text-purple-600 hover:text-purple-800 p-1 rounded"
                  title="View transactions"
                >
                  <Eye className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
              {insight.type === 'high_volume' ? 
                `${insight.value} transactions` :
                formatCurrency(insight.value)
              }
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const CategoryDrillDownModal = ({ category, transactions, onClose, formatCurrency }) => {
  const categoryTransactions = useMemo(() => {
    return transactions.filter(t => 
      t.isExpense && 
      (t.categoryId === category.id || (category.id === 'uncategorized' && !t.categoryId))
    ).sort((a, b) => convertToDate(b.transactionDateTime) - convertToDate(a.transactionDateTime));
  }, [transactions, category.id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-3xl mr-3">{category.icon}</span>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">{category.name}</h2>
                <p className="text-gray-600">
                  {categoryTransactions.length} transactions • {formatCurrency(category.amount)}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          <div className="space-y-3">
            {categoryTransactions.map((transaction) => (
              <div key={transaction.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 mb-1">
                      {transaction.description || 'No description'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatDate(transaction.transactionDateTime)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-red-600">
                      -{formatCurrency(
                        parseFloat(transaction.debitAmount) || 
                        parseFloat(transaction.withdrawalAmount) || 0
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryReport;