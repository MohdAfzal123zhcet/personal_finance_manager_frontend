import React, { useState } from 'react';
import { X, Trash2, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

const DeleteTransactionModal = ({ 
  isOpen, 
  onClose, 
  onConfirm,
  transaction
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm(transaction.id);
      onClose();
    } catch (error) {
      console.error('Error deleting transaction:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen || !transaction) return null;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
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

  const transactionAmount = transaction.creditAmount || transaction.debitAmount || 0;
  const isIncome = transaction.creditAmount && transaction.creditAmount > 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <h2 className="text-xl font-bold text-gray-900">Delete Transaction</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isDeleting}
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-6">
            <p className="text-gray-700 mb-4">
              Are you sure you want to delete this manual transaction? This action cannot be undone.
            </p>
            
            {/* Transaction Details */}
            <div className="bg-gray-50 rounded-lg p-4 border">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Amount:</span>
                  <span className={`font-medium ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                    {isIncome ? '+' : '-'}{formatCurrency(transactionAmount)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Type:</span>
                  <span className={`font-medium ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                    {isIncome ? 'Income' : 'Expense'}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Date:</span>
                  <span className="font-medium text-gray-900">
                    {formatDate(transaction.transactionDateTime)}
                  </span>
                </div>
                
                {transaction.description && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-gray-600">Description:</span>
                    <span className="font-medium text-gray-900 text-right max-w-xs truncate">
                      {transaction.description}
                    </span>
                  </div>
                )}
                
                {transaction.remarks && (
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-gray-600">Remarks:</span>
                    <span className="text-sm text-blue-600 text-right max-w-xs truncate">
                      {transaction.remarks}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Transaction</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteTransactionModal;