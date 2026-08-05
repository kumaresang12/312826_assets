import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_purchase_orders, create_purchase_order, update_purchase_order, list_vendors, list_procurement_requests } from '../api-client';
import type { PurchaseOrderResponse, PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderListParams, VendorResponse, ProcurementRequestResponse, LineItemCreate } from '../types';
import { PO_STATUS_OPTIONS } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    draft: 'pill-gray', sent: 'pill-blue', acknowledged: 'pill-purple',
    partially_received: 'pill-yellow', received: 'pill-green', cancelled: 'pill-gray'
  };
  return map[status] || 'pill-gray';
}
export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<PurchaseOrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PurchaseOrderListParams>({ status: searchParams.get('status') as PurchaseOrderListParams['status'] || undefined });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PurchaseOrderResponse | null>(null);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [approvedRequests, setApprovedRequests] = useState<ProcurementRequestResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<PurchaseOrderCreate>({
    procurement_request_id: '', vendor_id: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }]
  });
  const [editForm, setEditForm] = useState<PurchaseOrderUpdate>({});
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const vRes = await list_vendors({ status: 'active', page_size: 100 });
        setVendors(vRes.items);
        const rRes = await list_procurement_requests({ status: 'approved', page_size: 100 });
        setApprovedRequests(rRes.items);
      } catch (e) { console.error(e); }
    };
    loadRefs();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_purchase_orders({ ...filters, page, page_size: 20 });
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
  const handleFilterChange = (key: keyof PurchaseOrderListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ procurement_request_id: '', vendor_id: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
    setShowModal(true);
  };
  const openEdit = (item: PurchaseOrderResponse) => {
    setEditItem(item);
    setEditForm({ shipping_address: item.shipping_address || '', notes: item.notes || '', expected_delivery_date: item.expected_delivery_date });
    setShowModal(true);
  };
  const addLineItem = () => {
    setForm(f => ({ ...f, line_items: [...f.line_items, { description: '', quantity: 1, unit_price: 0 }] }));
  };
  const removeLineItem = (idx: number) => {
    setForm(f => ({ ...f, line_items: f.line_items.filter((_, i) => i !== idx) }));
  };
  const updateLineItem = (idx: number, field: keyof LineItemCreate, value: string | number) => {
    setForm(f => ({
      ...f,
      line_items: f.line_items.map((li, i) => i === idx ? { ...li, [field]: value } : li)
    }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        await update_purchase_order(editItem.id, editForm);
        setToast('Purchase order updated');
      } else {
        await create_purchase_order(form);
        setToast('Purchase order created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<PurchaseOrderResponse>[] = [
    { key: 'po_number', header: 'PO #' },
    { key: 'request_number', header: 'Request #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(String(v))}`}>{String(v)}</span> },
    { key: 'total_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'expected_delivery_date', header: 'Expected Delivery', render: v => v ? formatDate(String(v)) : 'N/A' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New PO</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {PO_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.vendor_id || ''} onChange={e => handleFilterChange('vendor_id', e.target.value)}>
          <option value="">All Vendors</option>
          {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => navigate(`/purchase-orders/${row.id}`)}>👁️</button>
                {row.status === 'draft' && (
                  <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                )}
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
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Purchase Order' : 'New Purchase Order'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem ? (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Procurement Request <span className="required">*</span></label>
                        <select className="form-select" required value={form.procurement_request_id} onChange={e => setForm(f => ({ ...f, procurement_request_id: e.target.value }))}>
                          <option value="">Select Request</option>
                          {approvedRequests.map(r => <option key={r.id} value={r.id}>{r.request_number} - {r.title}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Vendor <span className="required">*</span></label>
                        <select className="form-select" required value={form.vendor_id} onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value }))}>
                          <option value="">Select Vendor</option>
                          {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Shipping Address</label>
                      <textarea className="form-textarea" value={form.shipping_address || ''} onChange={e => setForm(f => ({ ...f, shipping_address: e.target.value }))} />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Expected Delivery Date</label>
                        <input type="date" className="form-input" value={form.expected_delivery_date || ''} onChange={e => setForm(f => ({ ...f, expected_delivery_date: e.target.value || null }))} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Notes</label>
                        <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Line Items <span className="required">*</span></label>
                      {form.line_items.map((li, idx) => (
                        <div key={idx} className="line-item-row">
                          <div className="form-group">
                            <input className="form-input" placeholder="Description" required value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} />
                          </div>
                          <div className="form-group">
                            <input type="number" className="form-input" placeholder="Qty" required min={1} value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', parseInt(e.target.value) || 1)} />
                          </div>
                          <div className="form-group">
                            <input type="number" step="0.01" className="form-input" placeholder="Unit Price" required min={0.01} value={li.unit_price} onChange={e => updateLineItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                          </div>
                          {form.line_items.length > 1 && (
                            <button type="button" className="icon-btn danger" onClick={() => removeLineItem(idx)}>🗑️</button>
                          )}
                        </div>
                      ))}
                      <button type="button" className="btn btn-secondary btn-sm add-line-btn" onClick={addLineItem}>+ Add Line Item</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="form-group">
                      <label className="form-label">Shipping Address</label>
                      <textarea className="form-textarea" value={editForm.shipping_address || ''} onChange={e => setEditForm(f => ({ ...f, shipping_address: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Expected Delivery Date</label>
                      <input type="date" className="form-input" value={editForm.expected_delivery_date || ''} onChange={e => setEditForm(f => ({ ...f, expected_delivery_date: e.target.value || null }))} />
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
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}