import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policyholder, update_policyholder, list_claims } from '../api-client';
import type { PolicyholderResponse, PolicyholderUpdate, ClaimResponse, PolicyholderStatus } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS } from '../types';

function formatDate(d: string): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US');
}

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: PolicyholderStatus): string {
  const map: Record<PolicyholderStatus, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
  return map[status] || 'pill-gray';
}

export default function PolicyholderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PolicyholderResponse | null>(null);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<PolicyholderUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, c] = await Promise.all([get_policyholder(id), list_claims({ policyholder_id: id })]);
      setItem(p);
      setClaims(c.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setEditData({
      first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone,
      address_line1: item.address_line1, city: item.city, state: item.state, postal_code: item.postal_code,
      status: item.status, plan_name: item.plan_name, deductible_amount: item.deductible_amount, out_of_pocket_max: item.out_of_pocket_max
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_policyholder(id, editData);
      setItem(updated);
      setShowEdit(false);
      setToast({ msg: 'Policyholder updated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return null;

  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{item.first_name} {item.last_name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Member ID</div><div className="detail-value">{item.member_id}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{item.email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{item.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(item.date_of_birth)}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(item.status)}`}>{item.status}</span></div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{item.address_line1}{item.address_line2 ? `, ${item.address_line2}` : ''}</div></div>
            <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{item.city}</div></div>
            <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{item.state}</div></div>
            <div className="detail-item"><div className="detail-label">Postal Code</div><div className="detail-value">{item.postal_code}</div></div>
            <div className="detail-item"><div className="detail-label">Country</div><div className="detail-value">{item.country}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Coverage Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Coverage Type</div><div className="detail-value">{item.coverage_type}</div></div>
            <div className="detail-item"><div className="detail-label">Plan Name</div><div className="detail-value">{item.plan_name}</div></div>
            <div className="detail-item"><div className="detail-label">Effective Date</div><div className="detail-value">{formatDate(item.effective_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Termination Date</div><div className="detail-value">{item.termination_date ? formatDate(item.termination_date) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Deductible</div><div className="detail-value">{formatCurrency(item.deductible_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Out of Pocket Max</div><div className="detail-value">{formatCurrency(item.out_of_pocket_max)}</div></div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Claims</h3>
          <button className="link" onClick={() => navigate(`/claims?policyholder_id=${item.id}`)}>View All Claims →</button>
        </div>
        {claims.length === 0 ? (
          <div className="empty-state">No claims found</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Claim #</th>
                <th>Type</th>
                <th>Service Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {claims.slice(0, 5).map(c => (
                <tr key={c.id} className="clickable-row" onClick={() => navigate(`/claims/${c.id}`)}>
                  <td>{c.claim_number}</td>
                  <td>{c.claim_type}</td>
                  <td>{formatDate(c.service_date)}</td>
                  <td>{formatCurrency(c.billed_amount)}</td>
                  <td><span className="pill pill-blue">{c.status.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editData.first_name || ''} onChange={e => setEditData(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editData.last_name || ''} onChange={e => setEditData(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editData.email || ''} onChange={e => setEditData(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editData.status || ''} onChange={e => setEditData(f => ({ ...f, status: e.target.value as PolicyholderStatus }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}