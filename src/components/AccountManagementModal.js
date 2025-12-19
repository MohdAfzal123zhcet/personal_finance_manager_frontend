import React, { useState, useEffect } from 'react';
import { X, Plus, Edit2, Trash2, CreditCard, Wallet, PiggyBank, IndianRupee, Building, Briefcase } from 'lucide-react';
import { accountAPI } from '../services/api';

const AccountManagementModal = ({ isOpen, onClose }) => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'BANK_ACCOUNT',
    accountNumber: '',
    bankName: '',
    initialBalance: '',
    currency: 'INR',
    description: ''
  });

  const accountTypes = [
    { value: 'BANK_ACCOUNT', label: 'Bank Account', icon: Building },
    { value: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
    { value: 'SAVINGS', label: 'Savings Account', icon: PiggyBank },
    { value: 'CURRENT', label: 'Current Account', icon: Briefcase },
    { value: 'INVESTMENT', label: 'Investment Account', icon: IndianRupee }
  ];

  useEffect(() => {
    if (isOpen) {
      fetchAccounts();
    }
  }, [isOpen]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await accountAPI.getAllAccounts();
      setAccounts(response.data || []);
    } catch (err) {
      setError('Failed to fetch accounts');
      console.error('Error fetching accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const accountData = {
        ...formData,
        initialBalance: formData.initialBalance ? parseFloat(formData.initialBalance) : 0
      };

      if (editingAccount) {
        await accountAPI.updateAccount(editingAccount.id, accountData);
      } else {
        await accountAPI.createAccount(accountData);
      }

      await fetchAccounts();
      resetForm();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save account');
      console.error('Error saving account:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setFormData({
      name: account.name || '',
      type: account.type || 'BANK_ACCOUNT',
      accountNumber: account.accountNumber || '',
      bankName: account.bankName || '',
      initialBalance: account.initialBalance?.toString() || '',
      currency: account.currency || 'INR',
      description: account.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (accountId) => {
    if (window.confirm('Are you sure you want to delete this account?')) {
      try {
        setLoading(true);
        await accountAPI.deleteAccount(accountId);
        await fetchAccounts();
      } catch (err) {
        setError('Failed to delete account');
        console.error('Error deleting account:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'BANK_ACCOUNT',
      accountNumber: '',
      bankName: '',
      initialBalance: '',
      currency: 'INR',
      description: ''
    });
    setEditingAccount(null);
    setShowForm(false);
  };

  const getAccountTypeIcon = (type) => {
    const accountType = accountTypes.find(t => t.value === type);
    return accountType ? accountType.icon : Building;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount).replace('₹', '₹');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center">
            <Wallet className="h-6 w-6 mr-2 text-purple-600" />
            Manage Accounts
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Content */}
        <div className="p-6">
          {!showForm ? (
            <>
              {/* Add Account Button */}
              <div className="mb-6">
                <button
                  onClick={() => setShowForm(true)}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Account
                </button>
              </div>

              {/* Accounts List */}
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                </div>
              ) : accounts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accounts.map((account) => {
                    const IconComponent = getAccountTypeIcon(account.type);
                    return (
                      <div
                        key={account.id}
                        className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <IconComponent className="h-8 w-8 text-purple-600" />
                            <div>
                              <div className="flex items-center space-x-2">
                                <h3 className="font-semibold text-gray-800">{account.name}</h3>
                                {account.isSystemAccount && (
                                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                    System
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600">
                                {accountTypes.find(t => t.value === account.type)?.label || account.type}
                              </p>
                              {account.accountNumber && (
                                <p className="text-xs text-gray-500">
                                  {account.accountNumber}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEdit(account)}
                              className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            {!account.isSystemAccount && (
                              <button
                                onClick={() => handleDelete(account.id)}
                                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">Balance:</span>
                            <span className="font-semibold text-gray-800">
                              {formatCurrency(account.initialBalance || 0)}
                            </span>
                          </div>
                          {account.bankName && (
                            <div className="mt-1 text-xs text-gray-500">
                              {account.bankName}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Wallet className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">No accounts found</p>
                  <p className="text-sm text-gray-400">Add your first account to get started</p>
                </div>
              )}
            </>
          ) : (
            /* Account Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  {editingAccount ? 'Edit Account' : 'Add New Account'}
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Account Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Account Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    readOnly={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                    placeholder="e.g., My Savings Account"
                  />
                </div>

                {/* Account Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Account Type *
                  </label>
                  <select
                    required
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    disabled={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                  >
                    {accountTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Account Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Account Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    readOnly={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                    placeholder="Enter account number"
                  />
                </div>

                {/* Bank Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bank/Institution Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    readOnly={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                    placeholder="e.g., HDFC Bank"
                  />
                </div>

                {/* Initial Balance */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Initial Balance
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.initialBalance}
                    onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
                    readOnly={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                    placeholder="0.00"
                  />
                </div>

                {/* Currency */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Currency
                  </label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    disabled={editingAccount && formData.type === 'CASH'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                    }`}
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  readOnly={editingAccount && formData.type === 'CASH'}
                  rows={3}
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none ${
                    editingAccount && formData.type === 'CASH' ? 'bg-gray-100 cursor-not-allowed' : ''
                  }`}
                  placeholder="Optional description or notes about this account"
                />
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Saving...' : (editingAccount ? 'Update Account' : 'Add Account')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountManagementModal;