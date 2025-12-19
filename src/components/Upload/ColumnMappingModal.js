import React, { useState, useEffect } from 'react';

const ColumnMappingModal = ({
    isOpen,
    onClose,
    onConfirm,
    filePreview,
    accountInfo,
    initialMapping = null
}) => {
    
    const [headerRowIndex, setHeaderRowIndex] = useState(0);
    const [dataStartRowIndex, setDataStartRowIndex] = useState(1);
    const [fieldMappings, setFieldMappings] = useState({});
    const [autoDetectedDateFormats, setAutoDetectedDateFormats] = useState({}); // Auto-detected formats from backend
    const [templateName, setTemplateName] = useState('');
    const [saveAsTemplate, setSaveAsTemplate] = useState(false);
    const [mappingComplete, setMappingComplete] = useState(false);
    const [previewData, setPreviewData] = useState([]);
    const [autoDetecting, setAutoDetecting] = useState(false);
    const [forceAmountApproach, setForceAmountApproach] = useState(null); // 'unified' or 'separate'

    // Base field options - will be filtered based on file type and detected columns
    const baseFields = [
        { key: 'transactionDate', label: 'Transaction Date *', required: true, alwaysShow: true },
        { key: 'description', label: 'Description/Narration *', required: true, alwaysShow: true },
        { key: 'debitAmount', label: 'Debit Amount (Money Out)', required: false, showFor: 'separate', tooltip: 'For expenses, withdrawals, payments' },
        { key: 'creditAmount', label: 'Credit Amount (Money In)', required: false, showFor: 'separate', tooltip: 'For income, deposits, refunds' },
        { key: 'amount', label: 'Amount (Combined)', required: false, showFor: 'unified', tooltip: 'Use for PDFs where credit and debit amounts are in the same column' },
        { key: 'transactionType', label: 'Transaction Type (DR/CR) *', required: false, showFor: 'unified', tooltip: 'Column indicating whether transaction is Debit (DR) or Credit (CR)' }
    ];

    // Reset field mappings when amount approach changes
    useEffect(() => {
        if (forceAmountApproach === 'separate') {
            // Clear any unified amount mappings
            const newMappings = { ...fieldMappings };
            delete newMappings.amount;
            delete newMappings.transactionType;
            setFieldMappings(newMappings);
        }
    }, [forceAmountApproach]);

    // Smart field filtering based on file type and detected structure
    const getAvailableFields = () => {
        if (!filePreview) return baseFields;

        // Analyze the detected columns to determine if we should show unified or separate amount fields
        const hasDebitCreditColumns = filePreview.fieldSuggestions && (
            filePreview.fieldSuggestions.debitAmount || filePreview.fieldSuggestions.creditAmount
        );

        const hasUnifiedAmountColumns = filePreview.fieldSuggestions &&
            filePreview.fieldSuggestions.amount;

        // Determine which approach to use
        let shouldUseUnified;

        if (forceAmountApproach) {
            // User has manually selected an approach
            shouldUseUnified = forceAmountApproach === 'unified';
            console.log('🔍 Using selected approach:', forceAmountApproach);
        } else {
            // Auto-detect approach based on file content and suggestions
            if (hasUnifiedAmountColumns && !hasDebitCreditColumns) {
                // File has unified amount but no separate debit/credit columns - suggest unified
                shouldUseUnified = true;
                if (forceAmountApproach === null) {
                    setForceAmountApproach('unified');
                }
            } else if (hasDebitCreditColumns && !hasUnifiedAmountColumns) {
                // File has separate debit/credit but no unified amount - suggest separate
                shouldUseUnified = false;
                if (forceAmountApproach === null) {
                    setForceAmountApproach('separate');
                }
            } else {
                // Default to separate for Excel files, unified for PDF files
                shouldUseUnified = filePreview.isPDF;
                if (forceAmountApproach === null) {
                    setForceAmountApproach(filePreview.isPDF ? 'unified' : 'separate');
                }
            }
        }

        console.log('🔍 Field filtering decision:', {
            isPDF: filePreview.isPDF,
            hasDebitCreditColumns,
            hasUnifiedAmountColumns,
            forceAmountApproach,
            shouldUseUnified
        });

        // Filter fields based on the determined approach
        return baseFields.filter(field => {
            if (field.alwaysShow) return true;
            if (field.showFor === 'unified') return shouldUseUnified;
            if (field.showFor === 'separate') return !shouldUseUnified;
            return true;
        });
    };

    const availableFields = getAvailableFields();

    // Clear incompatible field mappings when user changes approach
    useEffect(() => {
        if (!forceAmountApproach) return;

        const newMappings = { ...fieldMappings };
        let hasChanges = false;

        if (forceAmountApproach === 'unified') {
            // Switching to unified - remove separate amount fields
            if (newMappings.debitAmount !== undefined) {
                delete newMappings.debitAmount;
                hasChanges = true;
            }
            if (newMappings.creditAmount !== undefined) {
                delete newMappings.creditAmount;
                hasChanges = true;
            }
        } else if (forceAmountApproach === 'separate') {
            // Switching to separate - remove unified amount fields
            if (newMappings.amount !== undefined) {
                delete newMappings.amount;
                hasChanges = true;
            }
        }

        if (hasChanges) {
            setFieldMappings(newMappings);
            console.log('🔄 Cleared incompatible field mappings for approach:', forceAmountApproach);
        }
    }, [forceAmountApproach]);

    // Date formats are now auto-detected by backend - no manual selection needed

    useEffect(() => {
        if (filePreview && isOpen) {
            console.log('🔍 DEBUG: ColumnMappingModal received filePreview:', filePreview);
            console.log('🔍 DEBUG: filePreview.headers:', filePreview.headers);
            console.log('🔍 DEBUG: filePreview.previewRows:', filePreview.previewRows?.length);

            // Initialize from preview suggestions
            if (filePreview.fieldSuggestions) {
                const suggestedMappings = {};
                const suggestedDateFormats = {};

                Object.values(filePreview.fieldSuggestions).forEach(suggestion => {
                    suggestedMappings[suggestion.fieldName] = suggestion.columnIndex;
                    // Use auto-detected date format from backend
                    if (suggestion.fieldName.includes('Date') && suggestion.detectedDateFormat) {
                        suggestedDateFormats[suggestion.fieldName] = suggestion.detectedDateFormat;
                    }
                });

                setFieldMappings(suggestedMappings);
                setAutoDetectedDateFormats(suggestedDateFormats);
                console.log('🔍 DEBUG: Set suggested mappings:', suggestedMappings);
            }

            // Set suggested header row - for PDF files, headers are directly provided
            if (filePreview.suggestedHeaderRows && filePreview.suggestedHeaderRows.length > 0) {
                setHeaderRowIndex(filePreview.suggestedHeaderRows[0]);
                setDataStartRowIndex(filePreview.suggestedHeaderRows[0] + 1);
            } else if (filePreview.isPDF && filePreview.headers && filePreview.headers.length > 0) {
                // For PDF files, headers are extracted directly, use row 0 as header
                setHeaderRowIndex(0);
                setDataStartRowIndex(1);
                console.log('🔍 DEBUG: PDF file detected, using row 0 as header');
            }

            // Generate preview data
            updatePreviewData();
        }
    }, [filePreview, isOpen]);

    useEffect(() => {
        // Initialize from existing mapping if provided
        if (initialMapping && isOpen) {
            console.log('🔍 DEBUG: Applying initial mapping:', initialMapping);
            setFieldMappings(initialMapping.fieldMappings || {});
            setAutoDetectedDateFormats(initialMapping.dateFormats || {});
            setHeaderRowIndex(initialMapping.headerRowIndex || 0);
            setDataStartRowIndex(initialMapping.dataStartRowIndex || 1);
            setTemplateName(initialMapping.templateName || '');
            
            // Set saveAsTemplate to true if we're loading an existing mapping
            if (initialMapping.templateName) {
                setSaveAsTemplate(true);
            }
        } else if (isOpen) {
            console.log('🔍 DEBUG: No initial mapping provided');
        }
    }, [initialMapping, isOpen]);

    useEffect(() => {
        // Check if mapping is complete
        const hasDate = fieldMappings.transactionDate !== undefined;
        const hasDescription = fieldMappings.description !== undefined;

        // Support two amount mapping approaches:
        // 1. Separate debit/credit columns (traditional Excel approach)
        // 2. Unified amount + transaction type (PDF approach)
        const hasSeparateAmounts = fieldMappings.debitAmount !== undefined || fieldMappings.creditAmount !== undefined;
        const hasUnifiedAmount = fieldMappings.amount !== undefined && fieldMappings.transactionType !== undefined;
        const hasAmount = hasSeparateAmounts || hasUnifiedAmount;

        setMappingComplete(hasDate && hasDescription && hasAmount);
        updatePreviewData();
    }, [fieldMappings, headerRowIndex, dataStartRowIndex]);

    const updatePreviewData = () => {
        if (!filePreview) {
            console.log('❌ No filePreview available');
            return;
        }

        console.log('🔍 DEBUG: updatePreviewData called with:', {
            isPDF: filePreview.isPDF,
            hasHeaders: !!filePreview.headers,
            hasPreviewRows: !!filePreview.previewRows,
            previewRowsCount: filePreview.previewRows?.length,
            headerRowIndex,
            dataStartRowIndex
        });

        let headers = [];
        let dataRows = [];

        // Check for new backend format first (headers + previewData)
        if (filePreview.headers && filePreview.previewData) {
            // New backend format - headers and previewData are separate
            headers = filePreview.headers;
            dataRows = filePreview.previewData; // Take all rows
            console.log('🔍 DEBUG: New format - headers:', headers);
            console.log('🔍 DEBUG: New format - dataRows count:', dataRows.length);
        } else if (filePreview.isPDF && filePreview.headers) {
            // For PDF files, headers are directly extracted
            headers = filePreview.headers;

            // For PDFs, previewRows contains all the data including headers
            // So we need to skip the header row when showing data
            if (filePreview.previewRows && filePreview.previewRows.length > 0) {
                // Skip the header row (index 0) and take all data rows
                dataRows = filePreview.previewRows.slice(1);
                console.log('🔍 DEBUG: PDF - extracted headers:', headers);
                console.log('🔍 DEBUG: PDF - dataRows count:', dataRows.length);
            }
        } else if (filePreview.previewRows && filePreview.previewRows.length > 0) {
            // For Excel files, extract headers from specified row
            if (headerRowIndex < filePreview.previewRows.length) {
                headers = filePreview.previewRows[headerRowIndex] || [];

                // Extract data rows starting from dataStartRowIndex
                const startIndex = Math.max(dataStartRowIndex, headerRowIndex + 1);
                dataRows = filePreview.previewRows.slice(startIndex);

                console.log('🔍 DEBUG: Excel - headers from row', headerRowIndex, ':', headers);
                console.log('🔍 DEBUG: Excel - dataRows from index', startIndex, 'count:', dataRows.length);
            } else {
                console.log('❌ Header row index', headerRowIndex, 'is out of bounds for', filePreview.previewRows.length, 'rows');
            }
        }

        // Filter out completely empty rows
        dataRows = dataRows.filter(row =>
            row && row.some(cell => cell !== null && cell !== undefined && cell.toString().trim() !== '')
        );

        console.log('🔍 Final preview data:', {
            headersCount: headers.length,
            dataRowsCount: dataRows.length,
            sampleHeaders: headers.slice(0, 3),
            sampleFirstRow: dataRows[0]?.slice(0, 3),
            allDataSample: dataRows.slice(0, 2)
        });

        setPreviewData({ headers, dataRows });
    };

    const handleFieldMapping = (fieldKey, columnIndex) => {
        const newMappings = { ...fieldMappings };
        
        if (columnIndex === '' || columnIndex === null) {
            delete newMappings[fieldKey];
        } else {
            // Remove this column from other mappings
            Object.keys(newMappings).forEach(key => {
                if (newMappings[key] === parseInt(columnIndex)) {
                    delete newMappings[key];
                }
            });
            
            newMappings[fieldKey] = parseInt(columnIndex);
            
            // Date formats are auto-detected from backend field suggestions
        }
        
        setFieldMappings(newMappings);
    };

    // Date format selection removed - formats are now auto-detected by backend

    const handleHeaderRowChange = (rowIndex) => {
        const newHeaderRowIndex = parseInt(rowIndex);
        setHeaderRowIndex(newHeaderRowIndex);

        if (filePreview.isPDF) {
            // For PDF files, adjust data start index based on selection
            if (newHeaderRowIndex === 0) {
                // Using extracted headers, data starts from first preview row
                setDataStartRowIndex(0);
            } else {
                // Using a specific row as headers, data starts from next row
                setDataStartRowIndex(newHeaderRowIndex); // This will be adjusted in updatePreviewData
            }
        } else {
            // For Excel files, standard logic
            setDataStartRowIndex(newHeaderRowIndex + 1);
        }

        updatePreviewData();
    };

    const generateFieldSuggestions = (headers) => {
        const suggestions = {};

        headers.forEach((header, colIndex) => {
            if (!header || header.trim() === '') return;

            const headerLower = header.toLowerCase().trim();
            let suggestion = null;

            // Date field patterns
            if (headerLower.includes('date') || headerLower.includes('txn date') || headerLower.includes('transaction date')) {
                suggestion = { fieldName: 'transactionDate', confidence: 0.95, reason: 'Header contains date' };
            }
            // Description/Narration patterns
            else if (headerLower.includes('description') || headerLower.includes('narration') ||
                     headerLower.includes('particulars') || headerLower.includes('details') ||
                     headerLower.includes('remarks') || headerLower.includes('remark') ||
                     (headerLower.includes('transaction') && !headerLower.includes('amount') && !headerLower.includes('date'))) {
                suggestion = { fieldName: 'description', confidence: 0.9, reason: 'Header suggests description' };
            }
            // Amount field patterns - prioritize specific debit/credit over generic amount
            else if (headerLower.includes('debit') || headerLower.includes('withdrawal') || headerLower.includes('dr ') || headerLower === 'dr') {
                suggestion = { fieldName: 'debitAmount', confidence: 0.95, reason: 'Header suggests debit amount' };
            }
            else if (headerLower.includes('credit') || headerLower.includes('deposit') || headerLower.includes('cr ') || headerLower === 'cr') {
                suggestion = { fieldName: 'creditAmount', confidence: 0.95, reason: 'Header suggests credit amount' };
            }
            else if (headerLower.includes('amount') && !headerLower.includes('balance')) {
                // For PDFs and unified amount columns, suggest 'amount' instead of specific debit/credit
                if (filePreview?.isPDF || headerLower === 'amount') {
                    suggestion = { fieldName: 'amount', confidence: 0.8, reason: 'Header suggests unified amount column (PDF format)' };
                } else {
                    // Traditional Excel approach - default to debitAmount if we don't already have one
                    if (!suggestions.debitAmount) {
                        suggestion = { fieldName: 'debitAmount', confidence: 0.7, reason: 'Header contains amount' };
                    }
                }
            }
            // Transaction Type field patterns
            else if (headerLower.includes('type') || headerLower.includes('cr/dr') || headerLower.includes('credit/debit') ||
                     headerLower === 'cr' || headerLower === 'dr' || headerLower.includes('transaction type')) {
                suggestion = { fieldName: 'transactionType', confidence: 0.9, reason: 'Header suggests transaction type indicator' };
            }
            // Reference field patterns
            else if (headerLower.includes('reference') || headerLower.includes('ref') ||
                     headerLower.includes('cheque') || headerLower.includes('check') ||
                     headerLower.includes('transaction id') || headerLower.includes('txn id')) {
                suggestion = { fieldName: 'referenceNumber', confidence: 0.8, reason: 'Header suggests reference' };
            }

            if (suggestion) {
                suggestion.columnIndex = colIndex;
                // Only overwrite if this suggestion has higher confidence
                if (!suggestions[suggestion.fieldName] || suggestions[suggestion.fieldName].confidence < suggestion.confidence) {
                    suggestions[suggestion.fieldName] = suggestion;
                }
            }
        });

        return suggestions;
    };

    const handleAutoDetect = () => {
        console.log('🔍 AUTO-DETECT: Starting auto-detection...');
        setAutoDetecting(true);

        if (!filePreview) {
            console.log('❌ AUTO-DETECT: No filePreview available');
            setAutoDetecting(false);
            return;
        }

        let currentHeaders = [];

        if (filePreview.isPDF && filePreview.headers) {
            // For PDF files, use the extracted headers directly
            currentHeaders = filePreview.headers;
            console.log('🔍 AUTO-DETECT: Using PDF headers:', currentHeaders);
        } else if (filePreview.previewRows) {
            // For Excel files, use the selected header row
            if (headerRowIndex >= filePreview.previewRows.length) {
                console.log('❌ AUTO-DETECT: Invalid header row index:', headerRowIndex, 'max:', filePreview.previewRows.length);
                setAutoDetecting(false);
                return;
            }
            currentHeaders = filePreview.previewRows[headerRowIndex];
            console.log('🔍 AUTO-DETECT: Using Excel headers from row', headerRowIndex, ':', currentHeaders);
        } else {
            console.log('❌ AUTO-DETECT: No preview rows available');
            setAutoDetecting(false);
            return;
        }

        if (!currentHeaders || currentHeaders.length === 0) {
            console.log('❌ AUTO-DETECT: No headers found');
            setAutoDetecting(false);
            return;
        }

        // Generate suggestions based on current header row
        const fieldSuggestions = generateFieldSuggestions(currentHeaders);
        console.log('🔍 AUTO-DETECT: Generated suggestions:', fieldSuggestions);

        const autoMappings = {};
        const autoDateFormats = {};

        Object.values(fieldSuggestions).forEach(suggestion => {
            console.log('🔍 AUTO-DETECT: Evaluating suggestion:', suggestion);

            if (suggestion.confidence > 0.5) {
                autoMappings[suggestion.fieldName] = suggestion.columnIndex;
                console.log('✅ AUTO-DETECT: Mapped', suggestion.fieldName, 'to column', suggestion.columnIndex);

                // Set default date formats for date fields
                if (suggestion.fieldName.includes('Date')) {
                    // Check if we already have a detected format from backend
                    const backendSuggestion = filePreview?.fieldSuggestions &&
                        Object.values(filePreview.fieldSuggestions).find(s => s.fieldName === suggestion.fieldName);

                    if (backendSuggestion && backendSuggestion.detectedDateFormat) {
                        autoDateFormats[suggestion.fieldName] = backendSuggestion.detectedDateFormat;
                        console.log('📅 AUTO-DETECT: Using backend date format:', backendSuggestion.detectedDateFormat);
                    } else {
                        // Default fallback format (removed bank-specific logic)
                        autoDateFormats[suggestion.fieldName] = 'dd/MM/yyyy';
                        console.log('📅 AUTO-DETECT: Using default date format: dd/MM/yyyy');
                    }
                }
            } else {
                console.log('❌ AUTO-DETECT: Skipping low confidence suggestion:', suggestion.fieldName, suggestion.confidence);
            }
        });

        console.log('🔍 AUTO-DETECT: Final mappings:', autoMappings);
        console.log('🔍 AUTO-DETECT: Final date formats:', autoDateFormats);

        // Update state
        setFieldMappings(autoMappings);

        // Merge with existing date formats to preserve backend-detected formats
        setAutoDetectedDateFormats(prev => {
            const merged = {...prev, ...autoDateFormats};
            console.log('🔍 AUTO-DETECT: Merged date formats:', merged);
            return merged;
        });

        // Force update preview data
        setTimeout(() => {
            updatePreviewData();
            setAutoDetecting(false);
            console.log('✅ AUTO-DETECT: Auto-detection completed successfully');
        }, 100);
    };

    const handleConfirm = async () => {
        // Ensure we have date formats for all date fields
        const finalDateFormats = {...autoDetectedDateFormats};
        
        // Add default date formats for any date fields that don't have formats
        Object.keys(fieldMappings).forEach(fieldName => {
            if (fieldName.includes('Date') && !finalDateFormats[fieldName]) {
                finalDateFormats[fieldName] = 'dd/MM/yyyy'; // Generic fallback format
            }
        });
        
        const columnMapping = {
            templateName: templateName || `${accountInfo?.name || 'Account'} Mapping`,
            fieldMappings,
            dateFormats: finalDateFormats,
            headerRowIndex,
            dataStartRowIndex,
            saveAsTemplate: saveAsTemplate // Use actual checkbox state
        };
        
        console.log('🔍 DEBUG: Final column mapping being sent to backend:', columnMapping);
        console.log('🔍 DEBUG: saveAsTemplate checkbox state:', saveAsTemplate);
        console.log('🔍 DEBUG: Field mappings detail:');
        Object.entries(fieldMappings).forEach(([field, columnIndex]) => {
            const headerName = previewData.headers?.[columnIndex] || 'Unknown';
            const sampleData = previewData.dataRows?.[0]?.[columnIndex] || 'No data';
            console.log(`  ${field} -> Column ${columnIndex} (${headerName}): ${sampleData}`);
        });
        
        // If saveAsTemplate is enabled, save the mapping to backend
        if (saveAsTemplate && templateName) {
            try {
                console.log('🔍 DEBUG: Saving column mapping template:', columnMapping);
                // Import columnMappingAPI
                const { columnMappingAPI } = await import('../../services/api');
                
                // Create or update the column mapping template
                await columnMappingAPI.createMapping(columnMapping);
                console.log('✅ DEBUG: Column mapping template saved successfully');
            } catch (error) {
                console.error('❌ DEBUG: Failed to save column mapping template:', error);
                // Don't block upload on template save failure
            }
        }
        
        onConfirm(columnMapping);
    };

    const getColumnOptions = () => {
        if (!previewData.headers) return [];
        
        return previewData.headers.map((header, index) => ({
            value: index,
            label: `Column ${index + 1}: ${header || '(Empty)'}`,
            isEmpty: !header || header.toString().trim() === ''
        })).filter(option => !option.isEmpty);
    };

    const getFieldSuggestion = (fieldKey) => {
        if (!filePreview?.fieldSuggestions) return null;

        const suggestion = Object.values(filePreview.fieldSuggestions)
            .find(s => s.fieldName === fieldKey);

        return suggestion;
    };

    if (!isOpen || !filePreview) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full mx-4 max-h-[90vh] overflow-y-auto transform transition-all duration-300" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50 rounded-t-2xl">
                    <h2 className="text-xl font-bold text-gray-800">Map File Columns to Transaction Fields</h2>
                    <button 
                        className="text-gray-500 hover:text-gray-700 transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200"
                        onClick={onClose}
                    >
                        ×
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* File Info */}
                    <div className="bg-gray-50 p-4 rounded-lg border">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">📄 {filePreview.fileName}</h3>
                        <p className="text-gray-600">{filePreview.totalRows} rows, {filePreview.totalColumns} columns</p>
                        {accountInfo && (
                            <p className="text-gray-600 mt-1">
                                <strong>Target Account:</strong> {accountInfo.name} 
                                {accountInfo.bankName && ` (${accountInfo.bankName})`}
                            </p>
                        )}
                    </div>

                    {/* Header Row Selection */}
                    <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">Header Row (contains column names):</label>
                        <select 
                            value={headerRowIndex} 
                            onChange={(e) => handleHeaderRowChange(e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            {filePreview.isPDF ? (
                                // For PDF files, show actual preview rows plus header option
                                [
                                    <option key="header" value={0}>Row 1: Headers ({filePreview.headers?.join(', ') || 'PDF extracted'})</option>,
                                    ...(filePreview.previewRows?.slice(0, 30).map((row, index) => (
                                        <option key={index + 1} value={index + 1}>
                                            Row {index + 2}: {row.slice(0, 6).join(' | ')}...
                                        </option>
                                    )) || [])
                                ]
                            ) : (
                                filePreview.previewRows?.slice(0, 30).map((row, index) => (
                                    <option key={index} value={index}>
                                        Row {index + 1}: {row.slice(0, 8).join(' | ')}...
                                    </option>
                                ))
                            )}
                        </select>
                    </div>

                    {/* Auto-detect button */}
                    <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <button
                            type="button"
                            className={`px-5 py-2 rounded-lg transition-colors mb-2 flex items-center justify-center mx-auto gap-2 ${
                                autoDetecting
                                    ? 'bg-gray-400 text-white cursor-not-allowed'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                            }`}
                            onClick={handleAutoDetect}
                            disabled={autoDetecting}
                        >
                            {autoDetecting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Detecting...
                                </>
                            ) : (
                                <>🎯 Auto-Detect Mappings</>
                            )}
                        </button>
                        <p className="text-sm text-gray-600">
                            {autoDetecting
                                ? 'Analyzing column headers and patterns...'
                                : 'Automatically map common column patterns'
                            }
                        </p>
                    </div>

                    {/* Amount Mapping Approach Selector */}
                    <div className="bg-gray-50 p-4 rounded-lg border space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-lg font-semibold text-gray-800">Amount Field Approach</h4>
                            {/* Show current approach indicator */}
                            {availableFields.some(f => f.key === 'amount') && (
                                <div className="text-sm bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
                                    📊 Unified amount mapping (PDF style)
                                </div>
                            )}
                            {availableFields.some(f => f.key === 'debitAmount') && (
                                <div className="text-sm bg-green-100 text-green-800 px-3 py-1 rounded-full">
                                    📋 Separate amount columns (Excel style)
                                </div>
                            )}
                        </div>

                        <div className="flex gap-6">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="amountApproach"
                                    checked={forceAmountApproach === 'unified'}
                                    onChange={() => setForceAmountApproach('unified')}
                                    className="text-blue-600"
                                />
                                <span className="text-sm">📊 Unified amount + DR/CR</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="amountApproach"
                                    checked={forceAmountApproach === 'separate'}
                                    onChange={() => setForceAmountApproach('separate')}
                                    className="text-blue-600"
                                />
                                <span className="text-sm">📋 Separate debit/credit</span>
                            </label>
                        </div>
                    </div>

                    {/* Column Mappings */}
                    <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-800">Field Mappings</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse border border-gray-300 bg-white rounded-lg">
                                <thead>
                                    <tr className="bg-gray-100">
                                        <th className="border border-gray-300 p-3 text-left font-semibold text-gray-700">Field</th>
                                        <th className="border border-gray-300 p-3 text-left font-semibold text-gray-700">Excel Column</th>
                                        <th className="border border-gray-300 p-3 text-left font-semibold text-gray-700">Sample Data</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {availableFields.map(field => {
                                        const suggestion = getFieldSuggestion(field.key);
                                        const currentMapping = fieldMappings[field.key];
                                        
                                        return (
                                            <tr key={field.key} className="hover:bg-gray-50">
                                                <td className="border border-gray-300 p-3">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <label className="font-medium text-gray-800">{field.label}</label>
                                                            {field.tooltip && (
                                                                <div className="relative group">
                                                                    <span className="text-blue-500 cursor-help">ℹ️</span>
                                                                    <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
                                                                        {field.tooltip}
                                                                        <div className="absolute top-full left-2 border-4 border-transparent border-t-gray-800"></div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        {suggestion && (
                                                            <div className="text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                                                                💡 Suggested ({Math.round(suggestion.confidence * 100)}%)
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                
                                                <td className="border border-gray-300 p-3">
                                                    <div className="space-y-2">
                                                        <select
                                                            value={currentMapping !== undefined ? currentMapping : ''}
                                                            onChange={(e) => handleFieldMapping(field.key, e.target.value === '' ? undefined : parseInt(e.target.value))}
                                                            className={`w-full p-2 border rounded ${field.required && currentMapping === undefined ? 'border-red-500' : 'border-gray-300'} focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
                                                        >
                                                            <option value="">-- Select Column --</option>
                                                            {getColumnOptions().map(option => (
                                                                <option key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        
                                                        {/* Auto-Detected Date Format Display */}
                                                        {field.key.includes('Date') && currentMapping !== undefined && (() => {
                                                            const suggestion = filePreview?.fieldSuggestions && Object.values(filePreview.fieldSuggestions).find(s => s.fieldName === field.key);
                                                            const detectedFormat = suggestion?.detectedDateFormat;
                                                            const confidence = suggestion?.formatConfidence;
                                                            
                                                            if (detectedFormat) {
                                                                return (
                                                                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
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
                                                            } else if (suggestion && detectedFormat === 'dd/MM/yyyy' && confidence && confidence < 0.5) {
                                                                return (
                                                                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                                                                        <div className="text-yellow-700">📅 dd/MM/yyyy (fallback)</div>
                                                                        <div className="text-xs text-yellow-600 mt-1">Using default format</div>
                                                                    </div>
                                                                );
                                                            } else if (suggestion && detectedFormat) {
                                                                // Show detected format without "could not detect" message
                                                                return (
                                                                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm">
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="text-blue-700 font-medium">📅 {detectedFormat}</span>
                                                                            {confidence && confidence > 0 && (
                                                                                <span className={`text-xs px-2 py-1 rounded ${confidence > 0.8 ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                                                                    {Math.round(confidence * 100)}% confidence
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <div className="text-xs text-blue-600 mt-1">Detected format</div>
                                                                    </div>
                                                                );
                                                            } else {
                                                                // Don't show fallback message if backend hasn't provided a suggestion
                                                                return null;
                                                            }
                                                        })()}
                                                    </div>
                                                </td>
                                                
                                                <td className="border border-gray-300 p-3">
                                                    {currentMapping !== undefined && previewData.dataRows ? (
                                                        <div className="text-sm text-gray-600 max-w-xs overflow-hidden">
                                                            <strong>Sample:</strong><br/>
                                                            {(() => {
                                                                const sampleData = previewData.dataRows
                                                                    .map(row => row[currentMapping])
                                                                    .filter(val => val && val.toString().trim())
                                                                    .slice(0, 3);
                                                                
                                                                // Check if this is the description field and if sample data looks like timestamps
                                                                const isDescriptionField = field.field === 'description';
                                                                const looksLikeTimestamps = isDescriptionField && sampleData.length > 0 && 
                                                                    sampleData.every(val => {
                                                                        const trimmedVal = val.toString().trim();
                                                                        // Check if value matches HH:mm:ss pattern
                                                                        return /^\d{1,2}:\d{2}:\d{2}$/.test(trimmedVal);
                                                                    });
                                                                
                                                                return (
                                                                    <div>
                                                                        {sampleData.map((val, idx) => (
                                                                            <div key={idx} className="truncate">{val}</div>
                                                                        ))}
                                                                        
                                                                        {looksLikeTimestamps && (
                                                                            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs">
                                                                                <div className="text-red-700 font-medium">⚠️ Warning</div>
                                                                                <div className="text-red-600 mt-1">
                                                                                    This column appears to contain only timestamps. 
                                                                                    For transaction descriptions, please select a column with 
                                                                                    transaction details like "UPI-Merchant" or "NEFT Transfer".
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })()}
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400 text-sm">Select a column to see samples</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Preview Mapped Data Table Only */}
                    <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-800">Preview Mapped Data</h4>

                        {Object.keys(fieldMappings).length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse border border-gray-300 bg-white rounded-lg">
                                    <thead>
                                        <tr className="bg-gray-100">
                                            {availableFields
                                                .filter(field => fieldMappings[field.key] !== undefined && fieldMappings[field.key] !== null && fieldMappings[field.key] !== "")
                                                .map(field => (
                                                    <th key={field.key} className="border border-gray-300 p-3 text-left font-semibold text-gray-700">
                                                        {field.label.replace(' *', '')}
                                                    </th>
                                                ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {previewData.dataRows && previewData.dataRows.length > 0 ? (
                                            previewData.dataRows.map((row, rowIndex) => (
                                                <tr key={rowIndex} className="hover:bg-gray-50">
                                                    {availableFields
                                                        .filter(field => fieldMappings[field.key] !== undefined && fieldMappings[field.key] !== null && fieldMappings[field.key] !== "")
                                                        .map(field => {
                                                            const columnIndex = fieldMappings[field.key];
                                                            const cellValue = row && row[columnIndex] !== undefined ? row[columnIndex] : '';
                                                            return (
                                                                <td key={field.key} className="border border-gray-300 p-3 text-sm text-gray-600">
                                                                    {cellValue?.toString().trim() || '-'}
                                                                </td>
                                                            );
                                                        })}
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={Object.keys(fieldMappings).length} className="border border-gray-300 p-6 text-center text-gray-500">
                                                    {filePreview?.previewRows?.length > 0
                                                        ? `No data rows found starting from row ${dataStartRowIndex}. Try adjusting the header row selection.`
                                                        : 'No preview data available. Please check your file format.'
                                                    }
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="bg-gray-50 p-6 rounded-lg border text-center text-gray-500">
                                Complete the field mappings above to see a preview of your data
                            </div>
                        )}
                    </div>

                    {/* Template Options */}
                    <div className="template-section">
                        <div className="checkbox-group">
                            <input
                                type="checkbox"
                                id="saveAsTemplate"
                                checked={saveAsTemplate}
                                onChange={(e) => setSaveAsTemplate(e.target.checked)}
                            />
                            <label htmlFor="saveAsTemplate">Save as reusable template</label>
                        </div>
                        
                        {saveAsTemplate && (
                            <div className="form-group">
                                <label>Template Name:</label>
                                <input
                                    type="text"
                                    value={templateName}
                                    onChange={(e) => setTemplateName(e.target.value)}
                                    placeholder={`${accountInfo?.bankName || 'Bank'} Statement Template`}
                                />
                            </div>
                        )}
                    </div>

                    {/* Validation Messages */}
                    {!mappingComplete && (
                        <div className="validation-message error">
                            ⚠️ Required mappings missing:
                            {!fieldMappings.transactionDate && ' Transaction Date'}
                            {!fieldMappings.description && ' Description'}
                            {!fieldMappings.debitAmount && !fieldMappings.creditAmount &&
                             !(fieldMappings.amount && fieldMappings.transactionType) &&
                             ' Amount field (either separate Debit/Credit columns OR combined Amount + Transaction Type)'}
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={!mappingComplete}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Confirm Mapping & Upload
                    </button>
                </div>

            </div>
        </div>
    );
};

export default ColumnMappingModal;