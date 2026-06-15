import { useState, useEffect } from 'react';
import { list_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types';
import { VENDOR_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function VendorsPage() {
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<VendorListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<VendorResponse | null>(null);
  const [form, setForm] = useState<VendorCreate>({ name: '', email: '', payment_terms: 30 });
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_vendors(filters);
      setVendors(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try {
      await create_vendor(form);
      setShowModal(false);
      setForm({ name: '', email: '', payment_terms: 30 });
      setToast('Vendor created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: VendorUpdate = { name: form.name, email: form.email, payment_terms: form.payment_terms };
      await update_vendor(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Vendor updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this vendor?')) return;
    try {
      await delete_vendor(id);
      setToast('Vendor deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusBadge = (status: string) => {
    const c: Record<string, string> = { active: 'badge-green', inactive: 'badge-gray', blocked: 'badge-red' };
    return <span className={`badge ${c[status] || 'badge-gray'}`}>{status}</span>;
  };
  const columns: Column<VendorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (v) => getStatusBadge(String(v)) },
    { key: 'payment_terms', header: 'Terms', render: (v) => `${v} days` },
    { key: 'total_invoices', header: 'Invoices' },
    { key: 'total_amount', header: 'Total', render: (v) => `$${Number(v).toLocaleString()}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ name: row.name, email: row.email, payment_terms: row.payment_terms }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Vendors</h1><p className="page-subtitle">{total} vendors</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', email: '', payment_terms: 30 }); setShowModal(true); }}>+ New Vendor</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or email" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as VendorListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : error ? <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div> : (
        <>
          <DataTable data={vendors} columns={columns} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {vendors.length} of {total}</div>
            <div className="pagination-buttons">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Vendor' : 'New Vendor'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Payment Terms (days)</label><input className="form-input" type="number" value={form.payment_terms || 30} onChange={(e) => setForm({ ...form, payment_terms: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}