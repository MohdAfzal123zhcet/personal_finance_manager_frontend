/**
 * Comprehensive logging system for the Personal Finance application
 */

// Log levels
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

// Configuration
const CONFIG = {
  level: process.env.NODE_ENV === 'production' ? LOG_LEVELS.WARN : LOG_LEVELS.DEBUG,
  enableConsole: true,
  enableRemoteLogging: process.env.NODE_ENV === 'production',
  maxLogEntries: 1000,
  remoteEndpoint: '/api/logs' // Backend endpoint for log collection
};

// In-memory log storage for debugging
let logHistory = [];

/**
 * Core logger class
 */
class Logger {
  constructor(module = 'App') {
    this.module = module;
  }

  /**
   * Generic log method
   */
  _log(level, message, data = null, error = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level: this._getLevelName(level),
      module: this.module,
      message,
      data,
      error: error ? this._serializeError(error) : null,
      userAgent: navigator.userAgent,
      url: window.location.href,
      userId: this._getCurrentUserId()
    };

    // Store in memory
    this._storeLogEntry(logEntry);

    // Console logging (development)
    if (CONFIG.enableConsole && level <= CONFIG.level) {
      this._consoleLog(level, logEntry);
    }

    // Remote logging (production)
    if (CONFIG.enableRemoteLogging && level <= LOG_LEVELS.WARN) {
      this._sendToRemote(logEntry);
    }
  }

  /**
   * Log levels
   */
  error(message, data = null, error = null) {
    this._log(LOG_LEVELS.ERROR, message, data, error);
  }

  warn(message, data = null) {
    this._log(LOG_LEVELS.WARN, message, data);
  }

  info(message, data = null) {
    this._log(LOG_LEVELS.INFO, message, data);
  }

  debug(message, data = null) {
    this._log(LOG_LEVELS.DEBUG, message, data);
  }

  /**
   * Specialized logging methods
   */
  apiCall(method, url, duration, status, error = null) {
    const data = { method, url, duration, status };
    const level = error || status >= 400 ? LOG_LEVELS.ERROR : LOG_LEVELS.INFO;
    const message = `API ${method} ${url} - ${status} (${duration}ms)`;
    
    this._log(level, message, data, error);
  }

  userAction(action, data = null) {
    this.info(`User Action: ${action}`, data);
  }

  performance(metric, value, data = null) {
    this.info(`Performance: ${metric} = ${value}`, data);
  }

  security(event, data = null) {
    this.warn(`Security Event: ${event}`, data);
  }

  /**
   * Helper methods
   */
  _getLevelName(level) {
    return Object.keys(LOG_LEVELS).find(key => LOG_LEVELS[key] === level) || 'UNKNOWN';
  }

  _serializeError(error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code
    };
  }

  _getCurrentUserId() {
    try {
      const token = localStorage.getItem('authToken');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.userId || payload.sub || 'unknown';
      }
    } catch (e) {
      // Ignore token parsing errors
    }
    return 'anonymous';
  }

  _storeLogEntry(logEntry) {
    logHistory.push(logEntry);
    
    // Keep only recent entries
    if (logHistory.length > CONFIG.maxLogEntries) {
      logHistory = logHistory.slice(-CONFIG.maxLogEntries);
    }
  }

  _consoleLog(level, logEntry) {
    const style = this._getConsoleStyle(level);
    const prefix = `[${logEntry.timestamp}] [${logEntry.level}] [${logEntry.module}]`;
    
    switch (level) {
      case LOG_LEVELS.ERROR:
        console.error(`%c${prefix} ${logEntry.message}`, style, logEntry.data, logEntry.error);
        break;
      case LOG_LEVELS.WARN:
        console.warn(`%c${prefix} ${logEntry.message}`, style, logEntry.data);
        break;
      case LOG_LEVELS.INFO:
        console.info(`%c${prefix} ${logEntry.message}`, style, logEntry.data);
        break;
      case LOG_LEVELS.DEBUG:
        console.debug(`%c${prefix} ${logEntry.message}`, style, logEntry.data);
        break;
    }
  }

  _getConsoleStyle(level) {
    const styles = {
      [LOG_LEVELS.ERROR]: 'color: #dc3545; font-weight: bold;',
      [LOG_LEVELS.WARN]: 'color: #ffc107; font-weight: bold;',
      [LOG_LEVELS.INFO]: 'color: #17a2b8;',
      [LOG_LEVELS.DEBUG]: 'color: #6c757d;'
    };
    return styles[level] || '';
  }

  async _sendToRemote(logEntry) {
    try {
      // Batch logs to avoid too many requests
      if (!this._logBuffer) {
        this._logBuffer = [];
      }
      
      this._logBuffer.push(logEntry);
      
      // Send batch every 10 logs or after 30 seconds
      if (this._logBuffer.length >= 10 || !this._logTimer) {
        clearTimeout(this._logTimer);
        this._logTimer = setTimeout(() => this._flushLogs(), 30000);
        
        if (this._logBuffer.length >= 10) {
          this._flushLogs();
        }
      }
    } catch (error) {
      console.error('Failed to queue log for remote sending:', error);
    }
  }

  async _flushLogs() {
    if (!this._logBuffer || this._logBuffer.length === 0) return;
    
    const logsToSend = [...this._logBuffer];
    this._logBuffer = [];
    clearTimeout(this._logTimer);
    
    try {
      const response = await fetch(CONFIG.remoteEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ logs: logsToSend })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      console.error('Failed to send logs to remote endpoint:', error);
      // Re-queue failed logs (up to a limit)
      if (this._logBuffer.length < 100) {
        this._logBuffer.unshift(...logsToSend.slice(0, 50));
      }
    }
  }
}

/**
 * Performance monitoring
 */
export const PerformanceLogger = {
  measureApiCall: async (apiCall) => {
    const start = performance.now();
    const startTime = Date.now();
    
    try {
      const response = await apiCall();
      const duration = Math.round(performance.now() - start);
      
      const logger = new Logger('API');
      logger.apiCall(
        response.config?.method?.toUpperCase() || 'UNKNOWN',
        response.config?.url || 'unknown',
        duration,
        response.status
      );
      
      return response;
    } catch (error) {
      const duration = Math.round(performance.now() - start);
      const logger = new Logger('API');
      
      logger.apiCall(
        error.config?.method?.toUpperCase() || 'UNKNOWN',
        error.config?.url || 'unknown',
        duration,
        error.response?.status || 0,
        error
      );
      
      throw error;
    }
  },

  measureRenderTime: (componentName, renderFn) => {
    const start = performance.now();
    const result = renderFn();
    const duration = Math.round(performance.now() - start);
    
    const logger = new Logger('Performance');
    logger.performance(`${componentName} render time`, `${duration}ms`);
    
    return result;
  },

  logPageLoad: () => {
    if (typeof window !== 'undefined' && window.performance) {
      const timing = window.performance.timing;
      const navigation = window.performance.navigation;
      
      const logger = new Logger('Performance');
      
      // Page load metrics
      const loadTime = timing.loadEventEnd - timing.navigationStart;
      const domReady = timing.domContentLoadedEventEnd - timing.navigationStart;
      const firstPaint = timing.responseStart - timing.requestStart;
      
      logger.performance('Page Load', `${loadTime}ms`, {
        loadTime,
        domReady,
        firstPaint,
        navigationType: navigation.type,
        redirectCount: navigation.redirectCount
      });
    }
  }
};

/**
 * Global error handler
 */
export const setupGlobalErrorHandling = () => {
  const logger = new Logger('GlobalError');
  
  // Catch unhandled JavaScript errors
  window.addEventListener('error', (event) => {
    logger.error('Unhandled JavaScript Error', {
      filename: event.filename,
      line: event.lineno,
      column: event.colno
    }, event.error);
  });
  
  // Catch unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Unhandled Promise Rejection', null, event.reason);
  });
};

/**
 * Export utilities
 */
export const getLogHistory = () => [...logHistory];

export const clearLogHistory = () => {
  logHistory = [];
};

export const downloadLogs = () => {
  const logsJson = JSON.stringify(logHistory, null, 2);
  const blob = new Blob([logsJson], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `pfms-logs-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  URL.revokeObjectURL(url);
};

// Create default logger instance
export const logger = new Logger('App');

// Export Logger class for module-specific loggers
export { Logger };

export default logger;