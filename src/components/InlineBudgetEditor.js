import React, { useState, useRef, useEffect } from 'react';
import { Edit3, Check, X } from 'lucide-react';

const InlineBudgetEditor = ({ 
  value, 
  onSave, 
  formatCurrency,
  className = '',
  label = 'Budget'
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value.toString());
  const [isHovered, setIsHovered] = useState(false);
  const inputRef = useRef(null);

  // Focus input when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    setIsEditing(true);
    setEditValue(value.toString());
  };

  const handleSave = () => {
    const numValue = parseFloat(editValue.replace(/[^0-9.-]/g, ''));
    if (!isNaN(numValue) && numValue >= 0) {
      onSave(numValue);
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditValue(value.toString());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const handleInputChange = (e) => {
    // Allow numbers, decimals, and common currency formatting
    const inputValue = e.target.value;
    if (/^[0-9.,]*$/.test(inputValue)) {
      setEditValue(inputValue);
    }
  };

  if (isEditing) {
    return (
      <div className="flex items-center space-x-2">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={handleSave}
            className="px-3 py-2 text-xl font-bold bg-white border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300 text-blue-700 min-w-[150px] text-center"
            placeholder="Enter budget amount"
          />
          <div className="absolute -bottom-6 left-0 text-xs text-gray-500">
            Press Enter to save, Esc to cancel
          </div>
        </div>
        <div className="flex space-x-1">
          <button
            onClick={handleSave}
            className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors"
            title="Save budget"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            onClick={handleCancel}
            className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
            title="Cancel edit"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative group cursor-pointer ${className}`}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="Double-click to edit budget"
    >
      <div className="flex items-center space-x-2">
        <span className="font-bold text-2xl text-red-700">
          {formatCurrency(value)}
        </span>
        {isHovered && (
          <Edit3 className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        )}
      </div>
      
      {isHovered && (
        <div className="absolute -bottom-6 left-0 text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
          Double-click to edit monthly budget
        </div>
      )}
    </div>
  );
};

export default InlineBudgetEditor;