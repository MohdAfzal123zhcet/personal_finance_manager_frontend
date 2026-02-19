import React, { useState, useRef, useEffect } from 'react';
import { transactionAPI, columnMappingAPI, handleApiError } from '../../services/api';
import AccountSelector from '../AccountSelector';
import ColumnMappingModal from './ColumnMappingModal';
import PDFPasswordModal from '../PDFPasswordModal';

const EnhancedUploadModal = ({ isOpen, onClose, onUploadSuccess, accounts = null, accountsLoading = false }) => {

    console.log('🔍 DEBUG: EnhancedUploadModal rendered with isOpen:', isOpen);

    // Upload flow states
    const [currentStep, setCurrentStep] = useState('file-selection'); // 'file-selection' | 'column-mapping' | 'uploading'
    const [forceRefreshAccounts, setForceRefreshAccounts] = useState(false);
    
    // File and account selection
    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedAccountId, setSelectedAccountId] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState(null);
    
    // Excel preview and mapping
    const [excelPreview, setExcelPreview] = useState(null);
    const [loadingPreview, setLoadingPreview] = useState(false);
    const [columnMapping, setColumnMapping] = useState(null);
    const [defaultMapping, setDefaultMapping] = useState(null);
    const [loadingDefaultMapping, setLoadingDefaultMapping] = useState(false);
    
    // Upload state
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState('');

    // PDF specific state
    const [showPDFPasswordModal, setShowPDFPasswordModal] = useState(false);
    const [pdfPasswordError, setPdfPasswordError] = useState('');
    const [isPDFFile, setIsPDFFile] = useState(false);
    const [isImageFile, setIsImageFile] = useState(false);
    const [pdfPassword, setPdfPassword] = useState(''); // Store the successful PDF password

    const fileInputRef = useRef(null);

    const steps = [
        { key: 'file-selection', label: 'Select File & Account', icon: '📁' },
        { key: 'column-mapping', label: 'Map Columns', icon: '🗂️' },
        { key: 'uploading', label: 'Upload', icon: '⬆️' }
    ];

    // Handle modal opening - refresh accounts when modal opens
    useEffect(() => {
        if (isOpen) {
            console.log('🔄 EnhancedUploadModal: Modal opened, refreshing accounts');
            setForceRefreshAccounts(prev => !prev); // Toggle to trigger refresh
        }
    }, [isOpen]);

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        setError('');
        
        if (file) {
            const fileName = file.name.toLowerCase();
            const isValidFile = fileName.endsWith('.xls') || fileName.endsWith('.xlsx') ||
                fileName.endsWith('.pdf') || fileName.endsWith('.jpg') ||
                fileName.endsWith('.jpeg') || fileName.endsWith('.png');
            if (isValidFile) {
                setSelectedFile(file);
                setIsPDFFile(fileName.endsWith('.pdf'));
                setIsImageFile(fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png'));
                // Reset preview state when new file is selected
                setExcelPreview(null);
                console.log('🔍 DEBUG: File selected, will auto-analyze when account is also selected');

                // Auto-trigger analysis if account is already selected
                if (selectedAccountId) {
                    console.log('🔍 DEBUG: Account already selected, auto-starting analysis...');
                    setTimeout(() => generateFilePreview(file), 100);
                }
            } else {
                setError('Please select a valid file (.xls, .xlsx, .pdf, .jpg, .jpeg, or .png)');
                setSelectedFile(null);
                setExcelPreview(null);
            }
        }
    };

    const handleAccountSelect = async (accountId, account) => {
        console.log('🔍 [EnhancedUploadModal] Received account selection:');
        console.log('  - Account ID received:', accountId, '(type:', typeof accountId, ')');
        console.log('  - Account object received:', account ? {
            id: account.id,
            name: account.name,
            bankName: account.bankName,
            accountNumber: account.accountNumber
        } : 'NULL');
        
        // Check for consistency
        if (account && account.id !== accountId) {
            console.error('🚨 [EnhancedUploadModal] CRITICAL MISMATCH:');
            console.error('  - Expected account ID:', accountId);
            console.error('  - Received account object ID:', account.id);
            console.error('  - Account object:', account);
        }
        
        setSelectedAccountId(accountId);
        setSelectedAccount(account);
        setError('');
        // Reset preview state when account changes
        setExcelPreview(null);
        
        console.log('🔍 [EnhancedUploadModal] State updated:');
        console.log('  - selectedAccountId set to:', accountId);
        console.log('  - selectedAccount set to:', account?.name || 'null');
        
        // Load default mapping for the selected account
        if (accountId) {
            console.log('🔍 [EnhancedUploadModal] Loading default mapping for account ID:', accountId);
            await loadDefaultMappingForAccount(accountId);
        }
        
        // Auto-trigger analysis if file is already selected
        if (selectedFile) {
            console.log('🔍 [EnhancedUploadModal] File already selected, auto-starting analysis...');
            setTimeout(() => generateFilePreview(selectedFile), 100);
        }
    };

    const findBestMatchingTemplate = (excelPreview, availableTemplates) => {
        if (!excelPreview || !excelPreview.headers || !availableTemplates || availableTemplates.length === 0) {
            return null;
        }

        const previewHeaders = excelPreview.headers.map(h => h ? h.toLowerCase().trim() : '');
        let bestMatch = null;
        let bestScore = 0;

        console.log('🔍 DEBUG: Preview headers:', previewHeaders);
        console.log('🔍 DEBUG: Available templates:', availableTemplates.length);

        for (const template of availableTemplates) {
            if (!template.fieldMappings) continue;

            let score = 0;
            let possibleMatches = 0;

            // Check how many template fields can be matched with preview headers
            Object.entries(template.fieldMappings).forEach(([fieldName, columnIndex]) => {
                if (typeof columnIndex === 'number' && columnIndex < previewHeaders.length) {
                    const headerAtIndex = previewHeaders[columnIndex];
                    possibleMatches++;

                    // Score based on common field patterns
                    if (fieldName === 'transactionDate' && 
                        (headerAtIndex.includes('date') || headerAtIndex.includes('txn'))) {
                        score += 3;
                    } else if (fieldName === 'description' && 
                               (headerAtIndex.includes('narration') || headerAtIndex.includes('description') || 
                                headerAtIndex.includes('details') || headerAtIndex.includes('particulars'))) {
                        score += 3;
                    } else if (fieldName === 'debitAmount' && 
                               (headerAtIndex.includes('debit') || headerAtIndex.includes('withdrawal'))) {
                        score += 2;
                    } else if (fieldName === 'creditAmount' && 
                               (headerAtIndex.includes('credit') || headerAtIndex.includes('deposit'))) {
                        score += 2;
                    }
                }
            });

            // Normalize score by possible matches to handle templates with different field counts
            const normalizedScore = possibleMatches > 0 ? score / possibleMatches : 0;
            
            console.log(`🔍 DEBUG: Template "${template.templateName}" score: ${score}/${possibleMatches} = ${normalizedScore}`);

            if (normalizedScore > bestScore && score > 0) {
                bestScore = normalizedScore;
                bestMatch = template;
            }
        }

        if (bestMatch) {
            console.log(`🔍 DEBUG: Best matching template: "${bestMatch.templateName}" with score ${bestScore}`);
        } else {
            console.log('🔍 DEBUG: No matching template found');
        }

        return bestMatch;
    };

    const loadDefaultMappingForAccount = async (accountId, previewData) => {
        const targetAccountId = accountId || selectedAccountId;
        if (!targetAccountId) return;
        
        // Get the selected account details for filtering
        const currentAccount = selectedAccount;
        if (!currentAccount) {
            console.log('🔍 DEBUG: No account selected for template filtering');
            return;
        }
        
        // Use provided preview data or fall back to state
        const currentPreview = previewData || excelPreview;
        
        setLoadingDefaultMapping(true);
        try {
            // Load all user templates
            console.log('🔍 DEBUG: Loading templates for account:', currentAccount.name, 'Bank:', currentAccount.bankName);
            console.log('🔍 DEBUG: Account object:', currentAccount);
            
            // Check if we have authentication token
            const token = localStorage.getItem('token');
            console.log('🔍 DEBUG: Auth token present:', !!token, token ? 'Length: ' + token.length : 'No token');
            
            const templatesResponse = await columnMappingAPI.getAllMappings();
            console.log('🔍 DEBUG: API Response:', templatesResponse);
            
            if (templatesResponse.data && templatesResponse.data.length > 0) {
                console.log('🔍 DEBUG: Found', templatesResponse.data.length, 'total templates');
                
                // Note: Bank-specific template filtering removed for fully generic approach
                // Users can now select any saved template regardless of bank name
                console.log('🔍 DEBUG: All available user templates:', templatesResponse.data.map(t => ({ id: t.id, name: t.templateName })));
                
                // Use all user templates - no bank-specific filtering
                const availableTemplates = templatesResponse.data;
                
                // If we have a preview, find the best matching template from filtered set
                // BUT skip auto-template selection for PDF files - they should use auto-detection
                if (currentPreview && !isPDFFile) {
                    const bestMatch = findBestMatchingTemplate(currentPreview, availableTemplates);
                    if (bestMatch) {
                        console.log('🔍 DEBUG: Auto-selected bank-specific template for Excel:', bestMatch.templateName);
                        setDefaultMapping(bestMatch);
                        return;
                    }
                } else if (currentPreview && isPDFFile) {
                    console.log('🔍 DEBUG: PDF file detected - skipping template auto-selection, will use auto-detection');
                }
                
                // If no preview or no good match, use the most recent bank-specific template
                // BUT NOT for PDF files - they should always use auto-detection
                if (availableTemplates.length > 0 && !isPDFFile) {
                    const recentTemplate = availableTemplates[0];
                    console.log('🔍 DEBUG: Using most recent template for Excel bank:', recentTemplate.templateName);
                    setDefaultMapping(recentTemplate);
                } else if (isPDFFile) {
                    console.log('🔍 DEBUG: PDF file - not using bank template, will rely on auto-detection');
                    setDefaultMapping(null);
                } else {
                    console.log('🔍 DEBUG: No matching templates found for account');
                    setDefaultMapping(null);
                }
            } else {
                console.log('🔍 DEBUG: No user templates found');
                setDefaultMapping(null);
            }
        } catch (err) {
            console.error('🔍 DEBUG: Failed to load mapping templates:', err);
            console.error('🔍 DEBUG: Error details:', {
                message: err.message,
                status: err.response?.status,
                statusText: err.response?.statusText,
                data: err.response?.data
            });
            setDefaultMapping(null);
            // Don't show error to user - this is optional functionality
        } finally {
            setLoadingDefaultMapping(false);
        }
    };

    const generateFilePreview = async (file, password = null) => {
        console.log('\n🔍 ========== FRONTEND FILE PREVIEW START ========== 🔍');
        console.log('📄 File details:');
        console.log('    📂 Name:', file?.name || 'undefined');
        console.log('    📊 Size:', file?.size || 'undefined', 'bytes');
        console.log('    📋 Type:', file?.type || 'undefined');
        console.log('    🏷️  Last Modified:', file?.lastModified ? new Date(file.lastModified).toISOString() : 'undefined');
        console.log('🔑 Password provided:', password ? 'YES (length: ' + password.length + ')' : 'NO');
        console.log('🏦 Selected Account ID:', selectedAccountId, '(type:', typeof selectedAccountId, ')');

        if (!selectedAccountId) {
            console.log('❌ Account validation failed: No account selected');
            setError('Please select an account first');
            console.log('🔍 ========== FRONTEND FILE PREVIEW FAILED ========== 🔍\n');
            return;
        }
        console.log('✅ Account validation passed');

        setLoadingPreview(true);
        setError('');
        console.log('🔄 Loading state set to true, error cleared');

        try {
            console.log('🔍 Building FormData for API request...');
            const formData = new FormData();
            formData.append('file', file);
            formData.append('accountId', selectedAccountId);
            formData.append('previewRowCount', '30'); // Request 30 preview rows
            console.log('✅ Added file, accountId, and previewRowCount to FormData');

            // Add password for PDF files
            if (password) {
                formData.append('password', password);
                console.log('🔑 Added password to FormData (length: ' + password.length + ')');
            }

            // Log FormData contents for debugging
            console.log('📦 FormData contents:');
            for (let [key, value] of formData.entries()) {
                if (key === 'file') {
                    console.log(`    ${key}: [File] ${value.name} (${value.size} bytes)`);
                } else if (key === 'password') {
                    console.log(`    ${key}: [REDACTED] (length: ${value.length})`);
                } else {
                    console.log(`    ${key}: ${value}`);
                }
            }

            let response;
            let previewData;

            // Handle Image files (JPG/PNG) - Gemini Vision AI
            const fileNameLower = file.name.toLowerCase();
            if (fileNameLower.endsWith('.jpg') || fileNameLower.endsWith('.jpeg') || fileNameLower.endsWith('.png')) {
                console.log('🖼️ Detected image file - using Gemini Vision AI...');
                try {
                    response = await transactionAPI.previewImage(formData);
                    previewData = response.data;
                    previewData.isPDF = true; // Treat like PDF for column mapping flow
                    previewData.isImageAI = true;
                    console.log('✅ Image AI preview successful - found', previewData?.totalRows, 'transactions');
                } catch (imageApiError) {
                    console.log('❌ Image AI preview failed:', imageApiError.message);
                    throw imageApiError;
                }
            }
            // Handle PDF files
            else if (file.name.toLowerCase().endsWith('.pdf')) {
                console.log('📄 Detected PDF file - checking password protection first...');
                
                // First, check if PDF requires password (only if no password provided)
                if (!password) {
                    console.log('🔑 No password provided - checking if PDF is password protected...');
                    try {
                        const passwordCheckData = new FormData();
                        passwordCheckData.append('file', file);
                        
                        const passwordCheckResponse = await transactionAPI.checkPDFPassword(passwordCheckData);
                        console.log('✅ Password check completed:', passwordCheckResponse.data);
                        
                        if (passwordCheckResponse.data && passwordCheckResponse.data.passwordRequired) {
                            console.log('🔒 PDF requires password - showing password modal');
                            setLoadingPreview(false);
                            setShowPDFPasswordModal(true);
                            console.log('🔍 ========== FRONTEND FILE PREVIEW NEEDS PASSWORD ========== 🔍\n');
                            return;
                        } else {
                            console.log('🔓 PDF does not require password - proceeding with preview');
                        }
                    } catch (passwordCheckError) {
                        console.log('⚠️ Password check failed, attempting direct preview:', passwordCheckError.message);
                        // Continue with preview attempt - the password check might not be critical
                    }
                }

                console.log('📄 Proceeding with PDF preview API...');
                console.log('🌐 API endpoint: /api/transactions/preview-pdf');

                try {
                    response = await transactionAPI.previewPDF(formData);
                    console.log('✅ PDF preview API call successful');
                    console.log('📊 Response status:', response.status);
                    console.log('📋 Response data keys:', Object.keys(response.data || {}));

                    previewData = response.data;
                    previewData.isPDF = true;
                    console.log('✅ PDF preview data processed successfully');

                } catch (pdfApiError) {
                    console.log('❌ PDF preview API call failed:');
                    console.log('    🔍 Error type:', pdfApiError.constructor.name);
                    console.log('    📝 Error message:', pdfApiError.message);

                    if (pdfApiError.response) {
                        console.log('    📊 Response status:', pdfApiError.response.status);
                        console.log('    📊 Response statusText:', pdfApiError.response.statusText);
                        console.log('    📋 Response data:', pdfApiError.response.data);
                        console.log('    📋 Response headers:', pdfApiError.response.headers);
                    } else if (pdfApiError.request) {
                        console.log('    📡 Request made but no response received');
                        console.log('    📋 Request details:', pdfApiError.request);
                    } else {
                        console.log('    🔍 Error during request setup:', pdfApiError.message);
                    }
                    throw pdfApiError;
                }

            } else {
                console.log('📊 Detected Excel file - calling previewExcel API...');
                console.log('🌐 API endpoint: /api/transactions/preview-excel');

                // Handle Excel files
                // If we have a default mapping (template), include it in the preview request
                if (defaultMapping && defaultMapping.fieldMappings) {
                    const templateData = {
                        templateName: defaultMapping.templateName,
                        fieldMappings: defaultMapping.fieldMappings,
                        dateFormats: defaultMapping.dateFormats,
                        headerRowIndex: defaultMapping.headerRowIndex || 0,
                        dataStartRowIndex: defaultMapping.dataStartRowIndex || 1
                    };
                    formData.append('templateData', JSON.stringify(templateData));
                    console.log('🏷️  Added template data to request:', defaultMapping.templateName);
                    console.log('    📊 Template details:', templateData);
                }

                response = await transactionAPI.previewExcel(formData);
                previewData = response.data;
                previewData.isPDF = false;
                console.log('✅ Excel preview API call successful');
            }

            console.log('📊 Preview data summary:');
            console.log('    📄 File name:', previewData?.fileName);
            console.log('    🏷️  Headers count:', previewData?.headers?.length || 0);
            console.log('    🏷️  Headers:', previewData?.headers);
            console.log('    📋 Preview rows count:', previewData?.previewRows?.length || 0);
            console.log('    🧠 Field suggestions count:', Object.keys(previewData?.fieldSuggestions || {}).length);
            console.log('    🧠 Field suggestions:', previewData?.fieldSuggestions);
            console.log('    📌 Suggested header rows:', previewData?.suggestedHeaderRows);
            console.log('    🔍 Is PDF:', previewData?.isPDF);

            setExcelPreview(previewData);
            console.log('✅ Preview data set successfully in state');
            console.log('🔍 ========== FRONTEND FILE PREVIEW SUCCESS ========== 🔍\n');

        } catch (err) {
            console.log('❌ Preview generation failed:');
            console.log('    🔍 Error type:', err.constructor.name);
            console.log('    📝 Error message:', err.message);
            console.log('    📚 Error stack:', err.stack);

            const errorInfo = handleApiError(err);
            console.log('📊 Processed error info:');
            console.log('    📝 Message:', errorInfo.message);
            console.log('    📊 Status:', errorInfo.status);
            console.log('    📋 Data:', errorInfo.data);

            // Handle password-protected PDF error (fallback detection)
            if (file.name.toLowerCase().endsWith('.pdf') && !password) {
                console.log('🔍 Analyzing PDF password error (fallback detection)...');

                const errorMessage = err.response?.data?.message || err.message || '';
                const errorDetails = err.response?.data?.details || '';
                const fullErrorText = `${errorMessage} ${errorDetails}`.toLowerCase();
                
                console.log('    📝 Error message to check:', errorMessage);
                console.log('    📝 Error details:', errorDetails);
                console.log('    📋 Full response data:', err.response?.data);

                // Enhanced password detection keywords
                const passwordKeywords = [
                    'password', 'encrypted', 'InvalidPasswordException', 'Cannot decrypt PDF',
                    'passwordprotected', 'decrypt', 'authentication', 'access denied',
                    'invalid password', 'document is encrypted', 'password required',
                    'cannot open pdf', 'pdf is protected', 'security'
                ];
                
                const matchedKeywords = passwordKeywords.filter(keyword =>
                    fullErrorText.includes(keyword.toLowerCase())
                );

                console.log('    🔍 Enhanced password keyword analysis:');
                passwordKeywords.forEach(keyword => {
                    const found = fullErrorText.includes(keyword.toLowerCase());
                    console.log(`        "${keyword}": ${found ? '✅ FOUND' : '❌ NOT FOUND'}`);
                });
                console.log('    🎯 Matched keywords:', matchedKeywords);

                // Also check HTTP status codes that might indicate password issues
                const passwordStatusCodes = [401, 403]; // Unauthorized or Forbidden
                const isPasswordStatusCode = passwordStatusCodes.includes(err.response?.status);
                console.log('    📊 HTTP Status:', err.response?.status, isPasswordStatusCode ? '(may indicate password issue)' : '');

                if (matchedKeywords.length > 0 || isPasswordStatusCode) {
                    console.log('✅ Detected password protection (fallback) - showing password modal');
                    setLoadingPreview(false);
                    setShowPDFPasswordModal(true);
                    setPdfPasswordError('This PDF appears to be password protected. Please enter the password to continue.');
                    console.log('🔍 ========== FRONTEND FILE PREVIEW NEEDS PASSWORD (FALLBACK) ========== 🔍\n');
                    return;
                } else {
                    console.log('❌ Not a password error - treating as generic error');
                }
            }

            console.log('❌ Setting error message:', errorInfo.message);
            setError(`Preview generation failed: ${errorInfo.message}`);
            setExcelPreview(null);
            console.log('🔍 ========== FRONTEND FILE PREVIEW FAILED ========== 🔍\n');

        } finally {
            setLoadingPreview(false);
            console.log('🔄 Loading state set to false');
        }
    };

    const handlePDFPasswordSubmit = async (password) => {
        try {
            setPdfPasswordError('');
            setShowPDFPasswordModal(false);

            // Try to generate preview with the provided password
            await generateFilePreview(selectedFile, password);

            // Store the successful password for later use in mapping
            setPdfPassword(password);

        } catch (error) {
            setPdfPasswordError(error.message || 'Invalid password or preview failed');
            setShowPDFPasswordModal(true);
        }
    };

    const handleProceedToMapping = async () => {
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

    const handleMappingConfirm = async (mappingConfig) => {
        // Include PDF password in mapping config for PDFs
        if (isPDFFile && pdfPassword) {
            mappingConfig.pdfPassword = pdfPassword;
        }

        setColumnMapping(mappingConfig);
        setCurrentStep('uploading');

        // Proceed with upload
        await performUpload(mappingConfig);
    };

    const performUpload = async (mappingConfig) => {
        try {
            setUploading(true);
            setUploadProgress(0);
            setError('');

            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('accountId', selectedAccountId);
            formData.append('columnMapping', JSON.stringify(mappingConfig));

            // Try uploadTransactionsWithMapping first, fallback to regular upload if 403
            console.log('🔍 DEBUG: Attempting upload with mapping...', {
                file: selectedFile.name,
                accountId: selectedAccountId,
                mappingConfig
            });
            console.log('🚀 UPLOAD BACKEND REQUEST: Column Mapping JSON being sent:');
            console.log(JSON.stringify(mappingConfig, null, 2));
            if (mappingConfig.fieldMappings) {
                console.log('🎯 Field Mappings Detail:');
                Object.entries(mappingConfig.fieldMappings).forEach(([field, columnIndex]) => {
                    console.log(`  ${field} -> Column ${columnIndex}`);
                });
            }
            let response;
            try {
                response = await transactionAPI.uploadTransactionsWithMapping(
                    formData,
                    (progressEvent) => {
                        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setUploadProgress(progress);
                    }
                );
            } catch (error) {
                if (error.response?.status === 403) {
                    console.log('🔍 DEBUG: upload-with-mapping returned 403, falling back to regular upload');
                    // Fallback to regular upload API
                    const fallbackFormData = new FormData();
                    fallbackFormData.append('file', selectedFile);
                    fallbackFormData.append('accountId', selectedAccountId);
                    // Add mapping as a parameter for backend to use
                    fallbackFormData.append('useColumnMapping', 'true');
                    fallbackFormData.append('columnMappingConfig', JSON.stringify(mappingConfig));
                    
                    response = await transactionAPI.uploadTransactions(
                        selectedFile,
                        selectedAccountId,
                        (progressEvent) => {
                            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                            setUploadProgress(progress);
                        }
                    );
                } else {
                    throw error;
                }
            }

            // Upload successful
            onUploadSuccess(response.data, selectedAccount);
            
            // Reset and close
            resetForm();
            onClose();

        } catch (err) {
            const errorInfo = handleApiError(err);
            setError(errorInfo.message);
            setCurrentStep('column-mapping'); // Go back to mapping step
        } finally {
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const resetForm = () => {
        setCurrentStep('file-selection');
        setSelectedFile(null);
        setSelectedAccountId(null);
        setSelectedAccount(null);
        setExcelPreview(null);
        setColumnMapping(null);
        setDefaultMapping(null);
        setLoadingDefaultMapping(false);
        setError('');
        setUploadProgress(0);
        setShowPDFPasswordModal(false);
        setPdfPasswordError('');
        setIsPDFFile(false);
        setPdfPassword('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleClose = () => {
        if (!uploading) {
            resetForm();
            onClose();
        }
    };

    const handleBackToFileSelection = () => {
        setCurrentStep('file-selection');
        setError('');
    };

    if (!isOpen) {
        console.log('🔍 DEBUG: EnhancedUploadModal not rendering - isOpen is false');
        return null;
    }
    
    console.log('🔍 DEBUG: EnhancedUploadModal rendering modal content');

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={handleClose}>
                <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto transform transition-all duration-300" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gray-50 rounded-t-2xl">
                        <h2 className="text-xl font-bold text-gray-800">Upload Bank Statement with Column Mapping</h2>
                        <button 
                            className="text-gray-500 hover:text-gray-700 transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200" 
                            onClick={handleClose}
                            disabled={uploading}
                        >
                            ×
                        </button>
                    </div>

                    {/* Progress Steps */}
                    <div className="flex justify-center items-center py-6 px-6 space-x-8">
                        {steps.map((step, index) => (
                            <div 
                                key={step.key}
                                className={`flex flex-col items-center space-y-2 ${
                                    currentStep === step.key 
                                        ? 'text-blue-600' 
                                        : steps.findIndex(s => s.key === currentStep) > index 
                                        ? 'text-green-600' 
                                        : 'text-gray-400'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg border-2 ${
                                    currentStep === step.key 
                                        ? 'bg-blue-100 border-blue-600' 
                                        : steps.findIndex(s => s.key === currentStep) > index 
                                        ? 'bg-green-100 border-green-600' 
                                        : 'bg-gray-100 border-gray-300'
                                }`}>
                                    {step.icon}
                                </div>
                                <div className="text-sm font-medium text-center">{step.label}</div>
                            </div>
                        ))}
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Step 1: File and Account Selection */}
                        {currentStep === 'file-selection' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Step 1: Select File and Account</h3>
                                
                                {/* Account Selection */}
                                <div className="space-y-2">
                                    <AccountSelector
                                        selectedAccountId={selectedAccountId}
                                        onAccountSelect={handleAccountSelect}
                                        disabled={uploading || loadingPreview}
                                        accounts={accounts}
                                        loading={accountsLoading}
                                        forceRefresh={forceRefreshAccounts}
                                    />
                                </div>

                                {/* File Selection */}
                                <div className="space-y-2">
                                    <label className="block text-sm font-semibold text-gray-700">
                                        Select Bank Statement File <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".xls,.xlsx,.pdf,.jpg,.jpeg,.png"
                                        onChange={handleFileSelect}
                                        disabled={uploading || loadingPreview}
                                        className="w-full p-3 border border-gray-300 rounded-lg text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                    />
                                </div>

                                {/* File Analysis Status */}
                                {loadingPreview && (
                                    <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                                        <div className="flex flex-col">
                                            <span className="text-blue-800 font-medium">{isImageFile ? 'AI is analyzing your statement image...' : isPDFFile ? 'Analyzing PDF structure...' : 'Analyzing Excel file structure...'}</span>
                                            <span className="text-blue-600 text-sm mt-1">{isImageFile ? 'Gemini Vision AI is extracting transactions' : 'This may take a moment for large files'}</span>
                                        </div>
                                    </div>
                                )}
                                
                                {/* Loading Default Mapping Status */}
                                {loadingDefaultMapping && (
                                    <div className="flex items-center gap-3 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                                        <span className="text-purple-800">Loading saved mapping templates...</span>
                                    </div>
                                )}

                                {/* Preview Summary */}
                                {excelPreview && (
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                                        <h4 className="text-lg font-semibold text-green-600 mb-4">📊 File Analysis Complete</h4>
                                        <div className="grid grid-cols-3 gap-6 mb-4">
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block mb-1">Rows:</span>
                                                <span className="text-xl font-bold text-gray-800">{excelPreview.totalRows}</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block mb-1">Columns:</span>
                                                <span className="text-xl font-bold text-gray-800">{excelPreview.totalColumns || excelPreview.headers?.length || 0}</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="text-sm text-gray-600 block mb-1">Suggested Mappings:</span>
                                                <span className="text-xl font-bold text-gray-800">
                                                    {excelPreview.fieldSuggestions ? Object.keys(excelPreview.fieldSuggestions).length : 0}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        {excelPreview.fieldSuggestions && Object.keys(excelPreview.fieldSuggestions).length > 0 && (
                                            <div>
                                                <p className="font-semibold text-gray-700 mb-3">💡 Detected Fields:</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {Object.values(excelPreview.fieldSuggestions).map((suggestion, index) => (
                                                        <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                                                            {suggestion.fieldName} ({Math.round(suggestion.confidence * 100)}%)
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Universal Format Support Message */}
                                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                                    <h4 className="text-lg font-semibold text-green-700 mb-3">🌟 Universal Format Support</h4>
                                    <p className="text-gray-700 mb-4">
                                        This uploader supports <strong>any Excel or PDF format</strong> from any bank. 
                                        You'll be able to map your specific columns to our transaction fields in the next step.
                                    </p>
                                    <ul className="space-y-1 text-green-700">
                                        <li>✓ Any bank statement format</li>
                                        <li>✓ Custom Excel and PDF layouts</li>
                                        <li>✓ Automatic field detection</li>
                                        <li>✓ Reusable mapping templates</li>
                                    </ul>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Column Mapping (handled by separate modal) */}
                        {currentStep === 'uploading' && (
                            <div className="space-y-6">
                                <h3 className="text-lg font-semibold text-gray-800">Step 2: Uploading Transactions</h3>
                                
                                {/* Upload Summary */}
                                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
                                    <div className="flex justify-between">
                                        <span className="font-medium text-gray-700">📄 File:</span>
                                        <span className="text-gray-600">{selectedFile?.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-medium text-gray-700">🏦 Account:</span>
                                        <span className="text-gray-600">{selectedAccount?.name}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-medium text-gray-700">📋 Template:</span>
                                        <span className="text-gray-600">{columnMapping?.templateName}</span>
                                    </div>
                                </div>

                                {/* Upload Progress */}
                                {uploading && (
                                    <div className="space-y-3">
                                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                            <div 
                                                className="bg-gradient-to-r from-green-500 to-blue-500 h-3 rounded-full transition-all duration-300" 
                                                style={{ width: `${uploadProgress}%` }}
                                            />
                                        </div>
                                        <div className="text-center text-gray-600">
                                            Uploading and processing transactions... {uploadProgress}%
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Error Message */}
                        {error && (
                            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                                <div className="text-red-600 text-xl flex-shrink-0">⚠️</div>
                                <div className="text-red-800">{error}</div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                        {currentStep === 'file-selection' && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    disabled={uploading || loadingPreview}
                                    className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                {/* Only show proceed button after analysis is complete */}
                                {excelPreview && !loadingPreview && !loadingDefaultMapping ? (
                                    <button
                                        type="button"
                                        onClick={handleProceedToMapping}
                                        disabled={!selectedFile || !selectedAccountId}
                                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Proceed to Column Mapping
                                    </button>
                                ) : (
                                    <div className="px-6 py-2 bg-gray-100 text-gray-500 rounded-lg">
                                        {!selectedFile || !selectedAccountId 
                                            ? 'Select file and account to continue'
                                            : loadingPreview 
                                                ? 'Analyzing file...'
                                                : loadingDefaultMapping 
                                                    ? 'Loading templates...'
                                                    : 'Ready to analyze'
                                        }
                                    </div>
                                )}
                            </>
                        )}
                        
                        {currentStep === 'uploading' && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleBackToFileSelection}
                                    disabled={uploading}
                                    className="px-4 py-2 text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    ← Back to File Selection
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    disabled={uploading}
                                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {uploading ? `Uploading... ${uploadProgress}%` : 'Close'}
                                </button>
                            </>
                        )}
                    </div>
                </div>

            </div>

            {/* Column Mapping Modal */}
            <ColumnMappingModal
                isOpen={currentStep === 'column-mapping'}
                onClose={() => setCurrentStep('file-selection')}
                onConfirm={handleMappingConfirm}
                filePreview={excelPreview}
                accountInfo={selectedAccount}
                initialMapping={defaultMapping} // Auto-load saved mapping for account
            />

            {/* PDF Password Modal */}
            <PDFPasswordModal
                isOpen={showPDFPasswordModal}
                onClose={() => {
                    setShowPDFPasswordModal(false);
                    setPdfPasswordError('');
                }}
                onSubmit={handlePDFPasswordSubmit}
                fileName={selectedFile?.name}
                error={pdfPasswordError}
            />
        </>
    );
};

export default EnhancedUploadModal;