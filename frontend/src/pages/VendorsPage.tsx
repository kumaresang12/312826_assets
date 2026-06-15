import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_vendors, create_vendor, get_vendor, update_vendor, delete_vendor } from '../api-client';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types';
import { VENDOR_STATUS_OPTIONS } from '../types';
export default function VendorsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<VendorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VendorListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<VendorResponse | null>(null);
  const [detail, setDetail] = useState<VendorResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<VendorCreate>({ name: '', email: '' });
  const [editForm, setEditForm] = useState<VendorUpdate>({});
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_vendors(filters); setItems(res.items); setTotal(res.total); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) get_vendor(id).then(setDetail).catch(e => showToast(e.message, 'error')); else setDetail(null); }, [id]);
  const handleCreate = async () => { try { await create_vendor(form); setShowCreate(false); loadData(); showToast('Vendor created', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleUpdate = async () => { if (!selected) return; try { await update_vendor(selected.id, editForm); setShowEdit(false); loadData(); if (id) get_vendor(id).then(setDetail); showToast('Vendor updated', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleDelete = async (item: VendorResponse) => { if (!window.confirm('Delete?')) return; try { await delete_vendor(item.id); loadData(); showToast('Deleted', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const openEdit = (item: VendorResponse) => { setSelected(item); setEditForm({ name: item.name, email: item.email, phone: item.phone, address: item.address, payment_terms: item.payment_terms, status: item.status }); setShowEdit(true); };
  const statusPill = (s: string) => <span className={`pill ${s === 'active' ? 'pill-success' : s === 'blocked' ? 'pill-danger' : 'pill-gray'}`}>{s}</span>;
  const columns: Column<VendorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'payment_terms', header: 'Terms', render: v => `${v} days` },
    { key: 'total_invoices', header: 'Invoices' },
    { key: 'total_amount', header: 'Total', render: v => `$${Number(v).toLocaleString()}` },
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
            <button className="btn btn-secondary" onClick={() => navigate('/vendors')}>← Back</button>
            <h1 className="page-title">{detail.name}</h1>
            {statusPill(detail.status)}
          </div>
          <button className="btn btn-secondary" onClick={() => openEdit(detail)}>✏️ Edit</button>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-section">
              <div className="detail-section-title">Vendor Details</div>
              <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{detail.name}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{detail.email}</span></div>
              <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{detail.phone || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{detail.address || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Tax ID</span><span className="detail-value">{detail.tax_id || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Payment Terms</span><span className="detail-value">{detail.payment_terms} days</span></div>
            </div>
          </div>
          <div className="detail-sidebar">
            <div className="detail-section">
              <div className="detail-section-title">Statistics</div>
              <div className="detail-row"><span className="detail-label">Total Invoices</span><span className="detail-value">{detail.total_invoices}</span></div>
              <div className="detail-row"><span className="detail-label">Total Amount</span><span className="detail-value">${detail.total_amount.toLocaleString()}</span></div>
            </div>
            <div className="detail-section">
              <div className="detail-section-title">Integrations</div>
              <div className="detail-row"><span className="detail-label">SAP Vendor ID</span><span className="detail-value">{detail.sap_vendor_id || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">NetSuite ID</span><span className="detail-value">{detail.netsuite_vendor_id || '-'}</span></div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
        {showEdit && <Modal title="Edit Vendor" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
          <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email ?? ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone ?? ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status ?? ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>{VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Payment Terms</label><input type="number" className="form-input" value={editForm.payment_terms ?? ''} onChange={e => setEditForm({ ...editForm, payment_terms: Number(e.target.value) })} /></div>
        </Modal>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ name: '', email: '' }); setShowCreate(true); }}>+ Add Vendor</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Name or email" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={r => navigate(`/vendors/${r.id}`)} emptyMessage="No vendors found." />
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Prev</button>
            <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      {showCreate && <Modal title="Create Vendor" onClose={() => setShowCreate(false)} onSubmit={handleCreate}>
        <div className="form-group"><label className="form-label">Name<span className="required">*</span></label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Email<span className="required">*</span></label><input className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone ?? ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Address</label><textarea className="form-input textarea" value={form.address ?? ''} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Payment Terms (days)</label><input type="number" className="form-input" value={form.payment_terms ?? 30} onChange={e => setForm({ ...form, payment_terms: Number(e.target.value) })} /></div>
      </Modal>}
      {showEdit && <Modal title="Edit Vendor" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Email</label><input className="form-input" value={editForm.email ?? ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status ?? ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>{VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </Modal>}
    </div>
  );
}
function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: () => void; children: React.ReactNode }) {
  return (<div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{title}</h2><button className="modal-close" onClick={onClose}>×</button></div><div className="modal-body">{children}</div><div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSubmit}>Save</button></div></div></div>);
}