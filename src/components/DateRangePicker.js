import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, TrendingUp } from 'lucide-react';
import { 
  getCurrentFinancialYear, 
  getAvailableFinancialYears,
  formatFinancialYearDisplay
} from '../utils/financialYear';

const DateRangePicker = ({ 
  selectedMonth, 
  selectedYear, 
  selectedFinancialYear,
  onDateSelection,
  availablePeriods = { months: [], years: [] },
  transactions = [],
  fetchTransactions
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [calendarMode, setCalendarMode] = useState('calendar'); // 'calendar' or 'financial'
  const [viewMode, setViewMode] = useState('months'); // 'months' or 'years' or 'financial-years'
  const [currentViewYear, setCurrentViewYear] = useState(() => {
    const initialYear = parseInt(selectedYear) || new Date().getFullYear();
    return initialYear;
  });


  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getCalendarPresets = () => [
    { label: 'Show All', month: '', year: '', fy: '' },
    { label: 'This Month', month: new Date().getMonth() + 1, year: new Date().getFullYear(), fy: '' },
    { label: 'Last Month', month: new Date().getMonth() === 0 ? 12 : new Date().getMonth(), year: new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear(), fy: '' },
    { label: 'This Year', month: '', year: new Date().getFullYear(), fy: '' },
    { label: 'Last Year', month: '', year: new Date().getFullYear() - 1, fy: '' }
  ];

  const getFinancialPresets = () => {
    const currentFY = getCurrentFinancialYear();
    const currentFYParts = currentFY.split('-');
    const lastFYStart = parseInt(currentFYParts[0]) - 1;
    const lastFY = `${lastFYStart}-${lastFYStart + 1}`;  // Use full year format (already correct)
    
    return [
      { label: 'Show All', month: '', year: '', fy: '' },
      { label: 'Current FY', month: '', year: '', fy: currentFY },
      { label: 'Last FY', month: '', year: '', fy: lastFY }
    ];
  };

  const presets = calendarMode === 'calendar' ? getCalendarPresets() : getFinancialPresets();

  const getDisplayText = () => {
    if (calendarMode === 'financial' && selectedFinancialYear) {
      return formatFinancialYearDisplay(selectedFinancialYear);
    }
    
    if (selectedMonth && selectedYear) {
      return `${MONTH_NAMES[parseInt(selectedMonth) - 1]} ${selectedYear}`;
    } else if (selectedYear) {
      return `Year ${selectedYear}`;
    } else if (selectedMonth) {
      return `All ${MONTH_NAMES[parseInt(selectedMonth) - 1]}s`;
    } else {
      return 'All Time';
    }
  };

  const handlePresetClick = (preset) => {
    if (calendarMode === 'financial') {
      // Financial year preset - single handler call
      onDateSelection('financialYear', preset.fy);
    } else {
      // Calendar preset - single handler call with all data
      onDateSelection('preset', null, {
        month: preset.month.toString(),
        year: preset.year.toString(),
        financialYear: null
      });
      
      // When "This Year" preset is clicked, also update the currentViewYear to current year
      if (preset.label === 'This Year') {
        setCurrentViewYear(new Date().getFullYear());
      }
    }
    setIsOpen(false);
  };

  const handleMonthClick = (monthIndex) => {
    // Single handler call with month and year data
    onDateSelection('month', (monthIndex + 1).toString(), {
      year: currentViewYear.toString()
    });
    
    setIsOpen(false);
  };

  const handleYearClick = (year) => {
    if (viewMode === 'years') {
      const numericYear = parseInt(year) || new Date().getFullYear();
      
      // Single handler call for year selection
      onDateSelection('year', numericYear.toString());
      
      setViewMode('months');
      setCurrentViewYear(numericYear);
    }
  };

  const handleFinancialYearClick = (fy) => {
    // Single handler call for financial year selection
    onDateSelection('financialYear', fy);
    setIsOpen(false);
  };

  const toggleCalendarMode = () => {
    const newMode = calendarMode === 'calendar' ? 'financial' : 'calendar';
    setCalendarMode(newMode);
    
    if (newMode === 'financial') {
      setViewMode('financial-years');
      // Clear calendar selections when switching to financial mode
      onDateSelection('preset', null, {
        month: '',
        year: '',
        financialYear: null
      });
    } else {
      setViewMode('months');
      // Clear financial year when switching to calendar mode
      onDateSelection('financialYear', '');
    }
  };

  const navigateYear = (direction) => {
    setCurrentViewYear(prev => {
      const currentYear = parseInt(prev) || new Date().getFullYear();
      const newYear = currentYear + direction;
      return newYear;
    });
  };

  const hasTransactionData = (monthIndex) => {
    const hasData = availablePeriods.months.includes(monthIndex + 1);
    return hasData;
  };

  const isYearAvailable = (year) => {
    return availablePeriods.years.length === 0 || availablePeriods.years.includes(year);
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl hover:border-purple-300 hover:shadow-md transition-all duration-200 focus:ring-2 focus:ring-purple-500 focus:border-transparent min-w-[240px]"
      >
        <Calendar className="h-5 w-5 text-purple-600" />
        <div className="flex-1 text-left">
          <div className="text-sm font-medium text-gray-800">{getDisplayText()}</div>
          <div className="text-xs text-gray-500">
            {selectedFinancialYear 
              ? `Financial Year: ${selectedFinancialYear.split('-')[0]}-${selectedFinancialYear.split('-')[1]}`
              : 'Click to change period'
            }
          </div>
        </div>
        <ChevronRight className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 min-w-[320px] max-w-md max-h-[85vh] overflow-y-auto">
          {/* Header */}
          <div className="p-2 border-b border-gray-100">
            <div className="flex flex-col space-y-2">
              {/* Title */}
              <h3 className="text-sm font-medium text-gray-800 flex items-center justify-center">
                {calendarMode === 'financial' ? 
                  <TrendingUp className="h-5 w-5 mr-2 text-green-600" /> :
                  <Clock className="h-5 w-5 mr-2 text-purple-600" />
                }
                Select Period
              </h3>
              
              {/* Mode Toggle - Now Prominent */}
              <div className="flex items-center justify-center">
                <div className="bg-gray-100 rounded p-0.5 flex space-x-0.5">
                  <button
                    onClick={() => calendarMode !== 'calendar' && toggleCalendarMode()}
                    className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-all duration-200 ${
                      calendarMode === 'calendar'
                        ? 'bg-white text-purple-700 shadow-sm border border-purple-200'
                        : 'text-gray-600 hover:text-purple-600 hover:bg-gray-50'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>Calendar</span>
                  </button>
                  <button
                    onClick={() => calendarMode !== 'financial' && toggleCalendarMode()}
                    className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-all duration-200 ${
                      calendarMode === 'financial'
                        ? 'bg-white text-green-700 shadow-sm border border-green-200'
                        : 'text-gray-600 hover:text-green-600 hover:bg-gray-50'
                    }`}
                  >
                    <TrendingUp className="h-3 w-3" />
                    <span>Financial</span>
                  </button>
                </div>
              </div>
              
              {/* Subtitle - Removed for compactness */}
              
              {/* Secondary Actions */}
              {calendarMode === 'calendar' && (
                <div className="flex justify-center">
                  <button
                    onClick={() => setViewMode(viewMode === 'months' ? 'years' : 'months')}
                    className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors"
                  >
                    {viewMode === 'months' ? 'Years' : 'Months'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Quick Presets */}
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="text-xs font-medium text-gray-700 mb-2 text-center">
              Quick Select
            </div>
            <div className="grid grid-cols-3 gap-1">
              {presets.map((preset, index) => {
                let isSelected = false;
                if (calendarMode === 'financial') {
                  isSelected = (preset.label === 'Show All' && !selectedFinancialYear) ||
                               (preset.fy && selectedFinancialYear === preset.fy);
                } else {
                  // For calendar mode, preset selection is independent of currentViewYear navigation
                  if (preset.label === 'Show All') {
                    isSelected = !selectedMonth && !selectedYear;
                  } else if (preset.label === 'This Year') {
                    isSelected = !selectedMonth && selectedYear === new Date().getFullYear().toString();
                  } else if (preset.label === 'Last Year') {
                    isSelected = !selectedMonth && selectedYear === (new Date().getFullYear() - 1).toString();
                  } else if (preset.label === 'This Month') {
                    isSelected = selectedMonth === (new Date().getMonth() + 1).toString() && 
                                selectedYear === new Date().getFullYear().toString();
                  } else if (preset.label === 'Last Month') {
                    const lastMonth = new Date().getMonth() === 0 ? 12 : new Date().getMonth();
                    const lastMonthYear = new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear();
                    isSelected = selectedMonth === lastMonth.toString() && selectedYear === lastMonthYear.toString();
                  }
                }
                
                return (
                  <button
                    key={index}
                    onClick={() => handlePresetClick(preset)}
                    className={`p-1 text-xs rounded border transition-all ${
                      isSelected
                        ? calendarMode === 'financial'
                          ? 'bg-green-100 border-green-300 text-green-700'
                          : 'bg-purple-100 border-purple-300 text-purple-700'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calendar View */}
          <div className="p-2">
            {/* Calendar Header */}
            <div className="text-xs font-medium text-gray-600 mb-2 text-center border-b border-gray-100 pb-1">
              {calendarMode === 'financial' ? 'Financial Year Calendar' : 'Calendar Navigation'}
            </div>
            {calendarMode === 'financial' ? (
              <>
                {/* Financial Years View */}
                <div className="text-center mb-2">
                  <div className="text-sm font-medium text-gray-800 flex items-center justify-center">
                    <TrendingUp className="h-3 w-3 mr-1 text-green-600" />
                    Financial Year
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-1 max-h-32 overflow-y-auto">
                  {(() => {
                    const availableFYs = transactions.length > 0 
                      ? getAvailableFinancialYears(transactions)
                      : [getCurrentFinancialYear(), `${new Date().getFullYear()-1}-${new Date().getFullYear()}`];
                    
                    return availableFYs.map((fy) => {
                      const isSelected = selectedFinancialYear === fy;
                      
                      return (
                        <button
                          key={fy}
                          onClick={() => handleFinancialYearClick(fy)}
                          className={`p-2 rounded text-xs font-medium transition-all ${
                            isSelected
                              ? 'bg-green-600 text-white shadow-lg'
                              : 'bg-gray-50 text-gray-800 hover:bg-green-50 hover:text-green-600 border border-gray-200 hover:border-green-300'
                          }`}
                        >
                          FY {fy}
                        </button>
                      );
                    });
                  })()} 
                </div>
              </>
            ) : viewMode === 'months' ? (
              <>
                {/* Year Navigation */}
                <div className="flex items-center justify-between mb-2">
                  <button
                    onClick={() => {
                      navigateYear(-1);
                    }}
                    onKeyDown={(e) => e.preventDefault()}
                    onWheel={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                    tabIndex="-1"
                    className="p-2 rounded-lg hover:bg-gray-100 transition-colors select-none"
                  >
                    <ChevronLeft className="h-4 w-4 text-gray-600" />
                  </button>
                  <button
                    onClick={() => {
                      setViewMode('years');
                    }}
                    onKeyDown={(e) => e.preventDefault()}
                    onWheel={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    tabIndex="-1"
                    className="text-sm font-medium text-gray-800 hover:text-purple-600 transition-colors select-none"
                  >
                    {currentViewYear}
                  </button>
                  <button
                    onClick={() => {
                      navigateYear(1);
                    }}
                    onKeyDown={(e) => e.preventDefault()}
                    onWheel={(e) => e.preventDefault()}
                    onContextMenu={(e) => e.preventDefault()}
                    tabIndex="-1"
                    className="p-2 rounded-lg hover:bg-gray-100 transition-colors select-none"
                  >
                    <ChevronRight className="h-4 w-4 text-gray-600" />
                  </button>
                </div>

                {/* Months Grid */}
                <div className="grid grid-cols-4 gap-1">
                  {MONTH_NAMES.map((month, index) => {
                    const isSelected = parseInt(selectedMonth) === index + 1 && parseInt(selectedYear) === currentViewYear;
                    const hasData = hasTransactionData(index) && isYearAvailable(currentViewYear);
                    
                    return (
                      <button
                        key={month}
                        onClick={() => handleMonthClick(index)}
                        className={`p-2 rounded text-xs font-medium transition-all relative ${
                          isSelected
                            ? 'bg-purple-600 text-white shadow-lg border-2 border-purple-600'
                            : hasData
                            ? 'bg-blue-50 text-blue-800 hover:bg-purple-50 hover:text-purple-600 border border-blue-200 hover:border-purple-300 hover:shadow-sm font-semibold'
                            : 'bg-gray-50 text-gray-600 hover:bg-purple-50 hover:text-purple-600 border border-gray-200 hover:border-purple-300 hover:shadow-sm'
                        }`}
                        title={hasData ? `${month} has transaction data` : `${month} - No transactions`}
                      >
                        {month.substring(0, 3)}
                        {hasData && (
                          <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                {/* Years View */}
                <div className="text-center mb-2">
                  <div className="text-sm font-medium text-gray-800">Select Year</div>
                </div>
                
                <div className="grid grid-cols-4 gap-1 max-h-32 overflow-y-auto">
                  {(() => {
                    const availableYears = availablePeriods.years.length > 0 
                      ? availablePeriods.years 
                      : Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);
                    
                    return availableYears.sort((a, b) => b - a).map((year) => {
                      const isSelected = parseInt(selectedYear) === year;
                      
                      return (
                        <button
                          key={year}
                          onClick={() => handleYearClick(year)}
                          className={`p-2 rounded text-xs font-medium transition-all ${
                            isSelected
                              ? 'bg-purple-600 text-white shadow-lg'
                              : 'bg-gray-50 text-gray-800 hover:bg-purple-50 hover:text-purple-600 border border-gray-200 hover:border-purple-300'
                          }`}
                        >
                          {year}
                        </button>
                      );
                    });
                  })()}
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-gray-100 flex justify-end">
            <button
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default DateRangePicker;