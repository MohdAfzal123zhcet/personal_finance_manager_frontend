import React, { useState, useRef, useEffect } from 'react';
import { CreditCard, ChevronDown, X } from 'lucide-react';

const AccountFilter = React.memo(({
  accounts = [],
  selectedAccountNumber,
  onAccountSelect,
  onClearAccount,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleAccountSelect = (accountNumber) => {
    onAccountSelect(accountNumber);
    setIsOpen(false);
  };

  const handleClearFilter = () => {
    onClearAccount();
    setIsOpen(false);
  };

  const getFilterLabel = () => {
    if (selectedAccountNumber) {
      // Format account number to show last 4 digits
      const maskedAccount = selectedAccountNumber.length > 4 
        ? `****${selectedAccountNumber.slice(-4)}`
        : selectedAccountNumber;
      return (
        <span className="flex items-center space-x-1">
          <CreditCard className="h-3 w-3" />
          <span>{maskedAccount}</span>
        </span>
      );
    }
    return (
      <span className="flex items-center space-x-1">
        <CreditCard className="h-3 w-3" />
        <span>All Accounts</span>
      </span>
    );
  };

  const hasFilter = selectedAccountNumber;
  const hasAccounts = accounts.length > 0;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${
          hasFilter
            ? 'border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100'
            : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
        } focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent`}
        disabled={!hasAccounts}
      >
        <span className="flex items-center space-x-1">
          {getFilterLabel()}
          <ChevronDown className="h-3 w-3 ml-1" />
        </span>
      </button>

      {/* Clear button for active filter */}
      {hasFilter && (
        <button
          onClick={handleClearFilter}
          className="absolute -top-1 -right-1 bg-purple-500 text-white rounded-full w-4 h-4 flex items-center justify-center hover:bg-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-1"
          title="Clear account filter"
        >
          <X className="h-2 w-2" />
        </button>
      )}

      {/* Dropdown */}
      {isOpen && hasAccounts && (
        <div className="absolute z-50 mt-2 w-64 bg-white border border-gray-300 rounded-lg shadow-lg">
          <div className="py-1 max-h-60 overflow-y-auto">
            {/* All Accounts option */}
            <button
              onClick={handleClearFilter}
              className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none flex items-center space-x-2 ${
                !selectedAccountNumber ? 'bg-purple-50 text-purple-700' : 'text-gray-700'
              }`}
            >
              <CreditCard className="h-4 w-4 text-gray-400" />
              <span className="font-medium">All Accounts</span>
            </button>

            <div className="border-t border-gray-200 my-1"></div>

            {/* Individual accounts */}
            {accounts.map((accountNumber) => {
              const maskedAccount = accountNumber.length > 4 
                ? `****${accountNumber.slice(-4)}`
                : accountNumber;
              
              return (
                <button
                  key={accountNumber}
                  onClick={() => handleAccountSelect(accountNumber)}
                  className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none flex items-center space-x-2 ${
                    selectedAccountNumber === accountNumber ? 'bg-purple-50 text-purple-700' : 'text-gray-700'
                  }`}
                >
                  <CreditCard className="h-4 w-4 text-gray-400" />
                  <div className="flex flex-col">
                    <span className="font-medium">{maskedAccount}</span>
                    <span className="text-xs text-gray-500">{accountNumber}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* No accounts message */}
      {!hasAccounts && isOpen && (
        <div className="absolute z-50 mt-2 w-64 bg-white border border-gray-300 rounded-lg shadow-lg">
          <div className="py-3 px-4 text-sm text-gray-500 text-center">
            No accounts available
          </div>
        </div>
      )}
    </div>
  );
});

AccountFilter.displayName = 'AccountFilter';

export default AccountFilter;