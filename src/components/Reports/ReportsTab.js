import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, PieChart, DollarSign, TrendingUp, Calendar } from 'lucide-react';
import OverviewReport from './OverviewReport';
import CategoryReport from './CategoryReport';
import DateRangePicker from '../DateRangePicker';
import { transactionAPI } from '../../services/api';

const ReportsTab = ({
  databaseCategories,
  formatCurrency,
  // Lifted state from parent for persistence across tab switches
  reportSelectedMonth,
  setReportSelectedMonth,
  reportSelectedYear,
  setReportSelectedYear,
  reportSelectedFinancialYear,
  setReportSelectedFinancialYear,
  reportTransactions,
  setReportTransactions,
  isReportDataLoaded,
  setIsReportDataLoaded
}) => {
  const [activeReportTab, setActiveReportTab] = useState('overview');
  const [reportLoading, setReportLoading] = useState(false);

  // Helper function to get current date
  const getCurrentDate = () => {
    const now = new Date();
    return {
      month: (now.getMonth() + 1).toString(),
      year: now.getFullYear().toString()
    };
  };
  
  // Available periods for Reports date picker - same logic as Dashboard
  const [reportAvailablePeriods, setReportAvailablePeriods] = useState({ months: [], years: [] });
  
  // Update available periods for Reports date picker - exact same logic as Dashboard
  const updateReportAvailablePeriods = useCallback(() => {
    if (reportTransactions.length > 0) {
      const months = new Set();
      const years = new Set();
      
      reportTransactions.forEach(transaction => {
        if (transaction.transactionDateTime) {
          const date = new Date(transaction.transactionDateTime);
          months.add(date.getMonth() + 1);
          years.add(date.getFullYear());
        }
      });
      
      const periodsData = {
        months: Array.from(months).sort((a, b) => a - b),
        years: Array.from(years).sort((a, b) => b - a)
      };
      
      setReportAvailablePeriods(periodsData);
    }
  }, [reportTransactions]);
  
  // Independent fetch function for Reports - Backend handles all filtering
  const fetchReportTransactions = async (month = null, year = null, financialYear = null) => {
    try {
      setReportLoading(true);
      
      // Single API tracking log for Reports
      console.log('🔥 REPORTS API CALL:', { month, year, financialYear });
      
      // Backend API handles all date filtering - no frontend filtering needed
      const response = await transactionAPI.getAllTransactions(month, year, financialYear);
      setReportTransactions(response.data || []);
    } catch (error) {
      console.error('Reports: Error fetching transactions:', error);
      setReportTransactions([]);
    } finally {
      setReportLoading(false);
    }
  };
  
  // Load transactions only on first mount (when data hasn't been loaded yet)
  useEffect(() => {
    if (!isReportDataLoaded) {
      fetchReportTransactions(reportSelectedMonth, reportSelectedYear, reportSelectedFinancialYear);
      setIsReportDataLoaded(true);
    }
  }, [isReportDataLoaded, reportSelectedMonth, reportSelectedYear, reportSelectedFinancialYear, setIsReportDataLoaded]);
  
  // Update available periods when report transactions change - same as Dashboard
  useEffect(() => {
    updateReportAvailablePeriods();
  }, [updateReportAvailablePeriods]);

  // Date filter info for display purposes only - backend handles all filtering
  const reportDateFilter = {
    selectedMonth: reportSelectedMonth,
    selectedYear: reportSelectedYear,
    selectedFinancialYear: reportSelectedFinancialYear
  };

  // Unified date selection handler for Reports - prevents multiple API calls
  const handleReportDateSelection = (type, value, metadata = {}) => {
    switch (type) {
      case 'month':
        setReportSelectedMonth(value);
        if (metadata.year) setReportSelectedYear(metadata.year);
        if (reportSelectedFinancialYear) setReportSelectedFinancialYear('');
        fetchReportTransactions(value, metadata.year || reportSelectedYear, null);
        break;
        
      case 'year':
        setReportSelectedYear(value);
        if (reportSelectedFinancialYear) setReportSelectedFinancialYear('');
        fetchReportTransactions(reportSelectedMonth, value, null);
        break;
        
      case 'financialYear':
        setReportSelectedFinancialYear(value);
        if (value) {
          setReportSelectedMonth('');
          setReportSelectedYear('');
          fetchReportTransactions(null, null, value);
        } else {
          fetchReportTransactions(reportSelectedMonth, reportSelectedYear, null);
        }
        break;
        
      case 'preset':
        setReportSelectedMonth(metadata.month || '');
        setReportSelectedYear(metadata.year || '');
        setReportSelectedFinancialYear(metadata.financialYear || '');
        fetchReportTransactions(metadata.month, metadata.year, metadata.financialYear);
        break;
        
      default:
        console.error('Unknown date selection type:', type);
    }
  };

  // Get filter description for display
  const getFilterDescription = () => {
    if (reportSelectedFinancialYear) {
      const [startYear, endYear] = reportSelectedFinancialYear.split('-');
      return `FY ${startYear}-${endYear.slice(-2)} (Apr ${startYear} - Mar ${endYear})`;
    } else if (reportSelectedMonth && reportSelectedYear) {
      const monthName = new Date(0, reportSelectedMonth - 1).toLocaleString('default', { month: 'long' });
      return `${monthName} ${reportSelectedYear}`;
    } else if (reportSelectedYear) {
      return `Year ${reportSelectedYear}`;
    } else if (reportSelectedMonth) {
      const monthName = new Date(0, reportSelectedMonth - 1).toLocaleString('default', { month: 'long' });
      return `All ${monthName}s`;
    } else {
      return 'All Time';
    }
  };

  const renderActiveReport = () => {
    switch (activeReportTab) {
      case 'overview':
        return (
          <OverviewReport
            transactions={reportTransactions}
            formatCurrency={formatCurrency}
          />
        );
      case 'categories':
        return (
          <CategoryReport
            transactions={reportTransactions}
            databaseCategories={databaseCategories}
            formatCurrency={formatCurrency}
          />
        );
      case 'budget':
      case 'income':
      case 'timeline':
        return (
          <div className="max-w-6xl mx-auto">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl">
              <div className="text-center py-16">
                <div className="flex justify-center mb-6">
                  <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 rounded-full">
                    {getReportIcon(activeReportTab)}
                  </div>
                </div>
                <h2 className="text-3xl font-bold text-gray-800 mb-4">
                  {getReportTitle(activeReportTab)}
                </h2>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  This report is coming soon. We're working on bringing you comprehensive 
                  {activeReportTab === 'budget' && ' budget analysis and tracking features.'}
                  {activeReportTab === 'income' && ' income analysis and trend tracking.'}
                  {activeReportTab === 'timeline' && ' timeline analysis with custom date ranges.'}
                </p>
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 max-w-lg mx-auto">
                  <h3 className="font-semibold text-gray-800 mb-3">Coming Soon:</h3>
                  <ul className="text-left text-sm text-gray-600 space-y-2">
                    {getPlannedFeatures(activeReportTab).map((feature, index) => (
                      <li key={index}>• {feature}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div>
      {/* Report Navigation with Compact Filter */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="flex justify-between items-center">
          <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-1 inline-flex shadow-lg">
          <ReportTabButton
            id="overview"
            icon={<BarChart3 className="inline-block w-5 h-5 mr-2" />}
            label="Overview"
            active={activeReportTab === 'overview'}
            onClick={() => setActiveReportTab('overview')}
          />
          <ReportTabButton
            id="categories"
            icon={<PieChart className="inline-block w-5 h-5 mr-2" />}
            label="Categories"
            active={activeReportTab === 'categories'}
            onClick={() => setActiveReportTab('categories')}
          />
          <ReportTabButton
            id="budget"
            icon={<DollarSign className="inline-block w-5 h-5 mr-2" />}
            label="Budget"
            active={activeReportTab === 'budget'}
            onClick={() => setActiveReportTab('budget')}
          />
          <ReportTabButton
            id="income"
            icon={<TrendingUp className="inline-block w-5 h-5 mr-2" />}
            label="Income"
            active={activeReportTab === 'income'}
            onClick={() => setActiveReportTab('income')}
          />
          <ReportTabButton
            id="timeline"
            icon={<Calendar className="inline-block w-5 h-5 mr-2" />}
            label="Timeline"
            active={activeReportTab === 'timeline'}
            onClick={() => setActiveReportTab('timeline')}
          />
          </div>
          
          {/* Compact Report Filter - Top Right */}
          <div className="flex items-center space-x-4">
            <DateRangePicker
              selectedMonth={reportSelectedMonth}
              selectedYear={reportSelectedYear}
              selectedFinancialYear={reportSelectedFinancialYear}
              onDateSelection={handleReportDateSelection}
              availablePeriods={reportAvailablePeriods}
              transactions={reportTransactions}
            />
            {(reportSelectedMonth || reportSelectedYear || reportSelectedFinancialYear) && (
              <button 
                onClick={() => {
                  setReportSelectedMonth('');
                  setReportSelectedYear('');
                  setReportSelectedFinancialYear('');
                  // Fetch all transactions when clearing filters
                  fetchReportTransactions(); // No parameters = All Time
                }}
                className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded transition-colors"
                title="Clear all filters"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Report Content */}
      {renderActiveReport()}
    </div>
  );
};

const ReportTabButton = ({ id, icon, label, active, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 rounded-xl font-medium transition-all duration-300 ${
        active
          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg transform scale-105'
          : 'text-gray-600 hover:text-gray-900'
      }`}
    >
      {icon}
      {label}
    </button>
  );
};

const getReportIcon = (reportType) => {
  switch (reportType) {
    case 'budget':
      return <DollarSign className="h-12 w-12 text-white" />;
    case 'income':
      return <TrendingUp className="h-12 w-12 text-white" />;
    case 'timeline':
      return <Calendar className="h-12 w-12 text-white" />;
    default:
      return <BarChart3 className="h-12 w-12 text-white" />;
  }
};

const getReportTitle = (reportType) => {
  switch (reportType) {
    case 'budget':
      return 'Budget Analysis';
    case 'income':
      return 'Income Analysis';
    case 'timeline':
      return 'Timeline Analysis';
    default:
      return 'Report';
  }
};

const getPlannedFeatures = (reportType) => {
  switch (reportType) {
    case 'budget':
      return [
        'Budget vs Actual comparison',
        'Category-wise budget tracking',
        'Budget alerts and notifications',
        'Monthly budget recommendations',
        'Budget performance analytics'
      ];
    case 'income':
      return [
        'Income trend analysis',
        'Source-wise income breakdown',
        'Income vs expense comparison',
        'Savings rate tracking',
        'Income forecasting'
      ];
    case 'timeline':
      return [
        'Custom date range analysis',
        'Calendar heatmap view',
        'Period comparison tools',
        'Seasonal pattern detection',
        'Historical trend analysis'
      ];
    default:
      return [];
  }
};

export default ReportsTab;