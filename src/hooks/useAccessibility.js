import { useEffect, useCallback } from 'react';

/**
 * Custom hook for accessibility improvements
 */
export const useAccessibility = () => {
  
  // Focus management for modals and dropdowns
  const trapFocus = useCallback((element) => {
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstFocusableElement = focusableElements[0];
    const lastFocusableElement = focusableElements[focusableElements.length - 1];
    
    const handleTabKey = (e) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstFocusableElement) {
            lastFocusableElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastFocusableElement) {
            firstFocusableElement.focus();
            e.preventDefault();
          }
        }
      }
      
      // Close on Escape key
      if (e.key === 'Escape') {
        const closeButton = element.querySelector('[aria-label="Close"], [data-close]');
        if (closeButton) {
          closeButton.click();
        }
      }
    };
    
    element.addEventListener('keydown', handleTabKey);
    firstFocusableElement?.focus();
    
    return () => {
      element.removeEventListener('keydown', handleTabKey);
    };
  }, []);
  
  // Announce screen reader messages
  const announce = useCallback((message, priority = 'polite') => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);
  
  // Generate unique IDs for form labels
  const generateId = useCallback((prefix = 'accessible') => {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
  }, []);
  
  // Skip to main content functionality
  const addSkipLink = useCallback(() => {
    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.textContent = 'Skip to main content';
    skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:bg-blue-600 focus:text-white focus:px-4 focus:py-2 focus:rounded';
    
    // Add to beginning of body
    document.body.insertBefore(skipLink, document.body.firstChild);
    
    return () => {
      if (document.body.contains(skipLink)) {
        document.body.removeChild(skipLink);
      }
    };
  }, []);
  
  // Keyboard navigation helper
  const handleArrowKeyNavigation = useCallback((e, items, currentIndex, onIndexChange) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        onIndexChange((currentIndex + 1) % items.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        onIndexChange(currentIndex === 0 ? items.length - 1 : currentIndex - 1);
        break;
      case 'Home':
        e.preventDefault();
        onIndexChange(0);
        break;
      case 'End':
        e.preventDefault();
        onIndexChange(items.length - 1);
        break;
    }
  }, []);
  
  return {
    trapFocus,
    announce,
    generateId,
    addSkipLink,
    handleArrowKeyNavigation
  };
};

/**
 * Hook for managing focus restoration
 */
export const useFocusRestore = () => {
  useEffect(() => {
    const activeElement = document.activeElement;
    
    return () => {
      if (activeElement && typeof activeElement.focus === 'function') {
        activeElement.focus();
      }
    };
  }, []);
};

/**
 * Hook for detecting reduced motion preference
 */
export const useReducedMotion = () => {
  const prefersReducedMotion = typeof window !== 'undefined' 
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches 
    : false;
    
  return prefersReducedMotion;
};

export default useAccessibility;