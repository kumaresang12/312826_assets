import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { import_students_csv } from '../api-client';
import type { ImportResult } from '../types';

export default function ImportPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await import_students_csv(file);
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
        <h1 className="page-title">Import Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back to Students</button>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label">CSV File</label>
          <input className="input" type="file" accept=".csv" onChange={e => setFile(e.target.files?.[0] || null)} />
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Columns: full_name, email, phone_number</p>
        </div>
        <button className="btn btn-primary" onClick={handleImport} disabled={!file || loading}>{loading ? 'Importing...' : 'Import'}</button>
        {error && <div style={{ color: 'var(--color-danger)', marginTop: '1rem' }}>{error}</div>}
        {result && (
          <div className="import-result" style={{ marginTop: '1rem' }}>
            <h4>Import Result</h4>
            <p>Total: {result.total_rows} | Success: {result.successful} | Failed: {result.failed}</p>
            {result.errors.length > 0 && (
              <div className="import-errors">
                {result.errors.map((err, i) => (
                  <div key={i} className="import-error-item">Row {err.row}: {err.field} - {err.message}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}