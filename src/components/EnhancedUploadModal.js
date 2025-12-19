import React, { useState, useRef, useEffect } from 'react';
import { transactionAPI, handleApiError } from '../services/api';
import AccountSelector from './AccountSelector';
import PDFPasswordModal from './PDFPasswordModal';

const EnhancedUploadModal = ({ isOpen, onClose, onUploadSuccess }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [forceRefreshAccounts, setForceRefreshAccounts] = useState(false);
  const [showPDFPasswordModal, setShowPDFPasswordModal] = useState(false);
  const [pdfPasswordError, setPdfPasswordError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setForceRefreshAccounts(prev => !prev);
    }
  }, [isOpen]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setError('');

    if (file) {
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith('.xls') || fileName.endsWith('.xlsx') || fileName.endsWith('.pdf')) {
        setSelectedFile(file);
      } else {
        setError('Please select a valid file (.xls, .xlsx, or .pdf)');
        setSelectedFile(null);
      }
    }
  };

  const handleAccountSelect = (accountId, account) => {
    setSelectedAccountId(accountId);
    setSelectedAccount(account);
    setError('');
  };

  const checkPDFPassword = async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:8080/pfms/api/transactions/check-pdf-password', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      const data = await response.json();
      return data.passwordRequired;
    } catch (error) {
      throw new Error('Failed to check PDF password requirements');
    }
  };

  const uploadPDFWithPassword = async (file, accountId, password) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('accountId', accountId);
    if (password) {
      formData.append('password', password);
    }

    const response = await fetch('http://localhost:8080/pfms/api/transactions/upload-pdf', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: formData
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'PDF upload failed');
    }

    return response.json();
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setError('Please select a file to upload');
      return;
    }

    if (!selectedAccountId) {
      setError('Please select an account');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setError('');

      // Handle PDF files
      if (selectedFile.name.toLowerCase().endsWith('.pdf')) {
        const passwordRequired = await checkPDFPassword(selectedFile);

        if (passwordRequired) {
          setUploading(false);
          setShowPDFPasswordModal(true);
          return;
        }

        // Upload PDF without password
        const result = await uploadPDFWithPassword(selectedFile, selectedAccountId, null);
        onUploadSuccess(result, selectedAccount);
      } else {
        // Handle Excel files (existing logic)
        const response = await transactionAPI.uploadTransactions(
          selectedFile,
          selectedAccountId,
          (progressEvent) => {
            const progress = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(progress);
          }
        );
        onUploadSuccess(response.data, selectedAccount);
      }

      resetForm();
      onClose();

    } catch (err) {
      const errorInfo = handleApiError(err);
      setError(errorInfo.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handlePDFPasswordSubmit = async (password) => {
    try {
      setPdfPasswordError('');
      const result = await uploadPDFWithPassword(selectedFile, selectedAccountId, password);

      setShowPDFPasswordModal(false);
      onUploadSuccess(result, selectedAccount);
      resetForm();
      onClose();
    } catch (error) {
      setPdfPasswordError(error.message || 'Invalid password or upload failed');
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setSelectedAccountId(null);
    setSelectedAccount(null);
    setError('');
    setUploadProgress(0);
    setShowPDFPasswordModal(false);
    setPdfPasswordError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (!uploading) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="modal-overlay" onClick={handleClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Upload Bank Statement</h2>
            <button
              className="modal-close-button"
              onClick={handleClose}
              disabled={uploading}
            >
              ×
            </button>
          </div>

          <div className="modal-body">
            <form onSubmit={handleUpload}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <AccountSelector
                  selectedAccountId={selectedAccountId}
                  onAccountSelect={handleAccountSelect}
                  disabled={uploading}
                  forceRefresh={forceRefreshAccounts}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label className="form-label">
                  Select Bank Statement File <span className="required">*</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xls,.xlsx,.pdf,*"
                  onChange={handleFileSelect}
                  disabled={uploading}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                />
                {selectedFile && (
                  <div style={{
                    fontSize: '12px',
                    color: '#666',
                    marginTop: '4px'
                  }}>
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </div>

              {uploading && (
                <div className="progress-container" style={{ marginBottom: '20px' }}>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${uploadProgress}%`,
                        height: '6px',
                        backgroundColor: '#4CAF50',
                        borderRadius: '3px',
                        transition: 'width 0.3s ease'
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '12px', marginTop: '4px' }}>
                    Uploading... {uploadProgress}%
                  </div>
                </div>
              )}

              {error && (
                <div className="error-message" style={{
                  color: '#e74c3c',
                  backgroundColor: '#fdf2f2',
                  padding: '10px',
                  borderRadius: '4px',
                  marginBottom: '20px',
                  fontSize: '14px'
                }}>
                  {error}
                </div>
              )}

              {selectedFile && selectedAccount && (
                <div className="upload-summary" style={{
                  backgroundColor: '#f8f9fa',
                  padding: '15px',
                  borderRadius: '4px',
                  marginBottom: '20px',
                  fontSize: '14px'
                }}>
                  <strong>Upload Summary:</strong>
                  <div style={{ marginTop: '8px' }}>
                    <div>📁 File: {selectedFile.name}</div>
                    <div>🏦 Account: {selectedAccount.name}</div>
                    {selectedAccount.bankName && (
                      <div>🏢 Bank: {selectedAccount.bankName}</div>
                    )}
                  </div>
                </div>
              )}

              <div className="supported-formats" style={{
                backgroundColor: '#e3f2fd',
                padding: '12px',
                borderRadius: '4px',
                marginBottom: '20px',
                fontSize: '12px',
                color: '#1565c0'
              }}>
                <strong>Supported formats:</strong> Excel files (.xls, .xlsx) and PDF files (.pdf) from any bank
                <br />
                <strong>Maximum file size:</strong> 10MB
                <br />
                <strong>PDF Support:</strong> Password-protected PDFs supported
              </div>
            </form>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              onClick={handleClose}
              disabled={uploading}
              style={{
                padding: '10px 20px',
                marginRight: '10px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: 'white',
                cursor: uploading ? 'not-allowed' : 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleUpload}
              disabled={!selectedFile || !selectedAccountId || uploading}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                backgroundColor: (!selectedFile || !selectedAccountId || uploading) ? '#ccc' : '#4CAF50',
                color: 'white',
                cursor: (!selectedFile || !selectedAccountId || uploading) ? 'not-allowed' : 'pointer'
              }}
            >
              {uploading ? `Uploading... ${uploadProgress}%` : 'Upload Transactions'}
            </button>
          </div>
        </div>
      </div>

      <PDFPasswordModal
        isOpen={showPDFPasswordModal}
        onClose={() => {
          setShowPDFPasswordModal(false);
          setPdfPasswordError('');
        }}
        onSubmit={handlePDFPasswordSubmit}
        fileName={selectedFile?.name}
        error={pdfPasswordError}
      />
    </>
  );
};

export default EnhancedUploadModal;