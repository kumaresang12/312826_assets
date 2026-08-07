import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_tenant, update_tenant } from '../api-client';
import type { TenantResponse, TenantUpdate } from '../types';
import { TENANT_STATUS_OPTIONS } from '../types';
export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<TenantResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState<TenantUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const t = await get_tenant(id);
        setTenant(t);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const statusPill = (s: string) => <span className={`pill pill-${s === 'ACTIVE' ? 'green' : s === 'INACTIVE' ? 'gray' : 'red'}`}>{s}</span>;
  const openEdit = () => {
    if (!tenant) return;
    setForm({ legal_name: tenant.legal_name, email: tenant.email, tax_id: tenant.tax_id, phone: tenant.phone, address: tenant.address, base_rent_monthly: tenant.base_rent_monthly, revenue_share_percentage: tenant.revenue_share_percentage, status: tenant.status });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const t = await update_tenant(id, form);
      setTenant(t);
      setEditModal(false);
      showToast('Tenant updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!tenant) return <div className="empty-state">Tenant not found</div>;
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/tenants')}>← Back to Tenants</button>
      <div className="page-header"><h1 className="page-title">{tenant.legal_name}</h1><button className="btn btn-primary" onClick={openEdit}>Edit</button></div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Tenant Code</div><div className="detail-value">{tenant.tenant_code}</div></div>
          <div className="detail-item"><div className="detail-label">Legal Name</div><div className="detail-value">{tenant.legal_name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{tenant.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{tenant.phone ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Tax ID</div><div className="detail-value">{tenant.tax_id ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{tenant.address ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Base Rent Monthly</div><div className="detail-value">{formatCurrency(tenant.base_rent_monthly)}</div></div>
          <div className="detail-item"><div className="detail-label">Revenue Share %</div><div className="detail-value">{tenant.revenue_share_percentage}%</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{statusPill(tenant.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Outstanding Balance</div><div className="detail-value">{formatCurrency(tenant.outstanding_balance)}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(tenant.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(tenant.updated_at)}</div></div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Tenant</span><button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Legal Name</label><input className="form-input" value={form.legal_name ?? ''} onChange={e => setForm({ ...form, legal_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email ?? ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Tax ID</label><input className="form-input" value={form.tax_id ?? ''} onChange={e => setForm({ ...form, tax_id: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone ?? ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-input" value={form.address ?? ''} onChange={e => setForm({ ...form, address: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Base Rent Monthly</label><input type="number" className="form-input" value={form.base_rent_monthly ?? ''} onChange={e => setForm({ ...form, base_rent_monthly: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Revenue Share %</label><input type="number" min="0" max="100" className="form-input" value={form.revenue_share_percentage ?? ''} onChange={e => setForm({ ...form, revenue_share_percentage: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status ?? ''} onChange={e => setForm({ ...form, status: e.target.value as TenantUpdate['status'] })}>{TENANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}