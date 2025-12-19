import React, { useState, useEffect } from 'react';
import UploadModal from '../UploadModal';
import EnhancedUploadModal from './EnhancedUploadModal';

const UploadTab = () => {
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [useEnhancedUpload, setUseEnhancedUpload] = useState(true); // Toggle between old and new upload
  const [uploadResult, setUploadResult] = useState(null);

  useEffect(() => {
  }, []);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleUploadSuccess = (result, account) => {
    // Create more descriptive message based on import results
    let message = 'File processed successfully!';
    if (result.importedRecords > 0) {
      message = `Successfully imported ${result.importedRecords} transaction${result.importedRecords === 1 ? '' : 's'}!`;
    } else if (result.duplicateRecords > 0) {
      message = `File processed successfully! All ${result.duplicateRecords} transaction${result.duplicateRecords === 1 ? ' was' : 's were'} already imported (duplicates).`;
    }
    
    setUploadResult({
      success: true,
      message: message,
      data: result,
      account: account
    });
  };


  return (
    <div className="upload-container">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload Bank Statements</h2>
          <p className="card-subtitle">
            Import your bank transactions by selecting a file and account
          </p>
        </div>

        {/* Upload Button */}
        <div className="upload-action" style={{ textAlign: 'center', margin: '2rem 0' }}>
          <button 
            className="upload-button primary-button"
            onClick={handleOpenModal}
            style={{
              padding: '15px 30px',
              fontSize: '16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#4CAF50',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: '0 auto'
            }}
          >
            📤 Upload Bank Statement
          </button>
          <p style={{ 
            marginTop: '10px', 
            color: '#666', 
            fontSize: '14px' 
          }}>
            Select your Excel or PDF file and target account
          </p>
        </div>

        {/* Upload Result */}
        {uploadResult && (
          <div className={`upload-result ${uploadResult.success ? 'success' : 'error'}`}>
            <div className="result-title">
              {uploadResult.success ? '✅ Upload Successful' : '❌ Upload Failed'}
            </div>
            <p>{uploadResult.message}</p>
            
            {uploadResult.account && (
              <div className="account-info" style={{ 
                marginTop: '10px', 
                padding: '10px', 
                backgroundColor: '#f0f8ff', 
                borderRadius: '4px' 
              }}>
                <strong>Account:</strong> {uploadResult.account.name}
                {uploadResult.account.bankName && (
                  <span> ({uploadResult.account.bankName})</span>
                )}
              </div>
            )}
            
            {uploadResult.data && (
              <div className="result-stats">
                <div className="result-stat">
                  <div className="result-stat-value">
                    {uploadResult.data.totalRecords || 0}
                  </div>
                  <div className="result-stat-label">Total Records</div>
                </div>
                <div className="result-stat">
                  <div className="result-stat-value">
                    {uploadResult.data.importedRecords || 0}
                  </div>
                  <div className="result-stat-label">Imported</div>
                </div>
                <div className="result-stat">
                  <div className="result-stat-value">
                    {uploadResult.data.duplicateRecords || 0}
                  </div>
                  <div className="result-stat-label">Duplicates</div>
                </div>
                <div className="result-stat">
                  <div className="result-stat-value">
                    {uploadResult.data.failedRecords || 0}
                  </div>
                  <div className="result-stat-label">Failed</div>
                </div>
              </div>
            )}
            
            <button 
              onClick={() => setUploadResult(null)}
              style={{
                marginTop: '15px',
                padding: '8px 16px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              Clear Results
            </button>
          </div>
        )}

        {/* Upload Modal */}
        <UploadModal 
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onUploadSuccess={handleUploadSuccess}
        />

        {/* Instructions */}
        <div className="card" style={{ marginTop: '2rem', background: 'rgba(52, 152, 219, 0.02)' }}>
          <div className="card-header">
            <h3 className="card-title">How to Upload</h3>
          </div>
          
          <div style={{ textAlign: 'left', color: 'var(--text-light)' }}>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Step 1:</strong> Click "Upload Bank Statement" button above
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Step 2:</strong> Select the account where transactions should be imported
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Step 3:</strong> Choose your bank statement file (.xls, .xlsx, or .pdf)
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Step 4:</strong> Click "Upload Transactions" to import
            </div>
          </div>

          {/* Upload Method Toggle */}
          <div style={{ marginTop: '1.5rem', marginBottom: '1rem', textAlign: 'center' }}>
            <div style={{ marginBottom: '10px' }}>
              <strong>Upload Method:</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
              <button
                onClick={() => setUseEnhancedUpload(true)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  border: useEnhancedUpload ? '2px solid #4CAF50' : '1px solid #ddd',
                  background: useEnhancedUpload ? '#e8f5e8' : 'white',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                🌟 Universal Mapping (New)
              </button>
              <button
                onClick={() => setUseEnhancedUpload(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '4px',
                  border: !useEnhancedUpload ? '2px solid #4CAF50' : '1px solid #ddd',
                  background: !useEnhancedUpload ? '#e8f5e8' : 'white',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                🏦 Bank Auto-Detection (Legacy)
              </button>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            {useEnhancedUpload ? (
              <>
                <strong>🌟 Universal Format Support:</strong>
                <ul style={{ textAlign: 'left', color: 'var(--text-light)', marginLeft: '1rem', marginTop: '0.5rem' }}>
                  <li><strong>Any Bank:</strong> Support for any Excel or PDF format from any bank</li>
                  <li><strong>Custom Mapping:</strong> Map your specific columns to transaction fields</li>
                  <li><strong>Smart Detection:</strong> Automatic field suggestions based on column headers</li>
                  <li><strong>Template System:</strong> Save and reuse column mappings</li>
                  <li><strong>File Size:</strong> Maximum 10MB per file (.xls, .xlsx, .pdf)</li>
                </ul>
              </>
            ) : (
              <>
                <strong>Supported Banks & Formats (Legacy):</strong>
                <ul style={{ textAlign: 'left', color: 'var(--text-light)', marginLeft: '1rem', marginTop: '0.5rem' }}>
                  <li><strong>HDFC Bank:</strong> Standard account statements (.xls, .xlsx)</li>
                  <li><strong>ICICI Bank:</strong> Detailed transaction statements (.xls, .xlsx)</li>
                  <li><strong>File Size:</strong> Maximum 10MB per file</li>
                </ul>
              </>
            )}
          </div>
          
          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--background-white)', borderRadius: 'var(--radius-sm)' }}>
            <strong>💡 How it Works:</strong>
            {useEnhancedUpload ? (
              <ul style={{ marginLeft: '1rem', marginTop: '0.5rem' }}>
                <li><strong>Step 1:</strong> Upload any Excel or PDF bank statement</li>
                <li><strong>Step 2:</strong> Preview your file structure and columns</li>
                <li><strong>Step 3:</strong> Map columns to transaction fields (auto-suggested)</li>
                <li><strong>Step 4:</strong> Import with full control over the process</li>
                <li><strong>Flexibility:</strong> Works with any bank format, custom layouts, and unusual structures</li>
              </ul>
            ) : (
              <ul style={{ marginLeft: '1rem', marginTop: '0.5rem' }}>
                <li><strong>Account Selection Required:</strong> You must select an account before uploading</li>
                <li><strong>Automatic Detection:</strong> The system detects your bank and processes transactions accordingly</li>
                <li><strong>Duplicate Prevention:</strong> Duplicate transactions are automatically filtered out</li>
                <li><strong>Account Linking:</strong> All transactions will be properly linked to your selected account</li>
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Conditional Modal Rendering */}
      {useEnhancedUpload ? (
        <EnhancedUploadModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onUploadSuccess={handleUploadSuccess}
        />
      ) : (
        <UploadModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onUploadSuccess={handleUploadSuccess}
        />
      )}
    </div>
  );
};

export default UploadTab;