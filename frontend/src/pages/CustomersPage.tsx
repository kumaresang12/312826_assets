import { useState, useEffect } from 'react';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { CUSTOMER_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ name: '', email: '', tier: 'standard' });
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_customers(filters); setCustomers(res.items); setTotal(res.total); setTotalPages(res.total_pages); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try { await create_customer(form); setShowModal(false); setForm({ name: '', email: '', tier: 'standard' }); setToast('Customer created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { const u: CustomerUpdate = { name: form.name, email: form.email, tier: form.tier }; await update_customer(editItem.id, u); setEditItem(null); setShowModal(false); setToast('Customer updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete?')) return;
    try { await delete_customer(id); setToast('Deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const getTierBadge = (tier: string) => {
    const c: Record<string, string> = { standard: 'badge-gray', premium: 'badge-blue', enterprise: 'badge-purple' };
    return <span className={`badge ${c[tier] || 'badge-gray'}`}>{tier}</span>;
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'tier', header: 'Tier', render: (v) => getTierBadge(String(v)) },
    { key: 'total_complaints', header: 'Total' },
    { key: 'open_complaints', header: 'Open' },
    { key: 'average_csat', header: 'CSAT', render: (v) => v !== null ? Number(v).toFixed(2) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ name: row.name, email: row.email, tier: row.tier }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Customers</h1><p className="page-subtitle">{total} customers</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', email: '', tier: 'standard' }); setShowModal(true); }}>+ New Customer</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Name or email" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Tier</label><select className="filter-select" value={filters.tier || ''} onChange={(e) => setFilters({ ...filters, tier: e.target.value as CustomerListParams['tier'] || undefined, page: 1 })}><option value="">All</option>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </div>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : error ? <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div> : (
        <><DataTable data={customers} columns={columns} keyField="id" /><div className="pagination"><div className="pagination-info">Showing {customers.length} of {total}</div><div className="pagination-buttons"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button><button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button></div></div></>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Customer' : 'New Customer'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Tier</label><select className="form-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value as CustomerCreate['tier'] })}>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}