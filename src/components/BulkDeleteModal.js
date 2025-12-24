import React, { useState, useMemo } from 'react';
import { X, Trash2, AlertTriangle, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { format } from 'date-fns';

const BulkDeleteModal = ({ 
  isOpen, 
  onClose, 
  selectedTransactions = [],
  transactions = [],
  onBulkDelete,
  isLoading = false
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  // Helper function to identify manual transactions
  const isManualTransaction = (transaction) => {
    return !transaction.uploadSummaryId;
  };

  // Get selected transaction details and filter for manual transactions only
  const selectedTransactionDetails = transactions.filter(t => 
    selectedTransactions.includes(t.id)
  );
  
  const manualTransactions = selectedTransactionDetails.filter(isManualTransaction);
  const importedTransactions = selectedTransactionDetails.filter(t => !isManualTransaction(t));

  // Calculate totals for manual transactions only
  const totals = manualTransactions.reduce((acc, t) => {
    const debitAmount = parseFloat(t.debitAmount) || 0;
    const creditAmount = parseFloat(t.creditAmount) || 0;
    
    return {
      totalDebit: acc.totalDebit + debitAmount,
      totalCredit: acc.totalCredit + creditAmount
    };
  }, { totalDebit: 0, totalCredit: 0 });
  
  const netAmount = totals.totalCredit - totals.totalDebit;

  const handleSubmit = async () => {
    if (manualTransactions.length === 0) {
      return;
    }

    setIsProcessing(true);
    setResult(null);
    
    try {
      const manualTransactionIds = manualTransactions.map(t => t.id);
      const result = await onBulkDelete(manualTransactionIds);
      
      setResult({
        type: 'success',
        message: `Successfully deleted ${result.successCount || manualTransactions.length} transactions`,
        data: result
      });
      
      // Auto-close after 2 seconds on success
     setTimeout(() => {
  onClose();

  // 🔥 IMPORTANT: parent ko bolna
  if (result?.refreshRequired) {
    // parent already refresh karega
  }

  setResult(null);
  setIsProcessing(false);
}, 1500);

      
    } catch (error) {
      console.error('Error during bulk delete:', error);
      setResult({
        type: 'error',
        message: error.message || 'Failed to delete transactions. Please try again.',
        data: null
      });
      setIsProcessing(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateTimeInput) => {
    if (!dateTimeInput) return 'N/A';

    try {
      let date;

      // Handle array format from Spring Boot LocalDateTime serialization
      // Format: [year, month, day, hour, minute] or [year, month, day, hour, minute, second]
      if (Array.isArray(dateTimeInput)) {
        const [year, month, day, hour = 0, minute = 0, second = 0] = dateTimeInput;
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

      if (isNaN(date.getTime())) {
        return 'No Date';
      }

      return format(date, 'dd MMM yyyy');
    } catch (error) {
      console.error('Error formatting date:', dateTimeInput, error);
      return 'No Date';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Trash2 className="mr-3 text-red-600" />
            Delete Transactions
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Warning Section */}
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-red-800 mb-2">Warning: Permanent Deletion</h3>
              <p className="text-red-700 text-sm">
               This action will delete the selected transactions.
                   You can re-upload the same file later if needed.

              </p>
            </div>
          </div>
        </div>

        {/* Transaction Summary */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{manualTransactions.length}</div>
              <div className="text-sm text-gray-600">Manual Transactions to Delete</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{importedTransactions.length}</div>
              <div className="text-sm text-gray-600">Imported Transactions (Protected)</div>
            </div>
          </div>

          {manualTransactions.length > 0 && (
            <div className="grid grid-cols-3 gap-4 text-center border-t pt-4">
              <div>
                <div className="text-lg font-semibold text-red-600">
                  {formatCurrency(totals.totalDebit)}
                </div>
                <div className="text-xs text-gray-600">Total Debits</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-green-600">
                  {formatCurrency(totals.totalCredit)}
                </div>
                <div className="text-xs text-gray-600">Total Credits</div>
              </div>
              <div>
                <div className={`text-lg font-semibold ${netAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(netAmount))}
                </div>
                <div className="text-xs text-gray-600">Net Amount</div>
              </div>
            </div>
          )}
        </div>

        {/* Transaction Preview */}
        {manualTransactions.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 mb-3">Transactions to be deleted:</h3>
            <div className="bg-white border rounded-lg divide-y max-h-64 overflow-y-auto">
              {manualTransactions.slice(0, 5).map((transaction) => {
                const debitAmount = parseFloat(transaction.debitAmount) || 0;
                const creditAmount = parseFloat(transaction.creditAmount) || 0;
                const isCredit = creditAmount > 0;
                
                return (
                  <div key={transaction.id} className="p-3 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate">
                          {transaction.description}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(transaction.transactionDateTime)}
                        </div>
                      </div>
                      <div className={`font-semibold ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                        {isCredit ? '+' : '-'}{formatCurrency(isCredit ? creditAmount : debitAmount)}
                      </div>
                    </div>
                  </div>
                );
              })}
              {manualTransactions.length > 5 && (
                <div className="p-3 text-center text-gray-500 bg-gray-50">
                  ... and {manualTransactions.length - 5} more transactions
                </div>
              )}
            </div>
          </div>
        )}

        {/* Messages */}
        {importedTransactions.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-orange-600 mr-2" />
              <span className="text-orange-800">
                {importedTransactions.length} imported transactions will be skipped (cannot be deleted)
              </span>
            </div>
          </div>
        )}

        {result && (
          <div className={`p-4 rounded-lg mb-4 ${
            result.type === 'success' 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center">
              {result.type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
              )}
              <span className={result.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {result.message}
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4">
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isProcessing || manualTransactions.length === 0}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center"
          >
            {isProcessing ? (
              <>
                <Loader className="animate-spin h-4 w-4 mr-2" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete {manualTransactions.length} Transactions
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkDeleteModal;