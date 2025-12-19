# Personal Finance Management System - Frontend

A React-based web application for managing and analyzing personal financial transactions with interactive charts and file upload capabilities.

## Features

### 📊 Analytics Dashboard
- Interactive pie charts showing spending breakdown by category
- Filter transactions by month and year
- Summary statistics (total spent, transaction count, average per transaction)
- Category-wise breakdown with percentages
- Automatic transaction categorization based on description patterns

### 📁 Transaction Upload
- Drag & drop file upload interface
- Support for Excel files (.xls, .xlsx)
- Real-time upload progress
- Detailed import statistics (imported, duplicates, failed records)
- Support for HDFC and ICICI bank statement formats

### 🎨 Modern UI
- Responsive design matching the provided mockup
- Dark blue header with gradient
- Clean card-based layout
- Hash-based routing for better navigation
- Loading states and error handling

## Tech Stack

- **React 19.1.1** - UI framework
- **React Router DOM** - Hash-based routing
- **Chart.js & react-chartjs-2** - Interactive charts
- **Axios** - HTTP client for API calls
- **date-fns** - Date manipulation utilities

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Backend server running on http://localhost:8080/pfms

### Installation

1. Navigate to the frontend directory:
```bash
cd "personalfinance FE"
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The application will open at http://localhost:3000

### Configuration

The frontend is configured to connect to the backend at `http://localhost:8080/pfms`. This can be changed in the `.env` file:

```
REACT_APP_API_BASE_URL=http://localhost:8080/pfms
```

## Routing

The application uses hash-based routing:
- `#/` - Analytics Dashboard
- `#/upload` - Upload Transactions

## API Integration

The frontend communicates with the Spring Boot backend through these endpoints:

- `GET /api/transactions` - Fetch all transactions
- `GET /api/transactions/analytics?month=X&year=Y` - Get filtered transactions for analytics
- `POST /api/transactions/upload` - Upload transaction files
- `GET /api/transactions/account/{accountNumber}` - Get transactions by account

## Transaction Categories

Transactions are automatically categorized based on description patterns:

- **Food & Dining** - Restaurants, cafes, food delivery services
- **Shopping** - E-commerce, retail stores, fashion
- **Transportation** - Taxi, fuel, public transport, airlines
- **Utilities** - Electricity, internet, mobile recharge
- **Healthcare** - Hospitals, pharmacies, medical services
- **Entertainment** - Movies, streaming services, gaming
- **Education** - Schools, online courses, books
- **Banking & Finance** - Bank fees, investments, loans
- **Income** - Salary, dividends, cashback
- **Other** - Uncategorized transactions

## Color Scheme

The application follows a blue-themed color palette:
- Primary Dark: `#1a252f`
- Primary Blue: `#2c3e50`
- Secondary Blue: `#3498db`
- Light Blue: `#5dade2`
- Accent Blue: `#85c1e9`

## File Structure

```
src/
├── components/
│   ├── Analytics/
│   │   └── AnalyticsTab.js
│   └── Upload/
│       └── UploadTab.js
├── services/
│   └── api.js
├── utils/
│   └── categories.js
├── styles/
│   └── theme.css
├── App.js
└── index.js
```

## Available Scripts

- `npm start` - Start development server (opens at http://localhost:3000)
- `npm run build` - Build for production  
- `npm test` - Run tests
- `npm run eject` - Eject from Create React App (not recommended)

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### Backend Connection Issues
- Ensure the backend server is running on port 8080
- Check if the context path is correctly set to `/pfms`
- Verify CORS is enabled in the backend

### File Upload Issues
- Ensure files are in .xls or .xlsx format
- Check file size is under 10MB
- Verify the file contains valid transaction data

### Chart Display Issues
- Clear browser cache and reload
- Ensure transactions have valid amounts and dates
- Check browser console for JavaScript errors
