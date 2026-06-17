import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policyholder, update_policyholder, get_claims } from '../api-client';
import type { Policyholder, PolicyholderUpdate, Claim, ClaimStatus, PolicyholderStatus } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PolicyholderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [policyholder, setPolicyholder] = useState<Policyholder | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [formData, setFormData] = useState<PolicyholderUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [ph, cl] = await Promise.all([get_policyholder(id), get_claims({ policyholder_id: id })]);
        setPolicyholder(ph);
        setClaims(cl.items);
        setFormData({ full_name: ph.full_name, email: ph.email, phone: ph.phone, address: ph.address, date_of_birth: ph.date_of_birth, status: ph.status });
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_policyholder(id, formData);
      setPolicyholder(updated);
      setShowEdit(false);
      setToast('Policyholder updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const getStatusPill = (status: PolicyholderStatus) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
  };
  const getClaimStatusPill = (status: ClaimStatus) => {
    const cls = status === 'submitted' ? 'pill-blue' : status === 'under_review' ? 'pill-orange' : status === 'approved' ? 'pill-green' : status === 'rejected' ? 'pill-red' : 'pill-purple';
    return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
  };
  const claimColumns: Column<Claim>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'claim_type', header: 'Type' },
    { key: 'amount', header: 'Amount', render: (v) => `$${(v as number).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (v) => getClaimStatusPill(v as ClaimStatus) },
    { key: 'submitted_at', header: 'Submitted', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!policyholder) return <div className="error-msg">Policyholder not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{policyholder.full_name}</h1>
          {getStatusPill(policyholder.status)}
        </div>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{policyholder.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{policyholder.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{policyholder.address}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{new Date(policyholder.date_of_birth).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Policy Number</div><div className="detail-value">{policyholder.policy_number || 'N/A'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(policyholder.created_at).toLocaleDateString()}</div></div>
        </div>
      </div>
      <h2 className="section-title">Claims ({claims.length})</h2>
      <div className="card">
        {claims.length === 0 ? <div className="empty-state"><p>No claims found for this policyholder.</p></div> : (
          <DataTable<Claim> data={claims} columns={claimColumns} onRowClick={(row) => navigate(`/claims/${row.id}`)} />
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={formData.full_name || ''} onChange={e => setFormData(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={formData.email || ''} onChange={e => setFormData(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={formData.phone || ''} onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={formData.address || ''} onChange={e => setFormData(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input className="form-input" type="date" value={formData.date_of_birth || ''} onChange={e => setFormData(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={formData.status || ''} onChange={e => setFormData(f => ({ ...f, status: e.target.value as PolicyholderStatus }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}