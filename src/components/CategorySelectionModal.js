import React, { useState, useEffect } from 'react';
import { X, Plus, Save, Tag, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { CATEGORIES } from '../utils/categories';

const CategorySelectionModal = ({ 
  isOpen, 
  onClose, 
  transaction, 
  onCategorySelect,
  onCreateCategory,
  onUpdateDescription,
  databaseCategories = []
}) => {
  const [selectedCategory, setSelectedCategory] = useState(transaction?.categoryId || '');
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: '',
    icon: '📄',
    color: '#64748b'
  });
  const [remarks, setRemarks] = useState(transaction?.remarks || '');
  const [remarksChanged, setRemarksChanged] = useState(false);

  // Reset state when transaction changes
  useEffect(() => {
    if (transaction) {
      setSelectedCategory(transaction?.categoryId || '');
      setRemarks(transaction?.remarks || '');
      setRemarksChanged(false);
      setIsCreatingNew(false);
    }
  }, [transaction?.id]);

  if (!isOpen) return null;

  const handleCategorySelect = (categoryId) => {
    setSelectedCategory(categoryId);
    setIsCreatingNew(false);
  };

  const handleSaveCategory = async () => {
    try {
      // Update remarks if it changed
      if (remarksChanged && onUpdateDescription) {
        await onUpdateDescription(transaction.id, remarks);
      }
      
      // Handle category selection
      if (isCreatingNew && newCategory.name.trim()) {
        onCreateCategory(newCategory);
        setSelectedCategory(newCategory.name.toUpperCase().replace(' ', '_'));
      }
      
      if (selectedCategory) {
        onCategorySelect(transaction.id, selectedCategory);
      }
      
      onClose();
    } catch (error) {
      console.error('Error updating transaction:', error);
    }
  };
  
  const handleRemarksChange = (value) => {
    setRemarks(value);
    setRemarksChanged(value !== (transaction?.remarks || ''));
  };

  const handleCreateNew = () => {
    setIsCreatingNew(true);
    setSelectedCategory('');
  };

  const formatTransactionDate = (dateTimeInput) => {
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

  const availableIcons = ['🍽️', '🛍️', '🚗', '⚡', '🏥', '🎬', '📚', '🏦', '💵', '📈', '📄', '🎯', '🏠', '💳', '🎮', '☕', '🚌', '💊'];
  const availableColors = ['#ef4444', '#3b82f6', '#f59e0b', '#06b6d4', '#8b5cf6', '#f97316', '#6366f1', '#64748b', '#10b981', '#0891b2', '#ec4899', '#84cc16'];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <Tag className="h-5 w-5 mr-2 text-purple-600" />
            Select Category
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors p-2 rounded-lg hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Transaction Info */}
        <div className="p-6 bg-gray-50 border-b">
          <p className="text-sm font-medium text-gray-600 mb-1">Transaction</p>
          <p className="text-gray-800 font-semibold truncate" title={transaction?.description}>
            {transaction?.description || 'No description'}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {(transaction?.debitAmount && transaction.debitAmount > 0) ? 
              `-₹${transaction.debitAmount.toLocaleString('en-IN')}` : 
              `+₹${transaction?.creditAmount?.toLocaleString('en-IN') || 0}`
            } • {formatTransactionDate(transaction?.transactionDateTime)}
          </p>
        </div>

        {/* Remarks Editing */}
        <div className="p-6 border-b border-gray-200">
          <label htmlFor="remarks" className="block text-sm font-medium text-gray-700 mb-2">
            Remarks
          </label>
          <div className="relative">
            <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
            <textarea
              id="remarks"
              value={remarks}
              onChange={(e) => handleRemarksChange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              placeholder="Add remarks for this transaction"
              rows="2"
            />
          </div>
          {remarksChanged && (
            <p className="mt-1 text-xs text-purple-600">Remarks will be updated</p>
          )}
        </div>

        {/* Category Selection */}
        <div className="p-6">
          {!isCreatingNew ? (
            <>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Choose a Category</h3>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {databaseCategories.length > 0 
                  ? databaseCategories
                      .filter(category => category.isActive !== false) // Only show active categories
                      .map((category) => (
                      <button
                        key={category.id}
                        onClick={() => handleCategorySelect(category.id)}
                        className={`p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                          selectedCategory === category.id
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-lg">{category.icon}</span>
                          <div>
                            <p className="font-medium text-gray-800 text-sm">{category.name}</p>
                          </div>
                        </div>
                      </button>
                    ))
                  : Object.entries(CATEGORIES).map(([key, category]) => (
                      <button
                        key={key}
                        onClick={() => handleCategorySelect(key)}
                        className={`p-3 rounded-lg border-2 transition-all duration-200 text-left ${
                          selectedCategory === key
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-lg">{category.icon}</span>
                          <div>
                            <p className="font-medium text-gray-800 text-sm">{category.name}</p>
                          </div>
                        </div>
                      </button>
                    ))
                }
              </div>

              <button
                onClick={handleCreateNew}
                className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-400 hover:bg-purple-50 transition-all duration-200 flex items-center justify-center space-x-2 text-gray-600 hover:text-purple-600"
              >
                <Plus className="h-4 w-4" />
                <span className="font-medium">Create New Category</span>
              </button>
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Create New Category</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category Name
                  </label>
                  <input
                    type="text"
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                    placeholder="Enter category name"
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Icon
                  </label>
                  <div className="grid grid-cols-9 gap-2">
                    {availableIcons.map((icon) => (
                      <button
                        key={icon}
                        onClick={() => setNewCategory({...newCategory, icon})}
                        className={`p-2 rounded-lg border-2 transition-all ${
                          newCategory.icon === icon
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="text-lg">{icon}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Color
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {availableColors.map((color) => (
                      <button
                        key={color}
                        onClick={() => setNewCategory({...newCategory, color})}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          newCategory.color === color
                            ? 'border-gray-800 scale-110'
                            : 'border-gray-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setIsCreatingNew(false)}
                    className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Back
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex space-x-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveCategory}
            disabled={!selectedCategory && !(isCreatingNew && newCategory.name.trim())}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all duration-300 flex items-center justify-center space-x-2 ${
              (selectedCategory || (isCreatingNew && newCategory.name.trim()))
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-lg transform hover:scale-[1.02]'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Save className="h-4 w-4" />
            <span>Save Category</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategorySelectionModal;