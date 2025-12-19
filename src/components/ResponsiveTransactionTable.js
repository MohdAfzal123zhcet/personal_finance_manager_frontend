import React, { useState, useMemo, useCallback } from 'react';
import { FileSpreadsheet, Eye, Plus, Square, CheckSquare, Tag, Trash2, Download } from 'lucide-react';
import TransactionSearchBar from './TransactionSearchBar';
import { exportTransactionsToExcel } from '../utils/excelExport';

const ResponsiveTransactionTable = ({
  transactions,
  formatCurrency,
  formatDate,
  savingToggleIds,
  handleExpenseToggle,
  handleIncomeToggle,
  onTransactionClick,
  selectedMonth,
  selectedYear,
  onAddTransaction,
  // Search props
  onSearch,
  onClearSearch,
  isSearching = false,
  isSearchActive = false,
  // Category filtering props
  categories = [],
  selectedCategoryId = null,
  includeUncategorized = false,
  // Account filtering props
  accounts = [],
  selectedAccountNumber = null,
  // Type filtering props
  typeFilter = 'both',
  // Bulk selection props
  selectedTransactions = [],
  onTransactionSelect,
  onBulkCategorize,
  onBulkDelete,
  // Delete props
  onDeleteTransaction,
  // Server-side pagination props (optional - falls back to client-side if not provided)
  serverPagination = false,
  currentPage: serverCurrentPage = 0,
  pageSize: serverPageSize = 100,
  totalElements: serverTotalElements = 0,
  totalPages: serverTotalPages = 0,
  onPageChange,
  onPageSizeChange
}) => {
  const [visibleColumns, setVisibleColumns] = useState({
    date: true,
    description: true,
    remarks: true, // Show remarks column by default
    account: true, // Show account column by default
    amount: true, // Combined withdrawals and deposits with color coding
    toggle: true, // Shows Expense/Income toggle based on transaction type
    category: true,
    source: true // Show transaction source column by default
  });


  const [sortField, setSortField] = useState('transactionDateTime');
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc' or 'desc'
  // Local pagination state (used only for client-side pagination)
  const [localCurrentPage, setLocalCurrentPage] = useState(1);
  const [localPageSize, setLocalPageSize] = useState(100);


  const toggleColumn = (column) => {
    setVisibleColumns(prev => ({
      ...prev,
      [column]: !prev[column]
    }));
  };

  const handleSort = (field) => {
    if (sortField === field) {
      // Toggle direction if same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new field with default direction
      setSortField(field);
      setSortDirection(field === 'transactionDateTime' ? 'desc' : 'asc');
    }
  };

  const sortTransactions = useCallback((transactionsToSort) => {
    return [...transactionsToSort].sort((a, b) => {
      let aValue, bValue;

      switch (sortField) {
        case 'transactionDateTime':
          aValue = new Date(a.transactionDateTime);
          bValue = new Date(b.transactionDateTime);
          break;
        case 'description':
          aValue = (a.description || '').toLowerCase();
          bValue = (b.description || '').toLowerCase();
          break;
        case 'amount':
          aValue = (a.debitAmount || 0) + (a.creditAmount || 0);
          bValue = (b.debitAmount || 0) + (b.creditAmount || 0);
          break;
        case 'balance':
          aValue = a.balance || 0;
          bValue = b.balance || 0;
          break;
        case 'remarks':
          aValue = (a.remarks || '').toLowerCase();
          bValue = (b.remarks || '').toLowerCase();
          break;
        case 'category':
          aValue = (a.categoryName || a.category?.name || 'Uncategorized').toLowerCase();
          bValue = (b.categoryName || b.category?.name || 'Uncategorized').toLowerCase();
          break;
        case 'source':
          aValue = (a.transactionSource || 'MANUAL').toLowerCase();
          bValue = (b.transactionSource || 'MANUAL').toLowerCase();
          break;
        default:
          aValue = a[sortField];
          bValue = b[sortField];
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [sortField, sortDirection]);

  // Memoized calculations for performance (after sortTransactions is defined)
  const sortedTransactions = useMemo(() => {
    return sortTransactions(transactions);
  }, [transactions, sortTransactions]);

  // Pagination calculations - support both server-side and client-side pagination
  const totalPages = useMemo(() => {
    if (serverPagination) {
      return serverTotalPages;
    }
    return Math.ceil(sortedTransactions.length / localPageSize);
  }, [serverPagination, serverTotalPages, sortedTransactions.length, localPageSize]);

  const paginatedTransactions = useMemo(() => {
    if (serverPagination) {
      // Server-side pagination: transactions are already paginated from the API
      return sortedTransactions;
    }
    // Client-side pagination: slice the sorted transactions
    const startIndex = (localCurrentPage - 1) * localPageSize;
    const endIndex = startIndex + localPageSize;
    return sortedTransactions.slice(startIndex, endIndex);
  }, [serverPagination, sortedTransactions, localCurrentPage, localPageSize]);

  // Total elements for display
  const displayTotalElements = serverPagination ? serverTotalElements : sortedTransactions.length;

  const visibleTransactionIds = useMemo(() => {
    return paginatedTransactions.map(t => t.id);
  }, [paginatedTransactions]);

  const selectedVisibleCount = useMemo(() => {
    return selectedTransactions.filter(id => visibleTransactionIds.includes(id)).length;
  }, [selectedTransactions, visibleTransactionIds]);

  const isAllVisibleSelected = useMemo(() => {
    return selectedVisibleCount === paginatedTransactions.length && paginatedTransactions.length > 0;
  }, [selectedVisibleCount, paginatedTransactions.length]);

  const getSortIcon = (field) => {
    if (sortField !== field) return '↕️';
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  // Helper function to identify manual transactions
  const isManualTransaction = (transaction) => {
    return !transaction.uploadSummaryId || 
           transaction.bankName === 'MANUAL' ||
           (transaction.referenceNumber && transaction.referenceNumber.startsWith('MANUAL-'));
  };

  // Helper function to get account number from transaction data
  const getAccountNumber = (transaction) => {
    // Check if it's a cash transaction first
    if (transaction.bankName === 'CASH' || transaction.accountNumber === 'CASH' || 
        (transaction.transactionSource === 'MANUAL' && !transaction.accountId)) {
      return 'CASH';
    }
    // Use account number directly from transaction data (backend provides this)
    return transaction.accountNumber || 'Unknown Account';
  };

  const getTransactionCategoryInfo = (transaction) => {
    // Check for both old nested structure and new flat structure
    if (transaction.categoryName) {
      return {
        name: transaction.categoryName,
        icon: transaction.categoryIcon || '📄',
        color: transaction.categoryColor || '#64748b',
        isActive: transaction.categoryIsActive
      };
    }
    // Fallback to nested structure for backward compatibility
    const category = transaction.category || { name: 'Uncategorized', icon: '📄', color: '#64748b', isActive: true };
    return {
      ...category,
      isActive: category.isActive !== undefined ? category.isActive : true
    };
  };

  // Bulk selection handlers
  const isTransactionSelected = (transactionId) => {
    return selectedTransactions.includes(transactionId);
  };

  const handleSelectAll = useCallback(() => {
    // Get currently visible transactions (after filtering/searching)
    if (isAllVisibleSelected) {
      // Deselect all visible transactions (but keep any selected transactions that are not currently visible)
      const nonVisibleSelected = selectedTransactions.filter(id => !visibleTransactionIds.includes(id));
      onTransactionSelect(nonVisibleSelected);
    } else {
      // Select all visible transactions (merge with existing selections)
      const allSelected = [...new Set([...selectedTransactions, ...visibleTransactionIds])];
      onTransactionSelect(allSelected);
    }
  }, [isAllVisibleSelected, selectedTransactions, visibleTransactionIds, onTransactionSelect]);

  const handleTransactionSelectToggle = (transactionId) => {
    if (isTransactionSelected(transactionId)) {
      // Remove from selection
      onTransactionSelect(selectedTransactions.filter(id => id !== transactionId));
    } else {
      // Add to selection
      onTransactionSelect([...selectedTransactions, transactionId]);
    }
  };

  const handleRowClick = (transaction, event) => {
    // If user clicks on checkbox area, handle selection
    if (event.target.type === 'checkbox') {
      handleTransactionSelectToggle(transaction.id);
      return;
    }
    
    // Normal click behavior - open category modal
    onTransactionClick(transaction);
  };


  // Render empty state with search bar and contextual messages
  const renderEmptyState = () => {
    let title, subtitle, icon;
    
    if (isSearchActive) {
      title = "No transactions match your search";
      subtitle = "Try adjusting your search criteria or clear the search to see all transactions";
      icon = "🔍";
    } else if (selectedMonth || selectedYear) {
      title = "No transactions found for this period";
      subtitle = `No transactions found for ${selectedMonth ? new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' }) : ''} ${selectedYear ? selectedYear : ''}`;
      icon = "📅";
    } else {
      title = "No transactions found";
      subtitle = "Upload a bank statement to get started";
      icon = "📄";
    }

    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">{icon}</div>
        <p className="text-gray-500 text-lg font-medium mb-2">{title}</p>
        <p className="text-gray-400 text-sm">{subtitle}</p>
        {(isSearchActive || selectedMonth || selectedYear) && (
          <div className="mt-4">
            {isSearchActive && onClearSearch && (
              <button
                onClick={onClearSearch}
                className="mx-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
              >
                Clear Search
              </button>
            )}
            {(selectedMonth || selectedYear) && (
              <p className="text-xs text-gray-400 mt-2">
                Try selecting a different time period or view all transactions
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  if (transactions.length === 0) {
    return (
      <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-2 border border-gray-200 shadow-lg w-full">
        {/* Search Bar - Always show when search functionality is available */}
        {onSearch && (
          <TransactionSearchBar
            onSearch={onSearch}
            onClear={onClearSearch}
            isSearching={isSearching}
            searchResultsCount={transactions.length}
            isSearchActive={isSearchActive}
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            includeUncategorized={includeUncategorized}
            accounts={accounts}
            selectedAccountNumber={selectedAccountNumber}
            typeFilter={typeFilter}
          />
        )}
        
        {/* Header with Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
          <div className="flex items-center space-x-3">
            <h3 className="text-2xl font-bold text-gray-800 flex items-center">
              <FileSpreadsheet className="mr-2 text-purple-600" />
              All Transactions
            </h3>
            {onAddTransaction && (
              <button
                onClick={onAddTransaction}
                className="flex items-center space-x-1 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
                title="Add manual transaction"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {renderEmptyState()}

        {/* Footer */}
        <div className="mt-4 flex justify-between items-center text-sm text-gray-500 border-t pt-4">
          <span>Showing 0 transactions</span>
          <span>
            {onAddTransaction ? "Add transactions to get started" : "Upload a statement to begin"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-2 border border-gray-200 shadow-lg w-full">
      {/* Search Bar */}
      {onSearch && (
        <TransactionSearchBar
          onSearch={onSearch}
          onClear={onClearSearch}
          isSearching={isSearching}
          searchResultsCount={transactions.length}
          isSearchActive={isSearchActive}
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          includeUncategorized={includeUncategorized}
          accounts={accounts}
          selectedAccountNumber={selectedAccountNumber}
          typeFilter={typeFilter}
        />
      )}
      
      {/* Header with Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div className="flex items-center space-x-3">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center">
            <FileSpreadsheet className="mr-2 text-purple-600" />
            All Transactions
          </h3>
          {onAddTransaction && selectedTransactions.length === 0 && (
            <button
              onClick={onAddTransaction}
              className="flex items-center space-x-1 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
              title="Add manual transaction"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add</span>
            </button>
          )}
          {selectedTransactions.length > 0 && (
            <>
              <button
                onClick={() => onBulkCategorize && onBulkCategorize(selectedTransactions)}
                className="flex items-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                title={`Categorize ${selectedTransactions.length} selected transactions`}
              >
                <Tag className="h-4 w-4" />
                <span className="hidden sm:inline">
                  Categorize {selectedTransactions.length}
                </span>
              </button>
              <button
                onClick={() => onBulkDelete && onBulkDelete(selectedTransactions)}
                className="flex items-center space-x-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                title={`Delete ${selectedTransactions.length} selected transactions`}
              >
                <Trash2 className="h-4 w-4" />
                <span className="hidden sm:inline">
                  Delete {selectedTransactions.length}
                </span>
              </button>
            </>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Excel Export Button */}
          <button
            onClick={() => exportTransactionsToExcel(transactions, formatCurrency, accounts)}
            className="flex items-center space-x-1 px-3 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300 text-sm font-medium"
            title="Export transactions to Excel"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export Excel</span>
          </button>
          
          {/* Column Toggle Dropdown */}
          <div className="relative group">
            <button className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
              <Eye className="h-4 w-4 text-gray-600" />
            </button>
            <div className="absolute right-0 top-full mt-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 min-w-[160px]">
              {Object.entries(visibleColumns).map(([column, visible]) => (
                <label key={column} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => toggleColumn(column)}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-sm text-gray-700 capitalize">
                    {column === 'toggle' ? 'Type Toggle' :
                     column === 'amount' ? 'Amount' :
                     column === 'source' ? 'Source' : column}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="overflow-x-auto">
        <div className="w-full">
          <table className="w-full table-fixed divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-purple-50 to-pink-50">
              <tr>
                <th className="px-3 py-3 text-left w-12">
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center justify-center w-5 h-5 border-2 border-gray-300 rounded transition-colors hover:border-purple-500"
                    title={isAllVisibleSelected ? "Deselect all visible" : "Select all visible"}
                  >
                    {isAllVisibleSelected ? (
                      <CheckSquare className="h-4 w-4 text-purple-600" />
                    ) : selectedVisibleCount > 0 ? (
                      <div className="w-2 h-2 bg-purple-600 rounded-sm" />
                    ) : (
                      <Square className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </th>
                {visibleColumns.date && (
                  <th
                    className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-24"
                    onClick={() => handleSort('transactionDateTime')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Date</span>
                      <span className="text-gray-400">{getSortIcon('transactionDateTime')}</span>
                    </div>
                  </th>
                )}
                  {visibleColumns.description && (
                    <th
                      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-1/4"
                      onClick={() => handleSort('description')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Description</span>
                        <span className="text-gray-400">{getSortIcon('description')}</span>
                      </div>
                    </th>
                  )}
                  {visibleColumns.account && (
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                      Account
                    </th>
                  )}
                  {visibleColumns.amount && (
                    <th
                      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-28"
                      onClick={() => handleSort('amount')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Amount</span>
                        <span className="text-gray-400">{getSortIcon('amount')}</span>
                      </div>
                    </th>
                  )}
                  {visibleColumns.category && (
                    <th
                      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-32"
                      onClick={() => handleSort('category')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Category</span>
                        <span className="text-gray-400">{getSortIcon('category')}</span>
                      </div>
                    </th>
                  )}
                  {visibleColumns.toggle && (
                    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                      Type
                    </th>
                  )}
                  {visibleColumns.remarks && (
                    <th
                      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-40"
                      onClick={() => handleSort('remarks')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Remarks</span>
                        <span className="text-gray-400">{getSortIcon('remarks')}</span>
                      </div>
                    </th>
                  )}
                  {visibleColumns.source && (
                    <th
                      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 w-24"
                      onClick={() => handleSort('source')}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Source</span>
                        <span className="text-gray-400">{getSortIcon('source')}</span>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedTransactions.map((transaction, index) => {
                  const category = getTransactionCategoryInfo(transaction);
                  
                  return (
                    <tr 
                      key={transaction.id || index} 
                      onClick={(e) => handleRowClick(transaction, e)}
                      className={`transition-colors duration-150 ${
                        isTransactionSelected(transaction.id) ? 'bg-purple-50 border-l-4 border-purple-500' : 'hover:bg-gray-50 cursor-pointer'
                      }`}
                    >
                      <td className="px-3 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={isTransactionSelected(transaction.id)}
                          onChange={() => handleTransactionSelectToggle(transaction.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                        />
                      </td>
                      {visibleColumns.date && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(() => {
                            // Safety check to prevent React from rendering invalid objects
                            try {
                              const result = formatDate(transaction.transactionDateTime);
                              return result || 'Date Error';
                            } catch (error) {
                              console.error('Error in date cell rendering:', error);
                              return 'Render Error';
                            }
                          })()}
                        </td>
                      )}
                      {visibleColumns.description && (
                        <td className="px-3 py-4 text-sm text-gray-900">
                          <div className="w-full">
                            <p className="font-medium truncate" title={transaction.description}>
                              {transaction.description || 'No description'}
                            </p>
                          </div>
                        </td>
                      )}
                      {visibleColumns.account && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-500">
                          {getAccountNumber(transaction)}
                        </td>
                      )}
                      {visibleColumns.amount && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm">
                          {(transaction.debitAmount && transaction.debitAmount > 0) ? (
                            <span className="text-red-600 font-medium">
                              -{formatCurrency(transaction.debitAmount)}
                            </span>
                          ) : (transaction.creditAmount && transaction.creditAmount > 0) ? (
                            <span className="text-green-600 font-medium">
                              +{formatCurrency(transaction.creditAmount)}
                            </span>
                          ) : (
                            <span className="text-gray-400">₹0.00</span>
                          )}
                        </td>
                      )}
                      {visibleColumns.category && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm">
                          <div className="flex items-center space-x-2">
                            <span 
                              style={{ color: category.color }} 
                              className={category.isActive === false ? 'grayscale opacity-60' : ''}
                            >
                              {category.icon}
                            </span>
                            <span className={`${category.isActive === false ? 'text-gray-500 line-through' : 'text-gray-700'}`}>
                              {category.name}
                            </span>
                            {category.isActive === false && (
                              <span 
                                className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600"
                                title="This category has been deactivated"
                              >
                                INACTIVE
                              </span>
                            )}
                            {transaction.autoCategorized && (
                              <span 
                                className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                                title={`Auto-categorized using keyword: ${transaction.categorizationKeyword}`}
                              >
                                AUTO
                              </span>
                            )}
                          </div>
                        </td>
                      )}
                      {visibleColumns.toggle && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm">
                          {(() => {
                            const isCredit = transaction.creditAmount && transaction.creditAmount > 0;
                            const toggleHandler = isCredit ? handleIncomeToggle : handleExpenseToggle;
                            const isToggled = isCredit ? transaction.isIncome : transaction.isExpense;
                            const toggleLabel = isCredit ? 
                              (isToggled ? 'Income' : 'Not Income') : 
                              (isToggled ? 'Expense' : 'Not Expense');
                            
                            return (
                              <label 
                                className={`flex items-center ${savingToggleIds.has(transaction.id) ? 'cursor-wait' : 'cursor-pointer'}`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div 
                                  className="relative"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input 
                                    type="checkbox" 
                                    checked={isToggled} 
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      toggleHandler(transaction.id, e.target.checked);
                                    }}
                                    disabled={savingToggleIds.has(transaction.id)}
                                    className="sr-only"
                                  />
                                  <div 
                                    className={`w-10 h-6 rounded-full shadow-inner transition-colors duration-300 ${
                                      savingToggleIds.has(transaction.id) 
                                        ? 'bg-yellow-300 animate-pulse' 
                                        : isToggled 
                                          ? (isCredit ? 'bg-green-400' : 'bg-red-400')
                                          : 'bg-gray-600'
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  ></div>
                                  <div 
                                    className={`absolute inset-y-0 left-0 w-4 h-4 m-1 rounded-full shadow transition-transform duration-300 ${
                                      isToggled 
                                        ? 'transform translate-x-4 bg-white' 
                                        : 'bg-gray-300'
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  ></div>
                                  {savingToggleIds.has(transaction.id) && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <div className="w-3 h-3 border-2 border-gray-600 border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                  )}
                                </div>
                                <span 
                                  className="ml-2 text-xs text-gray-400"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {savingToggleIds.has(transaction.id) ? 'Saving...' : toggleLabel}
                                </span>
                              </label>
                            );
                          })()}
                        </td>
                      )}
                      {visibleColumns.remarks && (
                        <td className="px-3 py-4 text-sm text-gray-700">
                          <div className="w-full">
                            {transaction.remarks ? (
                              <p className="text-blue-600 italic truncate" title={transaction.remarks}>
                                📝 {transaction.remarks}
                              </p>
                            ) : (
                              <span className="text-gray-400 text-xs">No remarks</span>
                            )}
                          </div>
                        </td>
                      )}
                      {visibleColumns.source && (
                        <td className="px-3 py-4 whitespace-nowrap text-sm">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            transaction.transactionSource === 'MANUAL'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-green-100 text-green-800 border border-green-200'
                          }`}>
                            {transaction.transactionSource === 'MANUAL' ? '✏️ Manual' : '🏦 Imported'}
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      {/* Footer */}
      <div className="mt-4 flex justify-between items-center text-sm text-gray-500 border-t pt-4">
        <span>
          {isSearchActive ? (
            <>
              Showing {transactions.length} search results
              {(selectedMonth || selectedYear) && (
                <span className="text-purple-600 ml-2">
                  ({selectedMonth && `${new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })}`}
                  {selectedMonth && selectedYear && ' '}
                  {selectedYear && selectedYear})
                </span>
              )}
            </>
          ) : (
            <>
              Showing {transactions.length} transactions
              {(selectedMonth || selectedYear) && (
                <span className="text-purple-600 ml-2">
                  ({selectedMonth && `${new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })}`}
                  {selectedMonth && selectedYear && ' '}
                  {selectedYear && selectedYear})
                </span>
              )}
            </>
          )}
        </span>
        <span>
          {selectedTransactions.length > 0 ? 
            `${selectedTransactions.length} selected` : 
            'Click any row to categorize • Use checkboxes to select multiple transactions'
          }
        </span>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-2 text-sm text-gray-700">
            <span>Show</span>
            <select
              value={serverPagination ? serverPageSize : localPageSize}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                if (serverPagination && onPageSizeChange) {
                  onPageSizeChange(newSize);
                } else {
                  setLocalPageSize(newSize);
                  setLocalCurrentPage(1); // Reset to first page when changing page size
                }
              }}
              className="border border-gray-300 rounded px-2 py-1"
            >
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>500</option>
            </select>
            <span>per page</span>
            <span className="ml-4">
              {serverPagination ? (
                <>Showing {(serverCurrentPage * serverPageSize) + 1} to {Math.min((serverCurrentPage + 1) * serverPageSize, displayTotalElements)} of {displayTotalElements} transactions</>
              ) : (
                <>Showing {((localCurrentPage - 1) * localPageSize) + 1} to {Math.min(localCurrentPage * localPageSize, displayTotalElements)} of {displayTotalElements} transactions</>
              )}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                if (serverPagination && onPageChange) {
                  onPageChange(Math.max(0, serverCurrentPage - 1));
                } else {
                  setLocalCurrentPage(prev => Math.max(1, prev - 1));
                }
              }}
              disabled={serverPagination ? serverCurrentPage === 0 : localCurrentPage === 1}
              className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => {
                // For server pagination, currentPage is 0-indexed; for local it's 1-indexed
                const displayCurrentPage = serverPagination ? serverCurrentPage + 1 : localCurrentPage;
                // Show first page, last page, current page, and pages around current page
                const showPage = pageNum === 1 || pageNum === totalPages || Math.abs(pageNum - displayCurrentPage) <= 2;
                const showEllipsis = (pageNum === 2 && displayCurrentPage > 4) || (pageNum === totalPages - 1 && displayCurrentPage < totalPages - 3);

                if (showEllipsis) {
                  return <span key={pageNum} className="px-2 text-gray-500">...</span>;
                }

                if (!showPage) return null;

                return (
                  <button
                    key={pageNum}
                    onClick={() => {
                      if (serverPagination && onPageChange) {
                        onPageChange(pageNum - 1); // Convert to 0-indexed for API
                      } else {
                        setLocalCurrentPage(pageNum);
                      }
                    }}
                    className={`px-3 py-1 text-sm border rounded ${
                      pageNum === displayCurrentPage
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                if (serverPagination && onPageChange) {
                  onPageChange(Math.min(totalPages - 1, serverCurrentPage + 1));
                } else {
                  setLocalCurrentPage(prev => Math.min(totalPages, prev + 1));
                }
              }}
              disabled={serverPagination ? serverCurrentPage >= totalPages - 1 : localCurrentPage === totalPages}
              className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default React.memo(ResponsiveTransactionTable);