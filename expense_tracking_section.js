      {/* Expense Tracking Modal */}
      {showExpenseTrackingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 p-6 transform transition-all duration-300 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                <Target className="h-6 w-6 mr-2 text-purple-600" />
                Expense Tracking
              </h2>
              <button
                onClick={() => setShowExpenseTrackingModal(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Preferences Card */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">⚙️</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Preferences</h3>
                  <p className="text-sm text-gray-600 mb-4">Customize your expense tracking settings</p>
                  <button 
                    onClick={() => alert('Preferences settings coming soon!')}
                    className="mt-auto px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                  >
                    Open Settings
                  </button>
                </div>
              </div>
              
              {/* Weekly Summary Card */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">📊</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Weekly Summary</h3>
                  <p className="text-sm text-gray-600 mb-4">View your spending patterns and trends</p>
                  <button 
                    onClick={() => {
                      const weeklyData = [];
                      const now = new Date();
                      for (let i = 6; i >= 0; i--) {
                        const date = new Date(now);
                        date.setDate(date.getDate() - i);
                        const dayExpenses = transactions
                          .filter(t => {
                            const tDate = new Date(t.transactionDate);
                            return tDate.toDateString() === date.toDateString() && t.withdrawalAmount > 0;
                          })
                          .reduce((sum, t) => sum + (parseFloat(t.withdrawalAmount) || 0), 0);
                        // Need to add import { format } from 'date-fns' at the top of the component file where this is used
                        const { format } = require('date-fns');
                        weeklyData.push(`${format(date, 'eee')}: ${formatCurrency(dayExpenses)}`);
                      }
                      alert('Weekly Breakdown:\n\n' + weeklyData.join('\n'));
                    }}
                    className="mt-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    View Summary
                  </button>
                </div>
              </div>
              
              {/* Export Statement Card */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 hover:shadow-lg transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center text-center h-full">
                  <div className="text-4xl mb-3">📄</div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Export Statement</h3>
                  <p className="text-sm text-gray-600 mb-4">Generate detailed expense reports</p>
                  <button 
                    onClick={() => {
                      const reportData = {
                        generatedDate: new Date().toISOString(),
                        totalTransactions: transactions.length,
                        totalExpenses: analytics.totalExpenses,
                        totalIncome: analytics.totalIncome,
                        currentBalance: analytics.balance,
                        categoryBreakdown: analytics.categoryTotals,
                        transactions: transactions.map(t => ({
                          date: t.transactionDate,
                          description: t.narration,
                          amount: t.withdrawalAmount || t.depositAmount,
                          type: t.withdrawalAmount > 0 ? 'Expense' : 'Income',
                          balance: t.closingBalance
                        }))
                      };
                      
                      const dataStr = JSON.stringify(reportData, null, 2);
                      const dataBlob = new Blob([dataStr], {type: 'application/json'});
                      const url = URL.createObjectURL(dataBlob);
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = `expense_report_${new Date().toISOString().split('T')[0]}.json`;
                      link.click();
                      URL.revokeObjectURL(url);
                      
                      alert('Expense report exported successfully!');
                    }}
                    className="mt-auto px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    Export Report
                  </button>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center mt-6">
              <button
                onClick={() => setShowExpenseTrackingModal(false)}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:shadow-lg transition-all duration-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}