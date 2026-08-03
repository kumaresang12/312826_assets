import { useState, useRef } from 'react';
import { bulk_upload_attendance } from '../api-client';
import type { BulkUploadResponse } from '../types';

export default function BulkPage() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<BulkUploadResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setResult(null);
    setToast(null);

    try {
      const response = await bulk_upload_attendance(file);
      setResult(response);
      setToast('Bulk upload initiated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Upload Attendance</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Upload Attendance File</h2>
        </div>
        <div className="card-content">
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            
            <div style={{ marginBottom: '2rem' }}>
              <p style={{ color: 'var(--color-gray-600)', marginBottom: '1rem' }}>
                Select a CSV or Excel file containing attendance data
              </p>
              
              <button
                className="btn btn-primary"
                onClick={triggerFileInput}
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Choose File'}
              </button>
            </div>

            {result && (
              <div className="card" style={{ marginTop: '2rem', textAlign: 'left' }}>
                <div className="card-header">
                  <h3 className="card-title">Upload Results</h3>
                </div>
                <div className="card-content">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                    <div>
                      <strong>Job ID:</strong> {result.job_id}
                    </div>
                    <div>
                      <strong>Status:</strong> 
                      <span className={`badge ${
                        result.status === 'completed' ? 'badge-success' : 
                        result.status === 'failed' ? 'badge-error' : 'badge-warning'
                      }`} style={{ marginLeft: '0.5rem' }}>
                        {result.status}
                      </span>
                    </div>
                    <div>
                      <strong>Total Records:</strong> {result.total_records}
                    </div>
                    <div>
                      <strong>Valid Records:</strong> 
                      <span style={{ color: 'var(--color-success)', marginLeft: '0.5rem' }}>
                        {result.valid_records}
                      </span>
                    </div>
                    <div>
                      <strong>Invalid Records:</strong>
                      <span style={{ color: 'var(--color-error)', marginLeft: '0.5rem' }}>
                        {result.invalid_records}
                      </span>
                    </div>
                  </div>

                  {result.error_details && result.error_details.length > 0 && (
                    <div style={{ marginTop: '1rem' }}>
                      <h4>Error Details:</h4>
                      <div style={{ 
                        backgroundColor: 'var(--color-gray-50)', 
                        padding: '1rem', 
                        borderRadius: 'var(--border-radius)',
                        maxHeight: '200px',
                        overflow: 'auto'
                      }}>
                        {result.error_details.map((error, index) => (
                          <div key={index} style={{ marginBottom: '0.5rem' }}>
                            <code>{JSON.stringify(error, null, 2)}</code>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: 'var(--color-gray-50)', borderRadius: 'var(--border-radius)' }}>
              <h4>File Format Requirements:</h4>
              <ul style={{ textAlign: 'left', marginTop: '0.5rem' }}>
                <li>CSV or Excel format (.csv, .xlsx, .xls)</li>
                <li>Required columns: student_id, class_id, date, status</li>
                <li>Optional columns: remarks</li>
                <li>Date format: YYYY-MM-DD</li>
                <li>Status values: Present, Absent, Leave, Sick Leave, Half-day</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}