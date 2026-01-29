import React, { useState, useEffect, useCallback } from 'react';
import { Upload, IndianRupee, BarChart3, ArrowUpRight, ArrowDownRight, X, FileSpreadsheet, AlertCircle, CheckCircle, User, HelpCircle, LogOut, ChevronDown, Target, Wallet, FileText } from 'lucide-react';
import axios from 'axios';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import ComprehensiveEditModal from './ComprehensiveEditModal';
import CategoryManagement from './CategoryManagement';
import AccountManagementModal from './AccountManagementModal';
import EnhancedUploadModal from './Upload/EnhancedUploadModal';
import DateRangePicker from './DateRangePicker';
import ResponsiveTransactionTable from './ResponsiveTransactionTable';
import InlineBudgetEditor from './InlineBudgetEditor';
import DeleteTransactionModal from './DeleteTransactionModal';
import BudgetAwarePieChart from './Analytics/BudgetAwarePieChart';
import BulkCategoryModal from './BulkCategoryModal';
import BulkDeleteModal from './BulkDeleteModal';
import ReportsTab from './Reports/ReportsTab';
import { transactionAPI, categoryAPI, accountAPI, userAPI, uploadSummaryAPI, handleApiError } from '../services/api';
import { CATEGORIES } from '../utils/categories';
import VersionDropdown from './VersionDropdown';


const API_BASE_URL = `${process.env.REACT_APP_API_BASE_URL}/api/transactions`;

const PersonalFinanceApp = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('analytics');
  
  const [transactions, setTransactions] = useState([]);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isInitialDataLoaded, setIsInitialDataLoaded] = useState(false);
  const [isLoadingInitialData, setIsLoadingInitialData] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showExpenseTrackingModal, setShowExpenseTrackingModal] = useState(false);
  const [showCategoryManagementModal, setShowCategoryManagementModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showComprehensiveEditModal, setShowComprehensiveEditModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showManualTransactionModal, setShowManualTransactionModal] = useState(false);
  const [showDeleteTransactionModal, setShowDeleteTransactionModal] = useState(false);
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [categories, setCategories] = useState(CATEGORIES);
  
  // Bulk selection state
  const [selectedTransactions, setSelectedTransactions] = useState([]);
  const [bulkCategorizeLoading, setBulkCategorizeLoading] = useState(false);
  
  // Profile and password change state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    email: '',
    phone: ''
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [databaseCategories, setDatabaseCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [chartType, setChartType] = useState('expenses');
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const savedBudget = localStorage.getItem('monthlyBudget');
    return savedBudget ? parseFloat(savedBudget) : 50000; // Default 50k budget
  });
  const [analytics, setAnalytics] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    categoryTotals: {},
    incomeCategoryTotals: {},
    monthlyData: {}
  });
  
  // Upload summary state - independent from dashboard analytics
  const [uploadSummary, setUploadSummary] = useState({
    totalDeposits: 0,
    totalWithdrawals: 0,
    fileName: '',
    transactionCount: 0,
    uploadedAt: null
  });
  
  // Filter state - Default to current month and year
  const getCurrentDate = () => {
    const now = new Date();
    return {
      month: (now.getMonth() + 1).toString(), // getMonth() returns 0-11, so add 1
      year: now.getFullYear().toString()
    };
  };
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentDate().month); // Default to current month
  const [selectedYear, setSelectedYear] = useState(getCurrentDate().year);
  const [selectedFinancialYear, setSelectedFinancialYear] = useState('');

  // Reports filter state - lifted to persist across tab switches
  const [reportSelectedMonth, setReportSelectedMonth] = useState(getCurrentDate().month);
  const [reportSelectedYear, setReportSelectedYear] = useState(getCurrentDate().year);
  const [reportSelectedFinancialYear, setReportSelectedFinancialYear] = useState('');
  const [reportTransactions, setReportTransactions] = useState([]);
  const [isReportDataLoaded, setIsReportDataLoaded] = useState(false);

  // Search state
  const [searchParams, setSearchParams] = useState({
    description: null,
    minAmount: null,
    maxAmount: null,
    accountNumber: null,
    typeFilter: 'both',
    sourceFilter: 'both'
  });
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchTransactions, setSearchTransactions] = useState([]);
  
  // Track which toggles are currently being saved
  const [savingToggleIds, setSavingToggleIds] = useState(new Set());
  
  // Available periods for date picker
  const [availablePeriods, setAvailablePeriods] = useState({ months: [], years: [] });

  // Fetch data sequentially after user is authenticated to avoid race conditions
  useEffect(() => {
    const fetchAllData = async () => {
      // Prevent duplicate API calls
      if (!user?.userId || isInitialDataLoaded || isLoadingInitialData) {
        return;
      }
      setIsLoadingInitialData(true);
      
      try {
        // Fetch data sequentially to ensure proper authentication
        await fetchDatabaseCategories();
        await fetchAccounts();
        await fetchTransactions(getCurrentDate().month, getCurrentDate().year); // Fetch current month transactions
        await fetchUploadSummary();
        
        setIsInitialDataLoaded(true);
      } catch (error) {
        console.error('❌ Error fetching initial data:', error);
        setError('Failed to load application data. Please try refreshing the page.');
        // Reset loading state on error to allow retry
        setIsLoadingInitialData(false);
      } finally {
        setIsLoadingInitialData(false);
      }
    };

    fetchAllData();
  }, [user?.userId]); // Only depend on user?.userId

  // Note: We don't need a separate effect to reset isInitialDataLoaded
  // The main effect above handles this logic internally

  // No longer needed - accounts are loaded in initial data fetch

  // Update available periods for date picker
  const updateAvailablePeriods = useCallback(() => {
    if (transactions.length > 0) {
      const months = new Set();
      const years = new Set();
      
      transactions.forEach(transaction => {
        if (transaction.transactionDate) {
          const date = new Date(transaction.transactionDate);
          months.add(date.getMonth() + 1);
          years.add(date.getFullYear());
        }
      });
      
      const periodsData = {
        months: Array.from(months).sort((a, b) => a - b),
        years: Array.from(years).sort((a, b) => b - a)
      };
      
      
      setAvailablePeriods(periodsData);
    }
  }, [transactions]);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showUserMenu && !event.target.closest('.user-menu')) {
        setShowUserMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  const fetchDatabaseCategories = async () => {
    try {
      const response = await categoryAPI.getAllCategories();
      setDatabaseCategories(response.data || []);
    } catch (err) {
      console.error('❌ Error fetching categories:', err);
      // Fallback to hardcoded categories if database fetch fails
      throw err; // Re-throw to handle in sequential loading
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await accountAPI.getAllAccounts();
      setAccounts(response.data || []);
    } catch (err) {
      console.error('❌ Error fetching accounts:', err);
      throw err; // Re-throw to handle in sequential loading
    }
  };

  const fetchTransactions = async (month = null, year = null, financialYear = null) => {
    try {
      setLoading(true);
      setError(null);
      
      // Single API tracking log
      console.log('🔥 API CALL:', { month, year, financialYear });
      
      const response = await transactionAPI.getAllTransactions(month, year, financialYear);

      // Use transactions directly from backend with native isExpense and isIncome flags
      setTransactions(response.data || []);
    } catch (err) {
      console.error('Error fetching transactions:', err);
      let errorMessage = 'Failed to fetch transactions. ';
      
      if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error')) {
        errorMessage += `Backend server is not running on ${process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/pfms'}`;
      } else if (err.response) {
        errorMessage += `Server returned ${err.response.status}: ${err.response.statusText}`;
      } else {
        errorMessage += err.message;
      }
      
      setError(errorMessage);
      throw err; // Re-throw to handle in sequential loading
    } finally {
      setLoading(false);
    }
  };

  const fetchUploadSummary = async () => {
    try {
      const response = await uploadSummaryAPI.getLatestUploadSummary();
      if (response.data) {
        setUploadSummary({
          totalDeposits: response.data.totalDeposits || 0,
          totalWithdrawals: response.data.totalWithdrawals || 0,
          fileName: response.data.fileName || '',
          transactionCount: response.data.transactionCount || 0,
          uploadedAt: response.data.uploadedAt
        });
      }
    } catch (err) {
      // Upload summary is optional
      // Don't throw error for upload summary as it's not critical
      // Reset to defaults if no summary found
      setUploadSummary({
        totalDeposits: 0,
        totalWithdrawals: 0,
        fileName: '',
        transactionCount: 0,
        uploadedAt: null
      });
    }
  };

  // Get unique account numbers from transactions
  const getUniqueAccounts = useCallback(() => {
    // Get unique account numbers directly from transactions, excluding CASH
    const accountNumbers = transactions
      .map(transaction => {
        // Handle cash transactions properly
        if (transaction.bankName === 'CASH' || transaction.accountNumber === 'CASH' || 
            (transaction.transactionSource === 'MANUAL' && !transaction.accountId)) {
          return null; // Exclude cash transactions
        }
        return transaction.accountNumber;
      })
      .filter(accountNumber => accountNumber && accountNumber.trim() !== '')
      .filter((accountNumber, index, array) => array.indexOf(accountNumber) === index)
      .sort();
    
    return accountNumbers;
  }, [transactions]);

  // Get filtered transactions - backend already handles filtering via API params
  const getFilteredTransactions = useCallback(() => {
    // Backend has already filtered transactions based on selectedMonth, selectedYear, selectedFinancialYear
    // so return them as-is without additional client-side filtering
    return transactions;
  }, [transactions]);

  // Client-side search function
  const searchTransactionsClientSide = useCallback((searchCriteria) => {
    
    // For client-side search, we can skip the loading state for instant results
    // but keep it briefly for visual feedback
    setIsSearching(true);
    setError(null);
    
    try {
      // Start with the base filtered transactions (respects date/financial year filters)
      const baseTransactions = getFilteredTransactions();
      
      let filtered = [...baseTransactions];
      
      // Apply text search (description OR remarks)
      if (searchCriteria.description && searchCriteria.description.trim()) {
        const searchText = searchCriteria.description.trim().toLowerCase();
        filtered = filtered.filter(transaction => {
          const description = (transaction.description || '').toLowerCase();
          const remarks = (transaction.remarks || '').toLowerCase();
          return description.includes(searchText) || remarks.includes(searchText);
        });
      }
      
      // Apply amount range filter
      if (searchCriteria.minAmount || searchCriteria.maxAmount) {
        const minAmount = searchCriteria.minAmount || 0;
        const maxAmount = searchCriteria.maxAmount || Number.MAX_VALUE;
        
        filtered = filtered.filter(transaction => {
          const debitAmount = parseFloat(transaction.debitAmount || 0);
          const creditAmount = parseFloat(transaction.creditAmount || 0);
          const withdrawalAmount = parseFloat(transaction.withdrawalAmount || 0);
          const depositAmount = parseFloat(transaction.depositAmount || 0);
          
          // Check if any amount falls within range
          return (debitAmount >= minAmount && debitAmount <= maxAmount) ||
                 (creditAmount >= minAmount && creditAmount <= maxAmount) ||
                 (withdrawalAmount >= minAmount && withdrawalAmount <= maxAmount) ||
                 (depositAmount >= minAmount && depositAmount <= maxAmount);
        });
      }
      
      // Apply category filter
      if (searchCriteria.categoryId) {
        filtered = filtered.filter(transaction => 
          transaction.categoryId === searchCriteria.categoryId
        );
      }
      
      // Apply uncategorized filter
      if (searchCriteria.includeUncategorized) {
        filtered = filtered.filter(transaction => 
          !transaction.categoryId || transaction.categoryId === null
        );
      }
      
      // Apply account filter
      if (searchCriteria.accountNumber) {
        filtered = filtered.filter(transaction => 
          transaction.accountNumber === searchCriteria.accountNumber
        );
      }
      
      // Apply type filter
      if (searchCriteria.typeFilter && searchCriteria.typeFilter !== 'both') {
        if (searchCriteria.typeFilter === 'expenses') {
          filtered = filtered.filter(transaction => transaction.isExpense);
        } else if (searchCriteria.typeFilter === 'income') {
          filtered = filtered.filter(transaction => transaction.isIncome);
        }
      }

      // Apply source filter (manual vs imported)
      if (searchCriteria.sourceFilter && searchCriteria.sourceFilter !== 'both') {
        if (searchCriteria.sourceFilter === 'manual') {
          filtered = filtered.filter(transaction => transaction.transactionSource === 'MANUAL');
        } else if (searchCriteria.sourceFilter === 'imported') {
          filtered = filtered.filter(transaction => transaction.transactionSource === 'IMPORTED');
        }
      }
      
      setSearchTransactions(filtered);
      setIsSearchActive(true);
      
      // Quick timeout for visual feedback, then clear loading state
      setTimeout(() => {
        setIsSearching(false);
      }, 100);
      
    } catch (err) {
      console.error('Error in client-side search:', err);
      setError('Failed to search transactions. Please try again.');
      setSearchTransactions([]);
      setIsSearching(false);
    }
  }, [getFilteredTransactions]);

  // Handle search function - memoized to prevent unnecessary re-renders
  const handleSearch = useCallback((searchCriteria) => {
    setSearchParams(searchCriteria);
    searchTransactionsClientSide(searchCriteria);
  }, [searchTransactionsClientSide]);

  // Clear search function - memoized to prevent unnecessary re-renders
  const handleClearSearch = useCallback(() => {
    setSearchParams({
      description: null,
      minAmount: null,
      maxAmount: null,
      categoryId: null,
      includeUncategorized: null,
      accountNumber: null,
      typeFilter: 'both',
      sourceFilter: 'both'
    });
    setIsSearchActive(false);
    setSearchTransactions([]);
  }, []);

  // Get final transactions (search results or filtered transactions)
  const getFinalTransactions = useCallback(() => {
    if (isSearchActive) {
      return searchTransactions;
    }
    return getFilteredTransactions();
  }, [isSearchActive, searchTransactions, getFilteredTransactions]);

  const calculateAnalytics = useCallback(() => {
    // Use the final transactions (search results or filtered transactions)
    const filteredTransactions = getFinalTransactions();
    
    // Calculate expenses based on isExpense flag
    const totalExpenses = filteredTransactions
      .filter(t => t.isExpense)
      .reduce((sum, t) => sum + (parseFloat(t.debitAmount) || parseFloat(t.withdrawalAmount) || 0), 0);
    
    const totalIncome = filteredTransactions
      .filter(t => t.isIncome)
      .reduce((sum, t) => sum + (parseFloat(t.creditAmount) || parseFloat(t.depositAmount) || 0), 0);
    
    const currentBalance = filteredTransactions.length > 0 
      ? parseFloat(filteredTransactions[filteredTransactions.length - 1]?.closingBalance || 0)
      : 0;

    // Group transactions by category (based on narration keywords)
    const categoryKeywords = {
      'UPI': ['UPI', 'PHONEPE', 'GPAY', 'PAYTM'],
      'ATM': ['ATM', 'CASH'],
      'Transfer': ['NEFT', 'IMPS', 'RTGS', 'FT'],
      'Online': ['POS', 'ECOM', 'ONLINE'],
      'EMI': ['EMI', 'LOAN'],
      'Charges': ['CHARGE', 'FEE', 'GST'],
      'Interest': ['INTEREST'],
      'Other': []
    };

    const categoryTotals = {};
    const expenseTransactions = filteredTransactions.filter(t => t.isExpense);
    
    filteredTransactions.forEach(t => {
      if (t.isExpense) {
        let category = 'Other';
        const narration = (t.description || t.narration || '').toUpperCase();
        
        for (const [cat, keywords] of Object.entries(categoryKeywords)) {
          if (keywords.some(keyword => narration.includes(keyword))) {
            category = cat;
            break;
          }
        }
        
        // Use debit amount if available, otherwise use other amount fields for expenses
        const expenseAmount = parseFloat(t.debitAmount) || parseFloat(t.withdrawalAmount) || parseFloat(t.depositAmount) || 0;
        categoryTotals[category] = (categoryTotals[category] || 0) + expenseAmount;
      }
    });

    // Group by month
    const monthlyData = {};
    filteredTransactions.forEach(t => {
      const date = new Date(t.transactionDate);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { deposits: 0, withdrawals: 0 };
      }
      
      monthlyData[monthKey].deposits += parseFloat(t.creditAmount) || parseFloat(t.depositAmount) || 0;
      monthlyData[monthKey].withdrawals += parseFloat(t.debitAmount) || parseFloat(t.withdrawalAmount) || 0;
    });

    // For income pie chart - categorize income transactions
    const incomeCategoryTotals = {};
    const incomeTransactions = filteredTransactions.filter(t => t.isIncome);
    
    incomeTransactions.forEach(t => {
      let category = 'Other Income';
      const narration = (t.description || t.narration || '').toUpperCase();
      
      // Income categorization
      if (narration.includes('SALARY') || narration.includes('PAY')) {
        category = 'Salary';
      } else if (narration.includes('INTEREST')) {
        category = 'Interest';
      } else if (narration.includes('DIVIDEND') || narration.includes('INVESTMENT')) {
        category = 'Investment Returns';
      } else if (narration.includes('REFUND') || narration.includes('CASHBACK')) {
        category = 'Refunds & Cashback';
      } else if (narration.includes('FREELANCE') || narration.includes('CONSULTING')) {
        category = 'Freelance';
      }
      
      const incomeAmount = parseFloat(t.creditAmount) || parseFloat(t.depositAmount) || 0;
      incomeCategoryTotals[category] = (incomeCategoryTotals[category] || 0) + incomeAmount;
    });

    setAnalytics({
      totalIncome: totalIncome,
      totalExpenses: totalExpenses,
      balance: currentBalance,
      categoryTotals,
      incomeCategoryTotals,
      monthlyData
    });
  }, [transactions, selectedMonth, selectedYear, selectedFinancialYear, getFinalTransactions]);

  // Calculate analytics whenever transactions or filters change
  useEffect(() => {
    calculateAnalytics();
  }, [calculateAnalytics]);

  // Update available periods when transactions change
  useEffect(() => {
    updateAvailablePeriods();
  }, [updateAvailablePeriods]);

  // Removed window function exposure - using direct prop passing instead

  // Modal handlers
  const handleOpenUploadModal = async () => {
    console.log('Upload Bank Statement button clicked');

    try {
      // Try to fetch fresh account data
      await fetchAccounts();
    } catch (error) {
      // If API fails, continue with cached data
    }

    // Always open the modal regardless of API success/failure
    setShowUploadModal(true);
  };

  const handleCloseUploadModal = () => {
    setShowUploadModal(false);
  };

  const handleUploadSuccess = (result, account) => {
    setUploadStatus({
      type: 'success',
      message: `Successfully imported ${result.importedRecords || result.imported || 0} transactions`,
      details: result,
      account: account
    });
    
    // Refresh transactions list and upload summary (preserve current filter)
    fetchTransactions(selectedMonth, selectedYear, selectedFinancialYear);
    fetchUploadSummary();
    
    // Close modal
    setShowUploadModal(false);
  };

  const handleCreateManualTransaction = async (transactionData) => {
    try {
      setLoading(true);
      const response = await axios.post(`${API_BASE_URL}/manual`, transactionData);
      
      setUploadStatus({
        type: 'success',
        message: 'Manual transaction created successfully'
      });

      // Refresh transactions list (preserve current filter)
      fetchTransactions(selectedMonth, selectedYear, selectedFinancialYear);
      
      return response.data;
    } catch (error) {
      console.error('Error creating manual transaction:', error);
      setUploadStatus({
        type: 'error',
        message: error.response?.data?.error || 'Failed to create manual transaction'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };


  const handleUpdateTransaction = async (transactionId, transactionData) => {
    try {
      setLoading(true);
      const response = await axios.put(`${API_BASE_URL}/${transactionId}`, transactionData);
      
      setUploadStatus({
        type: 'success',
        message: 'Transaction updated successfully'
      });

      // Refresh transactions list (preserve current filter)
      fetchTransactions(selectedMonth, selectedYear, selectedFinancialYear);
      
      return response.data;
    } catch (error) {
      console.error('Error updating transaction:', error);
      setUploadStatus({
        type: 'error',
        message: error.response?.data?.error || 'Failed to update transaction'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTransaction = (transaction) => {
    setSelectedTransaction(transaction);
    setShowDeleteTransactionModal(true);
  };

  const handleConfirmDeleteTransaction = async (transactionId) => {
    try {
      setLoading(true);
      await axios.delete(`${API_BASE_URL}/${transactionId}`);
      
      setUploadStatus({
        type: 'success',
        message: 'Transaction deleted successfully'
      });

      // Refresh transactions list (preserve current filter)
      fetchTransactions(selectedMonth, selectedYear, selectedFinancialYear);
    } catch (error) {
      console.error('Error deleting transaction:', error);
      setUploadStatus({
        type: 'error',
        message: error.response?.data?.error || 'Failed to delete transaction'
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRemarks = async (transactionId, remarks) => {
    try {
      const response = await axios.put(`${API_BASE_URL}/${transactionId}/remarks`, {
        remarks: remarks
      });
      
      // Update local state
      setTransactions(prevTransactions => 
        prevTransactions.map(t => 
          t.id === transactionId 
            ? { ...t, remarks: remarks }
            : t
        )
      );
      
      return response.data;
    } catch (error) {
      console.error('Error updating remarks:', error);
      throw error;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateTimeInput) => {
    // Always return a string to prevent React from rendering objects directly
    try {
      if (!dateTimeInput || dateTimeInput === null || dateTimeInput === undefined) {
        return 'N/A';
      }

      let date;

      // Handle array format from Spring Boot LocalDateTime serialization
      // Format: [year, month, day, hour, minute] or [year, month, day, hour, minute, second]
      if (Array.isArray(dateTimeInput)) {
        // Validate array has required elements
        if (dateTimeInput.length < 3) {
          return 'Invalid Format';
        }
        
        const [year, month, day, hour = 0, minute = 0, second = 0] = dateTimeInput;
        
        // Validate year, month, day are reasonable numbers
        if (!year || !month || !day || year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
          return 'Invalid Date Components';
        }
        
        // Note: JavaScript month is 0-indexed, but Spring Boot sends 1-indexed month
        date = new Date(year, month - 1, day, hour, minute, second);
      }
      // Handle string formats
      else if (typeof dateTimeInput === 'string') {
        // Handle ISO format (2023-12-01T10:30:00)
        if (dateTimeInput.includes('T')) {
          date = new Date(dateTimeInput);
        }
        // Handle date-only format (2023-12-01)
        else if (dateTimeInput.match(/^\d{4}-\d{2}-\d{2}$/)) {
          date = new Date(dateTimeInput + 'T00:00:00');
        }
        // Handle other formats
        else {
          date = new Date(dateTimeInput);
        }
      } else {
        // If it's already a Date object or number
        date = new Date(dateTimeInput);
      }

      // Validate the created date
      if (!date || isNaN(date.getTime())) {
        return 'No Date';
      }

      // Use date-fns for consistent cross-platform date formatting
      // This replaces toLocaleDateString('en-IN') which fails on Linux servers
      const result = format(date, 'dd MMM yyyy');
      return result || 'Format Error'; // Ensure we never return undefined
    } catch (error) {
      console.error('Error formatting date:', dateTimeInput, error);
      return 'Date Error'; // More specific error message
    }
  };

  // Unified date selection handler - prevents multiple API calls
  const handleDateSelection = (type, value, metadata = {}) => {
    switch (type) {
      case 'month':
        setSelectedMonth(value);
        if (metadata.year) setSelectedYear(metadata.year);
        if (selectedFinancialYear) setSelectedFinancialYear('');
        fetchTransactions(value, metadata.year || selectedYear, null);
        break;
        
      case 'year':
        setSelectedYear(value);
        if (selectedFinancialYear) setSelectedFinancialYear('');
        fetchTransactions(selectedMonth, value, null);
        break;
        
      case 'financialYear':
        setSelectedFinancialYear(value);
        if (value) {
          setSelectedMonth('');
          setSelectedYear('');
          fetchTransactions(null, null, value);
        } else {
          fetchTransactions(selectedMonth, selectedYear, null);
        }
        break;
        
      case 'preset':
        setSelectedMonth(metadata.month || '');
        setSelectedYear(metadata.year || '');
        setSelectedFinancialYear(metadata.financialYear || '');
        fetchTransactions(metadata.month, metadata.year, metadata.financialYear);
        break;
        
      default:
        console.warn('Unknown date selection type:', type);
    }
  };

  // Budget management functions
  const updateMonthlyBudget = (newBudget) => {
    const budget = parseFloat(newBudget) || 0;
    setMonthlyBudget(budget);
    localStorage.setItem('monthlyBudget', budget.toString());
  };

  // Calculate days remaining in current month
  const getDaysRemainingInMonth = () => {
    const now = new Date();
    const year = parseInt(selectedYear) || now.getFullYear();
    const month = parseInt(selectedMonth) || (now.getMonth() + 1);
    const lastDayOfMonth = new Date(year, month, 0).getDate();
    const currentDay = now.getDate();
    
    // If viewing current month, use actual remaining days; otherwise use total days
    if (year === now.getFullYear() && month === (now.getMonth() + 1)) {
      return Math.max(1, lastDayOfMonth - currentDay + 1); // At least 1 day
    }
    return lastDayOfMonth; // Total days in the month for historical data
  };

  // Calculate safe to spend amount
  const calculateSafeToSpend = () => {
    const filteredTransactions = getFilteredTransactions();
    const currentMonthExpenses = filteredTransactions
      .filter(t => t.isExpense)
      .reduce((sum, t) => sum + (parseFloat(t.debitAmount) || parseFloat(t.withdrawalAmount) || 0), 0);
    
    const remainingBudget = monthlyBudget - currentMonthExpenses;
    const daysRemaining = getDaysRemainingInMonth();
    const dailyAllowance = remainingBudget / daysRemaining;
    
    
    return {
      dailyAllowance: Math.max(0, dailyAllowance),
      remainingBudget,
      daysRemaining,
      isOverBudget: currentMonthExpenses > monthlyBudget
    };
  };

  // User menu handlers
  const handleProfileClick = () => {
    setShowUserMenu(false);
    // Initialize form with current user data
    setProfileForm({
      fullName: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
      email: user?.email || '',
      phone: user?.phone || ''
    });
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setProfileError('');
    setProfileSuccess('');
    setShowProfileModal(true);
  };

  // Profile form handlers
  const handleProfileFormChange = (field, value) => {
    setProfileForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePasswordFormChange = (field, value) => {
    setPasswordForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleProfileSave = async () => {
    try {
      setProfileLoading(true);
      setProfileError('');
      setProfileSuccess('');

      // Validate password change if provided
      if (passwordForm.currentPassword || passwordForm.newPassword || passwordForm.confirmPassword) {
        if (!passwordForm.currentPassword) {
          setProfileError('Please enter your current password');
          return;
        }
        if (!passwordForm.newPassword) {
          setProfileError('Please enter a new password');
          return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
          setProfileError('New passwords do not match');
          return;
        }
        if (passwordForm.newPassword.length < 6) {
          setProfileError('New password must be at least 6 characters long');
          return;
        }

        // Change password
        await userAPI.changePassword({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        });
      }

      // Update profile (if needed, implement backend endpoint)
      // await userAPI.updateProfile(profileForm);

      setProfileSuccess('Profile updated successfully!');
      
      // Reset password form
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      // Close modal after success
      setTimeout(() => {
        setShowProfileModal(false);
      }, 1500);

    } catch (error) {
      const errorInfo = handleApiError(error);
      setProfileError(errorInfo.message);
    } finally {
      setProfileLoading(false);
    }
  };


  const handleExpenseTrackingClick = () => {
    setShowUserMenu(false);
    setShowExpenseTrackingModal(true);
  };

  const handleHelpClick = () => {
    setShowUserMenu(false);
    setShowHelpModal(true);
  };

  const handleSignOut = () => {
    setShowUserMenu(false);
    // Clear all data
    setTransactions([]);
    setAnalytics({
      totalIncome: 0,
      totalExpenses: 0,
      balance: 0,
      categoryTotals: {},
      incomeCategoryTotals: {},
      monthlyData: {}
    });
    // Reset initial data loading state
    setIsInitialDataLoaded(false);
    setIsLoadingInitialData(false);
    // Call logout from auth context
    logout();
  };

  // Category colors and icons
  const categoryColors = {
    'UPI': '#FF6B6B',
    'ATM': '#4ECDC4',
    'Transfer': '#45B7D1',
    'Online': '#FFA07A',
    'EMI': '#98D8C8',
    'Charges': '#F7DC6F',
    'Interest': '#BB8FCE',
    'Other': '#95A5A6'
  };

  // Income category colors
  const incomeCategoryColors = {
    'Salary': '#27AE60',
    'Interest': '#2ECC71',
    'Investment Returns': '#58D68D',
    'Refunds & Cashback': '#76D7C4',
    'Freelance': '#5DADE2',
    'Other Income': '#85C1E9'
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'UPI': '💳',
      'ATM': '💰',
      'Transfer': '↔️',
      'Online': '🛒',
      'EMI': '🏠',
      'Charges': '📄',
      'Interest': '📈',
      'Other': '📦'
    };
    return icons[category] || '📦';
  };

  // Convert analytics data to format expected by BudgetAwarePieChart
  const convertToCategoryData = (categoryTotals, total, colors) => {
    if (!categoryTotals || total <= 0) return [];
    
    return Object.entries(categoryTotals).map(([category, amount]) => ({
      name: category,
      amount: amount,
      percentage: ((amount / total) * 100).toFixed(1),
      count: 1, // We don't have transaction count per category in this format
      color: colors[category] || '#95A5A6',
      icon: getCategoryIcon(category)
    }));
  };

  // Handle income toggle for individual transactions
  const handleIncomeToggle = async (transactionId, isIncome) => {
    // Add to loading set
    setSavingToggleIds(prev => new Set([...prev, transactionId]));
    
    // Optimistically update the UI first
    setTransactions(prevTransactions =>
      prevTransactions.map(transaction =>
        transaction.id === transactionId
          ? { ...transaction, isIncome }
          : transaction
      )
    );
    
    try {
      // Make API call to persist the change to backend
      await transactionAPI.updateTransactionIncomeStatus(transactionId, isIncome);
      
    } catch (error) {
      console.error('Failed to save income status:', error);
      
      // Revert the UI change if API call fails
      setTransactions(prevTransactions =>
        prevTransactions.map(transaction =>
          transaction.id === transactionId
            ? { ...transaction, isIncome: !isIncome }
            : transaction
        )
      );
      
      // Show error to user
      setError(`Failed to save income status. Please try again.`);
      
      // Clear error after 5 seconds
      setTimeout(() => {
        setError(null);
      }, 5000);
    } finally {
      // Remove from loading set
      setSavingToggleIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(transactionId);
        return newSet;
      });
    }
  };

  // Handle expense toggle for individual transactions
  const handleExpenseToggle = async (transactionId, isExpense) => {
    
    // Find the transaction to validate
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) {
      return;
    }
    
    // Prevent marking credit transactions as expenses
    const isCredit = transaction.creditAmount > 0 || transaction.depositAmount > 0;
    if (isCredit && isExpense) {
      setError('Credit transactions cannot be marked as expenses. Please mark them as income instead.');
      setTimeout(() => setError(null), 5000);
      return;
    }
    
    // Add to loading set
    setSavingToggleIds(prev => new Set([...prev, transactionId]));
    
    // Optimistically update the UI first
    setTransactions(prevTransactions => {
      const updatedTransactions = prevTransactions.map(transaction =>
        transaction.id === transactionId
          ? { ...transaction, isExpense }
          : transaction
      );
      
      return updatedTransactions;
    });
    
    try {
      // Make API call to persist the change to backend
      await transactionAPI.updateTransactionExpenseStatus(transactionId, isExpense);
    } catch (error) {
      console.error('Failed to save expense status:', error);
      
      // Revert the UI change if API call fails
      setTransactions(prevTransactions =>
        prevTransactions.map(transaction =>
          transaction.id === transactionId
            ? { ...transaction, isExpense: !isExpense }
            : transaction
        )
      );
      
      // Show error to user
      setError(`Failed to save expense status. Please try again.`);
      
      // Clear error after 5 seconds
      setTimeout(() => {
        setError(null);
      }, 5000);
    } finally {
      // Remove from loading set
      setSavingToggleIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(transactionId);
        return newSet;
      });
    }
  };

  // Handle transaction row click for comprehensive editing
  const handleTransactionClick = (transaction) => {
    setSelectedTransaction(transaction);
    setShowComprehensiveEditModal(true);
  };

  // Handle comprehensive transaction update
  const handleComprehensiveUpdate = async (transactionId, updateData) => {
    try {
      // Make the API call
      const response = await transactionAPI.updateTransactionComprehensive(transactionId, updateData);
      
      // Update with the actual response data to ensure consistency
      if (response.data) {
        setTransactions(prevTransactions => 
          prevTransactions.map(transaction => 
            transaction.id === transactionId 
              ? { 
                  ...transaction, 
                  ...response.data
                }
              : transaction
          )
        );
      }
      
      // Transaction updated - UI will refresh automatically via state update
      
    } catch (error) {
      console.error('Error updating transaction:', error);
      const errorMessage = error.response?.data?.error || 'Failed to update transaction. Please try again.';
      setError(errorMessage);
    }
  };

  // Handle category selection (kept for backwards compatibility)
  const handleCategorySelect = async (transactionId, categoryId) => {
    try {
      // Ensure categoryId is numeric
      const numericCategoryId = parseInt(categoryId);
      if (isNaN(numericCategoryId)) {
        console.error('Invalid category ID:', categoryId);
        setError('Invalid category selected. Please try again.');
        return;
      }
      
      // Find the selected category info
      const selectedCategory = databaseCategories.find(cat => cat.id === numericCategoryId);
      
      // Optimistically update the local state first
      setTransactions(prevTransactions => 
        prevTransactions.map(transaction => 
          transaction.id === transactionId 
            ? { 
                ...transaction, 
                categoryId: numericCategoryId,
                categoryName: selectedCategory?.name || null,
                categoryIcon: selectedCategory?.icon || null,
                categoryColor: selectedCategory?.color || null
              }
            : transaction
        )
      );
      
      // Make the API call
      const response = await transactionAPI.updateTransactionCategory(transactionId, numericCategoryId);
      
      // Update with the actual response data to ensure consistency
      if (response.data) {
        setTransactions(prevTransactions => 
          prevTransactions.map(transaction => 
            transaction.id === transactionId 
              ? { 
                  ...transaction, 
                  categoryId: response.data.categoryId,
                  categoryName: response.data.categoryName,
                  categoryIcon: response.data.categoryIcon,
                  categoryColor: response.data.categoryColor
                }
              : transaction
          )
        );
      }
      
    } catch (error) {
      console.error('Failed to update transaction category:', error);
      setError('Failed to save category. Please try again.');
      
      // Revert the optimistic update on error
      setTransactions(prevTransactions => 
        prevTransactions.map(transaction => 
          transaction.id === transactionId 
            ? { 
                ...transaction, 
                categoryId: null,
                categoryName: null,
                categoryIcon: null,
                categoryColor: null
              }
            : transaction
        )
      );
      
      setTimeout(() => {
        setError(null);
      }, 5000);
    }
  };

  // Handle creating new category
  const handleCreateCategory = (newCategory) => {
    const categoryKey = newCategory.name.toUpperCase().replace(/\s+/g, '_');
    setCategories(prev => ({
      ...prev,
      [categoryKey]: {
        name: newCategory.name,
        icon: newCategory.icon,
        color: newCategory.color,
        keywords: []
      }
    }));
  };

  // Bulk categorization handlers

  const handleTransactionSelect = (transactionIds) => {
    setSelectedTransactions(transactionIds);
  };

  const handleBulkCategorize = (selectedTransactionIds) => {
    setSelectedTransactions(selectedTransactionIds);
    setShowBulkCategoryModal(true);
  };

  const handleBulkDelete = (selectedTransactionIds) => {
    setSelectedTransactions(selectedTransactionIds);
    setShowBulkDeleteModal(true);
  };

  const handleBulkCategoryAssign = async (transactionIds, categoryId) => {
    setBulkCategorizeLoading(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/bulk-assign-category`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          transactionIds: transactionIds,
          categoryId: categoryId
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to bulk categorize transactions');
      }

      const result = await response.json();
      
      // Find the selected category from databaseCategories
      const selectedCategory = databaseCategories.find(cat => cat.id === categoryId);

      // Update local state using frontend data
      setTransactions(prevTransactions => {
        return prevTransactions.map(transaction => {
          if (transactionIds.includes(transaction.id)) {
            return {
              ...transaction,
              categoryId: categoryId,
              categoryName: selectedCategory ? selectedCategory.name : 'Unknown',
              categoryIcon: selectedCategory ? selectedCategory.icon : '?',
              categoryColor: selectedCategory ? selectedCategory.color : '#gray'
            };
          }
          return transaction;
        });
      });

      // Clear selections and close bulk selection mode
      setSelectedTransactions([]);
      setShowBulkCategoryModal(false);

      // Return success result with frontend data
      return {
        successCount: transactionIds.length,
        failedCount: 0,
        updatedTransactions: transactionIds
      };
    } catch (error) {
      console.error('Bulk category assignment failed:', error);
      throw error;
    } finally {
      setBulkCategorizeLoading(false);
    }
  };

  const handleBulkDeleteTransactions = async (transactionIds) => {
    try {
      const response = await fetch(`${API_BASE_URL}/bulk-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          transactionIds: transactionIds
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to bulk delete transactions');
      }

      const result = await response.json();
      
      // Update local state by removing successfully deleted transactions
      setTransactions(prevTransactions => {
        return prevTransactions.filter(transaction => 
          !result.deletedTransactionIds.includes(transaction.id)
        );
      });

      // Clear selections and close modal
      setSelectedTransactions([]);
      setShowBulkDeleteModal(false);

      return result;
    } catch (error) {
      console.error('Bulk delete failed:', error);
      throw error;
    }
  };

  // Helper function for pie chart
  const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
    return {
      x: centerX + (radius * Math.cos(angleInRadians)),
      y: centerY + (radius * Math.sin(angleInRadians))
    };
  };

  return (
    <div data-testid="dashboard-container" className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md shadow-lg sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('analytics')}>
              <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg">
                <IndianRupee className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity">
                Personal Finance Manager
              </h1>
            </div>
            <div className="flex items-center space-x-3">
              {/* User Menu */}
               <VersionDropdown />
              <div className="relative user-menu">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 p-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transition-all duration-300"
                >
                  <User className="h-5 w-5" />
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} />
                </button>
                
                {/* Dropdown Menu */}
                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50">
                    {/* User Info */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
                          <p className="text-sm text-gray-500">{user?.email}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Menu Items */}
                    <div className="py-1">
                      <button onClick={handleProfileClick} className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-purple-50 hover:text-purple-600 w-full text-left transition-colors duration-150">
                        <User className="h-4 w-4" />
                        <span>Profile</span>
                      </button>
                      <button onClick={handleExpenseTrackingClick} className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-purple-50 hover:text-purple-600 w-full text-left transition-colors duration-150">
                        <Target className="h-4 w-4" />
                        <span>Expense Tracking</span>
                      </button>
                      <button onClick={() => setShowAccountModal(true)} className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-purple-50 hover:text-purple-600 w-full text-left transition-colors duration-150">
                        <Wallet className="h-4 w-4" />
                        <span>Manage Accounts</span>
                      </button>
                      <button onClick={handleHelpClick} className="flex items-center space-x-3 px-4 py-2 text-gray-700 hover:bg-purple-50 hover:text-purple-600 w-full text-left transition-colors duration-150">
                        <HelpCircle className="h-4 w-4" />
                        <span>Help & Support</span>
                      </button>
                    </div>
                    
                    <div className="border-t border-gray-100 pt-1">
                      <button onClick={handleSignOut} className="flex items-center space-x-3 px-4 py-2 text-red-600 hover:bg-red-50 w-full text-left transition-colors duration-150">
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="w-full px-2 sm:px-4 mt-6">
        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-1 inline-flex shadow-lg">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
              activeTab === 'analytics'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <BarChart3 className="inline-block w-5 h-5 mr-2" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
              activeTab === 'reports'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="inline-block w-5 h-5 mr-2" />
            Reports
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
              activeTab === 'upload'
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Upload className="inline-block w-5 h-5 mr-2" />
            Upload Statement
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 mr-2" />
            {error}
          </div>
        </div>
      )}

      {/* Content */}
      <div className={`${activeTab === 'analytics' || activeTab === 'reports' ? 'w-full px-1 sm:px-2' : 'w-full max-w-none px-1 sm:px-2 lg:px-4'} mt-4 pb-8`}>
        {activeTab === 'upload' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upload Form */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 transform hover:scale-[1.02] transition-transform duration-300">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <FileSpreadsheet className="mr-2 text-purple-600" />
                Upload Bank Statement
              </h2>
              
              {uploadStatus && (
                <div className={`mb-4 p-4 rounded-lg flex items-center ${
                  uploadStatus.type === 'success' 
                    ? 'bg-green-100 border border-green-400 text-green-700' 
                    : 'bg-red-100 border border-red-400 text-red-700'
                }`}>
                  {uploadStatus.type === 'success' ? (
                    <CheckCircle className="h-5 w-5 mr-2" />
                  ) : (
                    <AlertCircle className="h-5 w-5 mr-2" />
                  )}
                  <div>
                    <p className="font-medium">{uploadStatus.message}</p>
                    {uploadStatus.details && (
                      <div className="text-sm mt-1">
                        <p>Total processed: {uploadStatus.details.totalRecords}</p>
                        <p>Imported: {uploadStatus.details.importedRecords}</p>
                        <p>Duplicates: {uploadStatus.details.duplicateRecords}</p>
                        <p>Errors: {uploadStatus.details.failedRecords}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-6">
                <div className="text-center">
                  <button
                    onClick={handleOpenUploadModal}
                    disabled={loading}
                    className="w-full py-4 rounded-xl font-medium transition-all duration-300 bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Upload className="inline-block w-5 h-5 mr-2" />
                    Upload Bank Statement
                  </button>
                  <p className="mt-3 text-sm text-gray-600">
                    Select Excel or PDF file and account to import transactions
                  </p>
                </div>

                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-700 mb-2">Supported Banks:</h3>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li>• HDFC Bank</li>
                    <li>• ICICI Bank</li>
                    <li>• More banks coming soon...</li>
                  </ul>
                  <div className="mt-3 text-xs text-gray-500">
                    <strong>Note:</strong> Account selection is required before uploading
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-green-400 to-green-600 rounded-2xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Total Deposits</p>
                    <p className="text-3xl font-bold mt-2">{formatCurrency(uploadSummary.totalDeposits)}</p>
                  </div>
                  <ArrowUpRight className="h-12 w-12 text-green-200" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-400 to-red-600 rounded-2xl shadow-xl p-6 text-white transform hover:scale-105 transition-transform duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Total Withdrawals</p>
                    <p className="text-3xl font-bold mt-2">{formatCurrency(uploadSummary.totalWithdrawals)}</p>
                  </div>
                  <ArrowDownRight className="h-12 w-12 text-red-200" />
                </div>
              </div>

              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Recent Activity</h3>
                <div className="space-y-2">
                  {transactions.slice(0, 5).map((transaction, index) => (
                    <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100">
                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          {transaction.description?.substring(0, 30)}...
                        </p>
                        <p className="text-xs text-gray-500">{formatDate(transaction.transactionDate)}</p>
                      </div>
                      <div className="text-right">
                        {(transaction.debitAmount || transaction.withdrawalAmount) > 0 ? (
                          <p className="text-red-600 font-medium">-{formatCurrency(transaction.debitAmount || transaction.withdrawalAmount)}</p>
                        ) : (
                          <p className="text-green-600 font-medium">+{formatCurrency(transaction.creditAmount || transaction.depositAmount)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'reports' ? (
          /* Reports Tab - Filter state lifted to parent for persistence */
          <ReportsTab
            databaseCategories={databaseCategories}
            formatCurrency={formatCurrency}
            reportSelectedMonth={reportSelectedMonth}
            setReportSelectedMonth={setReportSelectedMonth}
            reportSelectedYear={reportSelectedYear}
            setReportSelectedYear={setReportSelectedYear}
            reportSelectedFinancialYear={reportSelectedFinancialYear}
            setReportSelectedFinancialYear={setReportSelectedFinancialYear}
            reportTransactions={reportTransactions}
            setReportTransactions={setReportTransactions}
            isReportDataLoaded={isReportDataLoaded}
            setIsReportDataLoaded={setIsReportDataLoaded}
          />
        ) : (
          /* Dashboard Tab - Light themed */
          <div className="w-full max-w-6xl mx-auto">
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-2 sm:p-4 lg:p-6 shadow-xl">
              {/* Dashboard Header */}
              <div className="mb-8 flex justify-between items-start">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800 mb-2 flex items-center">
                    <BarChart3 className="mr-3 text-purple-600" />
                    Financial Dashboard
                  </h2>
                  <p className="text-gray-600">Complete overview of your financial data and transactions</p>
                </div>
                
                {/* Enhanced Date Range Picker */}
                <div className="flex items-center space-x-4">
                  <DateRangePicker
                    selectedMonth={selectedMonth}
                    selectedYear={selectedYear}
                    selectedFinancialYear={selectedFinancialYear}
                    onDateSelection={handleDateSelection}
                    availablePeriods={availablePeriods}
                    transactions={transactions}
                  />
                </div>
              </div>

              {/* Pie Chart Section with Tabs */}
              <div className="flex flex-col items-center mb-8">
                {/* Chart Type Selector */}
                <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setChartType('expenses')}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      chartType === 'expenses'
                        ? 'bg-red-100 text-red-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    💸 Expenses
                  </button>
                  <button
                    onClick={() => setChartType('income')}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      chartType === 'income'
                        ? 'bg-green-100 text-green-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    💰 Income
                  </button>
                </div>
                <div className="relative w-full max-w-md mx-auto">
                  {(() => {
                    const isExpenseChart = chartType === 'expenses';
                    const chartData = isExpenseChart ? analytics.categoryTotals : analytics.incomeCategoryTotals;
                    const total = isExpenseChart ? analytics.totalExpenses : analytics.totalIncome;
                    const colors = isExpenseChart ? categoryColors : incomeCategoryColors;
                    
                    if (isExpenseChart && total > 0) {
                      // Use BudgetAwarePieChart for expenses with budget comparison
                      const categoryData = convertToCategoryData(chartData, total, colors);
                      
                      return (
                        <BudgetAwarePieChart
                          categoryData={categoryData}
                          totalSpent={total}
                          monthlyBudget={monthlyBudget}
                          formatCurrency={formatCurrency}
                          width={500}
                          height={500}
                        />
                      );
                    } else {
                      // Use original SVG chart for income or when no expense data
                      return (
                        <div className="relative w-56 h-56 mx-auto">
                          <svg className="w-full h-full transform -rotate-90">
                            {(() => {
                              if (total > 0) {
                                let cumulativePercentage = 0;
                                return Object.entries(chartData).map(([category, amount], index) => {
                                  const percentage = (amount / total) * 100;
                                const startAngle = (cumulativePercentage * 360) / 100;
                                const endAngle = ((cumulativePercentage + percentage) * 360) / 100;
                                
                                const start = polarToCartesian(112, 112, 85, endAngle);
                                const end = polarToCartesian(112, 112, 85, startAngle);

                                const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

                                const d = [
                                  "M", 112, 112,
                                  "L", start.x, start.y,
                                  "A", 85, 85, 0, largeArcFlag, 0, end.x, end.y,
                                  "Z"
                                ].join(" ");
                                
                                cumulativePercentage += percentage;
                                
                                return (
                                  <path
                                    key={category}
                                    d={d}
                                    fill={colors[category] || (!isExpenseChart ? '#85C1E9' : '#95A5A6')}
                                    className="cursor-pointer hover:opacity-80 transition-opacity"
                                  />
                                );
                                });
                              } else {
                                // Show a placeholder circle when no data
                                return <circle cx="112" cy="112" r="85" fill="#f3f4f6" stroke="#e5e7eb" strokeWidth="2" />;
                              }
                            })()}
                            {/* Inner circle for donut effect */}
                            <circle cx="112" cy="112" r="60" fill="#f8fafc" />
                          </svg>
                          
                          {/* Center content */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            {(() => {
                              const filteredTxns = getFilteredTransactions();
                              const transactionCount = filteredTxns.filter(t => isExpenseChart ? t.isExpense : t.isIncome).length;
                              
                              if (total > 0) {
                                return (
                                  <>
                                    <p className="text-2xl font-bold text-gray-800">{formatCurrency(total).replace('$', '₹')}</p>
                                    <p className={`text-sm mt-1 font-medium ${isExpenseChart ? 'text-red-600' : 'text-green-600'}`}>
                                      Total {isExpenseChart ? 'Expenses' : 'Income'}
                                    </p>
                                    {(selectedMonth || selectedYear) && (
                                      <p className="text-gray-500 text-xs mt-1">
                                        {selectedMonth && `${new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'short' })}`}
                                        {selectedMonth && selectedYear && ' '}
                                        {selectedYear && selectedYear}
                                      </p>
                                    )}
                                  </>
                                );
                              } else {
                                return (
                                  <>
                                    <p className="text-xl font-bold text-gray-400">₹0</p>
                                    <p className="text-gray-400 text-sm mt-1 font-medium">
                                      No {isExpenseChart ? 'Expenses' : 'Income'} Marked
                                    </p>
                                    <p className="text-gray-400 text-xs mt-1">
                                      Toggle transactions as "{isExpenseChart ? 'Expense' : 'Income'}" below
                                    </p>
                                    {(selectedMonth || selectedYear) && (
                                      <p className="text-gray-400 text-xs mt-1">
                                        {selectedMonth && `${new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'short' })}`}
                                        {selectedMonth && selectedYear && ' '}
                                        {selectedYear && selectedYear}
                                      </p>
                                    )}
                                  </>
                                );
                              }
                            })()}
                          </div>
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 text-center">
                  <p className="text-green-600 text-sm font-medium uppercase tracking-wide">Total Income</p>
                  <p className="text-green-700 font-bold text-2xl mt-2">{formatCurrency(analytics.totalIncome).replace('$', '₹')}</p>
                </div>
                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-6 text-center">
                  <p className="text-red-600 text-sm font-medium uppercase tracking-wide">Monthly Budget</p>
                  <div className="mt-2">
                    <InlineBudgetEditor
                      value={monthlyBudget}
                      onSave={updateMonthlyBudget}
                      formatCurrency={formatCurrency}
                    />
                  </div>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 text-center">
                  <p className="text-blue-600 text-sm font-medium uppercase tracking-wide">Safe to Spend</p>
                  {(() => {
                    const safeToSpend = calculateSafeToSpend();
                    const dailyAmount = safeToSpend.dailyAllowance;
                    
                    // Format daily allowance in K format
                    const formatDailyAmount = (amount) => {
                      if (amount >= 1000) {
                        return `₹${(amount / 1000).toFixed(1)}k/day`;
                      }
                      return `₹${Math.round(amount)}/day`;
                    };

                    return (
                      <div className="mt-2">
                        <p className={`font-bold text-2xl ${
                          safeToSpend.isOverBudget ? 'text-red-600' : 'text-blue-700'
                        }`}>
                          {formatDailyAmount(dailyAmount)}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {safeToSpend.daysRemaining} days left • {formatCurrency(safeToSpend.remainingBudget)} remaining
                        </p>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Enhanced Responsive Transaction Table */}
              {loading ? (
                <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-gray-200 shadow-lg">
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                    <p className="mt-4 text-gray-600">Loading transactions...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-gray-200 shadow-lg">
                  <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4">
                    <p className="font-medium">Error: {error}</p>
                    <button 
                      onClick={fetchTransactions}
                      className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : (
                <ResponsiveTransactionTable
                  transactions={getFinalTransactions()}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  savingToggleIds={savingToggleIds}
                  handleExpenseToggle={handleExpenseToggle}
                  handleIncomeToggle={handleIncomeToggle}
                  onTransactionClick={handleTransactionClick}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                  onAddTransaction={() => setShowManualTransactionModal(true)}
                  // Search props
                  onSearch={handleSearch}
                  onClearSearch={handleClearSearch}
                  isSearching={isSearching}
                  isSearchActive={isSearchActive}
                  // Category filtering props
                  categories={databaseCategories}
                  selectedCategoryId={searchParams.categoryId}
                  includeUncategorized={searchParams.includeUncategorized}
                  // Account filtering props
                  accounts={getUniqueAccounts()}
                  selectedAccountNumber={searchParams.accountNumber}
                  // Type filtering props
                  typeFilter={searchParams.typeFilter}
                  // Source filtering props
                  sourceFilter={searchParams.sourceFilter}
                  // Bulk selection props
                  selectedTransactions={selectedTransactions}
                  onTransactionSelect={handleTransactionSelect}
                  onBulkCategorize={handleBulkCategorize}
                  onBulkDelete={handleBulkDelete}
                  // Delete props
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col transform transition-all duration-300">
            {/* Fixed Header */}
            <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-100 flex-shrink-0">
              <h2 className="text-2xl font-bold text-gray-800">Profile</h2>
              <button
                onClick={() => setShowProfileModal(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 pt-4">
              <div className="text-center mb-6">
                <div className="w-24 h-24 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="h-12 w-12 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800">{user?.firstName} {user?.lastName}</h3>
                <p className="text-gray-500">{user?.email}</p>
              </div>

              <div className="space-y-4">
                {/* Error/Success Messages */}
                {profileError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-red-600 text-sm">{profileError}</p>
                  </div>
                )}
                {profileSuccess && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-green-600 text-sm">{profileSuccess}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => handleProfileFormChange('fullName', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => handleProfileFormChange('email', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => handleProfileFormChange('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Password Change Section */}
                <div className="border-t pt-4 mt-6">
                  <h4 className="text-lg font-medium text-gray-800 mb-3">Change Password</h4>
                  <p className="text-sm text-gray-500 mb-3">Leave blank to keep current password</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                      <input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) => handlePasswordFormChange('currentPassword', e.target.value)}
                        placeholder="Enter current password"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                      <input
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) => handlePasswordFormChange('newPassword', e.target.value)}
                        placeholder="Enter new password (min 6 characters)"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                      <input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) => handlePasswordFormChange('confirmPassword', e.target.value)}
                        placeholder="Confirm new password"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Fixed Footer */}
            <div className="flex space-x-3 p-6 pt-4 border-t border-gray-100 flex-shrink-0">
              <button
                onClick={() => setShowProfileModal(false)}
                disabled={profileLoading}
                className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleProfileSave}
                disabled={profileLoading}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {profileLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 transform transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Currency Settings */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Currency</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input type="radio" name="currency" value="INR" defaultChecked className="mr-3" />
                    <span>Indian Rupee (₹)</span>
                  </label>
                  <label className="flex items-center">
                    <input type="radio" name="currency" value="USD" className="mr-3" />
                    <span>US Dollar ($)</span>
                  </label>
                  <label className="flex items-center">
                    <input type="radio" name="currency" value="EUR" className="mr-3" />
                    <span>Euro (€)</span>
                  </label>
                </div>
              </div>
              
              {/* Date Format */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Date Format</h3>
                <select className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent">
                  <option value="dd-mm-yyyy">DD-MM-YYYY</option>
                  <option value="mm-dd-yyyy">MM-DD-YYYY</option>
                  <option value="yyyy-mm-dd">YYYY-MM-DD</option>
                </select>
              </div>
              
              {/* Notifications */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Notifications</h3>
                <div className="space-y-3">
                  <label className="flex items-center justify-between">
                    <span>Email notifications</span>
                    <input type="checkbox" defaultChecked className="toggle" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Transaction alerts</span>
                    <input type="checkbox" defaultChecked className="toggle" />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Monthly reports</span>
                    <input type="checkbox" className="toggle" />
                  </label>
                </div>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowSettingsModal(false)}
                className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  alert('Settings saved successfully!');
                  setShowSettingsModal(false);
                }}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expense Tracking Modal */}
      {showExpenseTrackingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 p-6 transform transition-all duration-300 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                <Target className="h-6 w-6 mr-2 text-purple-600" />
                Expense Tracking
              </h2>
              <button
                onClick={() => setShowExpenseTrackingModal(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Preferences Card */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">⚙️</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Preferences</h3>
                  <p className="text-sm text-gray-600 mb-4">Customize your expense tracking settings</p>
                  <button 
                    onClick={() => {
                      setShowExpenseTrackingModal(false);
                      setShowCategoryManagementModal(true);
                    }}
                    className="mt-auto px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                  >
                    Manage Categories
                  </button>
                </div>
              </div>
              
              {/* Weekly Summary Card */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">📊</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Weekly Summary</h3>
                  <p className="text-sm text-gray-600 mb-4">View your spending patterns and trends</p>
                  <button 
                    onClick={() => {
                      const weeklyData = [];
                      const now = new Date();
                      for (let i = 6; i >= 0; i--) {
                        const date = new Date(now);
                        date.setDate(date.getDate() - i);
                        const dayExpenses = transactions
                          .filter(t => {
                            const tDate = new Date(t.transactionDate);
                            return tDate.toDateString() === date.toDateString() && (t.debitAmount || t.withdrawalAmount) > 0;
                          })
                          .reduce((sum, t) => sum + (parseFloat(t.debitAmount) || parseFloat(t.withdrawalAmount) || 0), 0);
                        weeklyData.push(`${format(date, 'eee')}: ${formatCurrency(dayExpenses)}`);
                      }
                      alert('Weekly Breakdown:\n\n' + weeklyData.join('\n'));
                    }}
                    className="mt-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    View Summary
                  </button>
                </div>
              </div>
              
              {/* Export Statement Card */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">📄</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Export Statement</h3>
                  <p className="text-sm text-gray-600 mb-4">Generate detailed expense reports</p>
                  <button 
                    onClick={() => {
                      const reportData = {
                        generatedDate: new Date().toISOString(),
                        totalTransactions: transactions.length,
                        totalExpenses: analytics.totalExpenses,
                        totalIncome: analytics.totalIncome,
                        currentBalance: analytics.balance,
                        categoryBreakdown: analytics.categoryTotals,
                        transactions: transactions.map(t => ({
                          date: t.transactionDate,
                          description: t.description,
                          amount: t.debitAmount || t.creditAmount || t.withdrawalAmount || t.depositAmount,
                          type: (t.debitAmount || t.withdrawalAmount) > 0 ? 'Expense' : 'Income',
                          balance: t.closingBalance
                        }))
                      };
                      
                      const dataStr = JSON.stringify(reportData, null, 2);
                      const dataBlob = new Blob([dataStr], {type: 'application/json'});
                      const url = URL.createObjectURL(dataBlob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `expense_report_${new Date().toISOString().split('T')[0]}.json`;
                      link.click();
                      URL.revokeObjectURL(url);
                      
                      alert('Expense report exported successfully!');
                    }}
                    className="mt-auto px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    Export Report
                  </button>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center mt-6">
              <button
                onClick={() => setShowExpenseTrackingModal(false)}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Edit Modal */}
      <ComprehensiveEditModal
        isOpen={showComprehensiveEditModal}
        onClose={() => {
          setShowComprehensiveEditModal(false);
          setSelectedTransaction(null);
        }}
        transaction={selectedTransaction}
        onUpdate={handleComprehensiveUpdate}
        databaseCategories={databaseCategories}
        accounts={accounts}
        loading={loading}
      />

      {/* Account Management Modal */}
      <AccountManagementModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
      />

      {/* Upload Modal */}
      <EnhancedUploadModal
        isOpen={showUploadModal}
        onClose={handleCloseUploadModal}
        onUploadSuccess={handleUploadSuccess}
        accounts={accounts}
        accountsLoading={isLoadingInitialData}
      />

      {/* Manual Transaction Modal - Using ComprehensiveEditModal in create mode */}
      <ComprehensiveEditModal
        isOpen={showManualTransactionModal}
        onClose={() => setShowManualTransactionModal(false)}
        onSubmit={handleCreateManualTransaction}
        mode="create"
        databaseCategories={databaseCategories}
        accounts={accounts}
        loading={loading}
      />
      
      {/* Delete Transaction Modal */}
      <DeleteTransactionModal
        isOpen={showDeleteTransactionModal}
        onClose={() => {
          setShowDeleteTransactionModal(false);
          setSelectedTransaction(null);
        }}
        onConfirm={handleConfirmDeleteTransaction}
        transaction={selectedTransaction}
      />

      {/* Category Management Modal */}
      {showCategoryManagementModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <CategoryManagement
            onClose={() => setShowCategoryManagementModal(false)}
            onCategoryChange={() => {
              fetchDatabaseCategories(); // Refresh categories after changes
            }}
          />
        </div>
      )}

      {/* Bulk Category Modal */}
      <BulkCategoryModal
        isOpen={showBulkCategoryModal}
        onClose={() => {
          setShowBulkCategoryModal(false);
          // Don't clear selected transactions here - let user manually exit bulk mode
        }}
        selectedTransactions={selectedTransactions}
        transactions={getFinalTransactions()}
        onBulkCategoryAssign={handleBulkCategoryAssign}
        databaseCategories={databaseCategories}
        isLoading={bulkCategorizeLoading}
      />

      {/* Bulk Delete Modal */}
      <BulkDeleteModal
        isOpen={showBulkDeleteModal}
        onClose={() => {
          setShowBulkDeleteModal(false);
          // Don't clear selected transactions here - let user manually exit bulk mode
        }}
        selectedTransactions={selectedTransactions}
        transactions={getFinalTransactions()}
        onBulkDelete={handleBulkDeleteTransactions}
      />
    </div>
  );
};

export default PersonalFinanceApp;
