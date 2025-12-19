import React, { useState, useEffect } from 'react';

const BudgetAwarePieChart = ({ 
  categoryData = [], 
  totalSpent = 0, 
  monthlyBudget = 0,
  formatCurrency,
  width = 400,
  height = 400,
  onBudgetUpdate = null 
}) => {
  const [animationProgress, setAnimationProgress] = useState(0);
  
  const centerX = width / 2;
  const centerY = height / 2;
  const innerRadius = Math.min(width, height) * 0.15;
  const outerRadius = Math.min(width, height) * 0.28;
  const budgetRingInnerRadius = Math.min(width, height) * 0.32;
  const budgetRingOuterRadius = Math.min(width, height) * 0.38;

  // Use a default budget if none provided (e.g., 150% of current spending)
  const effectiveBudget = monthlyBudget > 0 ? monthlyBudget : Math.max(totalSpent * 1.5, 10000);
  
  // Budget ring color based on consumption
  const getBudgetRingColor = (percentage) => {
    if (percentage <= 50) return '#10b981'; // Green
    if (percentage <= 75) return '#f59e0b'; // Yellow
    if (percentage <= 100) return '#3b82f6'; // Blue
    return '#ef4444'; // Red
  };
  
  // Calculate budget metrics with separate base and overflow handling
  const budgetPercentage = effectiveBudget > 0 ? (totalSpent / effectiveBudget) * 100 : 0;
  const isOverBudget = budgetPercentage > 100;
  
  // Separate base budget (up to 100%) from overflow (beyond 100%)
  const baseBudgetPercentage = Math.min(budgetPercentage, 100);
  const overflowPercentage = Math.max(budgetPercentage - 100, 0);
  
  // Calculate angles - base ring can go up to 360°, overflow is capped for better visualization
  const baseBudgetAngle = (baseBudgetPercentage / 100) * 360;
  // Cap overflow visualization at 360° (2x budget) but show full ring when severely over budget
  const maxOverflowForDisplay = Math.min(overflowPercentage, 300); // Cap at 300% overflow (4x total budget)
  const overflowAngle = (maxOverflowForDisplay / 100) * 360;

  // Calculate ring properties 
  const ringRadius = (budgetRingInnerRadius + budgetRingOuterRadius) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  


  // Animation effect
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimationProgress(1);
    }, 100);
    return () => clearTimeout(timer);
  }, [categoryData, totalSpent, monthlyBudget]);

  // Helper function to create SVG path for pie slices
  const createArcPath = (startAngle, endAngle, innerR, outerR) => {
    const startAngleRad = startAngle * Math.PI / 180;
    const endAngleRad = endAngle * Math.PI / 180;
    
    const x1 = centerX + innerR * Math.cos(startAngleRad);
    const y1 = centerY + innerR * Math.sin(startAngleRad);
    const x2 = centerX + outerR * Math.cos(startAngleRad);
    const y2 = centerY + outerR * Math.sin(startAngleRad);
    
    const x3 = centerX + outerR * Math.cos(endAngleRad);
    const y3 = centerY + outerR * Math.sin(endAngleRad);
    const x4 = centerX + innerR * Math.cos(endAngleRad);
    const y4 = centerY + innerR * Math.sin(endAngleRad);
    
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    
    return [
      "M", x1, y1,
      "L", x2, y2,
      "A", outerR, outerR, 0, largeArcFlag, 1, x3, y3,
      "L", x4, y4,
      "A", innerR, innerR, 0, largeArcFlag, 0, x1, y1,
      "Z"
    ].join(" ");
  };

  // Create category pie slices
  let currentAngle = 0;
  const categorySlices = categoryData.map((category, index) => {
    const percentage = totalSpent > 0 ? (category.amount / totalSpent) * 100 : 0;
    const sliceAngle = (percentage / 100) * 360 * animationProgress;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    
    currentAngle += sliceAngle;
    
    return {
      ...category,
      startAngle,
      endAngle,
      path: createArcPath(startAngle, endAngle, innerRadius, outerRadius)
    };
  });


  // Note: Budget ring paths are now rendered directly via stroke-dasharray instead of SVG paths

  // Status text color based on overall budget percentage
  const getStatusColor = () => {
    if (budgetPercentage <= 75) return '#10b981';
    if (budgetPercentage <= 100) return '#3b82f6'; // Blue
    return '#ef4444';
  };

  // Calculate overflow ring properties for over-budget display
  const overflowDashLength = (overflowAngle / 360) * circumference * animationProgress;
  const overflowGapLength = circumference - overflowDashLength;


  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={height} className="drop-shadow-sm">
        {/* Budget ring track (complete circle background) */}
        <circle
          cx={centerX}
          cy={centerY}
          r={ringRadius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={10}
          opacity="0.3"
        />


        {/* Base budget ring (up to 100%) - Fixed with actual circumference calculation */}
        {(baseBudgetAngle > 0 || totalSpent > 0) && animationProgress > 0 && (
          <circle
            cx={centerX}
            cy={centerY}
            r={ringRadius}
            fill="none"
            stroke={getBudgetRingColor(baseBudgetPercentage)}
            strokeWidth={10}
            strokeDasharray={`${(baseBudgetPercentage / 100) * circumference * animationProgress} ${circumference - ((baseBudgetPercentage / 100) * circumference * animationProgress)}`}
            strokeDashoffset={0}
            opacity="0.9"
            strokeLinecap="round"
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: `${centerX}px ${centerY}px`
            }}
          />
        )}

        {/* Overflow ring (red section beyond 100% budget) - Shows full ring when over budget */}
        {isOverBudget && animationProgress > 0.5 && (
          <circle
            cx={centerX}
            cy={centerY}
            r={ringRadius}
            fill="none"
            stroke="#ef4444"
            strokeWidth={6}
            strokeDasharray={overflowAngle > 180 ? "none" : `${overflowDashLength} ${overflowGapLength}`}
            strokeDashoffset={0}
            opacity="0.7"
            strokeLinecap="round"
            className={overflowPercentage >= 100 ? "animate-pulse" : ""}
            style={{
              transform: 'rotate(270deg)',
              transformOrigin: `${centerX}px ${centerY}px`
            }}
          />
        )}

        {/* Category pie slices */}
        {categorySlices.map((slice, index) => (
          <g key={index} style={{
            transform: 'rotate(-90deg)',
            transformOrigin: `${centerX}px ${centerY}px`
          }}>
            <path
              d={slice.path}
              fill={slice.color}
              stroke="white"
              strokeWidth="2"
              opacity="0.9"
              className="hover:opacity-100 transition-opacity cursor-pointer"
            />
          </g>
        ))}

        {/* Center circle background */}
        <circle
          cx={centerX}
          cy={centerY}
          r={innerRadius}
          fill="white"
          stroke="#e5e7eb"
          strokeWidth="1"
        />

        {/* Center text */}
        <g>
          <text
            x={centerX}
            y={centerY - 10}
            textAnchor="middle"
            className="text-lg font-bold"
            fill={getStatusColor()}
          >
            {formatCurrency(totalSpent)}
          </text>
          <text
            x={centerX}
            y={centerY + 15}
            textAnchor="middle"
            className="text-lg font-bold"
            fill={getStatusColor()}
          >
            {budgetPercentage.toFixed(1)}%
          </text>
        </g>

        {/* Budget ring label */}
        <text
          x={centerX}
          y={centerY - budgetRingOuterRadius - 10}
          textAnchor="middle"
          className="text-xs font-medium fill-gray-500"
        >
          Budget Ring
        </text>

        {/* Budget status indicator */}
        {isOverBudget && (
          <g>
            <circle
              cx={centerX + outerRadius + 20}
              cy={centerY - outerRadius}
              r="8"
              fill="#ef4444"
              className="animate-pulse"
            />
            <text
              x={centerX + outerRadius + 35}
              y={centerY - outerRadius + 5}
              className="text-xs font-medium fill-red-600"
            >
              Over Budget
            </text>
          </g>
        )}
      </svg>

      {/* Legend */}
      <div className="mt-4 grid grid-cols-2 gap-2 max-w-md">
        {categorySlices.map((category, index) => (
          <div key={index} className="flex items-center space-x-2 text-sm">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <span className="font-medium">{category.name}</span>
            <span className="text-gray-500">
              {formatCurrency(category.amount)}
            </span>
          </div>
        ))}
      </div>

      {/* Budget status summary */}
      <div className="mt-4 text-center">
        <div className="text-sm text-gray-600">
          {isOverBudget ? (
            <span className="text-red-600 font-medium">
              {overflowPercentage >= 300 ? "🚨" : "⚠️"} Over budget by {formatCurrency(totalSpent - effectiveBudget)}
              {overflowPercentage >= 300 && <span className="block text-xs mt-1">Severely over budget! Review spending immediately.</span>}
            </span>
          ) : (
            <span className="text-green-600 font-medium">
              ✅ {formatCurrency(effectiveBudget - totalSpent)} remaining
            </span>
          )}
        </div>
        {monthlyBudget === 0 && (
          <div className="text-xs text-gray-400 mt-1">
            * Estimated budget based on spending patterns
          </div>
        )}
        <div className="text-xs text-gray-500 mt-2">
          📊 Inner circle: Spending by category • Outer ring: Budget completion
        </div>
      </div>
    </div>
  );
};

export default BudgetAwarePieChart;