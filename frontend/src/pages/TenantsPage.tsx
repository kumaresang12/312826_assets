import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tenants, create_tenant, update_tenant, delete_tenant } from '../api-client';
import type { TenantResponse, TenantCreate, TenantUpdate, TenantListParams } from '../types';
import { TENANT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TenantsPage() {
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<TenantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TenantListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<TenantResponse | null>(null);
  const [form, setForm] = useState<TenantCreate>({ tenant_code: '', legal_name: '', email: '', status: 'ACTIVE' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_tenants(filters);
      setTenants(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const statusPill = (s: string) => <span className={`pill pill-${s === 'ACTIVE' ? 'green' : s === 'INACTIVE' ? 'gray' : 'red'}`}>{s}</span>;
  const columns: Column<TenantResponse>[] = [
    { key: 'tenant_code', header: 'Code' },
    { key: 'legal_name', header: 'Legal Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => v ?? '-' },
    { key: 'base_rent_monthly', header: 'Base Rent', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => statusPill(v as string) },
    { key: 'outstanding_balance', header: 'Outstanding', render: v => formatCurrency(v as number) },
  ];
  const handleCreate = async () => {
    if (!form.tenant_code || !form.legal_name || !form.email) return;
    setSubmitting(true);
    try {
      await create_tenant(form);
      setCreateModal(false);
      setForm({ tenant_code: '', legal_name: '', email: '', status: 'ACTIVE' });
      showToast('Tenant created', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!editModal) return;
    setSubmitting(true);
    try {
      const upd: TenantUpdate = { legal_name: form.legal_name, email: form.email, tax_id: form.tax_id, phone: form.phone, address: form.address, base_rent_monthly: form.base_rent_monthly, revenue_share_percentage: form.revenue_share_percentage, status: form.status };
      await update_tenant(editModal.id, upd);
      setEditModal(null);
      showToast('Tenant updated', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (t: TenantResponse) => {
    if (!window.confirm(`Delete tenant ${t.legal_name}?`)) return;
    try {
      await delete_tenant(t.id);
      showToast('Tenant deleted', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (t: TenantResponse) => {
    setForm({ tenant_code: t.tenant_code, legal_name: t.legal_name, email: t.email, tax_id: t.tax_id, phone: t.phone, address: t.address, base_rent_monthly: t.base_rent_monthly, revenue_share_percentage: t.revenue_share_percentage, status: t.status });
    setEditModal(t);
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Tenants</h1><button className="btn btn-primary" onClick={() => { setForm({ tenant_code: '', legal_name: '', email: '', status: 'ACTIVE' }); setCreateModal(true); }}>+ Add Tenant</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label className="filter-label">Search</label><input placeholder="Name or code..." value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Status</label><select value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as TenantListParams['status'] || undefined, page: 1 })}><option value="">All</option>{TENANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <DataTable data={tenants} columns={columns} loading={loading} onRowClick={t => navigate(`/tenants/${t.id}`)} emptyMessage="No tenants found. Create your first tenant!" actions={t => (<><button className="btn btn-icon" onClick={() => openEdit(t)}>✏️</button><button className="btn btn-icon" onClick={() => handleDelete(t)}>🗑️</button></>)} />
        <div className="pagination">
          <div className="pagination-info">Showing {tenants.length} of {total}</div>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={tenants.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(createModal || editModal) && (
        <div className="modal-overlay" onClick={() => { setCreateModal(false); setEditModal(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editModal ? 'Edit Tenant' : 'Create Tenant'}</span><button className="btn btn-icon" onClick={() => { setCreateModal(false); setEditModal(null); }}>✕</button></div>
            <div className="modal-body">
              {!editModal && <div className="form-group"><label className="form-label">Tenant Code <span className="required">*</span></label><input className="form-input" value={form.tenant_code} onChange={e => setForm({ ...form, tenant_code: e.target.value })} /></div>}
              <div className="form-group"><label className="form-label">Legal Name <span className="required">*</span></label><input className="form-input" value={form.legal_name} onChange={e => setForm({ ...form, legal_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Tax ID</label><input className="form-input" value={form.tax_id ?? ''} onChange={e => setForm({ ...form, tax_id: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone ?? ''} onChange={e => setForm({ ...form, phone: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-input" value={form.address ?? ''} onChange={e => setForm({ ...form, address: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Base Rent Monthly</label><input type="number" className="form-input" value={form.base_rent_monthly ?? ''} onChange={e => setForm({ ...form, base_rent_monthly: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Revenue Share %</label><input type="number" min="0" max="100" className="form-input" value={form.revenue_share_percentage ?? ''} onChange={e => setForm({ ...form, revenue_share_percentage: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TenantCreate['status'] })}>{TENANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setCreateModal(false); setEditModal(null); }}>Cancel</button><button className="btn btn-primary" onClick={editModal ? handleUpdate : handleCreate} disabled={submitting || !form.tenant_code || !form.legal_name || !form.email}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}