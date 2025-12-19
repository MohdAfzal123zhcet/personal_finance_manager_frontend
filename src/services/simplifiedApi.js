import axios from 'axios';

/**
 * Simplified API Service for Upload with Mapping Functionality
 * 
 * This module provides focused API methods for the upload-with-mapping feature:
 * - Excel file preview and analysis
 * - Upload transactions with column mapping
 * - Column mapping template management
 * 
 * Configuration:
 * - Base URL: /pfms (matches backend context path)
 * - Timeout: 30 seconds for large file uploads
 * - Authentication: JWT tokens handled by AuthContext interceptors
 */

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/pfms';

// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL;
axios.defaults.timeout = 30000; // 30 second timeout for file uploads
axios.defaults.withCredentials = true;

const api = axios;

/**
 * Upload-specific API endpoints
 * Focused on file upload and mapping functionality
 */
export const uploadAPI = {
    
    /**
     * Generate Excel file preview with column analysis
     * 
     * @param {FormData} formData - Contains Excel file and preview options
     * @returns {Promise} Response with preview data and field suggestions
     */
    analyzeExcelFile: (formData) => {
        return api.post('/api/transactions/preview-excel', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
    },

    /**
     * Upload transactions with custom column mapping
     * 
     * @param {FormData} formData - Contains file, accountId, and columnMapping JSON
     * @param {Function} onUploadProgress - Progress callback function
     * @returns {Promise} Response with import results
     */
    uploadWithMapping: (formData, onUploadProgress) => {
        return api.post('/api/transactions/upload-with-mapping', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: onUploadProgress,
        });
    },

    /**
     * Fallback: Upload transactions using regular endpoint
     * Used when upload-with-mapping is not available
     * 
     * @param {File} file - Excel file
     * @param {number} accountId - Target account ID
     * @param {Function} onUploadProgress - Progress callback
     * @returns {Promise} Response with import results
     */
    uploadRegular: (file, accountId, onUploadProgress) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('accountId', accountId);

        return api.post('/api/transactions/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: onUploadProgress,
        });
    }
};

/**
 * Column Mapping Template API
 * Simplified methods for template management
 */
export const mappingAPI = {
    
    /**
     * Get default mapping template for account
     * 
     * @param {number} accountId - Account ID
     * @returns {Promise} Default mapping or null if none exists
     */
    getDefaultMapping: (accountId) => {
        // Account default mappings functionality was removed to eliminate circular dependencies
        // Return null as no account-specific default mappings are supported
        return Promise.resolve({ data: null });
    },

    /**
     * Get all user mappings (account-specific mappings removed due to circular dependency)
     * 
     * @param {number} accountId - Account ID (ignored, returns all user mappings)
     * @returns {Promise} Array of mapping templates for user
     */
    getAccountMappings: (accountId) => {
        // Return all user mappings since account-specific mappings were removed
        return api.get('/api/column-mappings');
    },

    /**
     * Create new mapping template
     * 
     * @param {Object} mappingData - Template configuration
     * @returns {Promise} Created template data
     */
    createTemplate: (mappingData) => {
        return api.post('/api/column-mappings', mappingData);
    },

    /**
     * Update existing mapping template
     * 
     * @param {number} id - Template ID
     * @param {Object} mappingData - Updated template configuration
     * @returns {Promise} Updated template data
     */
    updateTemplate: (id, mappingData) => {
        return api.put(`/api/column-mappings/${id}`, mappingData);
    },

    /**
     * Get preset templates for common banks
     * 
     * @param {string} bankType - 'hdfc' or 'icici'
     * @returns {Promise} Preset template configuration
     */
    getBankPreset: (bankType) => {
        return api.get(`/api/column-mappings/presets/${bankType.toLowerCase()}`);
    }
};

/**
 * Account API
 * Simplified account management for upload workflow
 */
export const accountAPI = {
    
    /**
     * Get all user accounts for dropdown selection
     * 
     * @returns {Promise} Array of user accounts
     */
    getAllAccounts: () => {
        return api.get('/api/accounts');
    },

    /**
     * Get specific account details
     * 
     * @param {number} accountId - Account ID
     * @returns {Promise} Account details
     */
    getAccount: (accountId) => {
        return api.get(`/api/accounts/${accountId}`);
    }
};

/**
 * Utility function for handling API errors
 * Provides user-friendly error messages
 * 
 * @param {Error} error - Axios error object
 * @returns {Object} Formatted error information
 */
export const handleApiError = (error) => {
    console.error('API Error:', error);
    
    if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const data = error.response.data;
        
        switch (status) {
            case 400:
                return {
                    message: data.message || data.error || 'Invalid request. Please check your input.',
                    type: 'validation'
                };
            case 401:
                return {
                    message: 'Please log in to continue.',
                    type: 'auth'
                };
            case 403:
                return {
                    message: 'You do not have permission to perform this action.',
                    type: 'permission'
                };
            case 404:
                return {
                    message: 'The requested resource was not found.',
                    type: 'notFound'
                };
            case 413:
                return {
                    message: 'File is too large. Maximum size is 10MB.',
                    type: 'fileSize'
                };
            case 415:
                return {
                    message: 'Unsupported file type. Please upload Excel files only (.xls or .xlsx).',
                    type: 'fileType'
                };
            case 500:
                return {
                    message: 'Server error occurred. Please try again later.',
                    type: 'server'
                };
            default:
                return {
                    message: data.message || data.error || `Request failed with status ${status}`,
                    type: 'unknown'
                };
        }
    } else if (error.request) {
        // Network error
        return {
            message: 'Network error. Please check your connection and try again.',
            type: 'network'
        };
    } else {
        // Other error
        return {
            message: error.message || 'An unexpected error occurred.',
            type: 'unknown'
        };
    }
};

/**
 * Request interceptor to add authentication token
 * This is handled by AuthContext but included here for reference
 */
api.interceptors.request.use(
    (config) => {
        // AuthContext adds JWT token to headers automatically
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

/**
 * Response interceptor to handle common responses
 * This is handled by AuthContext but included here for reference
 */
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // AuthContext handles 401 responses for token refresh
        return Promise.reject(error);
    }
);

export default {
    uploadAPI,
    mappingAPI,
    accountAPI,
    handleApiError
};