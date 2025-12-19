import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export const exportTransactionsToExcel = (transactions, formatCurrency, accounts = []) => {
  if (!transactions || transactions.length === 0) {
    alert('No transactions to export');
    return;
  }

  // Helper function to safely format dates
  const formatDateSafely = (dateInput) => {
    if (!dateInput) return '';
    
    try {
      let date;
      
      // Handle array format from Spring Boot LocalDateTime serialization
      if (Array.isArray(dateInput)) {
        const [year, month, day, hour = 0, minute = 0, second = 0] = dateInput;
        date = new Date(year, month - 1, day, hour, minute, second);
      } else {
        date = new Date(dateInput);
      }
      
      if (isNaN(date.getTime())) {
        return '';
      }
      
      return format(date, 'dd/MM/yyyy');
    } catch (error) {
      console.error('Error formatting date for Excel export:', dateInput, error);
      return '';
    }
  };

  // Helper function to get account number from transaction data
  const getAccountNumber = (transaction) => {
    // Check if it's a cash transaction first
    if (transaction.bankName === 'CASH' || transaction.accountNumber === 'CASH' || 
        (transaction.transactionSource === 'MANUAL' && !transaction.accountId)) {
      return 'CASH';
    }
    // Use account number directly from transaction data (backend provides this)
    return transaction.accountNumber || 'Unknown Account';
  };

  // Prepare data for Excel export
  const excelData = transactions.map(transaction => ({
    'Date': formatDateSafely(transaction.transactionDateTime || transaction.transactionDate),
    'Description': transaction.description || '',
    'Account': getAccountNumber(transaction),
    'Debit Amount': transaction.debitAmount ? parseFloat(transaction.debitAmount) : '',
    'Credit Amount': transaction.creditAmount ? parseFloat(transaction.creditAmount) : '',
    'Category': transaction.categoryName || transaction.category?.name || 'Uncategorized',
    'Type': transaction.isExpense ? 'Expense' : transaction.isIncome ? 'Income' : '',
    'Source': transaction.transactionSource === 'MANUAL' ? 'Manual' : 'Imported',
    'Remarks': transaction.remarks || '',
    'Auto Categorized': transaction.autoCategorized ? 'Yes' : 'No'
  }));

  // Create workbook and worksheet
  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  
  // Set column widths
  const columnWidths = [
    { wch: 12 }, // Date
    { wch: 30 }, // Description
    { wch: 15 }, // Account
    { wch: 12 }, // Debit Amount
    { wch: 12 }, // Credit Amount
    { wch: 15 }, // Category
    { wch: 10 }, // Type
    { wch: 10 }, // Source
    { wch: 20 }, // Remarks
    { wch: 12 }  // Auto Categorized
  ];
  worksheet['!cols'] = columnWidths;

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');

  // Generate filename with current date
  const today = new Date();
  const dateStr = format(today, 'yyyy-MM-dd');
  const filename = `transactions_export_${dateStr}.xlsx`;

  // Write and download file
  XLSX.writeFile(workbook, filename);
};