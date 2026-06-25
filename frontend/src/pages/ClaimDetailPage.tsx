import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, submit_claim } from '../api-client';
import type { ClaimResponse, ClaimUpdateRequest } from '../types';
import { CLAIM_TYPE_OPTIONS } from '../types';
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ClaimUpdateRequest>({});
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
  const openEditModal = () => {
    if (!claim) return;
    setForm({
      claim_type: claim.claim_type,
      service_date: claim.service_date,
      provider_name: claim.provider_name,
      provider_npi: claim.provider_npi,
      diagnosis_code: claim.diagnosis_code,
      procedure_code: claim.procedure_code,
      claim_amount: claim.claim_amount,
      description: claim.description
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_claim(id, form);
      setClaim(updated);
      showToast('Claim updated successfully', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async () => {
    if (!id || !claim) return;
    if (!window.confirm('Are you sure you want to submit this claim for review?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_claim(id);
      setClaim(updated);
      showToast('Claim submitted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!claim) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claim: {claim.claim_number}</h1>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/claims')}>← Back</button>
          {claim.status === 'draft' && (
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Claim'}
            </button>
          )}
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Claim Details</h3>
          <div className="detail-row"><span className="detail-label">Claim #</span><span className="detail-value">{claim.claim_number}</span></div>
          <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{claim.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><span className={`pill pill-${claim.claim_type}`}>{claim.claim_type}</span></span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${claim.status}`}>{claim.status.replace('_', ' ')}</span></span></div>
          <div className="detail-row"><span className="detail-label">Service Date</span><span className="detail-value">{new Date(claim.service_date).toLocaleDateString()}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Provider Info</h3>
          <div className="detail-row"><span className="detail-label">Provider Name</span><span className="detail-value">{claim.provider_name}</span></div>
          <div className="detail-row"><span className="detail-label">Provider NPI</span><span className="detail-value">{claim.provider_npi || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Diagnosis Code</span><span className="detail-value">{claim.diagnosis_code || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Procedure Code</span><span className="detail-value">{claim.procedure_code || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Amounts</h3>
          <div className="detail-row"><span className="detail-label">Claim Amount</span><span className="detail-value">{formatCurrency(claim.claim_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{claim.approved_amount !== null ? formatCurrency(claim.approved_amount) : '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Description</h3>
          <p style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>{claim.description}</p>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Review Info</h3>
          <div className="detail-row"><span className="detail-label">Submitted At</span><span className="detail-value">{claim.submitted_at ? new Date(claim.submitted_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Reviewed At</span><span className="detail-value">{claim.reviewed_at ? new Date(claim.reviewed_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Reviewer Notes</span><span className="detail-value">{claim.reviewer_notes || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Dates</h3>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(claim.created_at).toLocaleString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(claim.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Claim Type</label>
                  <select className="form-select" value={form.claim_type || ''} onChange={e => setForm(f => ({ ...f, claim_type: e.target.value as ClaimUpdateRequest['claim_type'] }))}>
                    {CLAIM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Service Date</label>
                  <input className="form-input" type="date" value={form.service_date || ''} onChange={e => setForm(f => ({ ...f, service_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider Name</label>
                  <input className="form-input" value={form.provider_name || ''} onChange={e => setForm(f => ({ ...f, provider_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider NPI</label>
                  <input className="form-input" maxLength={10} value={form.provider_npi || ''} onChange={e => setForm(f => ({ ...f, provider_npi: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis Code</label>
                  <input className="form-input" value={form.diagnosis_code || ''} onChange={e => setForm(f => ({ ...f, diagnosis_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Code</label>
                  <input className="form-input" value={form.procedure_code || ''} onChange={e => setForm(f => ({ ...f, procedure_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Claim Amount</label>
                  <input className="form-input" type="number" step="0.01" value={form.claim_amount ?? ''} onChange={e => setForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}