import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_correction, reject_correction } from '../api-client';
import type { Correction } from '../types';
export default function RejectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [correction, setCorrection] = useState<Correction | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (id) loadCorrection();
  }, [id]);
  const loadCorrection = async () => {
    try {
      const data = await get_correction(id!);
      setCorrection(data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleReject = async () => {
    if (!notes.trim()) {
      setToast('Please provide rejection notes');
      return;
    }
    setSubmitting(true);
    try {
      await reject_correction(id!, { review_notes: notes });
      setToast('Correction rejected');
      setTimeout(() => navigate('/corrections'), 1500);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!correction) return <div className="empty-state">Correction not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Correction</h1>
      </div>
      <div className="card">
        <p><strong>Employee:</strong> {correction.employee_name}</p>
        <p><strong>Date:</strong> {correction.correction_date}</p>
        <p><strong>Type:</strong> {correction.correction_type.replace(/_/g, ' ')}</p>
        <p><strong>Reason:</strong> {correction.reason}</p>
        <div className="form-group" style={{ marginTop: '1.5rem' }}>
          <label className="form-label required">Rejection Notes</label>
          <textarea className="form-input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} required />
        </div>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-danger" onClick={handleReject} disabled={submitting}>{submitting ? 'Rejecting...' : 'Reject Correction'}</button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}