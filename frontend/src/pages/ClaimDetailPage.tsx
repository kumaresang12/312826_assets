import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, approve_claim, deny_claim } from '../api-client';
import type { ClaimResponse, ClaimUpdate, ClaimApproval, ClaimDenial } from '../types';
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ClaimResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDenyModal, setShowDenyModal] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [approveForm, setApproveForm] = useState<ClaimApproval>({ approved_amount: 0 });
  const [denyForm, setDenyForm] = useState<ClaimDenial>({ denial_reason: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (id) loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const c = await get_claim(id!); setItem(c); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast(msg); setToastType(type); };
  const handleEdit = () => {
    if (!item) return;
    setEditForm({ diagnosis_code: item.diagnosis_code, diagnosis_description: item.diagnosis_description, procedure_code: item.procedure_code, procedure_description: item.procedure_description, billed_amount: item.billed_amount, provider_name: item.provider_name, provider_npi: item.provider_npi, facility_name: item.facility_name, notes: item.notes });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await update_claim(id!, editForm); showToast('Claim updated'); setShowEditModal(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleApprove = () => {
    if (!item) return;
    setApproveForm({ approved_amount: item.billed_amount, approval_notes: '' });
    setShowApproveModal(true);
  };
  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await approve_claim(id!, approveForm); showToast('Claim approved'); setShowApproveModal(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDeny = () => { setDenyForm({ denial_reason: '' }); setShowDenyModal(true); };
  const handleDenySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try { await deny_claim(id!, denyForm); showToast('Claim denied'); setShowDenyModal(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US') : '-';
  const formatCurrency = (v: number | null) => v !== null ? `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { submitted: 'pill-gray', in_review: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  const getTypePill = (t: string) => {
    const c: Record<string, string> = { inpatient: 'pill-blue', outpatient: 'pill-green', pharmacy: 'pill-orange', dental: 'pill-teal', vision: 'pill-purple' };
    return <span className={`pill ${c[t] || 'pill-gray'}`}>{t}</span>;
  };
  const canApprove = item && ['submitted', 'in_review', 'pending_approval'].includes(item.status);
  const canDeny = item && ['submitted', 'in_review', 'pending_approval'].includes(item.status);
  const canCreatePayment = item && item.status === 'approved';
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Claim not found</p></div>;
  return (
    <div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/claims')}>← Back</button>
        <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        {canApprove && <button className="btn btn-success" onClick={handleApprove}>Approve</button>}
        {canDeny && <button className="btn btn-danger" onClick={handleDeny}>Deny</button>}
        {canCreatePayment && <button className="btn btn-primary" onClick={() => navigate('/payments')}>Create Payment</button>}
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Claim Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div>
              <div className="detail-row"><span className="detail-label">Claim Number</span><span className="detail-value">{item.claim_number}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(item.status)}</span></div>
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{getTypePill(item.claim_type)}</span></div>
              <div className="detail-row"><span className="detail-label">Policyholder</span><span className="detail-value">{item.policyholder_name}</span></div>
              <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{item.member_id}</span></div>
              <div className="detail-row"><span className="detail-label">Service Date</span><span className="detail-value">{formatDate(item.service_date)}</span></div>
            </div>
            <div>
              <div className="detail-row"><span className="detail-label">Billed Amount</span><span className="detail-value amount">{formatCurrency(item.billed_amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value amount">{formatCurrency(item.approved_amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Approval Level</span><span className="detail-value">{item.approval_level || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{formatDate(item.submitted_at)}</span></div>
              <div className="detail-row"><span className="detail-label">Reviewed</span><span className="detail-value">{formatDate(item.reviewed_at)}</span></div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Medical Information</div>
        <div className="card-body">
          <div className="detail-grid">
            <div>
              <div className="detail-row"><span className="detail-label">Diagnosis Code</span><span className="detail-value">{item.diagnosis_code}</span></div>
              <div className="detail-row"><span className="detail-label">Diagnosis</span><span className="detail-value">{item.diagnosis_description || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Procedure Code</span><span className="detail-value">{item.procedure_code}</span></div>
              <div className="detail-row"><span className="detail-label">Procedure</span><span className="detail-value">{item.procedure_description || '-'}</span></div>
            </div>
            <div>
              <div className="detail-row"><span className="detail-label">Provider</span><span className="detail-value">{item.provider_name}</span></div>
              <div className="detail-row"><span className="detail-label">Provider NPI</span><span className="detail-value">{item.provider_npi}</span></div>
              <div className="detail-row"><span className="detail-label">Facility</span><span className="detail-value">{item.facility_name || '-'}</span></div>
            </div>
          </div>
        </div>
      </div>
      {(item.notes || item.denial_reason) && (
        <div className="card">
          <div className="card-header">Notes</div>
          <div className="card-body">
            {item.notes && <p>{item.notes}</p>}
            {item.denial_reason && <p style={{ color: 'var(--error)' }}><strong>Denial Reason:</strong> {item.denial_reason}</p>}
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Diagnosis Code</label>
                <input className="form-input" value={editForm.diagnosis_code || ''} onChange={e => setEditForm(f => ({ ...f, diagnosis_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis Description</label>
                <input className="form-input" value={editForm.diagnosis_description || ''} onChange={e => setEditForm(f => ({ ...f, diagnosis_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Code</label>
                <input className="form-input" value={editForm.procedure_code || ''} onChange={e => setEditForm(f => ({ ...f, procedure_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Description</label>
                <input className="form-input" value={editForm.procedure_description || ''} onChange={e => setEditForm(f => ({ ...f, procedure_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Billed Amount</label>
                <input className="form-input" type="number" step="0.01" value={editForm.billed_amount || ''} onChange={e => setEditForm(f => ({ ...f, billed_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Provider Name</label>
                <input className="form-input" value={editForm.provider_name || ''} onChange={e => setEditForm(f => ({ ...f, provider_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Provider NPI</label>
                <input className="form-input" value={editForm.provider_npi || ''} onChange={e => setEditForm(f => ({ ...f, provider_npi: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Facility Name</label>
                <input className="form-input" value={editForm.facility_name || ''} onChange={e => setEditForm(f => ({ ...f, facility_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Claim</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleApproveSubmit}>
              <div className="form-group">
                <label className="form-label">Approved Amount <span className="required">*</span></label>
                <input className="form-input" type="number" step="0.01" min="0" required value={approveForm.approved_amount} onChange={e => setApproveForm(f => ({ ...f, approved_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Approval Notes</label>
                <textarea className="form-input" value={approveForm.approval_notes || ''} onChange={e => setApproveForm(f => ({ ...f, approval_notes: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={saving}>{saving ? 'Approving...' : 'Approve'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDenyModal && (
        <div className="modal-overlay" onClick={() => setShowDenyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Deny Claim</h2>
              <button className="modal-close" onClick={() => setShowDenyModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleDenySubmit}>
              <div className="form-group">
                <label className="form-label">Denial Reason <span className="required">*</span></label>
                <textarea className="form-input" required value={denyForm.denial_reason} onChange={e => setDenyForm(f => ({ ...f, denial_reason: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDenyModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={saving}>{saving ? 'Denying...' : 'Deny'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastType}`}>{toast}</div>}
    </div>
  );
}