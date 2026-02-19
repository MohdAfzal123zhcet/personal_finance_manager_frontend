import React, { useState, useEffect } from 'react';
import { X, Edit, Calendar, Building, Banknote, Wallet, IndianRupee, Save, Loader } from 'lucide-react';

// Helper function to convert array or string date to YYYY-MM-DD format
const convertToDateString = (dateTimeInput) => {
  if (!dateTimeInput) return '';

  try {
    let date;

    // Handle array format from Spring Boot LocalDateTime serialization
    // Format: [year, month, day, hour, minute] or [year, month, day, hour, minute, second]
    if (Array.isArray(dateTimeInput)) {
      const [year, month, day] = dateTimeInput;
      // Note: JavaScript month is 0-indexed, but Spring Boot sends 1-indexed month
      date = new Date(year, month - 1, day);
    }
    // Handle string formats
    else if (typeof dateTimeInput === 'string') {
      date = new Date(dateTimeInput);
    } else {
      date = new Date(dateTimeInput);
    }

    if (isNaN(date.getTime())) {
      return '';
    }

    // Use local date components to avoid timezone offset issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    console.error('Error converting date to string:', dateTimeInput, error);
    return '';
  }
};

const ComprehensiveEditModal = ({ 
  isOpen, 
  onClose, 
  transaction,
  onUpdate,
  onSubmit,
  mode = 'edit', // 'edit' | 'create'
  databaseCategories = [],
  accounts = [],
  loading = false 
}) => {
  const [formData, setFormData] = useState({
    // Category selection
    categoryId: '',
    
    // Remarks
    remarks: '',
    
    
    // Manual transaction fields
    amount: '',
    type: 'expense',
    date: '',
    description: '',
    accountId: '',
    isCashTransaction: true,
    isExpense: true,
    isIncome: false
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isManualTransaction, setIsManualTransaction] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (mode === 'create') {
        // Create mode: Initialize with default values for new manual transaction
        setIsManualTransaction(true);
        setFormData({
          categoryId: '',
          remarks: '',
          // Manual transaction fields
          amount: '',
          type: 'expense',
          date: (() => {
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          })(), // Today's date (timezone-safe)
          description: '',
          accountId: '',
          isCashTransaction: true,
          isExpense: true,
          isIncome: false
        });
        setErrors({});
        setIsSubmitting(false);
      } else if (transaction) {
        // Edit mode: Populate with transaction data
        const isManual = transaction.transactionSource === 'MANUAL';
        
        setIsManualTransaction(isManual);
        
        // Determine transaction type
        const isCredit = transaction.creditAmount && transaction.creditAmount > 0;
        const amount = transaction.creditAmount || transaction.debitAmount || 0;
        
        // Better logic: Check if transaction has an accountId to determine cash vs bank account
        // If accountId exists and is not empty, it's a bank account transaction
        const hasAccountId = transaction.accountId && transaction.accountId.toString().trim() !== '';
        const isCash = !hasAccountId; // Cash transaction if no account ID
        
        setFormData({
          categoryId: transaction.categoryId ? transaction.categoryId.toString() : '',
          remarks: transaction.remarks || '',
          // Transaction fields - now editable for all transactions
          amount: amount.toString(),
          type: isCredit ? 'income' : 'expense',
          date: transaction.transactionDateTime ? convertToDateString(transaction.transactionDateTime) : '',
          description: transaction.description || '',
          accountId: transaction.accountId || '',
          isCashTransaction: isCash,
          // Preserve actual expense/income flags from transaction
          isExpense: transaction.isExpense !== undefined ? transaction.isExpense : !isCredit,
          isIncome: transaction.isIncome !== undefined ? transaction.isIncome : isCredit
        });
        
        setErrors({});
        setIsSubmitting(false);
      }
    }
  }, [isOpen, transaction, mode]);

  const validateForm = () => {
    const newErrors = {};

    // Amount and date validation for all transactions in edit mode, or create mode
    if (mode === 'create' || (mode === 'edit' && transaction)) {
      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        newErrors.amount = 'Amount is required and must be greater than 0';
      }

      if (!formData.date) {
        newErrors.date = 'Date is required';
      }
    }

    // Description is mandatory for manual transactions
    if (mode === 'create' || isManualTransaction) {
      if (!formData.description || formData.description.trim() === '') {
        newErrors.description = 'Description is required';
      }
    }

    // Additional validation for manual transactions (account selection)
    if (isManualTransaction && !formData.isCashTransaction && !formData.accountId) {
      newErrors.accountId = 'Bank account is required when not using cash';
    }

    // Validate that the selected account exists in the available accounts list
    if (formData.accountId && formData.accountId !== '') {
      const selectedAccount = accounts.find(acc => acc.id.toString() === formData.accountId.toString());
      if (!selectedAccount) {
        newErrors.accountId = 'Selected account is not available. Please choose a different account.';
        console.error('🔍 [VALIDATION] Account ID', formData.accountId, 'not found in available accounts:', accounts.map(a => a.id));
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      if (mode === 'create') {
        // Create mode: Submit new manual transaction
        const submitData = {
          amount: parseFloat(formData.amount),
          type: formData.type,
          date: formData.date,
          description: formData.description || undefined,
          categoryId: formData.categoryId && formData.categoryId !== '' ? parseInt(formData.categoryId) : undefined,
          remarks: formData.remarks || undefined,
          accountId: formData.isCashTransaction ? undefined : (formData.accountId || undefined),
          // Send boolean flags based on transaction type
          isExpense: formData.type === 'expense',
          isIncome: formData.type === 'income'
        };

        await onSubmit(submitData);
      } else {
        // Edit mode: Update existing transaction
        const updateData = {
          categoryId: formData.categoryId && formData.categoryId !== '' ? parseInt(formData.categoryId) : null,
          remarks: formData.remarks || null,
          // Amount, date, and description are now editable for all transactions
          amount: parseFloat(formData.amount),
          type: formData.type,
          date: formData.date,
          description: formData.description,
          // Preserve actual expense/income flags (only changed if user explicitly toggles type)
          isExpense: formData.isExpense,
          isIncome: formData.isIncome
        };

        // Add account selection only for manual transactions
        // For imported transactions, the account should remain unchanged
        if (isManualTransaction) {
          updateData.accountId = formData.isCashTransaction ? null : (formData.accountId || null);
        }

        console.log('🔍 [FORM DEBUG] Comprehensive update payload:', {
          transactionId: transaction.id,
          updateData,
          formData: {
            accountId: formData.accountId,
            isCashTransaction: formData.isCashTransaction,
            isManualTransaction
          },
          availableAccounts: accounts.map(a => ({ id: a.id, name: a.name }))
        });

        await onUpdate(transaction.id, updateData);
      }
      
      onClose();
    } catch (error) {
      console.error(`Error ${mode === 'create' ? 'creating' : 'updating'} transaction:`, error);
      
      // Extract error message from the response
      let errorMessage = `Failed to ${mode === 'create' ? 'create' : 'update'} transaction. Please try again.`;
      
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // Check for specific account-related errors
      if (errorMessage.toLowerCase().includes('account not found') || 
          errorMessage.toLowerCase().includes('account not accessible')) {
        // Reset account selection to avoid repeated errors
        if (formData.accountId) {
          console.log('🔍 [ERROR HANDLER] Resetting invalid account ID:', formData.accountId);
          setFormData(prev => ({ ...prev, accountId: '', isCashTransaction: true }));
        }
        errorMessage += ' The account selection has been reset to cash transaction.';
      }
      
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    const updates = { [field]: value };

    // When user explicitly changes type, update expense/income flags
    if (field === 'type') {
      updates.isExpense = value === 'expense';
      updates.isIncome = value === 'income';
    }

    // When switching to cash transaction, clear account selection
    if (field === 'isCashTransaction' && value === true) {
      updates.accountId = '';
    }
    
    setFormData(prev => ({
      ...prev,
      ...updates
    }));

    // Clear error when user makes changes
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
    
    // Clear account error when switching to cash transaction
    if (field === 'isCashTransaction' && value === true && errors.accountId) {
      setErrors(prev => ({
        ...prev,
        accountId: undefined
      }));
    }
  };

  const selectedCategory = databaseCategories.find(cat => cat.id === parseInt(formData.categoryId));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-w-[96vw] lg:max-w-4xl max-h-[98vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Edit className="h-6 w-6 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">
              {mode === 'create' ? 'Add Manual Transaction' : 'Edit Transaction'}
            </h2>
            {(mode === 'create' || isManualTransaction) && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                Manual Transaction
              </span>
            )}
            {(mode === 'edit' && !isManualTransaction) && (
              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                Imported
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isSubmitting}
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>


        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* Left Column - Category Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
             <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto">
                {databaseCategories
                  .filter(category => category.isActive !== false)
                  .map((category) => (
                 <button
  key={category.id}
  type="button"
  onClick={() => handleInputChange('categoryId', category.id.toString())}
  disabled={isSubmitting}
  className={`w-full px-4 py-4 min-h-[72px] rounded-lg border-2 transition-all duration-200 text-left disabled:opacity-50 ${
    parseInt(formData.categoryId) === category.id
      ? 'border-purple-500 bg-purple-50'
      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
  }`}
>
  <div className="flex items-start gap-3">
    <span
      className="text-xl flex-shrink-0 mt-0.5"
      style={{ color: category.color }}
    >
      {category.icon}
    </span>

    <span className="font-medium text-gray-800 text-sm leading-relaxed break-words">
      {category.name}
    </span>
  </div>
</button>

                ))}
              </div>
              
              {/* Selected Category Preview */}
              {selectedCategory && (
                <div className="mt-2 bg-purple-50 border border-purple-200 rounded-lg p-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg" style={{ color: selectedCategory.color }}>
                      {selectedCategory.icon}
                    </span>
                    <span className="font-medium text-purple-900 text-sm">{selectedCategory.name}</span>
                  </div>
                </div>
              )}
              
              {/* Description (Mandatory) - Show in left column for manual transactions */}
              {(mode === 'create' || isManualTransaction) && (
                <div className="mt-4">
                  <label htmlFor="description-left" className="block text-sm font-medium text-gray-700 mb-1">
                    Description *
                  </label>
                  <input
                    type="text"
                    id="description-left"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm ${
                      errors.description ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., Grocery shopping, Salary, Rent payment"
                    disabled={isSubmitting}
                  />
                  {errors.description && (
                    <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                  )}
                </div>
              )}
            </div>

            {/* Right Column - Manual Transaction Fields */}
            <div>
              {(mode === 'create' || isManualTransaction) ? (
                <div>
                  <h4 className="font-medium text-gray-900 flex items-center mb-3 text-sm">
                    <Edit className="h-4 w-4 mr-2" />
                    Manual Transaction Details
                  </h4>
                  <div className="space-y-2">
                    
                    {/* Payment Method */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Payment Method *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className={`relative flex items-center justify-center px-2 py-1.5 border rounded-lg cursor-pointer transition-colors ${
                          formData.isCashTransaction 
                            ? 'border-green-500 bg-green-50 text-green-700' 
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}>
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="cash"
                            checked={formData.isCashTransaction}
                            onChange={() => handleInputChange('isCashTransaction', true)}
                            className="sr-only"
                            disabled={isSubmitting}
                          />
                          <Banknote className="h-4 w-4 mr-1" />
                          <span className="font-medium text-sm">Cash</span>
                        </label>
                        <label className={`relative flex items-center justify-center px-2 py-1.5 border rounded-lg cursor-pointer transition-colors ${
                          !formData.isCashTransaction 
                            ? 'border-blue-500 bg-blue-50 text-blue-700' 
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}>
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="account"
                            checked={!formData.isCashTransaction}
                            onChange={() => handleInputChange('isCashTransaction', false)}
                            className="sr-only"
                            disabled={isSubmitting}
                          />
                          <Wallet className="h-4 w-4 mr-1" />
                          <span className="font-medium text-sm">Bank Account</span>
                        </label>
                      </div>
                      {/* Account Selection */}
                      {!formData.isCashTransaction && (
                        <div className="mt-2">
                          <div className="relative">
                            <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <select
                              value={formData.accountId}
                              onChange={(e) => handleInputChange('accountId', e.target.value)}
                              className={`w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white text-sm ${
                                errors.accountId ? 'border-red-500' : 'border-gray-300'
                              }`}
                              disabled={isSubmitting}
                            >
                              <option value="">Select bank account</option>
                              {accounts.filter(account => account.type !== 'CASH').map((account) => (
                                <option key={account.id} value={account.id}>
                                  {account.name} - {account.bankName}
                                </option>
                              ))}
                            </select>
                          </div>
                          {errors.accountId && (
                            <p className="mt-1 text-sm text-red-600">{errors.accountId}</p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Amount and Date - Horizontal Layout */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                          Amount *
                        </label>
                        <div className="relative">
                          <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="number"
                            id="amount"
                            value={formData.amount}
                            onChange={(e) => handleInputChange('amount', e.target.value)}
                            className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm ${
                              errors.amount ? 'border-red-500' : 'border-gray-300'
                            }`}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            disabled={isSubmitting}
                          />
                        </div>
                        {errors.amount && (
                          <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
                          Date *
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <input
                            type="date"
                            id="date"
                            value={formData.date}
                            onChange={(e) => handleInputChange('date', e.target.value)}
                            className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm ${
                              errors.date ? 'border-red-500' : 'border-gray-300'
                            }`}
                            disabled={isSubmitting}
                          />
                        </div>
                        {errors.date && (
                          <p className="mt-1 text-sm text-red-600">{errors.date}</p>
                        )}
                      </div>
                    </div>

                    {/* Transaction Type */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Transaction Type *
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className={`relative flex items-center justify-center py-1.5 px-2 border rounded-lg cursor-pointer transition-colors ${
                          formData.type === 'expense' 
                            ? 'border-red-500 bg-red-50 text-red-700' 
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}>
                          <input
                            type="radio"
                            name="type"
                            value="expense"
                            checked={formData.type === 'expense'}
                            onChange={(e) => handleInputChange('type', e.target.value)}
                            className="sr-only"
                            disabled={isSubmitting}
                          />
                          <span className="font-medium text-sm">Expense</span>
                        </label>
                        <label className={`relative flex items-center justify-center py-1.5 px-2 border rounded-lg cursor-pointer transition-colors ${
                          formData.type === 'income' 
                            ? 'border-green-500 bg-green-50 text-green-700' 
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}>
                          <input
                            type="radio"
                            name="type"
                            value="income"
                            checked={formData.type === 'income'}
                            onChange={(e) => handleInputChange('type', e.target.value)}
                            className="sr-only"
                            disabled={isSubmitting}
                          />
                          <span className="font-medium text-sm">Income</span>
                        </label>
                      </div>
                      {errors.type && (
                        <p className="mt-1 text-sm text-red-600">{errors.type}</p>
                      )}
                    </div>

                    {/* Remarks & Notes (Optional) */}
                    <div>
                      <label htmlFor="remarks-right" className="block text-sm font-medium text-gray-700 mb-1">
                        Remarks & Notes <span className="text-gray-500">(optional)</span>
                      </label>
                      <textarea
                        id="remarks-right"
                        value={formData.remarks}
                        onChange={(e) => handleInputChange('remarks', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none text-sm"
                        placeholder="Additional notes or details..."
                        rows="2"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="remarks" className="block text-sm font-medium text-gray-700 mb-1">
                    Remarks & Notes
                  </label>
                  <textarea
                    id="remarks"
                    value={formData.remarks}
                    onChange={(e) => handleInputChange('remarks', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                    placeholder="Add remarks or notes for this transaction..."
                    rows="6"
                    disabled={isSubmitting}
                  />
                </div>
              )}
            </div>

              {errors.submit && (
                <div className="mx-4 mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{errors.submit}</p>
                </div>
              )}
            </div>
          </div>
          </div>

          <div className="flex space-x-3 p-4 border-t border-gray-200 bg-gray-50">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transform hover:scale-[1.02] font-medium transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:hover:shadow-none flex items-center justify-center space-x-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader className="h-4 w-4 animate-spin" />
                  <span>{mode === 'create' ? 'Creating...' : 'Updating...'}</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{mode === 'create' ? 'Create Transaction' : 'Update Transaction'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ComprehensiveEditModal;