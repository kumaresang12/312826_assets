import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_customers, create_customer, get_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { CUSTOMER_TIER_OPTIONS } from '../types';
export default function CustomersPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<CustomerResponse | null>(null);
  const [detail, setDetail] = useState<CustomerResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ name: '', email: '' });
  const [editForm, setEditForm] = useState<CustomerUpdate>({});
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => { setLoading(true); try { const res = await list_customers(filters); setItems(res.items); setTotal(res.total); } catch (e) { showToast((e as Error).message, 'error'); } finally { setLoading(false); } };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) get_customer(id).then(setDetail).catch(e => showToast(e.message, 'error')); else setDetail(null); }, [id]);
  const handleCreate = async () => { try { await create_customer(form); setShowCreate(false); loadData(); showToast('Created', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleUpdate = async () => { if (!selected) return; try { await update_customer(selected.id, editForm); setShowEdit(false); loadData(); if (id) get_customer(id).then(setDetail); showToast('Updated', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleDelete = async (item: CustomerResponse) => { if (!window.confirm('Delete?')) return; try { await delete_customer(item.id); loadData(); showToast('Deleted', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const openEdit = (item: CustomerResponse) => { setSelected(item); setEditForm({ name: item.name, email: item.email, phone: item.phone, company: item.company, tier: item.tier }); setShowEdit(true); };
  const tierPill = (t: string) => <span className={`pill ${t === 'enterprise' ? 'pill-success' : t === 'premium' ? 'pill-primary' : 'pill-gray'}`}>{t}</span>;
  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company', render: v => v || '-' },
    { key: 'tier', header: 'Tier', render: v => tierPill(String(v)) },
    { key: 'total_complaints', header: 'Complaints' },
    { key: 'avg_csat', header: 'Avg CSAT', render: v => v ? Number(v).toFixed(1) : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div style={{ display: 'flex', gap: '8px' }} onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];
  if (id && detail) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/customers')}>← Back</button>
            <h1 className="page-title">{detail.name}</h1>
            {tierPill(detail.tier)}
          </div>
          <button className="btn btn-secondary" onClick={() => openEdit(detail)}>✏️ Edit</button>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-section">
              <div className="detail-section-title">Customer Details</div>
              <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{detail.name}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{detail.email}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{detail.phone || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Company</span><span className="detail-value">{detail.company || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Tier</span>{tierPill(detail.tier)}</div>
              <div className="detail-row"><span className="detail-label">Salesforce ID</span><span className="detail-value">{detail.salesforce_account_id || '-'}</span></div>
            </div>
          </div>
          <div className="detail-sidebar">
            <div className="detail-section">
              <div className="detail-section-title">Statistics</div>
              <div className="detail-row"><span className="detail-label">Total Complaints</span><span className="detail-value">{detail.total_complaints}</span></div>
              <div className="detail-row"><span className="detail-label">Avg CSAT</span><span className="detail-value">{detail.avg_csat?.toFixed(1) ?? '-'}</span></div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
        {showEdit && <Modal title="Edit Customer" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
          <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email ?? ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Tier</label><select className="form-input" value={editForm.tier ?? ''} onChange={e => setEditForm({ ...editForm, tier: e.target.value as any })}>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        </Modal>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Customers</h1><button className="btn btn-primary" onClick={() => { setForm({ name: '', email: '' }); setShowCreate(true); }}>+ Add Customer</button></div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Name or email" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Tier</label><select className="input" value={filters.tier ?? ''} onChange={e => setFilters({ ...filters, tier: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={r => navigate(`/customers/${r.id}`)} emptyMessage="No customers found." />
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Prev</button>
            <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      {showCreate && <Modal title="Create Customer" onClose={() => setShowCreate(false)} onSubmit={handleCreate}>
        <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Email<span className="required">*</span></label><input className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone ?? ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Company</label><input className="form-input" value={form.company ?? ''} onChange={e => setForm({ ...form, company: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Tier</label><select className="form-input" value={form.tier ?? 'standard'} onChange={e => setForm({ ...form, tier: e.target.value as any })}>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </Modal>}
      {showEdit && <Modal title="Edit Customer" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email ?? ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Tier</label><select className="form-input" value={editForm.tier ?? ''} onChange={e => setEditForm({ ...editForm, tier: e.target.value as any })}>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </Modal>}
    </div>
  );
}
function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: () => void; children: React.ReactNode }) {
  return (<div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{title}</h2><button className="modal-close" onClick={onClose}>×</button></div><div className="modal-body">{children}</div><div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSubmit}>Save</button></div></div></div>);
}