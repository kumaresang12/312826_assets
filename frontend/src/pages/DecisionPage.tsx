import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, make_decision } from '../api-client';
import type { ApplicationResponse, DecisionCreate, Decision } from '../types';
export default function DecisionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<DecisionCreate>({ decision: 'approved', decline_reason: null, underwriter_notes: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
        setApp(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await make_decision(id, form);
      navigate(`/applications/${id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="empty-state"><div className="empty-state-title">Application not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Make Decision - {app.application_number}</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/applications/${id}`)}>← Back</button>
      </div>
      <div className="card card-body" style={{ maxWidth: '500px' }}>
        <div className="form-group">
          <label className="form-label">Decision</label>
          <div className="radio-group">
            <label className="radio-option">
              <input type="radio" checked={form.decision === 'approved'} onChange={() => setForm(f => ({ ...f, decision: 'approved' as Decision }))} />
              Approve
            </label>
            <label className="radio-option">
              <input type="radio" checked={form.decision === 'declined'} onChange={() => setForm(f => ({ ...f, decision: 'declined' as Decision }))} />
              Decline
            </label>
          </div>
        </div>
        {form.decision === 'declined' && (
          <div className="form-group">
            <label className="form-label">Decline Reason <span className="required">*</span></label>
            <textarea className="form-textarea" value={form.decline_reason || ''} onChange={e => setForm(f => ({ ...f, decline_reason: e.target.value }))} />
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Underwriter Notes</label>
          <textarea className="form-textarea" value={form.underwriter_notes || ''} onChange={e => setForm(f => ({ ...f, underwriter_notes: e.target.value }))} />
        </div>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || app.status !== 'under_review'}>
          {saving ? 'Submitting...' : 'Submit Decision'}
        </button>
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}