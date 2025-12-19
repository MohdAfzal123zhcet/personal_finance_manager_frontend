/**
 * Security utilities for the Personal Finance application
 */

/**
 * Sanitize user input to prevent XSS attacks
 * @param {string} input - The input to sanitize
 * @returns {string} - Sanitized input
 */
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/[<>]/g, '') // Remove < and > characters
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
};

/**
 * Validate and sanitize financial amounts
 * @param {string|number} amount - The amount to validate
 * @returns {number|null} - Valid amount or null if invalid
 */
export const validateAmount = (amount) => {
  const num = parseFloat(amount);
  
  // Check if it's a valid number
  if (isNaN(num) || !isFinite(num)) return null;
  
  // Check reasonable bounds (max 10 million)
  if (num < -10000000 || num > 10000000) return null;
  
  // Round to 2 decimal places
  return Math.round(num * 100) / 100;
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - Whether email is valid
 */
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Check password strength
 * @param {string} password - Password to check
 * @returns {object} - Strength analysis
 */
export const checkPasswordStrength = (password) => {
  const result = {
    score: 0,
    feedback: [],
    isValid: false
  };
  
  if (!password) return result;
  
  // Length check
  if (password.length >= 8) {
    result.score += 1;
  } else {
    result.feedback.push('Password must be at least 8 characters long');
  }
  
  // Uppercase check
  if (/[A-Z]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Password must contain at least one uppercase letter');
  }
  
  // Lowercase check
  if (/[a-z]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Password must contain at least one lowercase letter');
  }
  
  // Number check
  if (/\d/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Password must contain at least one number');
  }
  
  // Special character check
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    result.score += 1;
  } else {
    result.feedback.push('Password must contain at least one special character');
  }
  
  result.isValid = result.score >= 4;
  
  return result;
};

/**
 * Secure token storage utilities
 */
export const secureStorage = {
  setToken: (token) => {
    if (typeof token !== 'string' || token.length === 0) {
      throw new Error('Invalid token');
    }
    
    try {
      localStorage.setItem('authToken', token);
    } catch (error) {
      console.error('Failed to store token:', error);
      throw error;
    }
  },
  
  getToken: () => {
    try {
      const token = localStorage.getItem('authToken');
      return token || null;
    } catch (error) {
      console.error('Failed to retrieve token:', error);
      return null;
    }
  },
  
  removeToken: () => {
    try {
      localStorage.removeItem('authToken');
    } catch (error) {
      console.error('Failed to remove token:', error);
    }
  },
  
  isTokenValid: (token) => {
    if (!token) return false;
    
    try {
      // Basic JWT structure check (header.payload.signature)
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      
      // Check if payload is valid JSON
      const payload = JSON.parse(atob(parts[1]));
      
      // Check if token is not expired (with 5 minute buffer)
      const now = Math.floor(Date.now() / 1000);
      const buffer = 5 * 60; // 5 minutes
      
      return payload.exp && payload.exp > (now + buffer);
    } catch (error) {
      console.error('Token validation failed:', error);
      return false;
    }
  }
};

/**
 * Content Security Policy helpers
 */
export const CSPHelpers = {
  // Generate nonce for inline scripts if needed
  generateNonce: () => {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array));
  },
  
  // Check if current page is loaded over HTTPS in production
  isSecureContext: () => {
    return window.location.protocol === 'https:' || 
           window.location.hostname === 'localhost' || 
           window.location.hostname === '127.0.0.1';
  }
};

/**
 * Rate limiting helper for client-side protection
 */
export const rateLimit = (() => {
  const attempts = new Map();
  
  return {
    checkLimit: (key, maxAttempts = 5, timeWindowMs = 300000) => { // 5 attempts per 5 minutes
      const now = Date.now();
      const userAttempts = attempts.get(key) || [];
      
      // Remove old attempts outside time window
      const recentAttempts = userAttempts.filter(timestamp => 
        now - timestamp < timeWindowMs
      );
      
      if (recentAttempts.length >= maxAttempts) {
        return false; // Rate limited
      }
      
      recentAttempts.push(now);
      attempts.set(key, recentAttempts);
      
      return true; // Allowed
    },
    
    reset: (key) => {
      attempts.delete(key);
    }
  };
})();

/**
 * Input validation for file uploads
 */
export const validateFileUpload = (file, options = {}) => {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = ['.xls', '.xlsx'],
    allowedMimeTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
  } = options;
  
  const errors = [];
  
  if (!file) {
    errors.push('No file selected');
    return { isValid: false, errors };
  }
  
  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size must be less than ${maxSize / (1024 * 1024)}MB`);
  }
  
  // Check file extension
  const fileName = file.name.toLowerCase();
  const hasValidExtension = allowedTypes.some(type => fileName.endsWith(type));
  
  if (!hasValidExtension) {
    errors.push(`File must be one of: ${allowedTypes.join(', ')}`);
  }
  
  // Check MIME type
  if (!allowedMimeTypes.includes(file.type)) {
    errors.push('Invalid file type');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export default {
  sanitizeInput,
  validateAmount,
  validateEmail,
  checkPasswordStrength,
  secureStorage,
  CSPHelpers,
  rateLimit,
  validateFileUpload
};