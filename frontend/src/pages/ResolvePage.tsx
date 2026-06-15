import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_complaint, resolve_complaint } from '../api-client';
import type { ComplaintResponse, ResolutionAction } from '../types';
import { RESOLUTION_TYPE_OPTIONS } from '../types';
export default function ResolvePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<ComplaintResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<ResolutionAction>({ resolution_type: 'apology', resolution_summary: '' });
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
  const handleResolve = async () => {
    if (!id || !form.resolution_summary) return;
    setSubmitting(true);
    try {
      await resolve_complaint(id, form);
      setToast('Complaint resolved');
      setTimeout(() => navigate('/complaints'), 1500);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!complaint) return <div className="card">Complaint not found</div>;
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Resolve Complaint</h1><p className="page-subtitle">{complaint.ticket_number}</p></div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Complaint Details</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Customer:</span> {complaint.customer_name}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Subject:</span> {complaint.subject}</div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Impact:</span> ${complaint.impact_amount?.toLocaleString() || '0'}</div>
        </div>
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <div className="form-group"><label className="form-label required">Resolution Type</label><select className="form-select" value={form.resolution_type} onChange={(e) => setForm({ ...form, resolution_type: e.target.value as ResolutionAction['resolution_type'] })}>{RESOLUTION_TYPE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
          <div className="form-group"><label className="form-label required">Resolution Summary</label><textarea className="form-textarea" value={form.resolution_summary} onChange={(e) => setForm({ ...form, resolution_summary: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Compensation Amount</label><input className="form-input" type="number" step="0.01" value={form.compensation_amount || ''} onChange={(e) => setForm({ ...form, compensation_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
          <button className="btn btn-success" onClick={handleResolve} disabled={submitting || !form.resolution_summary}>{submitting ? 'Resolving...' : '✓ Resolve Complaint'}</button>
        </div>
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}