import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  OrderResponse, 
  OrderRequest, 
  OrderListParams, 
  OrderStatus,
  FulfillmentType,
  ORDER_STATUS_OPTIONS,
  FULFILLMENT_TYPE_OPTIONS
} from '../types';
import { 
  get_orders, 
  create_order, 
  update_order 
} from '../api-client';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<OrderListParams>({});
  const [form, setForm] = useState<OrderRequest>({
    customer_email: '',
    customer_name: '',
    customer_phone: '',
    shipping_address: '',
    fulfillment_type: 'standard',
    store_id: '',
    items: []
  });
  const [itemsJson, setItemsJson] = useState('[]');
  const [statusDropdowns, setStatusDropdowns] = useState<Record<string, boolean>>({});

  const loadOrders = async (params: OrderListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_orders(params);
      setOrders(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(filters);
  }, [filters]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let items;
      try {
        items = JSON.parse(itemsJson);
      } catch {
        setToast('Invalid JSON format for items');
        return;
      }

      const orderData = { ...form, items };

      if (editingOrder) {
        const updated = await update_order(editingOrder.id, { status: form.fulfillment_type as OrderStatus });
        setOrders(orders.map(o => o.id === updated.id ? updated : o));
        setToast('Order updated successfully');
      } else {
        const created = await create_order(orderData);
        setOrders([...orders, created]);
        setToast('Order created successfully');
      }
      setShowModal(false);
      setEditingOrder(null);
      setForm({
        customer_email: '',
        customer_name: '',
        customer_phone: '',
        shipping_address: '',
        fulfillment_type: 'standard',
        store_id: '',
        items: []
      });
      setItemsJson('[]');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (order: OrderResponse) => {
    setEditingOrder(order);
    setForm({
      customer_email: order.customer_email,
      customer_name: order.customer_name || '',
      customer_phone: order.customer_phone || '',
      shipping_address: order.shipping_address || '',
      fulfillment_type: order.fulfillment_type,
      store_id: order.store_id || '',
      items: order.items
    });
    setItemsJson(JSON.stringify(order.items, null, 2));
    setShowModal(true);
  };

  const handleStatusChange = async (order: OrderResponse, newStatus: OrderStatus) => {
    try {
      const updated = await update_order(order.id, { status: newStatus });
      setOrders(orders.map(o => o.id === updated.id ? updated : o));
      setStatusDropdowns({});
      setToast('Status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<OrderResponse>[] = [
    { key: 'order_number', header: 'Order #' },
    { key: 'customer_email', header: 'Customer Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${value}`}
            onClick={() => setStatusDropdowns({ 
              ...statusDropdowns, 
              [row.id]: !statusDropdowns[row.id] 
            })}
          >
            {String(value)}
          </button>
          {statusDropdowns[row.id] && (
            <div className="dropdown-menu">
              {ORDER_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusChange(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'fulfillment_type', header: 'Fulfillment' },
    { 
      key: 'total_amount', 
      header: 'Total',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { key: 'store_id', header: 'Store ID' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Order
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search orders..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as OrderStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Fulfillment Type</label>
          <select
            className="form-select"
            value={filters.fulfillment_type || ''}
            onChange={(e) => setFilters({ ...filters, fulfillment_type: e.target.value as FulfillmentType || undefined })}
          >
            <option value="">All Types</option>
            {FULFILLMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={orders} 
        columns={columns} 
        loading={loading}
        emptyMessage="No orders found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingOrder ? 'Edit Order' : 'Create Order'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingOrder(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Customer Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.customer_email}
                      onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fulfillment Type *</label>
                    <select
                      className="form-select"
                      required
                      value={form.fulfillment_type}
                      onChange={(e) => setForm({ ...form, fulfillment_type: e.target.value as FulfillmentType })}
                    >
                      {FULFILLMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Store ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.store_id}
                      onChange={(e) => setForm({ ...form, store_id: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Shipping Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.shipping_address}
                    onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Items (JSON) *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={itemsJson}
                    onChange={(e) => setItemsJson(e.target.value)}
                    placeholder='[{"product_id": "uuid", "quantity": 1, "unit_price": 10.00}]'
                    style={{ minHeight: '120px' }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingOrder(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingOrder ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}