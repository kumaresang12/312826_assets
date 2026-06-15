import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { import_students } from '../api-client';
import type { ImportResultResponse } from '../types';
export default function ImportPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [validateOnly, setValidateOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResultResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const res = await import_students(file, validateOnly);
      setResult(res);
      if (!validateOnly && res.failed === 0) setToast('Import completed successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Import Students</h1>
          <p className="page-subtitle">Batch import students from CSV or Excel file</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Upload File</label>
            <input type="file" accept=".csv,.xlsx,.xls" className="form-input" onChange={e => setFile(e.target.files?.[0] || null)} />
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input type="checkbox" checked={validateOnly} onChange={e => setValidateOnly(e.target.checked)} />
              Validate only (do not import)
            </label>
          </div>
          <button className="btn btn-primary" onClick={handleImport} disabled={!file || loading}>
            {loading ? 'Processing...' : (validateOnly ? 'Validate' : 'Import')}
          </button>
        </div>
      </div>
      {result && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h3 className="card-title">Import Results</h3>
          </div>
          <div className="card-body">
            <div className="stats-grid" style={{ marginBottom: '1rem' }}>
              <div className="stat-card"><div className="stat-value">{result.total_rows}</div><div className="stat-label">Total Rows</div></div>
              <div className="stat-card success"><div className="stat-value">{result.successful}</div><div className="stat-label">Successful</div></div>
              <div className="stat-card danger"><div className="stat-value">{result.failed}</div><div className="stat-label">Failed</div></div>
            </div>
            {result.errors.length > 0 && (
              <div>
                <h4 style={{ marginBottom: '0.5rem' }}>Errors:</h4>
                <table className="data-table">
                  <thead><tr><th>Row</th><th>Field</th><th>Message</th></tr></thead>
                  <tbody>
                    {result.errors.map((err, i) => (
                      <tr key={i}><td>{err.row}</td><td>{err.field}</td><td>{err.message}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}