// Report Analytics Utilities - Processes backend-filtered data only
import { format } from 'date-fns';
export const calculateOverviewAnalytics = (transactions) => {
  console.log('🔍 [OverviewAnalytics] Starting analysis with transactions:', transactions.length);
  
  if (!transactions || transactions.length === 0) {
    console.log('❌ [OverviewAnalytics] No transactions provided');
    return {
      monthlyData: [],
      totalExpenses: 0,
      averageMonthly: 0,
      highestMonth: null,
      growthRate: 0,
      insights: []
    };
  }

  // Debug: Log first few transactions to understand structure
  console.log('🔍 [OverviewAnalytics] Sample transactions:', transactions.slice(0, 3));

  // Group transactions by month
  const monthlyGroups = {};
  let processedCount = 0;
  let skippedNoDate = 0;
  let skippedInvalidDate = 0;
  let skippedNoAmount = 0;
  
  transactions.forEach((transaction, index) => {
    if (transaction.transactionDateTime) {
      const date = new Date(transaction.transactionDateTime);
      
      // Check if the date is valid
      if (isNaN(date.getTime())) {
        console.warn(`❌ [OverviewAnalytics] Invalid transaction date:`, transaction.transactionDateTime);
        skippedInvalidDate++;
        return; // Skip this transaction
      }
      
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyGroups[monthKey]) {
        monthlyGroups[monthKey] = {
          month: monthKey,
          expenses: 0,
          income: 0,
          transactions: 0
        };
      }
      
      const amount = parseFloat(transaction.debitAmount) || parseFloat(transaction.withdrawalAmount) || 
                    parseFloat(transaction.creditAmount) || parseFloat(transaction.depositAmount) || 0;
      
      if (amount === 0) {
        console.warn(`⚠️ [OverviewAnalytics] Transaction ${index} has no amount:`, transaction);
        skippedNoAmount++;
      }
      
      console.log(`🔍 [OverviewAnalytics] Processing transaction ${index}:`, {
        date: transaction.transactionDateTime,
        amount,
        isExpense: transaction.isExpense,
        isIncome: transaction.isIncome,
        debitAmount: transaction.debitAmount,
        creditAmount: transaction.creditAmount
      });
      
      if (transaction.isExpense) {
        monthlyGroups[monthKey].expenses += amount;
        console.log(`💸 [OverviewAnalytics] Added ${amount} to expenses for ${monthKey}`);
      } else if (transaction.isIncome) {
        monthlyGroups[monthKey].income += amount;
        console.log(`💰 [OverviewAnalytics] Added ${amount} to income for ${monthKey}`);
      } else {
        console.warn(`⚠️ [OverviewAnalytics] Transaction ${index} has no isExpense/isIncome flags:`, transaction);
      }
      monthlyGroups[monthKey].transactions += 1;
      processedCount++;
    } else {
      console.warn(`❌ [OverviewAnalytics] Transaction ${index} has no transactionDateTime:`, transaction);
      skippedNoDate++;
    }
  });

  console.log('📊 [OverviewAnalytics] Processing summary:', {
    total: transactions.length,
    processed: processedCount,
    skippedNoDate,
    skippedInvalidDate,
    skippedNoAmount,
    monthlyGroups: Object.keys(monthlyGroups).length
  });

  // Convert to array and sort
  const monthlyData = Object.values(monthlyGroups).sort((a, b) => a.month.localeCompare(b.month));
  
  // Calculate totals and insights
  const totalExpenses = monthlyData.reduce((sum, month) => sum + (month.expenses || 0), 0);
  const averageMonthly = monthlyData.length > 0 ? totalExpenses / monthlyData.length : 0;
  
  // Find highest month
  const highestMonth = monthlyData.reduce((max, month) => 
    (!max || month.expenses > max.expenses) ? month : max, null
  );
  
  // Calculate growth rate (current vs previous period)
  let growthRate = 0;
  if (monthlyData.length >= 2) {
    if (monthlyData.length === 2) {
      // For 2 months: simple month-to-month comparison
      const current = monthlyData[1].expenses;
      const previous = monthlyData[0].expenses;
      growthRate = previous > 0 ? ((current - previous) / previous) * 100 : 0;
    } else if (monthlyData.length >= 6) {
      // For 6+ months: compare recent 3 months vs previous 3 months
      const recent = monthlyData.slice(-3).reduce((sum, month) => sum + month.expenses, 0) / 3;
      const previous = monthlyData.slice(-6, -3).reduce((sum, month) => sum + month.expenses, 0) / 3;
      growthRate = previous > 0 ? ((recent - previous) / previous) * 100 : 0;
    } else {
      // For 3-5 months: compare most recent month vs first month
      const current = monthlyData[monthlyData.length - 1].expenses;
      const previous = monthlyData[0].expenses;
      growthRate = previous > 0 ? ((current - previous) / previous) * 100 : 0;
    }
  }

  const result = {
    monthlyData,
    totalExpenses,
    averageMonthly,
    highestMonth,
    growthRate,
    insights: generateOverviewInsights(monthlyData, highestMonth, growthRate)
  };

  console.log('✅ [OverviewAnalytics] Final result:', result);
  
  return result;
};

export const calculateCategoryAnalytics = (transactions, databaseCategories = []) => {
  if (!transactions || transactions.length === 0) {
    return {
      categoryBreakdown: [],
      totalCategorized: 0,
      uncategorizedAmount: 0,
      topCategory: null,
      insights: []
    };
  }

  const categoryTotals = {};
  let totalCategorized = 0;
  let uncategorizedAmount = 0;

  // Process expense transactions only
  const expenseTransactions = transactions.filter(t => t.isExpense);
  
  expenseTransactions.forEach(transaction => {
    const amount = parseFloat(transaction.debitAmount) || parseFloat(transaction.withdrawalAmount) || 0;
    
    if (transaction.categoryId && transaction.categoryName) {
      // Use database category
      const categoryKey = `${transaction.categoryId}_${transaction.categoryName}`;
      if (!categoryTotals[categoryKey]) {
        categoryTotals[categoryKey] = {
          id: transaction.categoryId,
          name: transaction.categoryName,
          icon: transaction.categoryIcon || '📦',
          color: transaction.categoryColor || '#95A5A6',
          amount: 0,
          count: 0
        };
      }
      categoryTotals[categoryKey].amount += amount;
      categoryTotals[categoryKey].count += 1;
      totalCategorized += amount;
    } else {
      uncategorizedAmount += amount;
    }
  });

  // Convert to array and calculate percentages
  const total = totalCategorized + uncategorizedAmount;
  const categoryBreakdown = Object.values(categoryTotals)
    .map(category => ({
      ...category,
      percentage: total > 0 ? ((category.amount / total) * 100).toFixed(1) : 0,
      averagePerTransaction: category.count > 0 ? category.amount / category.count : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  // Add uncategorized if exists
  if (uncategorizedAmount > 0) {
    categoryBreakdown.push({
      id: 'uncategorized',
      name: 'Uncategorized',
      icon: '❓',
      color: '#BDC3C7',
      amount: uncategorizedAmount,
      count: expenseTransactions.filter(t => !t.categoryId).length,
      percentage: total > 0 ? ((uncategorizedAmount / total) * 100).toFixed(1) : 0,
      averagePerTransaction: uncategorizedAmount / expenseTransactions.filter(t => !t.categoryId).length || 0
    });
  }

  const topCategory = categoryBreakdown[0] || null;

  return {
    categoryBreakdown,
    totalCategorized: total,
    uncategorizedAmount,
    topCategory,
    insights: generateCategoryInsights(categoryBreakdown, topCategory)
  };
};

const generateOverviewInsights = (monthlyData, highestMonth, growthRate) => {
  const insights = [];
  
  if (highestMonth) {
    insights.push({
      type: 'high_month',
      title: 'Peak Spending Month',
      message: `Highest expenses in ${formatMonthYear(highestMonth.month)}`,
      value: highestMonth.expenses,
      icon: '🔥'
    });
  }

  if (Math.abs(growthRate) > 10) {
    insights.push({
      type: growthRate > 0 ? 'growth_increase' : 'growth_decrease',
      title: 'Spending Trend',
      message: `${growthRate > 0 ? 'Increased' : 'Decreased'} by ${Math.abs(growthRate).toFixed(1)}%`,
      value: growthRate,
      icon: growthRate > 0 ? '📈' : '📉'
    });
  }

  if (monthlyData.length > 0) {
    const avgExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0) / monthlyData.length;
    insights.push({
      type: 'average',
      title: 'Monthly Average',
      message: 'Average monthly spending',
      value: avgExpenses,
      icon: '💰'
    });
  }

  return insights;
};

const generateCategoryInsights = (categoryBreakdown, topCategory) => {
  const insights = [];

  if (topCategory) {
    insights.push({
      type: 'top_category',
      title: 'Top Spending Category',
      message: `${topCategory.name} accounts for ${topCategory.percentage}% of expenses`,
      value: topCategory.amount,
      icon: topCategory.icon
    });
  }

  // Find categories with high transaction counts
  const highVolumeCategory = categoryBreakdown
    .filter(cat => cat.id !== 'uncategorized')
    .sort((a, b) => b.count - a.count)[0];

  if (highVolumeCategory && highVolumeCategory.count > 10) {
    insights.push({
      type: 'high_volume',
      title: 'Most Frequent',
      message: `${highVolumeCategory.name} has ${highVolumeCategory.count} transactions`,
      value: highVolumeCategory.count,
      icon: '🔄'
    });
  }

  return insights;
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

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount || 0);
};

export const formatNumber = (number) => {
  return new Intl.NumberFormat('en-IN').format(number || 0);
};