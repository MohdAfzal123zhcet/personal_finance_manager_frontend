import React, { useState, useEffect } from 'react';

/**
 * Simplified Column Mapping Modal
 * 
 * Purpose: Map Excel columns to transaction fields with date format configuration
 * 
 * Core functionality:
 * - Map Excel columns to required transaction fields (Date, Description, Amount)
 * - Configure date formats for date fields
 * - Preview mapping with sample data
 * - Save mapping as reusable template
 */
const SimplifiedColumnMapping = ({ 
    isOpen, 
    onClose, 
    onConfirm, 
    excelPreview, 
    accountInfo,
    initialMapping = null 
}) => {
    
    // Core mapping state
    const [fieldMappings, setFieldMappings] = useState({});
    const [autoDetectedDateFormats, setAutoDetectedDateFormats] = useState({}); // Auto-detected formats from backend
    const [headerRowIndex, setHeaderRowIndex] = useState(0);
    const [dataStartRowIndex, setDataStartRowIndex] = useState(1);
    
    // Template management
    const [templateName, setTemplateName] = useState('');
    const [saveAsTemplate, setSaveAsTemplate] = useState(false);
    
    // UI state
    const [isComplete, setIsComplete] = useState(false);

    /**
     * Transaction field definitions
     * Required: transactionDate, description, and at least one amount field
     */
    const TRANSACTION_FIELDS = [
        { key: 'transactionDate', label: 'Transaction Date *', required: true, type: 'date' },
        { key: 'description', label: 'Description *', required: true, type: 'text' },
        { key: 'debitAmount', label: 'Debit Amount', required: false, type: 'number' },
        { key: 'creditAmount', label: 'Credit Amount', required: false, type: 'number' },
        { key: 'amount', label: 'Amount (Combined)', required: false, type: 'number' },
        { key: 'transactionType', label: 'Transaction Type (DR/CR)', required: false, type: 'text' },
        { key: 'referenceNumber', label: 'Reference Number', required: false, type: 'text' }
    ];

    // Date formats are now auto-detected by backend - no manual selection needed

    /**
     * Initialize mapping from Excel preview suggestions
     */
    useEffect(() => {
        if (excelPreview?.fieldSuggestions && isOpen) {
            const suggestedMappings = {};
            const suggestedDateFormats = {};
            
            Object.values(excelPreview.fieldSuggestions).forEach(suggestion => {
                suggestedMappings[suggestion.fieldName] = suggestion.columnIndex;
                
                // Use auto-detected date format from backend
                const field = TRANSACTION_FIELDS.find(f => f.key === suggestion.fieldName);
                if (field?.type === 'date' && suggestion.detectedDateFormat) {
                    suggestedDateFormats[suggestion.fieldName] = suggestion.detectedDateFormat;
                }
            });
            
            setFieldMappings(suggestedMappings);
            setAutoDetectedDateFormats(suggestedDateFormats);
        }
    }, [excelPreview, isOpen]);

    /**
     * Load existing mapping template
     */
    useEffect(() => {
        if (initialMapping && isOpen) {
            setFieldMappings(initialMapping.fieldMappings || {});
            setAutoDetectedDateFormats(initialMapping.dateFormats || {});
            setHeaderRowIndex(initialMapping.headerRowIndex || 0);
            setDataStartRowIndex(initialMapping.dataStartRowIndex || 1);
            setTemplateName(initialMapping.templateName || '');
        }
    }, [initialMapping, isOpen]);

    /**
     * Check if mapping configuration is complete
     */
    useEffect(() => {
        const hasDate = fieldMappings.transactionDate !== undefined;
        const hasDescription = fieldMappings.description !== undefined;
        
        // Support two approaches: separate amounts OR unified amount + transaction type
        const hasSeparateAmounts = fieldMappings.debitAmount !== undefined || fieldMappings.creditAmount !== undefined;
        const hasUnifiedAmount = fieldMappings.amount !== undefined && fieldMappings.transactionType !== undefined;
        const hasAmount = hasSeparateAmounts || hasUnifiedAmount;
        
        setIsComplete(hasDate && hasDescription && hasAmount);
    }, [fieldMappings]);

    /**
     * Handle field to column mapping
     */
    const handleFieldMapping = (fieldKey, columnIndex) => {
        const newMappings = { ...fieldMappings };
        
        if (columnIndex === '' || columnIndex === null) {
            // Remove mapping
            delete newMappings[fieldKey];
        } else {
            // Clear any existing mapping for this column
            Object.keys(newMappings).forEach(key => {
                if (newMappings[key] === parseInt(columnIndex)) {
                    delete newMappings[key];
                }
            });
            
            // Set new mapping
            newMappings[fieldKey] = parseInt(columnIndex);
            
            // Date formats are auto-detected from backend field suggestions
        }
        
        setFieldMappings(newMappings);
    };

    // Date format selection removed - formats are now auto-detected by backend

    /**
     * Auto-detect field mappings from header row
     */
    const autoDetectMappings = () => {
        // Use headers from new backend format, fallback to old format
        const headers = excelPreview?.headers || excelPreview.previewRows?.[headerRowIndex];
        if (!headers) return;
        const detectedMappings = {};
        
        headers.forEach((header, colIndex) => {
            if (!header) return;
            
            const headerText = header.toLowerCase().trim();
            let matchedField = null;
            
            // Simple pattern matching for common field names
            if (headerText.includes('date')) {
                matchedField = 'transactionDate';
            } else if (headerText.includes('description') || headerText.includes('narration') || headerText.includes('details')) {
                matchedField = 'description';
            } else if (headerText.includes('debit') || headerText.includes('withdrawal')) {
                matchedField = 'debitAmount';
            } else if (headerText.includes('credit') || headerText.includes('deposit')) {
                matchedField = 'creditAmount';
            } else if (headerText.includes('amount') && !headerText.includes('balance')) {
                matchedField = 'amount';
            } else if (headerText.includes('type') || headerText.includes('cr/dr') || headerText.includes('credit/debit') ||
                     headerText === 'cr' || headerText === 'dr' || headerText.includes('transaction type')) {
                matchedField = 'transactionType';
            } else if (headerText.includes('reference') || headerText.includes('ref')) {
                matchedField = 'referenceNumber';
            }
            
            if (matchedField) {
                detectedMappings[matchedField] = colIndex;
            }
        });
        
        setFieldMappings(detectedMappings);
        // Date formats will come from backend field suggestions - no manual setting
    };

    /**
     * Generate template name from account
     */
    const generateTemplateName = () => {
        if (accountInfo?.name) {
            setTemplateName(`${accountInfo.name} Template`);
        }
    };

    /**
     * Confirm mapping configuration
     */
    const handleConfirm = () => {
        if (!isComplete) return;
        
        const mappingConfig = {
            templateName: templateName || `${accountInfo?.name || 'Account'} Mapping`,
            fieldMappings,
            dateFormats: autoDetectedDateFormats, // Use auto-detected formats from backend
            headerRowIndex,
            dataStartRowIndex,
            saveAsTemplate
        };
        
        onConfirm(mappingConfig);
    };

    /**
     * Get available column options for dropdowns
     */
    const getColumnOptions = () => {
        // Check if we have headers in the new backend format
        if (excelPreview?.headers) {
            return excelPreview.headers.map((header, index) => ({
                value: index,
                label: `Column ${index + 1}: ${header || '(Empty)'}`
            }));
        }
        
        // Fallback to old format for backward compatibility
        if (!excelPreview?.previewRows?.[headerRowIndex]) return [];
        
        return excelPreview.previewRows[headerRowIndex].map((header, index) => ({
            value: index,
            label: `Column ${index + 1}: ${header || '(Empty)'}`
        }));
    };

    // Don't render if modal is closed
    if (!isOpen || !excelPreview) return null;

    const columnOptions = getColumnOptions();
    // Use headers from new backend format, fallback to old format
    const previewHeaders = excelPreview?.headers || excelPreview.previewRows?.[headerRowIndex] || [];
    // Use previewData from new backend format, fallback to old format
    const previewRows = excelPreview?.previewData?.slice(0, 5) || excelPreview.previewRows?.slice(dataStartRowIndex, dataStartRowIndex + 5) || [];

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full mx-4 max-h-[95vh] overflow-y-auto">
                
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50 rounded-t-2xl">
                    <h2 className="text-xl font-bold text-gray-800">Configure Column Mapping</h2>
                    <button 
                        className="text-gray-500 hover:text-gray-700 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200"
                        onClick={onClose}
                    >
                        ×
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    
                    {/* File Information */}
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold text-gray-800 mb-2">📄 {excelPreview.fileName}</h3>
                        <p className="text-gray-600">{excelPreview.totalRows} rows, {excelPreview.totalColumns} columns</p>
                        {accountInfo && (
                            <p className="text-gray-600">Target Account: {accountInfo.name}</p>
                        )}
                    </div>

                    {/* Header Row Selection */}
                    <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">
                            Header Row (contains column names):
                        </label>
                        <select 
                            value={headerRowIndex} 
                            onChange={(e) => {
                                const newIndex = parseInt(e.target.value);
                                setHeaderRowIndex(newIndex);
                                setDataStartRowIndex(newIndex + 1);
                            }}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                            {/* For new backend format, show headers directly */}
                            {excelPreview?.headers ? (
                                <option value={0}>
                                    Row 1: {excelPreview.headers.slice(0, 4).join(' | ')}...
                                </option>
                            ) : (
                                /* Fallback to old format */
                                excelPreview?.previewRows?.slice(0, 10).map((row, index) => (
                                    <option key={index} value={index}>
                                        Row {index + 1}: {row.slice(0, 4).join(' | ')}...
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    {/* Auto-detect Button */}
                    <div className="text-center">
                        <button 
                            onClick={autoDetectMappings}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                        >
                            🔍 Auto-detect Column Mappings
                        </button>
                    </div>

                    {/* Field Mapping Configuration */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-800">Map Excel Columns to Transaction Fields</h3>
                        
                        {TRANSACTION_FIELDS.map((field) => {
                            const currentMapping = fieldMappings[field.key];
                            const isDateField = field.type === 'date';
                            
                            return (
                                <div key={field.key} className="grid grid-cols-12 gap-4 items-center p-3 border rounded-lg">
                                    
                                    {/* Field Label */}
                                    <div className="col-span-3">
                                        <label className="text-sm font-medium text-gray-700">
                                            {field.label}
                                        </label>
                                    </div>
                                    
                                    {/* Column Selection */}
                                    <div className="col-span-4">
                                        <select
                                            value={currentMapping ?? ''}
                                            onChange={(e) => handleFieldMapping(field.key, e.target.value)}
                                            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Select column...</option>
                                            {columnOptions.map(option => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    {/* Auto-Detected Date Format Display */}
                                    {isDateField && currentMapping !== undefined && (
                                        <div className="col-span-3">
                                            {(() => {
                                                const suggestion = excelPreview?.fieldSuggestions && Object.values(excelPreview.fieldSuggestions).find(s => s.fieldName === field.key);
                                                const detectedFormat = suggestion?.detectedDateFormat;
                                                const confidence = suggestion?.formatConfidence;
                                                
                                                if (detectedFormat) {
                                                    return (
                                                        <div className="p-2 bg-green-50 border border-green-200 rounded text-sm">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-green-700 font-medium">📅 {detectedFormat}</span>
                                                                {confidence && (
                                                                    <span className={`text-xs px-2 py-1 rounded ${confidence > 0.8 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                                        {Math.round(confidence * 100)}% confidence
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-xs text-green-600 mt-1">Auto-detected format</div>
                                                        </div>
                                                    );
                                                } else {
                                                    return (
                                                        <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                                                            <div className="text-yellow-700">📅 dd/MM/yyyy (fallback)</div>
                                                            <div className="text-xs text-yellow-600 mt-1">Could not detect format</div>
                                                        </div>
                                                    );
                                                }
                                            })()}
                                        </div>
                                    )}
                                    
                                    {/* Sample Data Preview */}
                                    <div className="col-span-2">
                                        {currentMapping !== undefined && previewRows.length > 0 && (
                                            <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                                <div className="font-medium">Sample:</div>
                                                {previewRows.slice(0, 2).map((row, idx) => (
                                                    <div key={idx} className="truncate">
                                                        {(Array.isArray(row) ? row[currentMapping] : row) || '-'}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Data Preview */}
                    {previewRows.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-lg font-semibold text-gray-800">Data Preview</h3>
                            <div className="overflow-x-auto">
                                <table className="min-w-full border border-gray-300 rounded-lg">
                                    <thead className="bg-gray-100">
                                        <tr>
                                            {previewHeaders.slice(0, 8).map((header, index) => (
                                                <th key={index} className="px-3 py-2 text-left text-sm font-medium text-gray-700 border-b">
                                                    Col {index + 1}: {header || '(Empty)'}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {previewRows.slice(0, 3).map((row, rowIndex) => (
                                            <tr key={rowIndex} className="border-b">
                                                {row.slice(0, 8).map((cell, cellIndex) => (
                                                    <td key={cellIndex} className="px-3 py-2 text-sm text-gray-600">
                                                        {cell || '-'}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Template Configuration */}
                    <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="saveTemplate"
                                checked={saveAsTemplate}
                                onChange={(e) => setSaveAsTemplate(e.target.checked)}
                                className="rounded border-gray-300 focus:ring-blue-500"
                            />
                            <label htmlFor="saveTemplate" className="text-sm font-medium text-gray-700">
                                Save as reusable template
                            </label>
                        </div>
                        
                        {saveAsTemplate && (
                            <div className="grid grid-cols-4 gap-3 items-center">
                                <label className="text-sm font-medium text-gray-700">Template Name:</label>
                                <input
                                    type="text"
                                    value={templateName}
                                    onChange={(e) => setTemplateName(e.target.value)}
                                    placeholder="Enter template name"
                                    className="col-span-2 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    onClick={generateTemplateName}
                                    className="text-sm text-blue-600 hover:text-blue-800"
                                >
                                    Auto-generate
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Completion Status */}
                    {!isComplete && (
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <p className="text-yellow-800">
                                ⚠️ Please map the required fields: Transaction Date, Description, and at least one Amount field 
                                (either separate Debit/Credit columns OR combined Amount + Transaction Type).
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                        Back
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={!isComplete}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isComplete ? 'Confirm & Upload' : 'Complete Mapping First'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SimplifiedColumnMapping;