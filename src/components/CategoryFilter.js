import React, { useState, useRef, useEffect } from 'react';
import { Filter, ChevronDown, X, Tag } from 'lucide-react';

const CategoryFilter = React.memo(({
  categories = [],
  selectedCategoryId,
  includeUncategorized,
  onCategorySelect,
  onUncategorizedToggle,
  onClearCategory,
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

  const handleCategorySelect = (categoryId) => {
    onCategorySelect(categoryId);
    setIsOpen(false);
  };

  const handleUncategorizedSelect = () => {
    onUncategorizedToggle(!includeUncategorized);
    setIsOpen(false);
  };

  const handleClearFilter = () => {
    onClearCategory();
    setIsOpen(false);
  };

  const getFilterLabel = () => {
    if (selectedCategoryId) {
      const category = categories.find(cat => cat.id === selectedCategoryId);
      return category ? (
        <span className="flex items-center space-x-1">
          <span>{category.icon}</span>
          <span>{category.name}</span>
        </span>
      ) : 'Category';
    }
    if (includeUncategorized) {
      return (
        <span className="flex items-center space-x-1">
          <span>❓</span>
          <span>Uncategorized</span>
        </span>
      );
    }
    return 'All Categories';
  };

  const hasActiveFilter = selectedCategoryId || includeUncategorized;

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${
          hasActiveFilter
            ? 'bg-purple-100 border-purple-300 text-purple-700'
            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
        }`}
      >
        <Filter className="h-4 w-4" />
        <span>{getFilterLabel()}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Filter indicator badge */}
      {hasActiveFilter && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-600 rounded-full"></div>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-2xl max-h-96 overflow-hidden z-[9999]"
        >
          <div className="p-2">
            {/* All Categories Option */}
            <button
              onClick={handleClearFilter}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                !hasActiveFilter
                  ? 'bg-purple-100 text-purple-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg">🏷️</span>
              <div>
                <p className="font-medium">All Categories</p>
                <p className="text-xs text-gray-500">Show all transactions</p>
              </div>
            </button>

            {/* Uncategorized Option */}
            <button
              onClick={handleUncategorizedSelect}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                includeUncategorized
                  ? 'bg-purple-100 text-purple-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg">❓</span>
              <div>
                <p className="font-medium">Uncategorized</p>
                <p className="text-xs text-gray-500">Transactions without categories</p>
              </div>
            </button>

            {/* Divider */}
            {categories.length > 0 && (
              <div className="border-t border-gray-200 my-2"></div>
            )}

            {/* Category List */}
            <div className="max-h-48 overflow-y-auto">
              {categories.length === 0 ? (
                <div className="px-3 py-4 text-center text-gray-500">
                  <Tag className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm">No categories available</p>
                  <p className="text-xs">Categories will appear here once you create them</p>
                </div>
              ) : (
                categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => handleCategorySelect(category.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selectedCategoryId === category.id
                        ? 'bg-purple-100 text-purple-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-lg" style={{ color: category.color }}>
                      {category.icon}
                    </span>
                    <div>
                      <p className="font-medium">{category.name}</p>
                      <p className="text-xs text-gray-500">
                        Filter by {category.name.toLowerCase()} transactions
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Clear Filter */}
            {hasActiveFilter && (
              <>
                <div className="border-t border-gray-200 my-2"></div>
                <button
                  onClick={handleClearFilter}
                  className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                  <span className="font-medium">Clear Filter</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

CategoryFilter.displayName = 'CategoryFilter';

export default CategoryFilter;