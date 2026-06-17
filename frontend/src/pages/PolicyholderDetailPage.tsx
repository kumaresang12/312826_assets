import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_policyholder, update_policyholder, list_claims } from '../api-client';
import type { PolicyholderResponse, PolicyholderUpdate, ClaimResponse } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS, PLAN_TYPE_OPTIONS } from '../types';
export default function PolicyholderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PolicyholderResponse | null>(null);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PolicyholderUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (id) loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([get_policyholder(id!), list_claims({ policyholder_id: id, page_size: 50 })]);
      setItem(p);
      setClaims(c.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast(msg); setToastType(type); };
  const handleEdit = () => {
    if (!item) return;
    setForm({ first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone, address_line1: item.address_line1, city: item.city, state: item.state, zip_code: item.zip_code, plan_type: item.plan_type, coverage_end_date: item.coverage_end_date, status: item.status });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await update_policyholder(id!, form);
      showToast('Policyholder updated');
      setShowModal(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US') : '-';
  const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  const getPlanPill = (p: string) => {
    const c: Record<string, string> = { basic: 'pill-gray', standard: 'pill-blue', premium: 'pill-gold', platinum: 'pill-purple' };
    return <span className={`pill ${c[p] || 'pill-gray'}`}>{p}</span>;
  };
  const getClaimStatusPill = (s: string) => {
    const c: Record<string, string> = { submitted: 'pill-gray', in_review: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Policyholder not found</p></div>;
  return (
    <div>
      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Policyholder Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div>
              <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{item.member_id}</span></div>
              <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{item.first_name} {item.last_name}</span></div>
              <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(item.date_of_birth)}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{item.email}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{item.phone || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(item.status)}</span></div>
            </div>
            <div>
              <div className="detail-row"><span className="detail-label">Plan Type</span><span className="detail-value">{getPlanPill(item.plan_type)}</span></div>
              <div className="detail-row"><span className="detail-label">Group Number</span><span className="detail-value">{item.group_number || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Coverage Start</span><span className="detail-value">{formatDate(item.coverage_start_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Coverage End</span><span className="detail-value">{formatDate(item.coverage_end_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{item.address_line1 ? `${item.address_line1}, ${item.city}, ${item.state} ${item.zip_code}` : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(item.created_at)}</span></div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Claims History ({claims.length})</div>
        <div className="card-body" style={{ padding: 0 }}>
          {claims.length === 0 ? (
            <div className="empty-state"><p>No claims found</p></div>
          ) : (
            <table>
              <thead><tr><th>Claim #</th><th>Type</th><th>Service Date</th><th>Billed</th><th>Status</th></tr></thead>
              <tbody>
                {claims.map(c => (
                  <tr key={c.id} onClick={() => navigate(`/claims/${c.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{c.claim_number}</td>
                    <td>{c.claim_type}</td>
                    <td>{formatDate(c.service_date)}</td>
                    <td className="amount">{formatCurrency(c.billed_amount)}</td>
                    <td>{getClaimStatusPill(c.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Plan Type</label>
                <select className="form-input" value={form.plan_type || ''} onChange={e => setForm(f => ({ ...f, plan_type: e.target.value as PolicyholderUpdate['plan_type'] }))}>
                  {PLAN_TYPE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PolicyholderUpdate['status'] }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Coverage End</label>
                <input className="form-input" type="date" value={form.coverage_end_date || ''} onChange={e => setForm(f => ({ ...f, coverage_end_date: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastType}`}>{toast}</div>}
    </div>
  );
}