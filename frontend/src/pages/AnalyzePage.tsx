import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_complaint, analyze_complaint } from '../api-client';
import type { ComplaintResponse } from '../types';
export default function AnalyzePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<ComplaintResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (id) {
      const load = async () => {
        try { const data = await get_complaint(id); setComplaint(data); }
        catch (e) { setToast((e as Error).message); }
        finally { setLoading(false); }
      };
      load();
    }
  }, [id]);
  const handleAnalyze = async () => {
    if (!id) return;
    setAnalyzing(true);
    try {
      await analyze_complaint(id);
      setToast('Analysis initiated');
      setTimeout(() => navigate('/complaints'), 1500);
    } catch (e) { setToast((e as Error).message); }
    finally { setAnalyzing(false); }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!complaint) return <div className="card">Complaint not found</div>;
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Analyze Complaint</h1><p className="page-subtitle">{complaint.ticket_number}</p></div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Complaint Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Customer:</span> {complaint.customer_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Channel:</span> {complaint.channel}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Subject:</span> {complaint.subject}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Priority:</span> {complaint.priority}</div>
        </div>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>Description:</div>
          <div style={{ padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>{complaint.description}</div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <button className="btn btn-primary" onClick={handleAnalyze} disabled={analyzing}>{analyzing ? 'Analyzing...' : '🔍 Start Sentiment & Intent Analysis'}</button>
        </div>
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}