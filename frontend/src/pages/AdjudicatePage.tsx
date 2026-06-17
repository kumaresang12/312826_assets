import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, adjudicate_claim } from '../api-client';
import type { ClaimResponse, ClaimUpdateRequest, AdjudicationRequest } from '../types';
import { CLAIM_PRIORITY_OPTIONS, ADJUDICATION_DECISION_OPTIONS } from '../types';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const statusPill = (s: string) => {
  const map: Record<string, string> = { submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
};
const priorityPill = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return <span className={`pill ${map[p] || 'pill-gray'}`}>{p}</span>;
};
const typePill = (t: string) => {
  const map: Record<string, string> = { health: 'pill-teal', property: 'pill-indigo', auto: 'pill-amber', life: 'pill-pink' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t}</span>;
};
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAdjudicateModal, setShowAdjudicateModal] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdateRequest>({});
  const [adjForm, setAdjForm] = useState<AdjudicationRequest>({ decision: 'approved', adjuster_notes: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_claim(id);
        setClaim(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!claim) return;
    setEditForm({ description: claim.description, claim_amount: claim.claim_amount, incident_location: claim.incident_location, notes: claim.notes, priority: claim.priority });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      const updated = await update_claim(claim.id, editForm);
      setClaim(updated);
      showToast('Claim updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openAdjudicate = () => {
    if (!claim) return;
    setAdjForm({ decision: 'approved', adjuster_notes: '', approved_amount: claim.claim_amount });
    setShowAdjudicateModal(true);
  };
  const handleAdjudicate = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      const updated = await adjudicate_claim(claim.id, adjForm);
      setClaim(updated);
      showToast(`Claim ${adjForm.decision}`, 'success');
      setShowAdjudicateModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">{error}</p><button className="btn btn-secondary" onClick={() => navigate('/claims')}>Back to Claims</button></div>;
  if (!claim) return null;
  const canAdjudicate = claim.status === 'submitted' || claim.status === 'under_review';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{claim.claim_number}</h1>
          <p className="detail-subtitle">{claim.policyholder_name} • {claim.policy_number}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/claims')}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          {canAdjudicate && <button className="btn btn-primary" onClick={openAdjudicate}>Adjudicate</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header">Claim Details</div>
          <div className="card-body">
            <div className="detail-field"><div className="detail-field-label">Status</div><div className="detail-field-value">{statusPill(claim.status)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Type</div><div className="detail-field-value">{typePill(claim.claim_type)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Priority</div><div className="detail-field-value">{priorityPill(claim.priority)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Claim Amount</div><div className="detail-field-value">{formatCurrency(claim.claim_amount)}</div></div>
            {claim.approved_amount !== null && <div className="detail-field"><div className="detail-field-label">Approved Amount</div><div className="detail-field-value">{formatCurrency(claim.approved_amount)}</div></div>}
            <div className="detail-field"><div className="detail-field-label">Incident Date</div><div className="detail-field-value">{formatDate(claim.incident_date)}</div></div>
            {claim.incident_location && <div className="detail-field"><div className="detail-field-label">Incident Location</div><div className="detail-field-value">{claim.incident_location}</div></div>}
            <div className="detail-field"><div className="detail-field-label">Due Date</div><div className="detail-field-value">{formatDate(claim.due_date)} {claim.is_overdue && <span className="overdue-badge">⚠ Overdue</span>}</div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Description & Notes</div>
          <div className="card-body">
            <div className="detail-field"><div className="detail-field-label">Description</div><div className="detail-field-value">{claim.description}</div></div>
            {claim.notes && <div className="detail-field"><div className="detail-field-label">Notes</div><div className="detail-field-value">{claim.notes}</div></div>}
            {claim.adjuster_notes && <div className="detail-field"><div className="detail-field-label">Adjuster Notes</div><div className="detail-field-value">{claim.adjuster_notes}</div></div>}
            {claim.denial_reason && <div className="detail-field"><div className="detail-field-label">Denial Reason</div><div className="detail-field-value">{claim.denial_reason}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Timestamps</div>
        <div className="card-body" style={{ display: 'flex', gap: '2rem' }}>
          <div className="detail-field"><div className="detail-field-label">Created</div><div className="detail-field-value">{formatDateTime(claim.created_at)}</div></div>
          <div className="detail-field"><div className="detail-field-label">Updated</div><div className="detail-field-value">{formatDateTime(claim.updated_at)}</div></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Claim Amount</label>
                <input type="number" className="form-input" value={editForm.claim_amount || ''} onChange={e => setEditForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ClaimUpdateRequest['priority'] }))}>
                  {CLAIM_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Incident Location</label>
                <input type="text" className="form-input" value={editForm.incident_location || ''} onChange={e => setEditForm(f => ({ ...f, incident_location: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showAdjudicateModal && (
        <div className="modal-overlay" onClick={() => setShowAdjudicateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Adjudicate Claim</h2><button className="modal-close" onClick={() => setShowAdjudicateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Decision <span className="required">*</span></label>
                <select className="form-select" value={adjForm.decision} onChange={e => setAdjForm(f => ({ ...f, decision: e.target.value as AdjudicationRequest['decision'] }))}>
                  {ADJUDICATION_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              {adjForm.decision === 'approved' && (
                <div className="form-group">
                  <label className="form-label">Approved Amount <span className="required">*</span></label>
                  <input type="number" className="form-input" value={adjForm.approved_amount || ''} onChange={e => setAdjForm(f => ({ ...f, approved_amount: Number(e.target.value) }))} min="0" step="0.01" />
                </div>
              )}
              {adjForm.decision === 'denied' && (
                <div className="form-group">
                  <label className="form-label">Denial Reason <span className="required">*</span></label>
                  <input type="text" className="form-input" value={adjForm.denial_reason || ''} onChange={e => setAdjForm(f => ({ ...f, denial_reason: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Adjuster Notes <span className="required">*</span></label>
                <textarea className="form-textarea" value={adjForm.adjuster_notes} onChange={e => setAdjForm(f => ({ ...f, adjuster_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAdjudicateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdjudicate} disabled={submitting || !adjForm.adjuster_notes || (adjForm.decision === 'denied' && !adjForm.denial_reason)}>{submitting ? 'Processing...' : `${adjForm.decision === 'approved' ? 'Approve' : 'Deny'} Claim`}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}