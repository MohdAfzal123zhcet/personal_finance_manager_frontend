import React from 'react';
import { TrendingDown, BarChart3, TrendingUp } from 'lucide-react';

const TypeToggle = React.memo(({
  value = 'both', // 'expenses' | 'both' | 'income'
  onChange,
  className = ""
}) => {
  const handleToggle = (newValue) => {
    if (onChange && newValue !== value) {
      onChange(newValue);
    }
  };

  const getSliderStyle = () => {
    const positions = {
      expenses: 'translate-x-0',
      both: 'translate-x-6', 
      income: 'translate-x-12'
    };
    
    const colors = {
      expenses: 'bg-red-500',
      both: 'bg-purple-500',
      income: 'bg-green-500'
    };
    
    return `${positions[value]} ${colors[value]}`;
  };

  const getButtonStyle = (buttonType) => {
    const isActive = value === buttonType;
    return `flex-1 relative z-10 flex items-center justify-center h-7 rounded-full transition-all duration-200 ${
      isActive 
        ? 'text-white font-medium' 
        : 'text-gray-600 hover:text-gray-800'
    }`;
  };

  return (
    <div className={`relative bg-gray-200 rounded-full p-0.5 flex w-20 h-8 ${className}`}>
      {/* Animated slider background */}
      <div 
        className={`absolute w-6 h-7 rounded-full transition-all duration-200 ease-in-out ${getSliderStyle()}`}
        style={{ top: '2px' }}
      />
      
      {/* Expenses button */}
      <button
        onClick={() => handleToggle('expenses')}
        className={getButtonStyle('expenses')}
        title="Show Expenses Only"
        type="button"
      >
        <TrendingDown className="h-3 w-3" />
      </button>
      
      {/* Both/All button */}
      <button
        onClick={() => handleToggle('both')}
        className={getButtonStyle('both')}
        title="Show All Types"
        type="button"
      >
        <BarChart3 className="h-3 w-3" />
      </button>
      
      {/* Income button */}
      <button
        onClick={() => handleToggle('income')}
        className={getButtonStyle('income')}
        title="Show Income Only"
        type="button"
      >
        <TrendingUp className="h-3 w-3" />
      </button>
    </div>
  );
});

TypeToggle.displayName = 'TypeToggle';

export default TypeToggle;