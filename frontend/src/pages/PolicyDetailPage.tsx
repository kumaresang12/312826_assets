import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policy, update_policy } from '../api-client';
import type { PolicyResponse, PolicyUpdateRequest } from '../types';
import { POLICY_STATUS_OPTIONS } from '../types';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const statusPill = (s: string) => {
  const map: Record<string, string> = { active: 'pill-green', expired: 'pill-gray', cancelled: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
};
const typePill = (t: string) => {
  const map: Record<string, string> = { health: 'pill-teal', property: 'pill-indigo', auto: 'pill-amber', life: 'pill-pink' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t}</span>;
};
export default function PolicyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<PolicyUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_policy(id);
        setPolicy(data);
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
    if (!policy) return;
    setEditForm({ holder_name: policy.holder_name, holder_email: policy.holder_email, holder_phone: policy.holder_phone, holder_address: policy.holder_address, premium_amount: policy.premium_amount, coverage_amount: policy.coverage_amount, deductible_amount: policy.deductible_amount, expiration_date: policy.expiration_date, status: policy.status });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!policy) return;
    setSubmitting(true);
    try {
      const updated = await update_policy(policy.id, editForm);
      setPolicy(updated);
      showToast('Policy updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">{error}</p><button className="btn btn-secondary" onClick={() => navigate('/policies')}>Back to Policies</button></div>;
  if (!policy) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{policy.policy_number}</h1>
          <p className="detail-subtitle">{policy.holder_name}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/policies')}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header">Policy Details</div>
          <div className="card-body">
            <div className="detail-field"><div className="detail-field-label">Status</div><div className="detail-field-value">{statusPill(policy.status)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Type</div><div className="detail-field-value">{typePill(policy.policy_type)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Premium</div><div className="detail-field-value">{formatCurrency(policy.premium_amount)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Coverage</div><div className="detail-field-value">{formatCurrency(policy.coverage_amount)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Deductible</div><div className="detail-field-value">{formatCurrency(policy.deductible_amount)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Effective Date</div><div className="detail-field-value">{formatDate(policy.effective_date)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Expiration Date</div><div className="detail-field-value">{formatDate(policy.expiration_date)}</div></div>
            <div className="detail-field"><div className="detail-field-label">Total Claims</div><div className="detail-field-value">{policy.claims_count}</div></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Holder Information</div>
          <div className="card-body">
            <div className="detail-field"><div className="detail-field-label">Name</div><div className="detail-field-value">{policy.holder_name}</div></div>
            <div className="detail-field"><div className="detail-field-label">Email</div><div className="detail-field-value">{policy.holder_email}</div></div>
            {policy.holder_phone && <div className="detail-field"><div className="detail-field-label">Phone</div><div className="detail-field-value">{policy.holder_phone}</div></div>}
            {policy.holder_address && <div className="detail-field"><div className="detail-field-label">Address</div><div className="detail-field-value">{policy.holder_address}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Timestamps</div>
        <div className="card-body" style={{ display: 'flex', gap: '2rem' }}>
          <div className="detail-field"><div className="detail-field-label">Created</div><div className="detail-field-value">{formatDateTime(policy.created_at)}</div></div>
          <div className="detail-field"><div className="detail-field-label">Updated</div><div className="detail-field-value">{formatDateTime(policy.updated_at)}</div></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Policy</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Holder Name</label>
                <input type="text" className="form-input" value={editForm.holder_name || ''} onChange={e => setEditForm(f => ({ ...f, holder_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Email</label>
                <input type="email" className="form-input" value={editForm.holder_email || ''} onChange={e => setEditForm(f => ({ ...f, holder_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Phone</label>
                <input type="text" className="form-input" value={editForm.holder_phone || ''} onChange={e => setEditForm(f => ({ ...f, holder_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Address</label>
                <textarea className="form-textarea" value={editForm.holder_address || ''} onChange={e => setEditForm(f => ({ ...f, holder_address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Premium Amount</label>
                <input type="number" className="form-input" value={editForm.premium_amount || ''} onChange={e => setEditForm(f => ({ ...f, premium_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Amount</label>
                <input type="number" className="form-input" value={editForm.coverage_amount || ''} onChange={e => setEditForm(f => ({ ...f, coverage_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Deductible Amount</label>
                <input type="number" className="form-input" value={editForm.deductible_amount || ''} onChange={e => setEditForm(f => ({ ...f, deductible_amount: Number(e.target.value) }))} min="0" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Expiration Date</label>
                <input type="date" className="form-input" value={editForm.expiration_date || ''} onChange={e => setEditForm(f => ({ ...f, expiration_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PolicyUpdateRequest['status'] }))}>
                  {POLICY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}