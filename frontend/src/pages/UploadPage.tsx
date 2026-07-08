import { useState } from 'react'
import { upload_csv_file } from '../api-client'
import type { ValidationResponse } from '../types'

export default function UploadPage() {
  const [resultId, setResultId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [validation, setValidation] = useState<ValidationResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        setToast('Please select a CSV file');
        return;
      }
      setSelectedFile(file);
      setValidation(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !resultId) return;

    setUploading(true);
    try {
      const response = await upload_csv_file(resultId, selectedFile);
      setValidation(response);
      setToast('File uploaded successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        setSelectedFile(file);
        setValidation(null);
      } else {
        setToast('Please select a CSV file');
      }
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload CSV File</h1>
        <p className="page-subtitle">Upload student result data for validation and publishing</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">File Upload</h2>
        </div>

        <form onSubmit={handleUpload}>
          <div className="form-group">
            <label className="form-label">Result Publication ID *</label>
            <input
              type="text"
              className="form-input"
              value={resultId}
              onChange={(e) => setResultId(e.target.value)}
              placeholder="Enter result publication UUID"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">CSV File *</label>
            <div 
              className="file-upload"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <input
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                required
              />
              <div>
                {selectedFile ? (
                  <div>
                    <strong>{selectedFile.name}</strong>
                    <br />
                    <small>{(selectedFile.size / 1024).toFixed(1)} KB</small>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📄</div>
                    <div>Drop CSV file here or click to browse</div>
                    <small style={{ color: 'var(--gray-500)' }}>Accepts .csv files only</small>
                  </div>
                )}
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={!selectedFile || !resultId || uploading}
          >
            {uploading ? 'Uploading...' : 'Upload File'}
          </button>
        </form>
      </div>

      {validation && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Validation Results</h2>
          </div>

          <div className="grid grid-2">
            <div>
              <div className="form-label">Status</div>
              <span className={`status-badge ${validation.status === 'COMPLETED' ? 'status-published' : 
                validation.status === 'FAILED' ? 'status-unpublished' : 'status-scheduled'}`}>
                {validation.status}
              </span>
            </div>
            <div>
              <div className="form-label">Total Records</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600 }}>{validation.total_records}</div>
            </div>
            <div>
              <div className="form-label">Valid Records</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--success-color)' }}>
                {validation.valid_records}
              </div>
            </div>
            <div>
              <div className="form-label">Error Count</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--error-color)' }}>
                {validation.error_count}
              </div>
            </div>
          </div>

          {validation.errors && validation.errors.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h4 style={{ marginBottom: '1rem', color: 'var(--error-color)' }}>Validation Errors</h4>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {validation.errors.map((error, index) => (
                  <div 
                    key={index} 
                    style={{ 
                      padding: '0.5rem', 
                      background: 'var(--gray-50)', 
                      border: '1px solid var(--gray-200)',
                      borderRadius: '0.25rem',
                      marginBottom: '0.5rem'
                    }}
                  >
                    <strong>Row {error.row}</strong>
                    {error.column && <span> - Column: {error.column}</span>}
                    <br />
                    <span style={{ color: 'var(--error-color)' }}>{error.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}