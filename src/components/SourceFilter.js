import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, FileSpreadsheet, PenTool } from 'lucide-react';

const SourceFilter = ({
  value = 'both',
  onChange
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

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const options = [
    { value: 'both', label: 'All Sources', icon: null },
    { value: 'manual', label: 'Manual Only', icon: PenTool },
    { value: 'imported', label: 'Imported Only', icon: FileSpreadsheet }
  ];

  const selectedOption = options.find(option => option.value === value) || options[0];

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-3 py-2 text-sm border rounded-lg transition-colors ${
          value !== 'both'
            ? 'bg-purple-50 border-purple-300 text-purple-700'
            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
        }`}
      >
        {selectedOption.icon && <selectedOption.icon className="h-4 w-4" />}
        <span>{selectedOption.label}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => handleSelect(option.value)}
              className={`flex items-center space-x-2 w-full px-3 py-2 text-sm text-left hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg ${
                option.value === value ? 'bg-purple-50 text-purple-700' : 'text-gray-700'
              }`}
            >
              {option.icon && <option.icon className="h-4 w-4" />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SourceFilter;