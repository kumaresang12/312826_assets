import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_orders, 
  create_order, 
  update_order, 
  delete_order, 
  update_order_status,
  get_customers 
} from '../api-client';
import type { 
  OrderResponse, 
  OrderRequest, 
  OrderUpdateRequest, 
  OrderListParams,
  OrderStatus,
  CustomerResponse,
  OrderItem
} from '../types';
import { ORDER_STATUS_OPTIONS } from '../types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [filters, setFilters] = useState<OrderListParams>({});
  const [createForm, setCreateForm] = useState<OrderRequest>({
    customer_id: '',
    items: [{ product_name: '', quantity: 1, unit_price: 0 }],
  });
  const [editForm, setEditForm] = useState<OrderUpdateRequest | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const loadOrders = async (params: OrderListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_orders(params);
      setOrders(response.orders);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 100 });
      setCustomers(response.customers);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  useEffect(() => {
    loadOrders(filters);
  }, [filters]);

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newOrder = await create_order(createForm);
      setOrders(prev => [newOrder, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        items: [{ product_name: '', quantity: 1, unit_price: 0 }],
      });
      setToast('Order created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !editForm) return;
    
    try {
      const updatedOrder = await update_order(editingOrder.id, editForm);
      setOrders(prev => prev.map(order => 
        order.id === editingOrder.id ? updatedOrder : order
      ));
      setShowEditModal(false);
      setEditingOrder(null);
      setEditForm(null);
      setToast('Order updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this order?')) return;
    
    try {
      await delete_order(id);
      setOrders(prev => prev.filter(order => order.id !== id));
      setToast('Order deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (id: string, status: OrderStatus) => {
    setUpdatingStatus(id);
    try {
      const updatedOrder = await update_order_status(id, { status });
      setOrders(prev => prev.map(order => 
        order.id === id ? updatedOrder : order
      ));
      setToast('Order status updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openEditModal = (order: OrderResponse) => {
    setEditingOrder(order);
    setEditForm({
      items: [...order.items],
      notes: order.notes,
    });
    setShowEditModal(true);
  };

  const addItem = (isCreate = true) => {
    const newItem = { product_name: '', quantity: 1, unit_price: 0 };
    if (isCreate) {
      setCreateForm(prev => ({
        ...prev,
        items: [...prev.items, newItem]
      }));
    } else if (editForm) {
      setEditForm(prev => ({
        ...prev!,
        items: [...(prev!.items || []), newItem]
      }));
    }
  };

  const removeItem = (index: number, isCreate = true) => {
    if (isCreate) {
      setCreateForm(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    } else if (editForm) {
      setEditForm(prev => ({
        ...prev!,
        items: (prev!.items || []).filter((_, i) => i !== index)
      }));
    }
  };

  const updateItem = (index: number, field: keyof OrderItem, value: string | number, isCreate = true) => {
    if (isCreate) {
      setCreateForm(prev => ({
        ...prev,
        items: prev.items.map((item, i) => 
          i === index ? { ...item, [field]: value } : item
        )
      }));
    } else if (editForm) {
      setEditForm(prev => ({
        ...prev!,
        items: (prev!.items || []).map((item, i) => 
          i === index ? { ...item, [field]: value } : item
        )
      }));
    }
  };

  const getStatusClassName = (status: OrderStatus) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  const columns: Column<OrderResponse>[] = [
    {
      key: 'order_number',
      header: 'Order Number',
      render: (value) => <span className="link">{value}</span>
    },
    {
      key: 'customer_name',
      header: 'Customer'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as OrderStatus)}
          disabled={updatingStatus === row.id}
          className="form-select"
          style={{ minWidth: '140px' }}
        >
          {ORDER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (value) => <span className="currency">{Number(value).toFixed(2)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'items',
      header: 'Items',
      render: (value) => (
        <span>{(value as OrderItem[]).length} item{(value as OrderItem[]).length !== 1 ? 's' : ''}</span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders</h1>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          + Add Order
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as OrderStatus || undefined }))}
            className="form-select"
          >
            <option value="">All</option>
            {ORDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Customer</label>
          <select
            value={filters.customer_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, customer_id: e.target.value || undefined }))}
            className="form-select"
          >
            <option value="">All</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>{customer.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            value={filters.start_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, start_date: e.target.value || undefined }))}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">End Date</label>
          <input
            type="date"
            value={filters.end_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, end_date: e.target.value || undefined }))}
            className="form-input"
          />
        </div>
      </div>

      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No orders found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Order</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Customer *</label>
                    <select
                      value={createForm.customer_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                      className="form-select"
                      required
                    >
                      <option value="">Select Customer</option>
                      {customers.map(customer => (
                        <option key={customer.id} value={customer.id}>{customer.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Items *</label>
                    <div className="dynamic-items">
                      {createForm.items.map((item, index) => (
                        <div key={index} className="dynamic-item">
                          <div className="form-group">
                            <input
                              type="text"
                              placeholder="Product Name"
                              value={item.product_name}
                              onChange={(e) => updateItem(index, 'product_name', e.target.value, true)}
                              className="form-input"
                              required
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="number"
                              placeholder="Quantity"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, 'quantity', Number(e.target.value), true)}
                              className="form-input"
                              min="1"
                              required
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="number"
                              placeholder="Unit Price"
                              value={item.unit_price}
                              onChange={(e) => updateItem(index, 'unit_price', Number(e.target.value), true)}
                              className="form-input"
                              step="0.01"
                              min="0"
                              required
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(index, true)}
                            className="btn-remove"
                            disabled={createForm.items.length === 1}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addItem(true)}
                        className="btn-add"
                      >
                        + Add Item
                      </button>
                    </div>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea
                      value={createForm.notes || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                      className="form-textarea"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingOrder && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Order</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Items</label>
                    <div className="dynamic-items">
                      {(editForm.items || []).map((item, index) => (
                        <div key={index} className="dynamic-item">
                          <div className="form-group">
                            <input
                              type="text"
                              placeholder="Product Name"
                              value={item.product_name}
                              onChange={(e) => updateItem(index, 'product_name', e.target.value, false)}
                              className="form-input"
                              required
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="number"
                              placeholder="Quantity"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, 'quantity', Number(e.target.value), false)}
                              className="form-input"
                              min="1"
                              required
                            />
                          </div>
                          <div className="form-group">
                            <input
                              type="number"
                              placeholder="Unit Price"
                              value={item.unit_price}
                              onChange={(e) => updateItem(index, 'unit_price', Number(e.target.value), false)}
                              className="form-input"
                              step="0.01"
                              min="0"
                              required
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(index, false)}
                            className="btn-remove"
                            disabled={editForm.items?.length === 1}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addItem(false)}
                        className="btn-add"
                      >
                        + Add Item
                      </button>
                    </div>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, notes: e.target.value }))}
                      className="form-textarea"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}