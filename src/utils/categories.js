// Transaction categories and their associated keywords/patterns with enhanced colors
// Removed unused import: filterTransactionsByFinancialYear (now using backend filtering)
export const CATEGORIES = {
  FOOD_DINING: {
    name: 'Food & Dining',
    icon: '🍽️',
    color: '#ef4444', // Enhanced red
    keywords: [
      'restaurant', 'cafe', 'food', 'dining', 'pizza', 'burger', 'swiggy', 'zomato',
      'dominos', 'kfc', 'mcdonalds', 'starbucks', 'bakery', 'canteen', 'mess',
      'hotel', 'dhaba', 'biryani', 'punjabi', 'chinese', 'south indian'
    ]
  },
  SHOPPING: {
    name: 'Shopping',
    icon: '🛍️',
    color: '#3b82f6', // Enhanced blue
    keywords: [
      'amazon', 'flipkart', 'myntra', 'ajio', 'shopping', 'mall', 'store',
      'fashion', 'clothes', 'apparel', 'shoes', 'electronics', 'mobile',
      'laptop', 'grocery', 'supermarket', 'market', 'retail'
    ]
  },
  TRANSPORTATION: {
    name: 'Transportation',
    icon: '🚗',
    color: '#f59e0b', // Enhanced yellow/amber
    keywords: [
      'uber', 'ola', 'taxi', 'auto', 'bus', 'metro', 'train', 'railway',
      'airlines', 'flight', 'petrol', 'diesel', 'fuel', 'parking',
      'toll', 'cab', 'rickshaw', 'transport'
    ]
  },
  UTILITIES: {
    name: 'Utilities',
    icon: '⚡',
    color: '#06b6d4', // Enhanced teal
    keywords: [
      'electricity', 'water', 'gas', 'internet', 'wifi', 'broadband',
      'mobile', 'recharge', 'bill', 'utility', 'power', 'phone',
      'telecom', 'airtel', 'jio', 'vodafone', 'bsnl'
    ]
  },
  HEALTHCARE: {
    name: 'Healthcare',
    icon: '🏥',
    color: '#8b5cf6', // Enhanced purple
    keywords: [
      'hospital', 'clinic', 'doctor', 'medical', 'pharmacy', 'medicine',
      'health', 'insurance', 'treatment', 'consultation', 'lab', 'test',
      'apollo', 'fortis', 'max', 'aiims'
    ]
  },
  ENTERTAINMENT: {
    name: 'Entertainment',
    icon: '🎬',
    color: '#f97316', // Enhanced orange
    keywords: [
      'movie', 'cinema', 'theater', 'netflix', 'amazon prime', 'spotify',
      'youtube', 'gaming', 'game', 'entertainment', 'fun', 'party',
      'club', 'bar', 'pub', 'multiplex', 'pvr', 'inox'
    ]
  },
  EDUCATION: {
    name: 'Education',
    icon: '📚',
    color: '#6366f1', // Enhanced indigo
    keywords: [
      'school', 'college', 'university', 'education', 'course', 'book',
      'study', 'library', 'tuition', 'coaching', 'training', 'certification',
      'udemy', 'coursera', 'byju', 'unacademy'
    ]
  },
  BANKING: {
    name: 'Banking & Finance',
    icon: '🏦',
    color: '#64748b', // Enhanced slate
    keywords: [
      'bank', 'atm', 'transfer', 'loan', 'emi', 'interest', 'fee', 'charge',
      'mutual fund', 'sip', 'investment', 'trading', 'zerodha', 'groww',
      'paytm', 'phonepe', 'gpay', 'upi'
    ]
  },
  INCOME: {
    name: 'Income',
    icon: '💵',
    color: '#10b981', // Enhanced emerald
    keywords: [
      'salary', 'wages', 'income', 'credit', 'deposit', 'refund',
      'cashback', 'reward', 'bonus', 'dividend', 'interest received'
    ]
  },
  INVESTMENT: {
    name: 'Investment',
    icon: '📈',
    color: '#0891b2', // Enhanced cyan
    keywords: [
      'mutual fund', 'sip', 'stock', 'equity', 'bond', 'demat', 'trading',
      'zerodha', 'groww', 'upstox', 'angel', 'nse', 'bse'
    ]
  },
  UNCATEGORIZED: {
    name: 'Uncategorized',
    icon: '❓',
    color: '#94a3b8', // Light slate gray
    keywords: []
  },
  OTHER: {
    name: 'Other',
    icon: '📄',
    color: '#64748b', // Enhanced slate
    keywords: []
  }
};

// Function to categorize a transaction based on backend category or description
export const categorizeTransaction = (transactionOrDescription) => {
  // Handle backward compatibility - if a string is passed, use old logic
  if (typeof transactionOrDescription === 'string') {
    return categorizeTransactionByDescription(transactionOrDescription);
  }

  const transaction = transactionOrDescription;
  
  // Priority 1: Check if backend has assigned a category
  if (transaction.categoryId && transaction.categoryName) {
    return {
      name: transaction.categoryName,
      icon: transaction.categoryIcon || '🏷️',
      color: transaction.categoryColor || '#64748b'
    };
  }
  
  // Priority 2: If no backend category, check if truly uncategorized
  if (!transaction.categoryId) {
    return CATEGORIES.UNCATEGORIZED;
  }
  
  // Priority 3: Fall back to description-based categorization
  return categorizeTransactionByDescription(transaction.description);
};

// Helper function for description-based categorization (original logic)
const categorizeTransactionByDescription = (description) => {
  if (!description) return CATEGORIES.OTHER;

  const lowerDescription = description.toLowerCase();

  // Check each category for matching keywords
  for (const [key, category] of Object.entries(CATEGORIES)) {
    if (key === 'OTHER' || key === 'UNCATEGORIZED') continue; // Skip fallback categories in the loop
    
    const hasMatch = category.keywords.some(keyword => 
      lowerDescription.includes(keyword.toLowerCase())
    );
    
    if (hasMatch) {
      return category;
    }
  }

  // If no category matches, return OTHER
  return CATEGORIES.OTHER;
};

// Function to process transactions and group by category
export const processTransactionsForAnalytics = (transactions, month, year, financialYear) => {
  if (!transactions || transactions.length === 0) {
    return {
      chartData: {
        labels: [],
        datasets: [{
          data: [],
          backgroundColor: [],
          borderColor: [],
          borderWidth: 1
        }]
      },
      totalSpent: 0,
      categoryBreakdown: {}
    };
  }

  // Backend has already filtered transactions, so no need to filter again
  const filteredTransactions = transactions;
  
  console.log('🔍 [FILTER DEBUG] processTransactionsForAnalytics called with:');
  console.log('  - pre-filtered transactions:', transactions.length);
  console.log('  - month:', month);
  console.log('  - year:', year);  
  console.log('  - financialYear:', financialYear);

  // Group transactions by category and calculate totals
  const categoryTotals = {};
  let totalSpent = 0;

  filteredTransactions.forEach(transaction => {
    // Only consider debit amounts (outgoing money) for spending analysis
    if (transaction.debitAmount && parseFloat(transaction.debitAmount) > 0) {
      const category = categorizeTransaction(transaction); // Pass entire transaction object
      const amount = parseFloat(transaction.debitAmount);
      
      if (!categoryTotals[category.name]) {
        categoryTotals[category.name] = {
          amount: 0,
          color: category.color,
          icon: category.icon,
          count: 0
        };
      }
      
      categoryTotals[category.name].amount += amount;
      categoryTotals[category.name].count += 1;
      totalSpent += amount;
    }
  });

  // Prepare chart data
  const labels = Object.keys(categoryTotals);
  const data = labels.map(label => categoryTotals[label].amount);
  const backgroundColor = labels.map(label => categoryTotals[label].color);
  const borderColor = backgroundColor.map(color => color);

  // Calculate percentages for category breakdown
  const categoryBreakdown = Object.entries(categoryTotals).map(([name, data]) => ({
    name,
    amount: data.amount,
    count: data.count,
    percentage: totalSpent > 0 ? ((data.amount / totalSpent) * 100).toFixed(1) : 0,
    color: data.color,
    icon: data.icon
  })).sort((a, b) => b.amount - a.amount); // Sort by amount descending

  return {
    chartData: {
      labels,
      datasets: [{
        data,
        backgroundColor,
        borderColor,
        borderWidth: 1,
        hoverOffset: 4
      }]
    },
    totalSpent,
    categoryBreakdown
  };
};

// Function to get available months and years from transactions
export const getAvailablePeriods = (transactions) => {
  if (!transactions || transactions.length === 0) {
    return { months: [], years: [] };
  }

  const months = new Set();
  const years = new Set();

  transactions.forEach(transaction => {
    if (transaction.transactionDateTime) {
      const date = new Date(transaction.transactionDateTime);
      months.add(date.getMonth() + 1); // getMonth() is 0-indexed
      years.add(date.getFullYear());
    }
  });

  return {
    months: Array.from(months).sort((a, b) => a - b),
    years: Array.from(years).sort((a, b) => b - a) // Recent years first
  };
};

// Month names for display
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];