import React, { useState, useEffect, useCallback } from 'react';
import { Search, X, IndianRupee } from 'lucide-react';
import CategoryFilter from './CategoryFilter';
import AccountFilter from './AccountFilter';
import TypeToggle from './TypeToggle';
import SourceFilter from './SourceFilter';

const TransactionSearchBar = ({ 
  onSearch, 
  onClear, 
  isSearching = false,
  searchResultsCount = 0,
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
  // Source filtering props
  sourceFilter = 'both'
}) => {
  const [searchDescription, setSearchDescription] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [expanded, setExpanded] = useState(false);
  
  // Category filter state
  const [categoryId, setCategoryId] = useState(selectedCategoryId);
  const [showUncategorized, setShowUncategorized] = useState(includeUncategorized);
  
  // Account filter state
  const [accountNumber, setAccountNumber] = useState(selectedAccountNumber);
  
  // Type filter state
  const [currentTypeFilter, setCurrentTypeFilter] = useState(typeFilter);

  // Source filter state
  const [currentSourceFilter, setCurrentSourceFilter] = useState(sourceFilter);
  
  // Stable search result count to prevent flickering
  const [stableSearchCount, setStableSearchCount] = useState(searchResultsCount);

  const handleSearch = useCallback(() => {
    const searchParams = {
      description: searchDescription.trim() || null,
      minAmount: minAmount ? parseFloat(minAmount) : null,
      maxAmount: maxAmount ? parseFloat(maxAmount) : null,
      categoryId: categoryId || null,
      includeUncategorized: showUncategorized || null,
      accountNumber: accountNumber || null,
      typeFilter: currentTypeFilter !== 'both' ? currentTypeFilter : null,
      sourceFilter: currentSourceFilter !== 'both' ? currentSourceFilter : null
    };

    console.log('🔍 TransactionSearchBar - handleSearch called with:', searchParams);

    // Only search if at least one parameter is provided
    const hasSearchCriteria = searchParams.description ||
                              searchParams.minAmount !== null ||
                              searchParams.maxAmount !== null ||
                              searchParams.categoryId !== null ||
                              searchParams.includeUncategorized !== null ||
                              searchParams.accountNumber !== null ||
                              searchParams.typeFilter !== null ||
                              searchParams.sourceFilter !== null;
                              
    if (hasSearchCriteria) {
      console.log('✅ TransactionSearchBar - Calling onSearch with criteria');
      onSearch(searchParams);
    } else {
      console.log('❌ TransactionSearchBar - No criteria, calling onClear');
      // If all search fields are empty, clear the search
      onClear();
    }
  }, [searchDescription, minAmount, maxAmount, categoryId, showUncategorized, accountNumber, currentTypeFilter, currentSourceFilter, onSearch, onClear]);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      handleSearch();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [handleSearch]);

  // Update stable count only when not searching to prevent flickering
  useEffect(() => {
    if (!isSearching) {
      setStableSearchCount(searchResultsCount);
    }
  }, [isSearching, searchResultsCount]);

  const handleClear = () => {
    setSearchDescription('');
    setMinAmount('');
    setMaxAmount('');
    setCategoryId(null);
    setShowUncategorized(false);
    setAccountNumber(null);
    setCurrentTypeFilter('both');
    setCurrentSourceFilter('both');
    setExpanded(false);
    setStableSearchCount(0); // Reset stable count
    onClear();
  };

  const handleAmountChange = (value, type) => {
    const numericValue = value.replace(/[^0-9.]/g, '');
    if (type === 'min') {
      setMinAmount(numericValue);
    } else {
      setMaxAmount(numericValue);
    }
  };

  // Category filter handlers - memoized to prevent excessive re-renders
  const handleCategorySelect = useCallback((selectedCategoryId) => {
    console.log('🎯 CategoryFilter - Category selected:', selectedCategoryId);
    setCategoryId(selectedCategoryId);
    setShowUncategorized(false); // Clear uncategorized when selecting a category
  }, []);

  const handleUncategorizedToggle = useCallback((show) => {
    setShowUncategorized(show);
    if (show) {
      setCategoryId(null); // Clear category when showing uncategorized
    }
  }, []);

  const handleClearCategory = useCallback(() => {
    setCategoryId(null);
    setShowUncategorized(false);
  }, []);

  // Account filter handlers - memoized to prevent excessive re-renders
  const handleAccountSelect = useCallback((selectedAccountNumber) => {
    console.log('🏦 AccountFilter - Account selected:', selectedAccountNumber);
    setAccountNumber(selectedAccountNumber);
  }, []);

  const handleClearAccount = useCallback(() => {
    setAccountNumber(null);
  }, []);

  // Type filter handlers - memoized to prevent excessive re-renders
  const handleTypeChange = useCallback((newType) => {
    console.log('📊 TypeToggle - Type changed:', newType);
    setCurrentTypeFilter(newType);
  }, []);

  // Source filter handlers - memoized to prevent excessive re-renders
  const handleSourceChange = useCallback((newSource) => {
    console.log('🏦 SourceFilter - Source changed:', newSource);
    setCurrentSourceFilter(newSource);
  }, []);

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-gray-200 shadow-sm mb-4">
      {/* Main Search Input */}
      <div className="flex items-center space-x-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search descriptions and remarks..."
            value={searchDescription}
            onChange={(e) => setSearchDescription(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
          />
        </div>

        {/* Category Filter */}
        <CategoryFilter
          categories={categories}
          selectedCategoryId={categoryId}
          includeUncategorized={showUncategorized}
          onCategorySelect={handleCategorySelect}
          onUncategorizedToggle={handleUncategorizedToggle}
          onClearCategory={handleClearCategory}
        />
        
        {/* Account Filter */}
        <AccountFilter
          accounts={accounts}
          selectedAccountNumber={accountNumber}
          onAccountSelect={handleAccountSelect}
          onClearAccount={handleClearAccount}
        />
        
        {/* Type Toggle */}
        <TypeToggle
          value={currentTypeFilter}
          onChange={handleTypeChange}
        />

        {/* Source Filter */}
        <SourceFilter
          value={currentSourceFilter}
          onChange={handleSourceChange}
        />
        
        {/* Toggle Advanced Search */}
        <button
          onClick={() => setExpanded(!expanded)}
          className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            expanded 
              ? 'bg-purple-100 text-purple-700' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <IndianRupee className="h-4 w-4" />
        </button>

        {/* Clear Button */}
        {isSearchActive && (
          <button
            onClick={handleClear}
            className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1"
          >
            <X className="h-4 w-4" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Advanced Search - Amount Range */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Minimum Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">₹</span>
                <input
                  type="text"
                  placeholder="0"
                  value={minAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'min')}
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Maximum Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">₹</span>
                <input
                  type="text"
                  placeholder="999999"
                  value={maxAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'max')}
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Amount range filters both debit and credit transactions
          </p>
        </div>
      )}

      {/* Search Status */}
      {isSearchActive && (
        <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {isSearching ? (
              <>
                <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-gray-600">Searching...</span>
              </>
            ) : (
              <span className="text-sm text-gray-600">
                Found <span className="font-medium text-purple-600">{stableSearchCount}</span> transactions
              </span>
            )}
          </div>
          
          {/* Current Search Criteria */}
          <div className="flex flex-wrap gap-2">
            {searchDescription && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Text: "{searchDescription}"
              </span>
            )}
            {minAmount && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Min: ₹{minAmount}
              </span>
            )}
            {maxAmount && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                Max: ₹{maxAmount}
              </span>
            )}
            {categoryId && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                Category: {categories.find(cat => cat.id === categoryId)?.name || 'Unknown'}
              </span>
            )}
            {showUncategorized && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Uncategorized Only
              </span>
            )}
            {accountNumber && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Account: {accountNumber.length > 4 ? `****${accountNumber.slice(-4)}` : accountNumber}
              </span>
            )}
            {currentTypeFilter !== 'both' && (
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                currentTypeFilter === 'expenses'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-green-100 text-green-800'
              }`}>
                {currentTypeFilter === 'expenses' ? '🔴 Expenses Only' : '🟢 Income Only'}
              </span>
            )}
            {currentSourceFilter !== 'both' && (
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                currentSourceFilter === 'manual'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-green-100 text-green-800'
              }`}>
                {currentSourceFilter === 'manual' ? '✏️ Manual Only' : '🏦 Imported Only'}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionSearchBar;