import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { download_statement } from '../api-client';
export default function StatementPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const handleDownload = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await download_statement(id, fromDate || undefined, toDate || undefined);
      window.open(res.download_url, '_blank');
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { handleDownload(); }, [id]);
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/loans/${id}`)}>← Back</button>
          <h1 className="page-title">Download Statement</h1>
        </div>
      </div>
      <div className="card">
        <div className="form-grid" style={{ marginBottom: '1rem' }}>
          <div className="form-group">
            <label className="form-label">From Date (optional)</label>
            <input type="date" className="input" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">To Date (optional)</label>
            <input type="date" className="input" value={toDate} onChange={e => setToDate(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleDownload} disabled={loading}>
          {loading ? 'Generating...' : 'Download Statement'}
        </button>
        {error && <div className="error-text" style={{ marginTop: '1rem' }}>{error}</div>}
      </div>
    </div>
  );
}