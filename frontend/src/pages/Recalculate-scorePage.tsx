import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_lead, update_lead, recalculate_lead_score } from '../api-client';
import type { LeadResponse, LeadUpdate } from '../types';
import { LEAD_STATUS_OPTIONS } from '../types';
export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<LeadResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<LeadUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const loadLead = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_lead(id);
      setLead(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadLead(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleRecalculate = async () => {
    if (!id) return;
    setRecalculating(true);
    try {
      const updated = await recalculate_lead_score(id);
      setLead(updated);
      setToast('Score recalculated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRecalculating(false);
    }
  };
  const openEditModal = () => {
    if (!lead) return;
    setEditForm({
      first_name: lead.first_name,
      last_name: lead.last_name,
      company_name: lead.company_name,
      phone: lead.phone,
      job_title: lead.job_title,
      status: lead.status,
      assigned_to: lead.assigned_to || '',
      gdpr_consent: lead.gdpr_consent,
      ccpa_do_not_sell: lead.ccpa_do_not_sell
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_lead(id, editForm);
      setLead(updated);
      setToast('Lead updated');
      setShowEditModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading lead...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button></div>;
  if (!lead) return <div className="empty-state"><p>Lead not found</p></div>;
  const scoreClass = lead.score < 30 ? 'score-low' : lead.score < 60 ? 'score-mid' : 'score-high';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Lead Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={handleRecalculate} disabled={recalculating}>{recalculating ? 'Calculating...' : '🔄 Recalculate Score'}</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{lead.email}</div></div>
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{lead.first_name} {lead.last_name}</div></div>
            <div className="detail-item"><div className="detail-label">Company</div><div className="detail-value">{lead.company_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{lead.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Job Title</div><div className="detail-value">{lead.job_title || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Source</div><div className="detail-value"><span className={`pill source-${lead.source}`}>{lead.source}</span></div></div>
            <div className="detail-item">
              <div className="detail-label">Score</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="score-bar" style={{ width: '100px' }}><div className={`score-fill ${scoreClass}`} style={{ width: `${lead.score}%` }}></div></div>
                <span style={{ fontWeight: 600 }}>{lead.score}</span>
              </div>
            </div>
            <div className="detail-item"><div className="detail-label">Segment</div><div className="detail-value"><span className={`pill segment-${lead.segment}`}>{lead.segment}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${lead.status}`}>{lead.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{lead.assigned_to || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">GDPR Consent</div><div className="detail-value">{lead.gdpr_consent ? 'Yes' : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">CCPA Do Not Sell</div><div className="detail-value">{lead.ccpa_do_not_sell ? 'Yes' : 'No'}</div></div>
            <div className="detail-item"><div className="detail-label">Last Activity</div><div className="detail-value">{lead.last_activity_at ? new Date(lead.last_activity_at).toLocaleString() : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(lead.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(lead.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Lead</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input type="text" className="form-input" value={editForm.company_name || ''} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input type="text" className="form-input" value={editForm.job_title || ''} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as LeadUpdate['status'] }))}>
                  {LEAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input type="text" className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={editForm.gdpr_consent || false} onChange={e => setEditForm(f => ({ ...f, gdpr_consent: e.target.checked }))} />GDPR Consent</label>
              </div>
              <div className="form-group">
                <label className="form-checkbox"><input type="checkbox" checked={editForm.ccpa_do_not_sell || false} onChange={e => setEditForm(f => ({ ...f, ccpa_do_not_sell: e.target.checked }))} />CCPA Do Not Sell</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}