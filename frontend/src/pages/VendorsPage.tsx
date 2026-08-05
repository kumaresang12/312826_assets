import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types';
import { VENDOR_STATUS_OPTIONS } from '../types';
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', pending_approval: 'pill-yellow' };
  return map[status] || 'pill-gray';
}
export default function VendorsPage() {
  const [items, setItems] = useState<VendorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VendorListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<VendorResponse | null>(null);
  const [viewItem, setViewItem] = useState<VendorResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<VendorCreate>({ name: '', contact_email: '' });
  const [editForm, setEditForm] = useState<VendorUpdate>({});
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_vendors({ ...filters, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof VendorListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', contact_email: '' });
    setShowModal(true);
  };
  const openEdit = (item: VendorResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name, contact_email: item.contact_email, contact_phone: item.contact_phone,
      address: item.address, website: item.website, payment_terms: item.payment_terms,
      notes: item.notes, status: item.status
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        await update_vendor(editItem.id, editForm);
        setToast('Vendor updated');
      } else {
        await create_vendor(form);
        setToast('Vendor created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: VendorResponse) => {
    if (item.total_orders > 0) {
      setToast('Cannot delete vendor with existing orders');
      return;
    }
    if (!window.confirm(`Delete vendor "${item.name}"?`)) return;
    try {
      await delete_vendor(item.id);
      setToast('Vendor deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<VendorResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'contact_email', header: 'Email' },
    { key: 'contact_phone', header: 'Phone', render: v => v || 'N/A' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(String(v))}`}>{String(v)}</span> },
    { key: 'total_orders', header: 'Orders' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Vendor</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => setViewItem(row)}>👁️</button>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} items</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Vendor' : 'Add Vendor'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Name <span className="required">*</span></label>
                      <input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email <span className="required">*</span></label>
                      <input type="email" className="form-input" required value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={form.contact_phone || ''} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Address</label>
                      <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Website</label>
                      <input className="form-input" value={form.website || ''} onChange={e => setForm(f => ({ ...f, website: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Payment Terms</label>
                      <input className="form-input" value={form.payment_terms || ''} onChange={e => setForm(f => ({ ...f, payment_terms: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Name</label>
                      <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input type="email" className="form-input" value={editForm.contact_email || ''} onChange={e => setEditForm(f => ({ ...f, contact_email: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={editForm.contact_phone || ''} onChange={e => setEditForm(f => ({ ...f, contact_phone: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Address</label>
                      <textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Website</label>
                      <input className="form-input" value={editForm.website || ''} onChange={e => setEditForm(f => ({ ...f, website: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Payment Terms</label>
                      <input className="form-input" value={editForm.payment_terms || ''} onChange={e => setEditForm(f => ({ ...f, payment_terms: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>
                        {VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {viewItem && (
        <div className="modal-overlay" onClick={() => setViewItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Vendor Details</h2>
              <button className="modal-close" onClick={() => setViewItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Name</div>
                  <div className="detail-value">{viewItem.name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  <div className="detail-value"><span className={`pill ${getStatusPill(viewItem.status)}`}>{viewItem.status}</span></div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{viewItem.contact_email}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  <div className="detail-value">{viewItem.contact_phone || 'N/A'}</div>
                </div>
                <div className="detail-item detail-full">
                  <div className="detail-label">Address</div>
                  <div className="detail-value">{viewItem.address || 'N/A'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Website</div>
                  <div className="detail-value">{viewItem.website || 'N/A'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Payment Terms</div>
                  <div className="detail-value">{viewItem.payment_terms || 'N/A'}</div>
                </div>
                <div className="detail-item detail-full">
                  <div className="detail-label">Notes</div>
                  <div className="detail-value">{viewItem.notes || 'N/A'}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Total Orders</div>
                  <div className="detail-value">{viewItem.total_orders}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">{formatDate(viewItem.created_at)}</div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewItem(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setViewItem(null); openEdit(viewItem); }}>Edit</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}