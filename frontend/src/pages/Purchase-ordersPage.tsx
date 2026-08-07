import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_purchase_orders, create_purchase_order, update_purchase_order, delete_purchase_order, list_purchase_requests, list_vendors } from '../api-client';
import type { PurchaseOrderResponse, PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderListParams, PurchaseRequestResponse, VendorResponse } from '../types';
import { PO_STATUS_OPTIONS } from '../types';
const statusColor: Record<string, string> = { DRAFT: 'pill-gray', APPROVED: 'pill-blue', ISSUED: 'pill-cyan', ACKNOWLEDGED: 'pill-yellow', DELIVERED: 'pill-green', CLOSED: 'pill-green', CANCELLED: 'pill-red' };
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
const formatDate = (val: string) => new Date(val).toLocaleDateString();
export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PurchaseOrderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PurchaseOrderListParams>({ page: 1, page_size: 20 });
  const [approvedPRs, setApprovedPRs] = useState<PurchaseRequestResponse[]>([]);
  const [activeVendors, setActiveVendors] = useState<VendorResponse[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PurchaseOrderResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<PurchaseOrderCreate>({
    purchase_request_id: '', vendor_id: '', delivery_address: '', delivery_instructions: '', expected_delivery_date: ''
  });
  useEffect(() => {
    const load = async () => {
      try {
        const [prRes, vRes] = await Promise.all([
          list_purchase_requests({ status: 'APPROVED', page_size: 100 }),
          list_vendors({ status: 'ACTIVE', page_size: 100 })
        ]);
        setApprovedPRs(prRes.items);
        setActiveVendors(vRes.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_purchase_orders(filters);
        setItems(res.items);
        setTotal(res.total);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => {
    setEditItem(null);
    setForm({ purchase_request_id: approvedPRs[0]?.id || '', vendor_id: activeVendors[0]?.id || '', delivery_address: '', delivery_instructions: '', expected_delivery_date: '' });
    setShowModal(true);
  };
  const openEdit = (item: PurchaseOrderResponse) => {
    setEditItem(item);
    setForm({
      purchase_request_id: item.purchase_request_id, vendor_id: item.vendor_id,
      delivery_address: item.delivery_address || '', delivery_instructions: item.delivery_instructions || '',
      expected_delivery_date: item.expected_delivery_date || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: PurchaseOrderUpdate = {
          vendor_id: form.vendor_id, delivery_address: form.delivery_address || undefined,
          delivery_instructions: form.delivery_instructions || undefined,
          expected_delivery_date: form.expected_delivery_date || undefined
        };
        const updated = await update_purchase_order(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        showToast('PO updated');
      } else {
        const created = await create_purchase_order({
          ...form, delivery_address: form.delivery_address || undefined,
          delivery_instructions: form.delivery_instructions || undefined,
          expected_delivery_date: form.expected_delivery_date || undefined
        });
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        showToast('PO created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (item: PurchaseOrderResponse) => {
    if (!window.confirm(`Delete "${item.po_number}"?`)) return;
    try {
      await delete_purchase_order(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      showToast('PO deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<PurchaseOrderResponse>[] = [
    { key: 'po_number', header: 'PO #' },
    { key: 'pr_number', header: 'PR #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColor[String(v)]}`}>{String(v)}</span> },
    { key: 'total_amount', header: 'Amount', render: v => <span className="currency">{formatCurrency(Number(v))}</span> },
    { key: 'expected_delivery_date', header: 'Expected Delivery', render: v => v ? formatDate(String(v)) : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New PO</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search PO #..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state"><p>No purchase orders found.</p><button className="btn btn-primary" onClick={openCreate}>Create PO</button></div>
        ) : (
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/purchase-orders/${row.id}`)}
            actions={row => (
              <div className="actions">
                <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
        )}
        {total > (filters.page_size || 20) && (
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span style={{ padding: '0.5rem' }}>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit PO' : 'New PO'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label">Purchase Request <span className="required">*</span></label>
                    <select className="form-select" required value={form.purchase_request_id} onChange={e => setForm(f => ({ ...f, purchase_request_id: e.target.value }))}>
                      <option value="">Select...</option>
                      {approvedPRs.map(pr => <option key={pr.id} value={pr.id}>{pr.pr_number} - {pr.title}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Vendor <span className="required">*</span></label>
                  <select className="form-select" required value={form.vendor_id} onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value }))}>
                    <option value="">Select...</option>
                    {activeVendors.map(v => <option key={v.id} value={v.id}>{v.vendor_code} - {v.name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Delivery Address</label><textarea className="form-textarea" value={form.delivery_address || ''} onChange={e => setForm(f => ({ ...f, delivery_address: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Delivery Instructions</label><textarea className="form-textarea" value={form.delivery_instructions || ''} onChange={e => setForm(f => ({ ...f, delivery_instructions: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Expected Delivery Date</label><input className="form-input" type="date" value={form.expected_delivery_date || ''} onChange={e => setForm(f => ({ ...f, expected_delivery_date: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}