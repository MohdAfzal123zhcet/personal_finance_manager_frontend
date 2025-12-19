import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { accountAPI } from '../services/api';

const AccountSelector = ({
  selectedAccountId,
  onAccountSelect,
  disabled = false,
  accounts = null,  // Accept accounts as prop
  loading = false,   // Accept loading state as prop
  forceRefresh = false  // New prop to trigger account refresh
}) => {
  
  const [localAccounts, setLocalAccounts] = useState([]);
  const [localLoading, setLocalLoading] = useState(true);
  const [error, setError] = useState(null);

  // Use passed accounts if available, otherwise fetch them
  const shouldFetchAccounts = accounts === null;
  const displayAccounts = accounts || localAccounts;
  const isLoading = accounts !== null ? loading : localLoading;

  useEffect(() => {
    if (shouldFetchAccounts) {
      fetchAccounts();
    } else {
      setLocalLoading(false);
    }
  }, [shouldFetchAccounts]);

  // Handle force refresh when forceRefresh prop changes
  useEffect(() => {
    if (forceRefresh && shouldFetchAccounts) {
      console.log('🔄 AccountSelector: Force refreshing accounts due to forceRefresh prop');
      fetchAccounts();
    }
  }, [forceRefresh, shouldFetchAccounts]);

  const fetchAccounts = async () => {
    try {
      setLocalLoading(true);
      const response = await accountAPI.getAllAccounts();
      setLocalAccounts(response.data || []);
      setError(null);
    } catch (err) {
      console.error('❌ Error fetching accounts:', err);
      setError('Failed to load accounts');
    } finally {
      setLocalLoading(false);
    }
  };


  const handleAccountChange = (e) => {
    const rawValue = e.target.value;
    const accountId = rawValue ? parseInt(rawValue) : null;
    const selectedAccount = displayAccounts.find(acc => acc.id === accountId);
    
    // Enhanced debugging logs
    console.log('🔍 [AccountSelector] Account selection changed:');
    console.log('  - Raw dropdown value:', rawValue);
    console.log('  - Parsed account ID:', accountId);
    console.log('  - Available accounts:', displayAccounts.map(acc => ({id: acc.id, name: acc.name, bank: acc.bankName})));
    console.log('  - Selected account found:', selectedAccount ? {
      id: selectedAccount.id, 
      name: selectedAccount.name, 
      bank: selectedAccount.bankName,
      accountNumber: selectedAccount.accountNumber
    } : 'NOT FOUND');
    
    // Validation warnings
    if (accountId && !selectedAccount) {
      console.warn('⚠️ [AccountSelector] CRITICAL: Account ID', accountId, 'not found in available accounts!');
    }
    
    if (selectedAccount && selectedAccount.id !== accountId) {
      console.warn('⚠️ [AccountSelector] MISMATCH: Found account ID', selectedAccount.id, 'does not match requested', accountId);
    }
    
    onAccountSelect(accountId, selectedAccount);
  };

  if (isLoading) {
    return (
      <div className="account-selector">
        <label className="form-label">Select Account</label>
        <div className="loading-placeholder">Loading accounts...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="account-selector">
        <label className="form-label">Select Account</label>
        <div className="error-message">
          {error}
          <button 
            onClick={fetchAccounts} 
            className="retry-button"
            style={{ marginLeft: '10px', fontSize: '12px' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="account-selector">
      <label className="form-label">
        Select Account <span className="required">*</span>
      </label>
      

      {/* Account dropdown */}
      <select
        value={selectedAccountId || ''}
        onChange={handleAccountChange}
        disabled={disabled}
        required
        data-testid="account-selector-dropdown"
        style={{
          width: '100%',
          padding: '10px 12px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          fontSize: '14px',
          backgroundColor: disabled ? '#f5f5f5' : 'white'
        }}
      >
        <option value="">Choose an account...</option>
        {displayAccounts.filter(account => account.type !== 'CASH').map(account => {
          // Validation: ensure account has required fields
          if (!account.id) {
            console.warn('⚠️ [AccountSelector] Account missing ID:', account);
          }
          if (!account.name) {
            console.warn('⚠️ [AccountSelector] Account missing name:', account);
          }
          
          // Format the last transaction date for display
          const formatLastTransactionDate = (dateStr) => {
            if (!dateStr) return null;
            try {
              const date = new Date(dateStr);
              return format(date, 'dd/MM/yyyy');
            } catch (e) {
              return null;
            }
          };

          const lastUploadInfo = account.lastTransactionDate
            ? ` (Last upload: ${formatLastTransactionDate(account.lastTransactionDate)})`
            : '';

          return (
            <option
              key={account.id}
              value={account.id}
              data-account-name={account.name}
              data-bank-name={account.bankName}
            >
              {account.name}
              {account.bankName && ` - ${account.bankName}`}
              {account.accountNumber && ` - ****${account.accountNumber.slice(-4)}`}
              {lastUploadInfo}
            </option>
          );
        })}
      </select>


      {displayAccounts.filter(account => account.type !== 'CASH').length === 0 && (
        <div className="no-accounts" style={{ 
          fontSize: '12px', 
          color: '#666', 
          marginTop: '4px' 
        }}>
          No accounts available. Please create an account first.
        </div>
      )}
    </div>
  );
};

export default AccountSelector;