import React, { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { transactionAPI, columnMappingAPI, accountAPI, handleApiError } from '../../services/api';
import AccountSelector from '../AccountSelector';
import ColumnMappingModal from './ColumnMappingModal';

/**
 * Simplified Upload Modal for Bank Statement Import
 * 
 * Flow:
 * 1. Select file and account
 * 2. Generate Excel preview and auto-detect columns
 * 3. Configure column mapping
 * 4. Upload with mapping configuration
 */
const SimplifiedUploadModal = ({ isOpen, onClose, onUploadSuccess }) => {

    // Core upload flow states
    const [currentStep, setCurrentStep] = useState('file-selection'); // 'file-selection' | 'column-mapping' | 'uploading'

    // Account management
    const [accounts, setAccounts] = useState([]);
    const [accountsLoading, setAccountsLoading] = useState(false);

    // File and account selection
    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedAccountId, setSelectedAccountId] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState(null);
    
    // Excel analysis and mapping
    const [excelPreview, setExcelPreview] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [columnMapping, setColumnMapping] = useState(null);
    
    // Upload progress
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState('');
    
    const fileInputRef = useRef(null);

    // Fetch accounts when modal opens (to pick up newly created accounts)
    const fetchAccounts = async () => {
        try {
            setAccountsLoading(true);
            console.log('🔄 SimplifiedUploadModal: Fetching latest accounts...');
            const response = await accountAPI.getAllAccounts();
            setAccounts(response.data || []);
            console.log('✅ SimplifiedUploadModal: Fetched', response.data?.length || 0, 'accounts');
        } catch (error) {
            console.error('❌ SimplifiedUploadModal: Failed to fetch accounts:', error);
            setAccounts([]);
        } finally {
            setAccountsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            console.log('🔄 SimplifiedUploadModal: Modal opened, fetching latest accounts');
            fetchAccounts();
        }
    }, [isOpen]);

    /**
     * Handle file selection and validation
     */
    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        setError('');
        
        if (!file) return;
        
        // Validate file type
        const isValidFile = file.name.toLowerCase().endsWith('.xls') ||
                           file.name.toLowerCase().endsWith('.xlsx') ||
                           file.name.toLowerCase().endsWith('.pdf');

        if (!isValidFile) {
            setError('Please select a valid file (.xls, .xlsx, or .pdf)');
            return;
        }
        
        setSelectedFile(file);
        // Reset preview state when new file is selected
        setExcelPreview(null);
        console.log('🔍 DEBUG: File selected, will auto-analyze when account is also selected');
        
        // Auto-trigger analysis if account is already selected
        if (selectedAccountId) {
            console.log('🔍 DEBUG: Account already selected, auto-starting analysis...');
            setTimeout(() => analyzeExcelFile(file), 100);
        }
    };

    /**
     * Handle account selection
     */
    const handleAccountSelect = (accountId, account) => {
        console.log('🔍 [SimplifiedUploadModal] Received account selection:');
        console.log('  - Account ID received:', accountId, '(type:', typeof accountId, ')');
        console.log('  - Account object received:', account ? {
            id: account.id,
            name: account.name,
            bankName: account.bankName,
            accountNumber: account.accountNumber
        } : 'NULL');
        
        // Check for consistency
        if (account && account.id !== accountId) {
            console.error('🚨 [SimplifiedUploadModal] CRITICAL MISMATCH:');
            console.error('  - Expected account ID:', accountId);
            console.error('  - Received account object ID:', account.id);
            console.error('  - Account object:', account);
        }
        
        // Validate state synchronization before setting
        if (account && accountId !== null && account.id !== accountId) {
            console.error('🚨 [SimplifiedUploadModal] Refusing to set mismatched state!');
            setError('Account selection error - please refresh and try again');
            return;
        }
        
        setSelectedAccountId(accountId);
        setSelectedAccount(account);
        setError('');
        // Reset preview state when account changes
        setExcelPreview(null);
        
        console.log('🔍 [SimplifiedUploadModal] State updated:');
        console.log('  - selectedAccountId set to:', accountId);
        console.log('  - selectedAccount set to:', account?.name || 'null');
        
        // Final validation that state is consistent
        setTimeout(() => {
            if (selectedAccountId !== accountId || (selectedAccount?.id && selectedAccount.id !== accountId)) {
                console.warn('⚠️ [SimplifiedUploadModal] State inconsistency detected after update!');
            }
        }, 100);
        
        // Auto-trigger analysis if file is already selected
        if (selectedFile) {
            console.log('🔍 [SimplifiedUploadModal] File already selected, auto-starting analysis...');
            setTimeout(() => analyzeExcelFile(selectedFile), 100);
        }
    };

    /**
     * Analyze Excel file structure and detect column patterns
     */
    const analyzeExcelFile = async (file) => {
        console.log('🔍 [SimplifiedUploadModal] Starting Excel analysis:');
        console.log('  - File:', file?.name || 'undefined');
        console.log('  - Current selectedAccountId state:', selectedAccountId, '(type:', typeof selectedAccountId, ')');
        console.log('  - Current selectedAccount state:', selectedAccount ? {
            id: selectedAccount.id,
            name: selectedAccount.name,
            bankName: selectedAccount.bankName
        } : 'null');
        
        setIsAnalyzing(true);
        setError('');
        
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('accountId', selectedAccountId);
            formData.append('previewRowCount', '30'); // Preview first 30 rows
            
            console.log('🔍 [SimplifiedUploadModal] Sending to backend:');
            console.log('  - accountId in FormData:', selectedAccountId);
            console.log('  - FormData entries:', Array.from(formData.entries()));
            
            const response = await transactionAPI.previewExcel(formData);
            setExcelPreview(response.data);
            
        } catch (err) {
            const errorInfo = handleApiError(err);
            setError(`File analysis failed: ${errorInfo.message}`);
            setExcelPreview(null);
        } finally {
            setIsAnalyzing(false);
        }
    };

    /**
     * Proceed to column mapping step
     */
    const proceedToMapping = async () => {
        if (!selectedFile || !selectedAccountId) {
            setError('Please select both file and account before proceeding');
            return;
        }
        
        // Analysis should already be complete since button only shows after analysis
        if (!excelPreview) {
            setError('File analysis not complete. Please try selecting your file again.');
            return;
        }
        
        setCurrentStep('column-mapping');
    };

    /**
     * Handle column mapping confirmation and start upload
     */
    const handleMappingConfirm = async (mappingConfig) => {
        setColumnMapping(mappingConfig);
        setCurrentStep('uploading');
        await uploadWithMapping(mappingConfig);
    };

    /**
     * Upload file with column mapping configuration
     */
    const uploadWithMapping = async (mappingConfig) => {
        setIsUploading(true);
        setUploadProgress(0);
        setError('');

        try {
            // Prepare upload data
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('accountId', selectedAccountId);
            formData.append('columnMapping', JSON.stringify(mappingConfig));

            // Upload with progress tracking
            const response = await transactionAPI.uploadTransactionsWithMapping(
                formData,
                (progressEvent) => {
                    const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(progress);
                }
            );

            // Handle success
            onUploadSuccess(response.data, selectedAccount);
            resetModal();
            onClose();

        } catch (err) {
            const errorInfo = handleApiError(err);
            setError(`Upload failed: ${errorInfo.message}`);
            setCurrentStep('column-mapping'); // Return to mapping step for retry
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    /**
     * Reset modal to initial state
     */
    const resetModal = () => {
        setCurrentStep('file-selection');
        setSelectedFile(null);
        setSelectedAccountId(null);
        setSelectedAccount(null);
        setExcelPreview(null);
        setColumnMapping(null);
        setError('');
        setUploadProgress(0);
        
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    /**
     * Handle modal close with confirmation if upload in progress
     */
    const handleClose = () => {
        if (isUploading) {
            return; // Prevent closing during upload
        }
        resetModal();
        onClose();
    };

    // Don't render if modal is closed
    if (!isOpen) return null;

    return (
        <>
            {/* Main Upload Modal */}
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                    
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50 rounded-t-2xl">
                        <h2 className="text-xl font-bold text-gray-800">
                            Upload Bank Statement
                        </h2>
                        <button 
                            className="text-gray-500 hover:text-gray-700 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200" 
                            onClick={handleClose}
                            disabled={isUploading}
                        >
                            ×
                        </button>
                    </div>

                    {/* Progress Indicator */}
                    <div className="flex justify-center items-center py-6 px-6 space-x-8">
                        {[
                            { key: 'file-selection', label: 'Select File', icon: '📁' },
                            { key: 'column-mapping', label: 'Map Columns', icon: '🗂️' },
                            { key: 'uploading', label: 'Upload', icon: '⬆️' }
                        ].map((step, index) => (
                            <div 
                                key={step.key}
                                className={`flex flex-col items-center space-y-2 ${
                                    currentStep === step.key ? 'text-blue-600' : 
                                    ['file-selection', 'column-mapping', 'uploading'].indexOf(currentStep) > index ? 'text-green-600' : 
                                    'text-gray-400'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg border-2 ${
                                    currentStep === step.key ? 'bg-blue-100 border-blue-600' :
                                    ['file-selection', 'column-mapping', 'uploading'].indexOf(currentStep) > index ? 'bg-green-100 border-green-600' :
                                    'bg-gray-100 border-gray-300'
                                }`}>
                                    {step.icon}
                                </div>
                                <span className="text-sm font-medium">{step.label}</span>
                            </div>
                        ))}
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Step 1: File and Account Selection */}
                        {currentStep === 'file-selection' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-semibold text-gray-800">Select File and Account</h3>
                                
                                {/* Account Selection */}
                                <AccountSelector
                                    selectedAccountId={selectedAccountId}
                                    onAccountSelect={handleAccountSelect}
                                    disabled={isAnalyzing}
                                    accounts={accounts}
                                    loading={accountsLoading}
                                />

                                {/* Last Upload Information */}
                                {selectedAccount && (
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <div className="flex items-start gap-3">
                                            <span className="text-blue-600 text-xl">ℹ️</span>
                                            <div className="flex-1">
                                                <p className="text-blue-800 font-medium">
                                                    {selectedAccount.lastTransactionDate
                                                        ? `Last transactions uploaded: ${format(new Date(selectedAccount.lastTransactionDate), 'dd/MM/yyyy')}`
                                                        : 'No previous transactions uploaded for this account'
                                                    }
                                                </p>
                                                <p className="text-blue-600 text-sm mt-1">
                                                    {selectedAccount.lastTransactionDate
                                                        ? 'Upload newer transactions to avoid duplicates'
                                                        : 'This will be the first file upload for this account'
                                                    }
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* File Selection */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        Bank Statement File <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".xls,.xlsx,.pdf,*"
                                        onChange={handleFileSelect}
                                        disabled={isAnalyzing}
                                        className="w-full p-3 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
                                    />
                                </div>

                                {/* File Analysis Status */}
                                {isAnalyzing && (
                                    <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                                        <div className="flex flex-col">
                                            <span className="text-blue-800 font-medium">Analyzing Excel file structure...</span>
                                            <span className="text-blue-600 text-sm mt-1">Please wait, this may take a moment for large files</span>
                                        </div>
                                    </div>
                                )}

                                {/* File Analysis Results */}
                                {excelPreview && (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                                        <h4 className="text-lg font-semibold text-green-700 mb-4">✅ File Analysis Complete</h4>
                                        <div className="grid grid-cols-3 gap-4 mb-4">
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block">Rows</span>
                                                <span className="text-xl font-bold text-gray-800">{excelPreview.totalRows}</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block">Columns</span>
                                                <span className="text-xl font-bold text-gray-800">{excelPreview.totalColumns || excelPreview.headers?.length || 0}</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block">Detected Fields</span>
                                                <span className="text-xl font-bold text-gray-800">
                                                    {excelPreview.fieldSuggestions ? Object.keys(excelPreview.fieldSuggestions).length : 0}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        {/* Auto-detected fields preview */}
                                        {excelPreview.fieldSuggestions && Object.keys(excelPreview.fieldSuggestions).length > 0 && (
                                            <div>
                                                <p className="font-medium text-gray-700 mb-2">Auto-detected fields:</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {Object.values(excelPreview.fieldSuggestions).map((suggestion, index) => (
                                                        <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                                                            {suggestion.fieldName} ({Math.round(suggestion.confidence * 100)}%)
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Step 2: Upload Progress */}
                        {currentStep === 'uploading' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-semibold text-gray-800">Uploading Transactions</h3>
                                
                                {/* Upload Summary */}
                                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                                    <div className="flex justify-between">
                                        <span className="font-medium">File:</span>
                                        <span className="text-gray-600">{selectedFile?.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-medium">Account:</span>
                                        <span className="text-gray-600">{selectedAccount?.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-medium">Mapping:</span>
                                        <span className="text-gray-600">{columnMapping?.templateName}</span>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                {isUploading && (
                                    <div className="space-y-3">
                                        <div className="w-full bg-gray-200 rounded-full h-3">
                                            <div 
                                                className="bg-blue-600 h-3 rounded-full transition-all duration-300" 
                                                style={{ width: `${uploadProgress}%` }}
                                            />
                                        </div>
                                        <div className="text-center text-gray-600">
                                            Uploading... {uploadProgress}%
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Error Display */}
                        {error && (
                            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                                <span className="text-red-600 text-xl">⚠️</span>
                                <span className="text-red-800">{error}</span>
                            </div>
                        )}
                    </div>

                    {/* Footer Actions */}
                    <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                        {currentStep === 'file-selection' && (
                            <>
                                <button
                                    onClick={handleClose}
                                    disabled={isAnalyzing}
                                    className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                {/* Only show proceed button after analysis is complete */}
                                {excelPreview && !isAnalyzing ? (
                                    <button
                                        onClick={proceedToMapping}
                                        disabled={!selectedFile || !selectedAccountId}
                                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                    >
                                        Proceed to Column Mapping
                                    </button>
                                ) : (
                                    <div className="px-6 py-2 bg-gray-100 text-gray-500 rounded-lg">
                                        {!selectedFile || !selectedAccountId 
                                            ? 'Select file and account to continue'
                                            : isAnalyzing 
                                                ? 'Analyzing file...'
                                                : 'Ready to analyze'
                                        }
                                    </div>
                                )}
                            </>
                        )}
                        
                        {currentStep === 'uploading' && (
                            <button
                                onClick={handleClose}
                                disabled={isUploading}
                                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                            >
                                {isUploading ? `Uploading... ${uploadProgress}%` : 'Close'}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Column Mapping Configuration Modal */}
            <ColumnMappingModal
                isOpen={currentStep === 'column-mapping'}
                onClose={() => setCurrentStep('file-selection')}
                onConfirm={handleMappingConfirm}
                excelPreview={excelPreview}
                accountInfo={selectedAccount}
            />
        </>
    );
};

export default SimplifiedUploadModal;