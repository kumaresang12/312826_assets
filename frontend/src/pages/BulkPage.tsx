import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bulk_create_enrollments } from '../api-client';
import type { BulkEnrollmentResponse } from '../types';
export default function BulkPage() {
  const navigate = useNavigate();
  const [jsonInput, setJsonInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BulkEnrollmentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const data = JSON.parse(jsonInput);
      const res = await bulk_create_enrollments(data);
      setResult(res);
      setToast(`Processed ${res.total} enrollments: ${res.successful} success, ${res.failed} failed`);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Bulk Enrollments</h1><p className="page-subtitle">Create multiple enrollments at once</p></div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">JSON Input</label>
            <textarea className="form-textarea" rows={10} value={jsonInput} onChange={e => setJsonInput(e.target.value)} placeholder={'{"enrollments": [{"student_id": "...", "program_id": "...", "term_id": "...", "enrollment_type": "full_time"}]}'} />
          </div>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading || !jsonInput}>{loading ? 'Processing...' : 'Submit'}</button>
        </div>
      </div>
      {result && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header"><h3 className="card-title">Results</h3></div>
          <div className="card-body">
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-value">{result.total}</div><div className="stat-label">Total</div></div>
              <div className="stat-card"><div className="stat-value">{result.successful}</div><div className="stat-label">Successful</div></div>
              <div className="stat-card"><div className="stat-value">{result.failed}</div><div className="stat-label">Failed</div></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}