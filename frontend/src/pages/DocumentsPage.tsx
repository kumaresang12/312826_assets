import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policyholder, update_policyholder, list_claims } from '../api-client';
import type { PolicyholderResponse, PolicyholderUpdate, ClaimResponse } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PolicyholderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [policyholder, setPolicyholder] = useState<PolicyholderResponse | null>(null);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<PolicyholderUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [ph, claimsRes] = await Promise.all([get_policyholder(id), list_claims({ policyholder_id: id, page_size: 100 })]);
      setPolicyholder(ph);
      setClaims(claimsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_policyholder(id, editForm);
      setPolicyholder(updated);
      setShowEditModal(false);
      setToast('Policyholder updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = () => {
    if (!policyholder) return;
    setEditForm({
      first_name: policyholder.first_name,
      last_name: policyholder.last_name,
      email: policyholder.email,
      phone: policyholder.phone,
      address: policyholder.address || '',
      status: policyholder.status
    });
    setShowEditModal(true);
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };

  const getClaimStatusPill = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', paid: 'pill-purple'
    };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const claimColumns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'claim_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: v => getClaimStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!policyholder) return <div className="empty-state">Policyholder not found</div>;

  return (
    <div>
      <button className="back-link" onClick={() => navigate('/policyholders')}>← Back to Policyholders</button>
      <div className="page-header">
        <h1 className="page-title">{policyholder.first_name} {policyholder.last_name}</h1>
        <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(policyholder.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Policy Number</div>
            <div className="detail-value">{policyholder.policy_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{policyholder.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{policyholder.phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{policyholder.address || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Member Since</div>
            <div className="detail-value">{formatDate(policyholder.created_at)}</div>
          </div>
        </div>
      </div>
      <h2 className="section-title">Claims</h2>
      <div className="card">
        <DataTable
          data={claims}
          columns={claimColumns}
          onRowClick={(row) => navigate(`/claims/${row.id}`)}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={editForm.first_name} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={editForm.last_name} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PolicyholderUpdate['status'] }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}