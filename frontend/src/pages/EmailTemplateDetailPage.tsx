import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_email_template, update_email_template } from '../api-client';
import type { EmailTemplate, EmailTemplateUpdate } from '../types';
import { TIER_OPTIONS, STAGE_OPTIONS, AUDIENCE_TYPE_OPTIONS, TEMPLATE_STATUS_OPTIONS } from '../types';
export default function EmailTemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<EmailTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<EmailTemplateUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_email_template(id);
        setTemplate(data);
        setForm({
          name: data.name, tier: data.tier, stage: data.stage, audience_type: data.audience_type,
          subject: data.subject, body_html: data.body_html, body_text: data.body_text, status: data.status
        });
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const data = await update_email_template(id, form);
      setTemplate(data);
      setShowEdit(false);
      showToast('Template updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { draft: 'pill-gray', pending_approval: 'pill-yellow', approved: 'pill-green', archived: 'pill-gray' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!template) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Template Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Basic Information</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{template.name}</span></div>
          <div className="detail-row"><span className="detail-label">Tier</span><span className="detail-value">{template.tier.replace('_', ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Stage</span><span className="detail-value">{template.stage.replace(/_/g, ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Audience</span><span className="detail-value">{template.audience_type}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(template.status)}</span></div>
          <div className="detail-row"><span className="detail-label">Version</span><span className="detail-value">{template.version}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Timestamps</div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(template.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(template.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Subject</h3>
        <p>{template.subject}</p>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Body Text</h3>
        <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--bg)', padding: '1rem', borderRadius: 'var(--radius)' }}>{template.body_text}</pre>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Template</h3>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tier</label>
                  <select className="form-input" value={form.tier || ''} onChange={e => setForm({ ...form, tier: e.target.value as typeof form.tier })}>
                    {TIER_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Stage</label>
                  <select className="form-input" value={form.stage || ''} onChange={e => setForm({ ...form, stage: e.target.value as typeof form.stage })}>
                    {STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Audience</label>
                  <select className="form-input" value={form.audience_type || ''} onChange={e => setForm({ ...form, audience_type: e.target.value as typeof form.audience_type })}>
                    {AUDIENCE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {TEMPLATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input className="form-input" value={form.subject || ''} onChange={e => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Body HTML</label>
                <textarea className="form-input" value={form.body_html || ''} onChange={e => setForm({ ...form, body_html: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Body Text</label>
                <textarea className="form-input" value={form.body_text || ''} onChange={e => setForm({ ...form, body_text: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}