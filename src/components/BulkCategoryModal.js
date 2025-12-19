import React, { useState } from 'react';
import { X, Tag, Save, CheckCircle, AlertCircle, Loader } from 'lucide-react';

const BulkCategoryModal = ({ 
  isOpen, 
  onClose, 
  selectedTransactions = [],
  transactions = [],
  onBulkCategoryAssign,
  databaseCategories = [],
  isLoading = false
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  // Get selected transaction details
  const selectedTransactionDetails = transactions.filter(t => 
    selectedTransactions.includes(t.id)
  );

  // Calculate totals
  const totals = selectedTransactionDetails.reduce((acc, t) => {
    const debitAmount = parseFloat(t.debitAmount) || 0;
    const creditAmount = parseFloat(t.creditAmount) || 0;
    
    return {
      totalDebit: acc.totalDebit + debitAmount,
      totalCredit: acc.totalCredit + creditAmount
    };
  }, { totalDebit: 0, totalCredit: 0 });
  
  const netAmount = totals.totalCredit - totals.totalDebit;

  const handleSubmit = async () => {
    if (!selectedCategoryId) {
      return;
    }

    setIsProcessing(true);
    setResult(null);
    
    try {
      const result = await onBulkCategoryAssign(selectedTransactions, parseInt(selectedCategoryId));
      
      setResult({
        type: 'success',
        message: `Successfully categorized ${result.successCount} transactions`,
        details: result
      });

      // Auto-close after success
      setTimeout(() => {
        handleClose();
      }, 2000);
      
    } catch (error) {
      console.error('Bulk category assignment failed:', error);
      setResult({
        type: 'error',
        message: error.message || 'Failed to categorize transactions. Please try again.',
        details: null
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSelectedCategoryId('');
    setResult(null);
    setIsProcessing(false);
    onClose();
  };

  const selectedCategory = databaseCategories.find(cat => cat.id === parseInt(selectedCategoryId));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <Tag className="h-5 w-5 mr-2 text-purple-600" />
            Bulk Categorize Transactions
          </h2>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="text-gray-500 hover:text-gray-700 transition-colors p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Transactions Summary */}
        <div className="p-6 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Selected Transactions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-purple-600">{selectedTransactions.length}</p>
              <p className="text-xs text-gray-600">Transactions</p>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-green-600">
                ₹{totals.totalCredit.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-600">Total Credit</p>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-red-600">
                ₹{totals.totalDebit.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-600">Total Debit</p>
            </div>
            <div className="bg-white rounded-lg p-3 text-center">
              <p className={`text-xl font-bold ${
                netAmount >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {netAmount >= 0 ? '+' : ''}₹{netAmount.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-600">Net Amount</p>
            </div>
          </div>

          {/* Transaction Preview */}
          <div className="mt-4 max-h-40 overflow-y-auto">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Transactions to categorize:</h4>
            <div className="space-y-2">
              {selectedTransactionDetails.slice(0, 5).map((transaction, index) => (
                <div key={transaction.id} className="flex justify-between items-center text-sm bg-white rounded p-2">
                  <span className="truncate" title={transaction.description}>
                    {transaction.description || 'No description'}
                  </span>
                  <span className="font-medium text-gray-600">
                    {transaction.debitAmount ? 
                      `-₹${transaction.debitAmount.toLocaleString('en-IN')}` : 
                      `+₹${transaction.creditAmount?.toLocaleString('en-IN') || 0}`
                    }
                  </span>
                </div>
              ))}
              {selectedTransactionDetails.length > 5 && (
                <div className="text-xs text-gray-500 text-center p-2">
                  ... and {selectedTransactionDetails.length - 5} more transactions
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Selection */}
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Choose Category</h3>
          
          {/* Success/Error Messages */}
          {result && (
            <div className={`mb-4 p-4 rounded-lg flex items-center ${
              result.type === 'success' 
                ? 'bg-green-100 border border-green-400 text-green-700' 
                : 'bg-red-100 border border-red-400 text-red-700'
            }`}>
              {result.type === 'success' ? (
                <CheckCircle className="h-5 w-5 mr-2" />
              ) : (
                <AlertCircle className="h-5 w-5 mr-2" />
              )}
              <div>
                <p className="font-medium">{result.message}</p>
                {result.details && result.details.failedCount > 0 && (
                  <p className="text-sm mt-1">
                    {result.details.failedCount} transactions failed to update
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Category Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
            {databaseCategories
              .filter(category => category.isActive !== false) // Only show active categories
              .map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategoryId(category.id)}
                disabled={isProcessing}
                className={`p-4 rounded-lg border-2 transition-all duration-200 text-left disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedCategoryId === category.id
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl" style={{ color: category.color }}>
                    {category.icon}
                  </span>
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{category.name}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Preview of selected category */}
          {selectedCategory && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-purple-800 mb-2">Selected Category:</h4>
              <div className="flex items-center space-x-3">
                <span className="text-2xl" style={{ color: selectedCategory.color }}>
                  {selectedCategory.icon}
                </span>
                <div>
                  <p className="font-medium text-purple-900">{selectedCategory.name}</p>
                  <p className="text-sm text-purple-700">
                    All {selectedTransactions.length} transactions will be assigned to this category
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 p-6 border-t bg-gray-50">
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="flex-1 px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedCategoryId || isProcessing}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-300 flex items-center justify-center space-x-2 disabled:cursor-not-allowed ${
              selectedCategoryId && !isProcessing
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transform hover:scale-[1.02]'
                : 'bg-gray-300 text-gray-500'
            }`}
          >
            {isProcessing ? (
              <>
                <Loader className="h-4 w-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Categorize {selectedTransactions.length} Transactions</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkCategoryModal;