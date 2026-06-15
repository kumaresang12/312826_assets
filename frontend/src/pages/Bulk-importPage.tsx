import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bulk_import_students } from '../api-client';
import type { BulkImportResult } from '../types';

export default function BulkImportPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BulkImportResult | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const data = await bulk_import_students(file, skipDuplicates);
      setResult(data);
      setToast({ message: `Imported ${data.imported_count} students`, type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Import Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Upload File</h3>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-md)', margin: '20px 0' }}>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            style={{ display: 'none' }}
            id="file-input"
          />
          <label htmlFor="file-input" style={{ cursor: 'pointer' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📄</div>
            <div style={{ marginBottom: 8 }}>{file ? file.name : 'Click to select a CSV or Excel file'}</div>
            <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Supported formats: CSV, XLSX, XLS</div>
          </label>
        </div>

        <label className="form-checkbox" style={{ marginBottom: 20 }}>
          <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
          Skip duplicate records
        </label>

        <button className="btn btn-primary" onClick={handleSubmit} disabled={!file || loading}>
          {loading ? 'Importing...' : 'Import Students'}
        </button>
      </div>

      {result && (
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header">
            <h3 className="card-title">Import Results</h3>
          </div>
          <div className="stats-grid" style={{ marginBottom: 20 }}>
            <div style={{ padding: 16, background: 'var(--color-success-bg)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-success)' }}>{result.imported_count}</div>
              <div style={{ color: 'var(--color-text-secondary)' }}>Imported</div>
            </div>
            <div style={{ padding: 16, background: 'var(--color-warning-bg)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-warning)' }}>{result.skipped_count}</div>
              <div style={{ color: 'var(--color-text-secondary)' }}>Skipped</div>
            </div>
            <div style={{ padding: 16, background: 'var(--color-danger-bg)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-danger)' }}>{result.error_count}</div>
              <div style={{ color: 'var(--color-text-secondary)' }}>Errors</div>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div>
              <h4 style={{ marginBottom: 12 }}>Errors</h4>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.errors.map((err, i) => (
                      <tr key={i}>
                        <td>{err.row}</td>
                        <td>{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>
      )}
    </div>
  );
}