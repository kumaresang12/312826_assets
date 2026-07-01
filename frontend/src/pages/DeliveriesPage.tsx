import { useState, useEffect } from 'react';
import { list_deliveries, create_delivery, update_delivery, delete_delivery, update_delivery_status, list_orders, list_riders, get_delivery } from '../api-client';
import type { DeliveryResponse, DeliveryCreate, DeliveryUpdate, DeliveryListParams, DeliveryStatus, OrderResponse, RiderResponse } from '../types';
import { DELIVERY_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([]);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [riders, setRiders] = useState<RiderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DeliveryListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingItem, setEditingItem] = useState<DeliveryResponse | null>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryResponse | null>(null);
  const [form, setForm] = useState<DeliveryCreate>({ order_id: '', rider_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: DeliveryListParams) => {
    setLoading(true);
    try {
      const res = await list_deliveries({ ...params, page, page_size: 20 });
      setDeliveries(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof DeliveryListParams, value: string) => {
    setPage(1);
    if (key === 'is_on_time') {
      setFilters(f => ({ ...f, [key]: value === '' ? undefined : value === 'true' }));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
    }
  };

  const openCreateModal = async () => {
    try {
      const [ordersRes, ridersRes] = await Promise.all([
        list_orders({ page_size: 100 }),
        list_riders({ status: 'available', page_size: 100 })
      ]);
      setOrders(ordersRes.items);
      setRiders(ridersRes.items);
      setEditingItem(null);
      setForm({ order_id: '', rider_id: '' });
      setShowModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = async (item: DeliveryResponse) => {
    try {
      const ridersRes = await list_riders({ page_size: 100 });
      setRiders(ridersRes.items);
      setEditingItem(item);
      setForm({
        order_id: item.order_id,
        rider_id: item.rider_id,
        estimated_delivery_time: item.estimated_delivery_time,
        notes: item.notes
      });
      setShowModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openDetailModal = async (id: string) => {
    try {
      const detail = await get_delivery(id);
      setSelectedDelivery(detail);
      setShowDetailModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const { order_id, ...updateData } = form;
        const updated = await update_delivery(editingItem.id, updateData as DeliveryUpdate);
        setDeliveries(d => d.map(x => x.id === updated.id ? updated : x));
        setToast('Delivery updated');
      } else {
        const created = await create_delivery(form);
        setDeliveries(d => [created, ...d]);
        setToast('Delivery assigned');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, status: DeliveryStatus) => {
    if (status !== 'assigned') {
      setToast('Can only delete assigned deliveries');
      return;
    }
    if (!window.confirm('Delete this delivery?')) return;
    try {
      await delete_delivery(id);
      setDeliveries(d => d.filter(x => x.id !== id));
      setToast('Delivery deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, newStatus: DeliveryStatus) => {
    try {
      const updated = await update_delivery_status(id, newStatus);
      setDeliveries(d => d.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: DeliveryStatus, deliveryId: string) => {
    const colors: Record<string, string> = {
      assigned: 'pill-blue', picked_up: 'pill-yellow', in_transit: 'pill-purple',
      delivered: 'pill-green', failed: 'pill-red'
    };
    return (
      <div className="status-dropdown">
        <button className={`pill ${colors[status]}`} onClick={() => setStatusDropdown(statusDropdown === deliveryId ? null : deliveryId)} style={{ cursor: 'pointer', border: 'none' }}>
          {status.replace(/_/g, ' ')}
        </button>
        {statusDropdown === deliveryId && (
          <div className="status-dropdown-menu">
            {DELIVERY_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(deliveryId, s)}>{s.replace(/_/g, ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const getOnTimeBadge = (isOnTime: boolean | null) => {
    if (isOnTime === true) return <span style={{ color: 'var(--success)' }}>✓</span>;
    if (isOnTime === false) return <span style={{ color: 'var(--error)' }}>✕</span>;
    return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  };

  const columns: Column<DeliveryResponse>[] = [
    { key: 'delivery_number', header: 'Delivery #' },
    { key: 'order_number', header: 'Order #' },
    { key: 'rider_name', header: 'Rider' },
    { key: 'status', header: 'Status', render: (v, row) => getStatusPill(v as DeliveryStatus, row.id) },
    { key: 'estimated_delivery_time', header: 'Est. Delivery', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'is_on_time', header: 'On Time', render: v => getOnTimeBadge(v as boolean | null) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-ghost btn-sm" onClick={() => openDetailModal(row.id)}>View</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(row.id, row.status)} disabled={row.status !== 'assigned'}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div onClick={() => statusDropdown && setStatusDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Deliveries</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Assign Delivery</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Delivery # or rider..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {DELIVERY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">On Time</label>
          <select className="select" onChange={e => handleFilterChange('is_on_time', e.target.value)}>
            <option value="">All</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={deliveries} columns={columns} loading={loading} emptyMessage="No deliveries found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Delivery' : 'Assign Delivery'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editingItem && (
                <div className="form-group">
                  <label className="form-label">Order <span className="required">*</span></label>
                  <select className="form-select" value={form.order_id} onChange={e => setForm(f => ({ ...f, order_id: e.target.value }))}>
                    <option value="">Select order</option>
                    {orders.map(o => <option key={o.id} value={o.id}>#{o.order_number} - {o.customer_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Rider <span className="required">*</span></label>
                <select className="form-select" value={form.rider_id} onChange={e => setForm(f => ({ ...f, rider_id: e.target.value }))}>
                  <option value="">Select rider</option>
                  {riders.map(r => <option key={r.id} value={r.id}>{r.name} - {r.zone}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Delivery Time</label>
                <input className="form-input" type="datetime-local" value={form.estimated_delivery_time || ''} onChange={e => setForm(f => ({ ...f, estimated_delivery_time: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || (!editingItem && !form.order_id) || !form.rider_id}>
                {saving ? 'Saving...' : editingItem ? 'Update' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedDelivery && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Delivery #{selectedDelivery.delivery_number}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowDetailModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Order #</span><span className="detail-value">{selectedDelivery.order_number}</span></div>
              <div className="detail-row"><span className="detail-label">Rider</span><span className="detail-value">{selectedDelivery.rider_name}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${selectedDelivery.status === 'delivered' ? 'pill-green' : 'pill-blue'}`}>{selectedDelivery.status}</span></span></div>
              <div className="detail-row"><span className="detail-label">Est. Delivery</span><span className="detail-value">{selectedDelivery.estimated_delivery_time ? new Date(selectedDelivery.estimated_delivery_time).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Actual Delivery</span><span className="detail-value">{selectedDelivery.actual_delivery_time ? new Date(selectedDelivery.actual_delivery_time).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Temperature</span><span className="detail-value">{selectedDelivery.current_temperature ? `${selectedDelivery.current_temperature}°F` : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">On Time</span><span className="detail-value">{getOnTimeBadge(selectedDelivery.is_on_time)}</span></div>
              {selectedDelivery.notes && <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{selectedDelivery.notes}</span></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}