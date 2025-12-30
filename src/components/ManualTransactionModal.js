import React, { useState, useEffect } from 'react';
import { X, Calendar, FileText, Building, CreditCard, Banknote, Wallet, IndianRupee } from 'lucide-react';

const ManualTransactionModal = ({ 
  isOpen, 
  onClose, 
  onSubmit,
  accounts = [],
  loading = false 
}) => {
  const [formData, setFormData] = useState({
    amount: '',
    type: 'expense',
    date: (() => {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    })(), // Today's date (timezone-safe)
    description: '', // Mandatory field
    remarks: '', // Optional field for additional notes
    accountId: '',
    isCashTransaction: true, // Default to cash transaction
    isExpense: true,
    isIncome: false
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Reset form when modal opens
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
        description: '', // Mandatory
        remarks: '', // Optional
        accountId: '',
        isCashTransaction: true, // Default to cash transaction
        isExpense: true,
        isIncome: false
      });
      setErrors({});
      setIsSubmitting(false);
    }
  }, [isOpen]);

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

    // Description is mandatory
    if (!formData.description || formData.description.trim() === '') {
      newErrors.description = 'Description is required';
    }

    // Validate account selection for bank account transactions
    if (!formData.isCashTransaction && !formData.accountId) {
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
        description: formData.description, // Mandatory description
        remarks: formData.remarks || undefined, // Optional remarks/notes
        // For cash transactions, don't pass accountId so backend uses default CASH account
        accountId: formData.isCashTransaction ? undefined : (formData.accountId || undefined),
        isExpense: formData.isExpense,
        isIncome: formData.isIncome
      };

      await onSubmit(submitData);
      onClose();
    } catch (error) {
      console.error('Error creating manual transaction:', error);
      setErrors({ submit: 'Failed to create transaction. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    const updates = { [field]: value };
    
    // Handle mutual exclusivity of isExpense and isIncome and sync with transaction type
    if (field === 'isExpense' && value === true) {
      updates.isIncome = false;
      updates.type = 'expense';
    } else if (field === 'isIncome' && value === true) {
      updates.isExpense = false;
      updates.type = 'income';
    }
    
    // Handle synchronization when transaction type changes
    if (field === 'type') {
      if (value === 'expense') {
        updates.isExpense = true;
        updates.isIncome = false;
      } else if (value === 'income') {
        updates.isIncome = true;
        updates.isExpense = false;
      }
    }
    
    // When switching to cash transaction, clear account selection
    if (field === 'isCashTransaction' && value === true) {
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
            <IndianRupee className="h-6 w-6 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">Add Manual Transaction</h2>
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
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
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

          {/* Income/Expense Toggles */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Transaction Type Flags
            </label>
            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                    <span className="text-red-600 text-sm">📤</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Mark as Expense</p>
                    <p className="text-xs text-gray-500">This transaction represents an expense</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formData.isExpense}
                  onChange={(e) => handleInputChange('isExpense', e.target.checked)}
                  disabled={isSubmitting}
                  className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                />
              </label>
              
              <label className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600 text-sm">📥</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Mark as Income</p>
                    <p className="text-xs text-gray-500">This transaction represents income</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={formData.isIncome}
                  onChange={(e) => handleInputChange('isIncome', e.target.checked)}
                  disabled={isSubmitting}
                  className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                />
              </label>
            </div>
          </div>

          {/* Transaction Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type *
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

          {/* Payment Method */}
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
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                  errors.date ? 'border-red-500' : 'border-gray-300'
                }`}
                disabled={isSubmitting}
              />
            </div>
            {errors.date && (
              <p className="mt-1 text-sm text-red-600">{errors.date}</p>
            )}
          </div>

          {/* Account Selection - Only show for bank account transactions */}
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
                  className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white ${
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

          {/* Description (Mandatory) */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., Grocery shopping, Salary, Rent payment"
                disabled={isSubmitting}
              />
            </div>
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description}</p>
            )}
          </div>

          {/* Remarks & Notes (Optional) */}
          <div>
            <label htmlFor="remarks" className="block text-sm font-medium text-gray-700 mb-2">
              Remarks & Notes <span className="text-gray-500">(optional)</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <textarea
                id="remarks"
                value={formData.remarks}
                onChange={(e) => handleInputChange('remarks', e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                placeholder="Additional notes or details about this transaction"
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
              className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4" />
                  <span>Create Transaction</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ManualTransactionModal;