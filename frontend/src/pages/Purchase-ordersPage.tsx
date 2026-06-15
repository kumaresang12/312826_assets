import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_purchase_orders, create_purchase_order, get_purchase_order, update_purchase_order, delete_purchase_order, list_vendors } from '../api-client';
import type { PurchaseOrderResponse, PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderListParams, VendorResponse } from '../types';
import { PO_STATUS_OPTIONS } from '../types';
export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<PurchaseOrderResponse[]>([]);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PurchaseOrderListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [selected, setSelected] = useState<PurchaseOrderResponse | null>(null);
  const [detail, setDetail] = useState<PurchaseOrderResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<PurchaseOrderCreate>({ vendor_id: '', total_amount: 0, currency: 'USD' });
  const [editForm, setEditForm] = useState<PurchaseOrderUpdate>({});
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    setLoading(true);
    try { const [res, v] = await Promise.all([list_purchase_orders(filters), list_vendors({ page_size: 100 })]); setItems(res.items); setTotal(res.total); setVendors(v.items); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) get_purchase_order(id).then(setDetail).catch(e => showToast(e.message, 'error')); else setDetail(null); }, [id]);
  const handleCreate = async () => { try { await create_purchase_order(form); setShowCreate(false); loadData(); showToast('PO created', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleUpdate = async () => { if (!selected) return; try { await update_purchase_order(selected.id, editForm); setShowEdit(false); loadData(); if (id) get_purchase_order(id).then(setDetail); showToast('PO updated', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleDelete = async (item: PurchaseOrderResponse) => { if (!window.confirm('Delete?')) return; try { await delete_purchase_order(item.id); loadData(); showToast('Deleted', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const openEdit = (item: PurchaseOrderResponse) => { setSelected(item); setEditForm({ status: item.status, expected_delivery_date: item.expected_delivery_date ?? undefined, description: item.description ?? undefined }); setShowEdit(true); };
  const statusPill = (s: string) => <span className={`pill ${s === 'open' ? 'pill-primary' : s.includes('received') ? 'pill-success' : s === 'cancelled' ? 'pill-danger' : 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  const columns: Column<PurchaseOrderResponse>[] = [
    { key: 'po_number', header: 'PO #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'total_amount', header: 'Total', render: (v, r) => `${r.currency} ${Number(v).toLocaleString()}` },
    { key: 'received_amount', header: 'Received', render: (v, r) => `${r.currency} ${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'order_date', header: 'Order Date', render: v => new Date(String(v)).toLocaleDateString() },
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
            <button className="btn btn-secondary" onClick={() => navigate('/purchase-orders')}>← Back</button>
            <h1 className="page-title">PO {detail.po_number}</h1>
            {statusPill(detail.status)}
          </div>
          <button className="btn btn-secondary" onClick={() => openEdit(detail)}>✏️ Edit</button>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-section">
              <div className="detail-section-title">Order Details</div>
              <div className="detail-row"><span className="detail-label">PO Number</span><span className="detail-value">{detail.po_number}</span></div>
              <div className="detail-row"><span className="detail-label">Vendor</span><span className="detail-value">{detail.vendor_name}</span></div>
              <div className="detail-row"><span className="detail-label">Total Amount</span><span className="detail-value">{detail.currency} {detail.total_amount.toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Received Amount</span><span className="detail-value">{detail.currency} {detail.received_amount.toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Order Date</span><span className="detail-value">{new Date(detail.order_date).toLocaleDateString()}</span></div>
              <div className="detail-row"><span className="detail-label">Expected Delivery</span><span className="detail-value">{detail.expected_delivery_date ? new Date(detail.expected_delivery_date).toLocaleDateString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{detail.description || '-'}</span></div>
            </div>
            {detail.line_items && detail.line_items.length > 0 && (
              <div className="detail-section">
                <div className="detail-section-title">Line Items</div>
                <table className="table">
                  <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Received</th></tr></thead>
                  <tbody>{detail.line_items.map((li, i) => (<tr key={i}><td>{li.description}</td><td>{li.quantity}</td><td>{li.unit_price}</td><td>{li.received_quantity ?? 0}</td></tr>))}</tbody>
                </table>
              </div>
            )}
          </div>
          <div className="detail-sidebar">
            <div className="detail-section">
              <div className="detail-section-title">Timestamps</div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(detail.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(detail.updated_at).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
        {showEdit && <Modal title="Edit PO" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
          <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status ?? ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>{PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Expected Delivery</label><input type="date" className="form-input" value={editForm.expected_delivery_date ?? ''} onChange={e => setEditForm({ ...editForm, expected_delivery_date: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={editForm.description ?? ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
        </Modal>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Orders</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ vendor_id: '', total_amount: 0, currency: 'USD' }); setShowCreate(true); }}>+ Add PO</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="PO #" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Vendor</label><select className="input" value={filters.vendor_id ?? ''} onChange={e => setFilters({ ...filters, vendor_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={r => navigate(`/purchase-orders/${r.id}`)} emptyMessage="No purchase orders found." />
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Prev</button>
            <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      {showCreate && <Modal title="Create PO" onClose={() => setShowCreate(false)} onSubmit={handleCreate}>
        <div className="form-group"><label className="form-label">Vendor<span className="required">*</span></label><select className="form-input" value={form.vendor_id} onChange={e => setForm({ ...form, vendor_id: e.target.value })}><option value="">Select</option>{vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Total Amount<span className="required">*</span></label><input type="number" className="form-input" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: Number(e.target.value) })} /></div>
          <div className="form-group"><label className="form-label">Currency</label><input className="form-input" value={form.currency ?? 'USD'} onChange={e => setForm({ ...form, currency: e.target.value })} /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Order Date</label><input type="date" className="form-input" value={form.order_date ?? ''} onChange={e => setForm({ ...form, order_date: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Expected Delivery</label><input type="date" className="form-input" value={form.expected_delivery_date ?? ''} onChange={e => setForm({ ...form, expected_delivery_date: e.target.value })} /></div>
        </div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={form.description ?? ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      </Modal>}
      {showEdit && <Modal title="Edit PO" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
        <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status ?? ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}>{PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
      </Modal>}
    </div>
  );
}
function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: () => void; children: React.ReactNode }) {
  return (<div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{title}</h2><button className="modal-close" onClick={onClose}>×</button></div><div className="modal-body">{children}</div><div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSubmit}>Save</button></div></div></div>);
}