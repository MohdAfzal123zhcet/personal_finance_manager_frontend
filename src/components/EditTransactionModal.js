import React, { useState, useEffect } from 'react';
import { X, Calendar, FileText, Building, Banknote, Wallet, IndianRupee, Edit } from 'lucide-react';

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

const EditTransactionModal = ({ 
  isOpen, 
  onClose, 
  onSubmit,
  transaction,
  accounts = [],
  loading = false 
}) => {
  
  // Helper function to get account number from transaction data
  const getAccountNumber = (transaction) => {
    // Check if it's a cash transaction first
    if (transaction?.bankName === 'CASH' || transaction?.accountNumber === 'CASH' || 
        (transaction?.transactionSource === 'MANUAL' && !transaction?.accountId)) {
      return 'CASH';
    }
    // Use account number directly from transaction data (backend provides this)
    return transaction?.accountNumber || 'Unknown Account';
  };
  const [formData, setFormData] = useState({
    amount: '',
    type: 'expense',
    date: '',
    description: '',
    remarks: '',
    accountId: '',
    isCashTransaction: true
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isManualTransaction, setIsManualTransaction] = useState(false);

  useEffect(() => {
    if (isOpen && transaction) {
      // Pre-populate form with transaction data
      const isIncome = transaction.isIncome || (transaction.creditAmount && transaction.creditAmount > 0);
      const amount = transaction.creditAmount || transaction.debitAmount || 0;
      
      // Determine if this is a manual transaction using the new transactionSource field
      const isManualTransaction = transaction.transactionSource === 'MANUAL';

      // For manual transactions, check if it's cash or bank account
      // For imported transactions, use the existing account structure
      const isCash = isManualTransaction ?
        (transaction.bankName === 'MANUAL' || !transaction.accountId) :
        false; // Imported transactions are never cash

      setIsManualTransaction(isManualTransaction);
      setFormData({
        amount: amount.toString(),
        type: isIncome ? 'income' : 'expense',
        date: transaction.transactionDateTime ? convertToDateString(transaction.transactionDateTime) : '',
        description: transaction.description || '',
        remarks: transaction.remarks || '',
        accountId: transaction.accountId || '',
        isCashTransaction: isCash
      });
      setErrors({});
      setIsSubmitting(false);
    } else if (isOpen) {
      // Reset form when no transaction provided (shouldn't happen)
      setIsManualTransaction(true); // Default to manual transaction
      setFormData({
        amount: '',
        type: 'expense',
        date: (() => {
          const today = new Date();
          const year = today.getFullYear();
          const month = String(today.getMonth() + 1).padStart(2, '0');
          const day = String(today.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        })(),
        description: '',
        remarks: '',
        accountId: '',
        isCashTransaction: true
      });
      setErrors({});
      setIsSubmitting(false);
    }
  }, [isOpen, transaction]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount is required and must be greater than 0';
    }

    if (!formData.type) {
      newErrors.type = 'Transaction type is required';
    }

    if (!formData.date) {
      newErrors.date = 'Date is required';
    }

    // Validate account selection for manual bank account transactions
    if (isManualTransaction && !formData.isCashTransaction && !formData.accountId) {
      newErrors.accountId = 'Bank account is required when not using cash';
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
      const submitData = {
        amount: parseFloat(formData.amount),
        type: formData.type,
        date: formData.date,
        description: formData.description || undefined,
        remarks: formData.remarks || undefined,
        // For manual cash transactions, don't pass accountId so backend uses default CASH account
        // For imported transactions, preserve the existing accountId
        accountId: isManualTransaction ?
          (formData.isCashTransaction ? undefined : (formData.accountId || undefined)) :
          transaction.accountId
      };

      await onSubmit(transaction.id, submitData);
      onClose();
    } catch (error) {
      console.error('Error updating manual transaction:', error);
      setErrors({ submit: 'Failed to update transaction. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    const updates = { [field]: value };

    // When switching to cash transaction, clear account selection (only for manual transactions)
    if (isManualTransaction && field === 'isCashTransaction' && value === true) {
      updates.accountId = '';
    }
    
    setFormData(prev => ({
      ...prev,
      ...updates
    }));

    // Clear error when user starts typing or changing values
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <Edit className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">
              {isManualTransaction ? 'Edit Manual Transaction' : 'Edit Transaction'}
            </h2>
            {isManualTransaction && (
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                Manual
              </span>
            )}
            {!isManualTransaction && (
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
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Payment Method - Only show for manual transactions */}
          {isManualTransaction && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Method *
              </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`relative flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors ${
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
                <Banknote className="h-4 w-4 mr-2" />
                <span className="font-medium">Cash</span>
              </label>
              <label className={`relative flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors ${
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
                <Wallet className="h-4 w-4 mr-2" />
                <span className="font-medium">Bank Account</span>
              </label>
            </div>
            </div>
          )}

          {/* For imported transactions, show account info as read-only */}
          {!isManualTransaction && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Source Account
              </label>
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Building className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-700">
                    {transaction?.bankName || 'Unknown Bank'} - {getAccountNumber(transaction)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Amount and Date in one row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                Amount *
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="number"
                  id="amount"
                  value={formData.amount}
                  onChange={(e) => handleInputChange('amount', e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.amount ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  autoFocus
                  disabled={isSubmitting}
                />
              </div>
              {errors.amount && (
                <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
              )}
            </div>

            {/* Date */}
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                Date *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="date"
                  id="date"
                  value={formData.date}
                  onChange={(e) => handleInputChange('date', e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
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
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Transaction Type *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={`relative flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors ${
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
                <span className="font-medium">Expense</span>
              </label>
              <label className={`relative flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors ${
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
                <span className="font-medium">Income</span>
              </label>
            </div>
            {errors.type && (
              <p className="mt-1 text-sm text-red-600">{errors.type}</p>
            )}
          </div>


          {/* Account Selection - Only show for manual transactions */}
          {isManualTransaction && (
            <>
              {formData.isCashTransaction ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <Banknote className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-800">Cash Transaction</p>
                  <p className="text-xs text-green-600">This transaction will be recorded with account details set to "CASH"</p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="accountId" className="block text-sm font-medium text-gray-700 mb-2">
                Bank Account *
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <select
                  id="accountId"
                  value={formData.accountId}
                  onChange={(e) => handleInputChange('accountId', e.target.value)}
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white ${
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
            </>
          )}

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description <span className="text-gray-500">(optional)</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Description for this transaction"
                rows="2"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label htmlFor="remarks" className="block text-sm font-medium text-gray-700 mb-2">
              Remarks <span className="text-gray-500">(optional)</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                id="remarks"
                value={formData.remarks}
                onChange={(e) => handleInputChange('remarks', e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Additional remarks or notes"
                rows="2"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Submit Error */}
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <Edit className="h-4 w-4" />
                  <span>Update Transaction</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTransactionModal;