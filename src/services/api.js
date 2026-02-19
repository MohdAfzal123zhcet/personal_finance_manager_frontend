import axios from 'axios';

// Configure axios defaults
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/pfms';

// Configure global axios defaults
axios.defaults.baseURL = API_BASE_URL;
axios.defaults.headers.common['Content-Type'] = 'application/json';
axios.defaults.withCredentials = true;
axios.defaults.timeout = 60000; // 60 second timeout for file operations

// Use global axios instance that inherits AuthContext interceptors
const api = axios;

// Add response interceptor for handling authentication failures
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // If we get a 403 and haven't already retried, try once more
    if (error.response?.status === 403 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      // Small delay to allow for token synchronization
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Retry the original request
      return api(originalRequest);
    }
    
    return Promise.reject(error);
  }
);

// Transaction API endpoints
export const transactionAPI = {
  // Get all transactions (with optional date filtering)
  getAllTransactions: (month = null, year = null, financialYear = null) => {
    const params = new URLSearchParams();
    if (month && month !== '' && month !== null) params.append('month', month);
    if (year && year !== '' && year !== null) params.append('year', year);
    if (financialYear && financialYear !== '' && financialYear !== null) params.append('financialYear', financialYear);
    
    const queryString = params.toString();
    return api.get(`/api/transactions${queryString ? `?${queryString}` : ''}`);
  },

  // Get transactions by account number
  getTransactionsByAccount: (accountNumber) => {
    return api.get(`/api/transactions/account/${accountNumber}`);
  },

  // Upload transaction file
  uploadTransactions: (file, accountId, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('accountId', accountId);

    return api.post('/api/transactions/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onUploadProgress,
    });
  },

  // Get analytics data (filtered by month/year)
  getAnalytics: (month, year) => {
    const params = new URLSearchParams();
    if (month && month !== '' && month !== null) params.append('month', month);
    if (year && year !== '' && year !== null) params.append('year', year);
    
    return api.get(`/api/transactions/analytics?${params.toString()}`);
  },

  // Update transaction category
  updateTransactionCategory: (transactionId, categoryId) => {
    return api.put(`/api/transactions/${transactionId}/category/${categoryId}`);
  },

  // Update transaction expense status
  updateTransactionExpenseStatus: (transactionId, isExpense) => {
    return api.put(`/api/transactions/${transactionId}/expense-status`, {
      isExpense: isExpense
    });
  },

  // Update transaction income status
  updateTransactionIncomeStatus: (transactionId, isIncome) => {
    return api.put(`/api/transactions/${transactionId}/income-status`, {
      isIncome: isIncome
    });
  },

  // Search transactions with filters including category
  searchTransactions: (searchParams = {}) => {
    const params = new URLSearchParams();
    
    // Add search parameters if they exist
    if (searchParams.description) {
      params.append('description', searchParams.description);
    }
    if (searchParams.minAmount !== null && searchParams.minAmount !== undefined) {
      params.append('minAmount', searchParams.minAmount);
    }
    if (searchParams.maxAmount !== null && searchParams.maxAmount !== undefined) {
      params.append('maxAmount', searchParams.maxAmount);
    }
    if (searchParams.month && searchParams.month !== '' && searchParams.month !== null) {
      params.append('month', searchParams.month);
    }
    if (searchParams.year && searchParams.year !== '' && searchParams.year !== null) {
      params.append('year', searchParams.year);
    }
    if (searchParams.categoryId) {
      params.append('categoryId', searchParams.categoryId);
    }
    if (searchParams.includeUncategorized) {
      params.append('includeUncategorized', searchParams.includeUncategorized);
    }

    return api.get(`/api/transactions/search?${params.toString()}`);
  },

  // Bulk assign category to multiple transactions
  bulkAssignCategory: (transactionIds, categoryId) => {
    return api.post('/api/transactions/bulk-assign-category', {
      transactionIds: transactionIds,
      categoryId: categoryId
    });
  },

  // Remove category from transaction
  removeCategoryFromTransaction: (transactionId) => {
    return api.delete(`/api/transactions/${transactionId}/category`);
  },

  // Create manual transaction
  createManualTransaction: (transactionData) => {
    return api.post('/api/transactions/manual', transactionData);
  },

  // Update manual transaction
  updateManualTransaction: (transactionId, transactionData) => {
    return api.put(`/api/transactions/${transactionId}`, transactionData);
  },

  // Delete manual transaction
  deleteManualTransaction: (transactionId) => {
    return api.delete(`/api/transactions/${transactionId}`);
  },

  // Update transaction remarks
  updateTransactionRemarks: (transactionId, remarks) => {
    return api.put(`/api/transactions/${transactionId}/remarks`, {
      remarks: remarks
    });
  },

  // Update transaction comprehensively (category, remarks, expense/income flags, and manual fields)
  updateTransactionComprehensive: (transactionId, updateData) => {
    return api.put(`/api/transactions/${transactionId}/comprehensive`, updateData);
  },

  // New Universal Excel Parser endpoints
  
  // Generate Excel preview for column mapping
  previewExcel: (formData) => {
    return api.post('/api/transactions/preview-excel', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 90000, // 90 seconds for file analysis
    });
  },

  // Generate PDF preview for column mapping
  previewPDF: (formData) => {
    return api.post('/api/transactions/preview-pdf', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 90000, // 90 seconds for PDF analysis
    });
  },

  // Preview image statement (Gemini Vision AI)
  previewImage: (formData) => {
    return api.post('/api/transactions/preview-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 90000, // 90 seconds for AI image analysis
    });
  },

  // Upload image statement (Gemini Vision AI)
  uploadImageStatement: (formData, onUploadProgress) => {
    return api.post('/api/transactions/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onUploadProgress,
      timeout: 120000, // 120 seconds for AI image processing
    });
  },

  // Check if PDF requires password
  checkPDFPassword: (formData) => {
    return api.post('/api/transactions/check-pdf-password', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000, // 30 seconds for password check
    });
  },

  // Upload transactions with custom column mapping
  uploadTransactionsWithMapping: (formData, onUploadProgress) => {
    return api.post('/api/transactions/upload-with-mapping', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: onUploadProgress,
      timeout: 120000, // 2 minutes for upload and processing
    });
  },
};

// Column Mapping API endpoints
export const columnMappingAPI = {
  // Get all user's column mappings (including global templates)
  getAllMappings: () => {
    return api.get('/api/column-mappings');
  },

  // Get column mappings for specific account (filtered by account details)
  getAccountMappings: (accountId) => {
    // Since there's no direct account-mapping relationship in the backend,
    // we return all user mappings and let the frontend filter by account bank name
    return columnMappingAPI.getAllMappings();
  },

  // Get column mapping by ID
  getMappingById: (id) => {
    return api.get(`/api/column-mappings/${id}`);
  },

  // Create new column mapping template
  createMapping: (mappingData) => {
    return api.post('/api/column-mappings', mappingData);
  },

  // Update column mapping template
  updateMapping: (id, mappingData) => {
    return api.put(`/api/column-mappings/${id}`, mappingData);
  },

  // Delete column mapping template
  deleteMapping: (id) => {
    return api.delete(`/api/column-mappings/${id}`);
  },

  // Search column mappings by name
  searchMappings: (searchTerm) => {
    return api.get(`/api/column-mappings/search?q=${encodeURIComponent(searchTerm)}`);
  },

  // Get default mapping for account (functionality moved to account service)
  getDefaultMappingForAccount: (accountId) => {
    // Account default mappings are now handled by the Account entity directly
    // Return null since this functionality is no longer available via column mapping API
    return Promise.resolve({ data: null });
  },

  // Set default mapping for account (functionality moved to account service)  
  setDefaultMappingForAccount: (accountId, mappingId) => {
    // Account default mappings are now handled by the Account entity directly
    // This would need to be implemented via account update API if needed
    return Promise.resolve({ data: { message: "Default mapping functionality moved to account management" } });
  },

  // Note: Bank-specific preset endpoints removed for fully generic approach

  // Get field options for UI
  getFieldOptions: () => {
    return api.get('/api/column-mappings/field-options');
  },
};

// Category API endpoints
export const categoryAPI = {
  // Get all active categories
  getAllCategories: () => {
    return api.get('/api/categories');
  },

  // Get category by ID
  getCategoryById: (id) => {
    return api.get(`/api/categories/${id}`);
  },

  // Create new category
  createCategory: (categoryData) => {
    return api.post('/api/categories', {
      name: categoryData.name,
      icon: categoryData.icon,
      color: categoryData.color,
    });
  },

  // Update existing category
  updateCategory: (id, categoryData) => {
    return api.put(`/api/categories/${id}`, {
      name: categoryData.name,
      icon: categoryData.icon,
      color: categoryData.color,
    });
  },

  // Delete category (soft delete)
  deleteCategory: (id) => {
    return api.delete(`/api/categories/${id}`);
  },

  // Toggle category status (activate/deactivate)
  toggleCategoryStatus: (id) => {
    return api.put(`/api/categories/${id}/toggle-status`);
  },

  // Get all categories including inactive ones
  getAllCategoriesWithStatus: () => {
    return api.get('/api/categories/all');
  },

  // Initialize default categories (for testing/admin)
  seedCategories: () => {
    return api.post('/api/categories/seed');
  },
};

// Account API endpoints
export const accountAPI = {
  // Get all accounts
  getAllAccounts: () => {
    return api.get('/api/accounts');
  },

  // Get account by ID
  getAccountById: (id) => {
    return api.get(`/api/accounts/${id}`);
  },

  // Get accounts by type
  getAccountsByType: (type) => {
    return api.get(`/api/accounts/type/${type}`);
  },

  // Create new account
  createAccount: (accountData) => {
    return api.post('/api/accounts', accountData);
  },

  // Update account
  updateAccount: (id, accountData) => {
    return api.put(`/api/accounts/${id}`, accountData);
  },

  // Delete account
  deleteAccount: (id) => {
    return api.delete(`/api/accounts/${id}`);
  },

  // Get account balance
  getAccountBalance: (id) => {
    return api.get(`/api/accounts/${id}/balance`);
  },

  // Get account statistics
  getAccountStats: () => {
    return api.get('/api/accounts/stats');
  },

  // Find account by account number
  findByAccountNumber: (accountNumber) => {
    return api.get(`/api/accounts/search?accountNumber=${accountNumber}`);
  }
};

// Budget API endpoints
export const budgetAPI = {
  // Get user's monthly budget
  getMonthlyBudget: () => {
    return api.get('/api/budget/monthly');
  },

  // Set user's monthly budget
  setMonthlyBudget: (amount) => {
    return api.post('/api/budget/monthly', {
      budgetAmount: amount
    });
  },

  // Get budget analytics for a specific month/year
  getBudgetAnalytics: (month, year) => {
    const params = new URLSearchParams();
    if (month && month !== '' && month !== null) params.append('month', month);
    if (year && year !== '' && year !== null) params.append('year', year);
    
    return api.get(`/api/budget/analytics?${params.toString()}`);
  },
};

// User API endpoints
export const userAPI = {
  // Get user profile
  getProfile: () => {
    return api.get('/api/auth/me');
  },

  // Update user profile
  updateProfile: (profileData) => {
    return api.put('/api/auth/profile', profileData);
  },

  // Change password
  changePassword: (passwordData) => {
    return api.put('/api/auth/change-password', passwordData);
  },
};

// Helper function to handle API errors
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data.message || 'An error occurred',
      status: error.response.status,
      data: error.response.data,
    };
  } else if (error.request) {
    // Request was made but no response received
    return {
      message: 'Unable to connect to server. Please check your connection.',
      status: null,
      data: null,
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: null,
      data: null,
    };
  }
};

// Excel Upload Summary API endpoints
export const uploadSummaryAPI = {
  // Get latest upload summary
  getLatestUploadSummary: () => {
    return api.get('/api/upload-summary/latest');
  },

  // Get upload history
  getUploadHistory: () => {
    return api.get('/api/upload-summary/history');
  },

  // Get upload count
  getUploadCount: () => {
    return api.get('/api/upload-summary/count');
  }
};

// Auto-categorization API endpoints
export const autoCategorizationAPI = {
  // Get all categorization patterns for current user
  getUserPatterns: () => {
    return api.get('/api/auto-categorization/patterns');
  },

  // Create a new categorization pattern
  createPattern: (keyword, categoryId) => {
    return api.post('/api/auto-categorization/patterns', {
      keyword: keyword,
      categoryId: categoryId
    });
  },

  // Delete a categorization pattern
  deletePattern: (patternId) => {
    return api.delete(`/api/auto-categorization/patterns/${patternId}`);
  },

  // Get patterns by category
  getPatternsByCategory: (categoryId) => {
    return api.get(`/api/auto-categorization/patterns/category/${categoryId}`);
  },

  // Extract keywords from text (for testing/preview)
  extractKeywords: (text) => {
    return api.post('/api/auto-categorization/extract-keywords', {
      text: text
    });
  }
};

// =======================
// Version API endpoints
export const versionAPI = {
  // Get latest versions
  getLatestVersions: () => {
    return api.get("/api/version");
  }
};




export default api;