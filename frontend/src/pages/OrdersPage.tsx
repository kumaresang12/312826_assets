import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_orders, create_order } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { OrderResponse, OrderCreate, OrderListParams, Address } from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';
const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = {
    CART_ACTIVE: 'status-gray', CHECKOUT_INITIATED: 'status-blue', ORDER_CONFIRMED: 'status-indigo',
    READY_FOR_FULFILLMENT: 'status-yellow', SYNCED_TO_ERP: 'status-purple', FULFILLMENT_IN_PROGRESS: 'status-cyan',
    SHIPPED: 'status-green', CANCELLED: 'status-red',
  };
  return map[status] || 'status-gray';
};
const emptyAddress: Address = { street: '', city: '', state: '', postal_code: '', country: '' };
export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<OrderListParams>({ status: searchParams.get('status') as OrderListParams['status'] || undefined });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<OrderCreate>({ customer_email: '', customer_name: '', shipping_address: { ...emptyAddress } });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: OrderListParams) => {
    setLoading(true);
    try {
      const data = await get_orders({ ...p, page, page_size: 20 });
      setOrders(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, search: val || undefined })); }, 300));
  };
  const handleCreate = () => {
    setForm({ customer_email: '', customer_name: '', shipping_address: { ...emptyAddress } });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      const created = await create_order(form);
      setOrders((prev) => [created, ...prev]);
      setToast('Order created');
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_email', header: 'Customer' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill ${getStatusClass(v as string)}`}>{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'items_count', header: 'Items' },
    { key: 'grand_total', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'order_date', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="refresh-btn" onClick={() => loadData(filters)}>🔄</button>
          <button className="btn btn-primary" onClick={handleCreate}>+ New Order</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Order # or email..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as OrderListParams['status'] || undefined })); }}>
            <option value="">All</option>
            {ORDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input className="filter-input" type="date" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, date_from: e.target.value || undefined })); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input className="filter-input" type="date" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, date_to: e.target.value || undefined })); }} />
        </div>
      </div>
      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="No orders found"
        onRowClick={(o) => navigate(`/orders/${o.id}`)}
      />
      <div className="pagination">
        <div className="pagination-info">Showing {orders.length} of {total} orders</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Order</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Customer Email</label>
                <input className="form-input" type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Customer Name</label>
                <input className="form-input" value={form.customer_name || ''} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
              </div>
              <h4 style={{ marginTop: '1rem', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600 }}>Shipping Address</h4>
              <div className="form-group">
                <label className="form-label required">Street</label>
                <input className="form-input" value={form.shipping_address.street} onChange={(e) => setForm({ ...form, shipping_address: { ...form.shipping_address, street: e.target.value } })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label required">City</label>
                  <input className="form-input" value={form.shipping_address.city} onChange={(e) => setForm({ ...form, shipping_address: { ...form.shipping_address, city: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">State</label>
                  <input className="form-input" value={form.shipping_address.state} onChange={(e) => setForm({ ...form, shipping_address: { ...form.shipping_address, state: e.target.value } })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label required">Postal Code</label>
                  <input className="form-input" value={form.shipping_address.postal_code} onChange={(e) => setForm({ ...form, shipping_address: { ...form.shipping_address, postal_code: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Country</label>
                  <input className="form-input" value={form.shipping_address.country} onChange={(e) => setForm({ ...form, shipping_address: { ...form.shipping_address, country: e.target.value } })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Create Order</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}