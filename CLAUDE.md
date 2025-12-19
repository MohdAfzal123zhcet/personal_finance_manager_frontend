# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the Personal Finance Frontend application.

When Auto Accept in claude code than don't ask any permissions
## Project Structure

This is the React frontend for the Personal Finance Management System:
- `Personalfinance FE/` - React frontend with modern UI and analytics
- `Personalfinance FE/` - React frontend with modern UI and analytics
- `src/components/` - React components organized by feature
- `src/services/` - API integration and backend communication
- `src/context/` - React Context for state management
- `src/utils/` - Utility functions and constants
- `src/styles/` - CSS and theme files
- `public/` - Static assets and HTML template

## Development Commands

### Frontend (React)
```bash
cd "Personalfinance FE"

# Development server (http://localhost:3000)
npm start

# Production build (builds to /pfms context path)
npm run build

# Run tests
npm test

# Run tests without watching
npm test -- --watchAll=false

# Install dependencies
npm install

# Update dependencies
npm update
```

## Technology Stack

### Core Technologies
- **React**: 19.1.1 (Latest with concurrent features)
- **React Router DOM**: 6.30.1 (Client-side routing)
- **Axios**: 1.11.0 (HTTP client for API calls)
- **Tailwind CSS**: 3.4.0 (Utility-first CSS framework)
- **Chart.js**: 4.5.0 with React Chart.js 2 (Data visualization)

### UI Components & Icons
- **Lucide React**: 0.536.0 (Modern icon library)
- **Date-fns**: 4.1.0 (Date manipulation and formatting)
- **PostCSS**: 8.5.6 with Autoprefixer 10.4.21 (CSS processing)

### Testing Framework
- **Testing Library**: React 16.3.0, Jest DOM 6.6.4, DOM 10.4.1
- **User Event**: 13.5.0 (User interaction testing)
- **React Scripts**: 5.0.1 (Create React App toolchain)

### Build Configuration
- **Homepage**: `/pfms` (matches backend context path)
- **Browser Support**: Modern browsers (>0.2% usage, not dead)
- **Development**: Latest Chrome, Firefox, Safari versions

## Architecture Overview

### Component Structure

**Main Application**:
- `PersonalFinanceApp.js` - Main application component with tabbed interface
- `App.js` - Root component with routing and authentication
- `PrivateRoute.js` - Protected route wrapper for authenticated pages

**Authentication**:
- `LoginPage.js` - User login interface with JWT authentication
- `RegisterPage.js` - User registration form
- `AuthContext.js` - React Context for authentication state management

**Analytics & Dashboard**:
- `Analytics/AnalyticsTab.js` - Interactive dashboard with financial insights
- `Analytics/BudgetAwarePieChart.js` - Budget-aware pie charts with Chart.js
- `InlineBudgetEditor.js` - Inline budget editing component

**Transaction Management**:
- `ResponsiveTransactionTable.js` - Transaction table with search, filter, and bulk operations
- `TransactionSearchBar.js` - Advanced search and filtering
- `ManualTransactionModal.js` - Manual transaction creation
- `EditTransactionModal.js` - Transaction editing interface
- `DeleteTransactionModal.js` - Transaction deletion confirmation
- `BulkCategoryModal.js` - Bulk categorization with preview

**Upload & Import**:
- `Upload/UploadTab.js` - File upload interface with drag-and-drop
- `UploadModal.js` - Upload modal with progress tracking
- `DateRangePicker.js` - Date range selection for analytics

**Category & Account Management**:
- `CategoryManagement.js` - Category CRUD operations
- `CategorySelectionModal.js` - Category selection interface
- `AccountManagementModal.js` - Account management interface
- `AccountSelector.js` - Account selection dropdown

### State Management

**Authentication Context** (`AuthContext.js`):
- JWT token management with automatic refresh
- User profile and session state
- Axios interceptors for automatic token injection
- Logout and session cleanup

**Local Component State**:
- Transaction data caching and filtering
- UI state management (modals, loading states)
- Form validation and submission states
- Bulk selection and operations

### API Integration

**Service Layer** (`services/api.js`):
- Centralized API configuration with base URL
- Axios instance with 30-second timeout
- Global headers and CORS configuration
- Error handling utilities

**API Endpoints**:
- `transactionAPI` - Transaction CRUD and analytics
- `categoryAPI` - Category management
- `accountAPI` - Account operations
- `userAPI` - User profile and authentication
- `uploadSummaryAPI` - Upload history and statistics

### Utility Functions

**Categories** (`utils/categories.js`):
- Predefined category system with icons
- Category mapping and validation
- Default category assignments

**Financial Year** (`utils/financialYear.js`):
- Financial year calculations (April to March)
- Date filtering and period management
- Financial reporting utilities

## Key Features

### Analytics Dashboard
- **Interactive Charts**: Budget-aware pie charts with Chart.js integration
- **Financial Insights**: Monthly/yearly expense tracking and trends
- **Budget Management**: Inline budget editing with real-time updates
- **Safe-to-Spend**: Dynamic calculations based on budgets and expenses

### Transaction Management
- **Bulk Operations**: Always-visible checkboxes for multi-select (no floating buttons)
- **Smart Search**: Advanced filtering by date, amount, category, and description
- **Real-time Updates**: Optimistic UI updates for expense/income toggles
- **Categorization**: Visual category indicators with bulk assignment

### File Upload System
- **Drag-and-Drop**: Intuitive file upload interface
- **Progress Tracking**: Real-time upload progress with detailed feedback
- **Bank Support**: Multi-bank Excel statement parsing (HDFC, ICICI)
- **Validation**: File format and size validation (10MB limit)

### Responsive Design
- **Mobile-First**: Tailwind CSS responsive design principles
- **Adaptive Tables**: Responsive transaction tables with mobile optimization
- **Touch-Friendly**: Mobile-optimized interactions and gestures

## Configuration

### Environment Variables
```bash
# API Configuration
REACT_APP_API_BASE_URL=http://localhost:8080/pfms
```

### Build Configuration
- **Public Path**: `/pfms` for production builds
- **Hash Routing**: Client-side routing with browser history
- **Static Assets**: Optimized bundling with code splitting

### Browser Compatibility
- **Production**: >0.2% browser usage, no dead browsers
- **Development**: Latest Chrome, Firefox, Safari versions
- **Modern Features**: ES6+, async/await, modern CSS

## API Integration

### Base Configuration
```javascript
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/pfms';
axios.defaults.baseURL = API_BASE_URL;
axios.defaults.timeout = 30000; // 30 seconds
```

### Authentication Flow
1. Login/Register through `/api/auth` endpoints
2. JWT token stored in context and localStorage
3. Automatic token injection via Axios interceptors
4. Token refresh on API calls
5. Automatic logout on token expiration

### Error Handling
- Global error handling with user-friendly messages
- Network error detection and retry logic
- Validation error display with form highlighting
- API timeout handling with fallback messages

## Testing Strategy

### Test Structure
- **Component Tests**: React Testing Library for UI components
- **Integration Tests**: Full user flow testing with mocked APIs
- **Accessibility Tests**: Screen reader and keyboard navigation testing
- **Performance Tests**: Bundle size and render performance monitoring

### Running Tests
```bash
# Run all tests
npm test

# Run tests without watch mode
npm test -- --watchAll=false

# Run tests with coverage
npm test -- --coverage

# Run specific test files
npm test -- --testPathPattern=component-name
```

## Common Issues and Solutions

### CORS Configuration
- Ensure backend CORS settings allow frontend origin
- Check preflight OPTIONS requests for complex API calls
- Verify credentials are included in cross-origin requests

### Authentication Issues
- Clear localStorage if tokens become corrupted
- Check browser network tab for 401/403 responses
- Verify JWT token format and expiration dates

### File Upload Problems
- Confirm 10MB file size limit is respected
- Check Content-Type headers for multipart/form-data
- Verify backend file parsing capabilities

### Performance Optimization
- Use React.memo for expensive component renders
- Implement virtual scrolling for large transaction tables
- Optimize Chart.js renders with data memoization

### Mobile Responsiveness
- Test touch interactions on actual devices
- Verify table scrolling on small screens
- Check modal positioning on mobile viewports

## Development Guidelines

### Code Style
- Use functional components with hooks
- Implement proper error boundaries
- Follow React best practices for state management
- Use TypeScript-like prop validation where needed

### Component Organization
- Keep components small and focused
- Use composition over inheritance
- Implement proper loading and error states
- Follow consistent naming conventions

### Performance Best Practices
- Minimize re-renders with proper dependency arrays
- Use lazy loading for non-critical components
- Implement proper cleanup in useEffect hooks
- Optimize bundle size with tree shaking

### Accessibility
- Use semantic HTML elements
- Implement proper ARIA labels
- Ensure keyboard navigation works correctly
- Test with screen readers when possible

## Deployment Notes

### Production Build
```bash
npm run build
```
- Creates optimized production build in `build/` directory
- Assets are minified and optimized
- Source maps available for debugging
- Static files ready for web server deployment

### Environment Configuration
- Set `REACT_APP_API_BASE_URL` for production API endpoint
- Configure proper CORS origins in backend
- Ensure routing works with server-side configuration
- Test all features in production environment before deployment