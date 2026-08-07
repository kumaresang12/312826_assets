import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_rejection_email, update_rejection_email, approve_rejection_email, reject_rejection_email, send_rejection_email, list_email_templates } from '../api-client';
import type { RejectionEmail, RejectionEmailUpdate, EmailTemplate } from '../types';
import { EXCEPTION_TYPE_OPTIONS } from '../types';
export default function RejectionEmailDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState<RejectionEmail | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [form, setForm] = useState<RejectionEmailUpdate>({});
  const [rejectReason, setRejectReason] = useState('');
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [data, t] = await Promise.all([
          get_rejection_email(id),
          list_email_templates({ status: 'approved', page_size: 100 })
        ]);
        setEmail(data);
        setTemplates(t.items);
        setForm({
          template_id: data.template_id,
          exception_type: data.exception_type,
          rejection_reason: data.rejection_reason,
          scheduled_at: data.scheduled_at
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
      const data = await update_rejection_email(id, form);
      setEmail(data);
      setShowEdit(false);
      showToast('Email updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleApprove = async () => {
    if (!id) return;
    setActionLoading('approve');
    try {
      const data = await approve_rejection_email(id);
      setEmail(data);
      showToast('Email approved');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handleReject = async () => {
    if (!id || !rejectReason) return;
    setActionLoading('reject');
    try {
      const data = await reject_rejection_email(id, { rejection_reason: rejectReason });
      setEmail(data);
      setShowReject(false);
      showToast('Email rejected');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handleSend = async () => {
    if (!id) return;
    if (!window.confirm('Send this rejection email now?')) return;
    setActionLoading('send');
    try {
      const data = await send_rejection_email(id);
      setEmail(data);
      showToast('Email sent');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-yellow', in_review: 'pill-orange', approved: 'pill-blue',
      rejected: 'pill-red', sent: 'pill-green', failed: 'pill-red'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getSlaPill = (status: string) => {
    const colors: Record<string, string> = { on_track: 'pill-green', at_risk: 'pill-yellow', breached: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!email) return null;
  const canApprove = ['pending', 'in_review'].includes(email.status);
  const canSend = email.status === 'approved';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rejection Email Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
          {canApprove && (
            <>
              <button className="btn btn-success" onClick={handleApprove} disabled={actionLoading === 'approve'}>
                {actionLoading === 'approve' ? 'Approving...' : '✓ Approve'}
              </button>
              <button className="btn btn-danger" onClick={() => setShowReject(true)} disabled={actionLoading === 'reject'}>
                ✕ Reject
              </button>
            </>
          )}
          {canSend && (
            <button className="btn btn-primary" onClick={handleSend} disabled={actionLoading === 'send'}>
              {actionLoading === 'send' ? 'Sending...' : '📤 Send Now'}
            </button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Candidate Information</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{email.candidate_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{email.candidate_email}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Email Status</div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(email.status)}</span></div>
          <div className="detail-row"><span className="detail-label">SLA</span><span className="detail-value">{getSlaPill(email.sla_status)}</span></div>
          <div className="detail-row"><span className="detail-label">Trigger Point</span><span className="detail-value"><span className="pill pill-blue">{email.trigger_point}</span></span></div>
          <div className="detail-row"><span className="detail-label">Exception</span><span className="detail-value"><span className={`pill ${email.exception_type === 'none' ? 'pill-gray' : 'pill-orange'}`}>{email.exception_type}</span></span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Template & Scheduling</div>
          <div className="detail-row"><span className="detail-label">Template</span><span className="detail-value">{email.template_name}</span></div>
          <div className="detail-row"><span className="detail-label">Scheduled</span><span className="detail-value">{email.scheduled_at ? new Date(email.scheduled_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Sent</span><span className="detail-value">{email.sent_at ? new Date(email.sent_at).toLocaleString() : '-'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Approval Details</div>
          <div className="detail-row"><span className="detail-label">Approved By</span><span className="detail-value">{email.approved_by || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Approved At</span><span className="detail-value">{email.approved_at ? new Date(email.approved_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{email.approval_notes || '-'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Subject</h3>
        <p>{email.subject}</p>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Rejection Reason</h3>
        <p>{email.rejection_reason}</p>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Body Preview</h3>
        <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--bg)', padding: '1rem', borderRadius: 'var(--radius)' }}>{email.body_preview}</pre>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Rejection Email</h3>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Template</label>
                <select className="form-input" value={form.template_id || ''} onChange={e => setForm({ ...form, template_id: e.target.value })}>
                  {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Exception Type</label>
                <select className="form-input" value={form.exception_type || 'none'} onChange={e => setForm({ ...form, exception_type: e.target.value as typeof form.exception_type })}>
                  {EXCEPTION_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rejection Reason</label>
                <textarea className="form-input" value={form.rejection_reason || ''} onChange={e => setForm({ ...form, rejection_reason: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input className="form-input" type="datetime-local" value={form.scheduled_at?.slice(0, 16) || ''} onChange={e => setForm({ ...form, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {showReject && (
        <div className="modal-overlay" onClick={() => setShowReject(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Email</h3>
              <button className="btn-icon" onClick={() => setShowReject(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Rejection Reason</label>
                <textarea className="form-input" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Why is this email being rejected?" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReject(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={!rejectReason || actionLoading === 'reject'}>
                {actionLoading === 'reject' ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}