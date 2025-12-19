// Financial Year utilities for Indian FY (April to March)

/**
 * Get the financial year for a given date
 * FY 2024-2025 means April 2024 to March 2025
 * @param {Date} date - The date to get FY for
 * @returns {string} - Financial year in format "2024-2025"
 */
export const getFinancialYear = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // getMonth() is 0-indexed
  
  if (month >= 4) {
    // April to December - same year to next year
    return `${year}-${year + 1}`;
  } else {
    // January to March - previous year to same year
    return `${year - 1}-${year}`;
  }
};

/**
 * Get the start and end dates for a financial year
 * @param {string} fy - Financial year in format "2024-2025"
 * @returns {Object} - {startDate, endDate}
 */
export const getFinancialYearRange = (fy) => {
  const [startYear, endYear] = fy.split('-');
  const startYearInt = parseInt(startYear);
  const endYearInt = parseInt(endYear);
  
  const startDate = new Date(startYearInt, 3, 1); // April 1 (month is 0-indexed)
  const endDate = new Date(endYearInt, 2, 31); // March 31
  
  return { startDate, endDate };
};

/**
 * Get the current financial year
 * @returns {string} - Current FY in format "2024-2025"
 */
export const getCurrentFinancialYear = () => {
  const currentDate = new Date();
  return getFinancialYear(currentDate);
};

/**
 * Generate list of financial years for a given range
 * @param {number} count - Number of years to generate (default: 10)
 * @param {boolean} includeNext - Include next FY (default: false)
 * @returns {Array<string>} - Array of FY strings
 */
export const generateFinancialYears = (count = 10, includeNext = false) => {
  const currentFY = getCurrentFinancialYear();
  const [currentStartYear] = currentFY.split('-');
  const startYear = parseInt(currentStartYear);
  
  const years = [];
  const startFrom = includeNext ? 1 : 0;
  const endAt = includeNext ? count : count - 1;
  
  for (let i = startFrom; i >= -endAt; i--) {
    const fyStartYear = startYear + i;
    const fyEndYear = fyStartYear + 1;
    years.push(`${fyStartYear}-${fyEndYear}`);
  }
  
  return years;
};

/**
 * Check if a date falls within a financial year
 * @param {Date} date - Date to check
 * @param {string} fy - Financial year in format "2024-2025"
 * @returns {boolean} - True if date is in the FY
 */
export const isDateInFinancialYear = (date, fy) => {
  const { startDate, endDate } = getFinancialYearRange(fy);
  const isInRange = date >= startDate && date <= endDate;
  
  // Only log for debugging (can be removed later)
  if (typeof window !== 'undefined' && window.FY_DEBUG) {
    console.log('🔍 [DATE CHECK DEBUG] isDateInFinancialYear:');
    console.log('  - date:', date);
    console.log('  - fy:', fy);
    console.log('  - startDate:', startDate);
    console.log('  - endDate:', endDate);
    console.log('  - isInRange:', isInRange);
  }
  
  return isInRange;
};

// filterTransactionsByFinancialYear function removed - now using backend filtering via API

/**
 * Get available financial years from transactions
 * @param {Array} transactions - Array of transaction objects
 * @returns {Array<string>} - Array of available FY strings, sorted desc
 */
export const getAvailableFinancialYears = (transactions) => {
  if (!transactions || transactions.length === 0) {
    return [];
  }

  const fySet = new Set();
  
  transactions.forEach(transaction => {
    if (transaction.transactionDateTime) {
      const date = new Date(transaction.transactionDateTime);
      const fy = getFinancialYear(date);
      fySet.add(fy);
    }
  });

  return Array.from(fySet).sort((a, b) => {
    // Sort by start year descending (most recent first)
    const [aStartYear] = a.split('-');
    const [bStartYear] = b.split('-');
    return parseInt(bStartYear) - parseInt(aStartYear);
  });
};

/**
 * Format financial year for display
 * @param {string} fy - Financial year in format "2024-2025"
 * @returns {string} - Formatted display string "FY 2024-2025"
 */
export const formatFinancialYearDisplay = (fy) => {
  return `FY ${fy}`;
};

/**
 * Get financial year quarters
 * @param {string} fy - Financial year in format "2024-2025"
 * @returns {Array<Object>} - Array of quarter objects with name, startDate, endDate
 */
export const getFinancialYearQuarters = (fy) => {
  const [startYear, endYear] = fy.split('-');
  const startYearInt = parseInt(startYear);
  const endYearInt = parseInt(endYear);

  return [
    {
      name: 'Q1',
      label: `Q1 ${fy}`,
      startDate: new Date(startYearInt, 3, 1), // April 1
      endDate: new Date(startYearInt, 5, 30), // June 30
    },
    {
      name: 'Q2', 
      label: `Q2 ${fy}`,
      startDate: new Date(startYearInt, 6, 1), // July 1
      endDate: new Date(startYearInt, 8, 30), // September 30
    },
    {
      name: 'Q3',
      label: `Q3 ${fy}`,
      startDate: new Date(startYearInt, 9, 1), // October 1
      endDate: new Date(startYearInt, 11, 31), // December 31
    },
    {
      name: 'Q4',
      label: `Q4 ${fy}`,
      startDate: new Date(endYearInt, 0, 1), // January 1
      endDate: new Date(endYearInt, 2, 31), // March 31
    }
  ];
};

/**
 * Get the current financial year quarter
 * @returns {Object} - Current quarter info {name, label, startDate, endDate, fy}
 */
export const getCurrentFinancialYearQuarter = () => {
  const currentDate = new Date();
  const currentFY = getCurrentFinancialYear();
  const quarters = getFinancialYearQuarters(currentFY);
  
  const currentQuarter = quarters.find(quarter => 
    currentDate >= quarter.startDate && currentDate <= quarter.endDate
  );

  return currentQuarter ? { ...currentQuarter, fy: currentFY } : null;
};

/**
 * Parse FY string to get start and end years as integers
 * @param {string} fy - Financial year in format "2024-2025" 
 * @returns {Object} - {startYear: number, endYear: number}
 */
export const parseFinancialYear = (fy) => {
  const [startYear, endYear] = fy.split('-');
  return {
    startYear: parseInt(startYear),
    endYear: parseInt(endYear)
  };
};