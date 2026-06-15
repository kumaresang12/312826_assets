import { useState, useEffect } from 'react';
import { list_purchase_orders, create_purchase_order, update_purchase_order, delete_purchase_order } from '../api-client';
import type { PurchaseOrderResponse, PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderListParams } from '../types';
import { PO_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PurchaseOrderListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PurchaseOrderResponse | null>(null);
  const [form, setForm] = useState<PurchaseOrderCreate>({ vendor_id: '', total_amount: 0, currency: 'USD' });
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_purchase_orders(filters);
      setOrders(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleCreate = async () => {
    try {
      await create_purchase_order(form);
      setShowModal(false);
      setForm({ vendor_id: '', total_amount: 0, currency: 'USD' });
      setToast('Purchase order created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: PurchaseOrderUpdate = { total_amount: form.total_amount, description: form.description };
      await update_purchase_order(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Purchase order updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this purchase order?')) return;
    try {
      await delete_purchase_order(id);
      setToast('Purchase order deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusBadge = (status: string) => {
    const c: Record<string, string> = { open: 'badge-blue', partially_matched: 'badge-yellow', fully_matched: 'badge-green', closed: 'badge-gray' };
    return <span className={`badge ${c[status] || 'badge-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<PurchaseOrderResponse>[] = [
    { key: 'po_number', header: 'PO #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'total_amount', header: 'Amount', render: (v) => `$${Number(v).toLocaleString()}` },
    { key: 'matched_amount', header: 'Matched', render: (v) => `$${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status', render: (v) => getStatusBadge(String(v)) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ vendor_id: row.vendor_id, total_amount: row.total_amount, currency: row.currency, description: row.description }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Purchase Orders</h1><p className="page-subtitle">{total} orders</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ vendor_id: '', total_amount: 0, currency: 'USD' }); setShowModal(true); }}>+ New PO</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="PO #" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PurchaseOrderListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : error ? <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div> : (
        <>
          <DataTable data={orders} columns={columns} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {orders.length} of {total}</div>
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
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit PO' : 'New PO'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Vendor ID</label><input className="form-input" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Total Amount</label><input className="form-input" type="number" step="0.01" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}