import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bulk_import_students } from '../api-client';
import type { BulkImportResponse } from '../types';

export default function BulkImportPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BulkImportResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const res = await bulk_import_students(file, skipDuplicates);
      setResult(res);
      setToast(`Import complete: ${res.successful} students added`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Import Students</h1>
          <p className="page-subtitle">Import students from CSV or Excel file</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back to Students</button>
      </div>

      <div className="card">
        <div className="card-body">
          {!result ? (
            <>
              <div className="form-group">
                <label className="form-label">Select File (CSV or Excel)</label>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="form-input"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox-group">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    checked={skipDuplicates}
                    onChange={e => setSkipDuplicates(e.target.checked)}
                  />
                  Skip duplicate records
                </label>
              </div>
              <button className="btn btn-primary" onClick={handleUpload} disabled={!file || loading}>
                {loading ? 'Importing...' : 'Upload & Import'}
              </button>
            </>
          ) : (
            <div>
              <h3 className="mb-2">Import Results</h3>
              <div className="detail-grid mb-3">
                <div className="detail-item">
                  <span className="detail-label">Total Rows</span>
                  <span className="detail-value">{result.total_rows}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Successful</span>
                  <span className="detail-value" style={{ color: 'var(--color-success)' }}>{result.successful}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Failed</span>
                  <span className="detail-value" style={{ color: 'var(--color-error)' }}>{result.failed}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Duplicates Skipped</span>
                  <span className="detail-value">{result.duplicates_skipped}</span>
                </div>
              </div>
              {result.errors.length > 0 && (
                <div className="mb-3">
                  <h4 className="mb-1">Errors</h4>
                  <div style={{ maxHeight: '200px', overflow: 'auto' }}>
                    {result.errors.map((err, i) => (
                      <div key={i} className="text-sm text-muted mb-1">
                        Row {err.row}: {err.field} - {err.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button className="btn btn-primary" onClick={() => navigate('/students')}>Go to Students</button>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}