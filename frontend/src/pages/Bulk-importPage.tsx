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
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await bulk_import_students(file, skipDuplicates);
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Import Students</h1>
        <p className="page-subtitle">Upload a CSV or Excel file to import multiple students</p>
      </div>
      <div className="card">
        <div className="file-upload" onClick={() => document.getElementById('file-input')?.click()}>
          <div className="file-upload-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} width={48} height={48}><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
          </div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>{file ? file.name : 'Click to select file'}</div>
          <div style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>Supports CSV and Excel files</div>
          <input id="file-input" type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
        <div className="form-group" style={{ marginTop: 20 }}>
          <div className="checkbox-group">
            <input type="checkbox" className="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
            <span>Skip duplicate records</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>Cancel</button>
          <button className="btn btn-primary" disabled={!file || loading} onClick={handleUpload}>{loading ? 'Importing...' : 'Import Students'}</button>
        </div>
        {error && <p style={{ color: 'var(--color-danger)', marginTop: 16 }}>{error}</p>}
        {result && (
          <div style={{ marginTop: 24 }}>
            <h4 style={{ marginBottom: 12 }}>Import Results</h4>
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-value" style={{ color: 'var(--color-success)' }}>{result.imported_count}</div>
                <div className="stat-label">Imported</div>
              </div>
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{result.skipped_count}</div>
                <div className="stat-label">Skipped</div>
              </div>
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{result.error_count}</div>
                <div className="stat-label">Errors</div>
              </div>
            </div>
            {result.errors.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <h5 style={{ marginBottom: 8 }}>Errors:</h5>
                {result.errors.slice(0, 10).map((e, i) => (
                  <div key={i} style={{ padding: 8, background: 'var(--color-danger-light)', borderRadius: 4, marginBottom: 4, fontSize: 13 }}>
                    Row {e.row}: {e.message}
                  </div>
                ))}
                {result.errors.length > 10 && <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>...and {result.errors.length - 10} more errors</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}