import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_shipments, list_orders, create_shipment, update_shipment, delete_shipment } from '../api-client';
import type { Shipment, ShipmentCreate, ShipmentUpdate, ShipmentListParams, ShipmentStatus, ShipmentCarrier, Order } from '../types';
import { SHIPMENT_CARRIER_OPTIONS, SHIPMENT_STATUS_OPTIONS } from '../types';
export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ShipmentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<ShipmentCreate>({
    order_id: '',
    carrier: 'fedex',
    estimated_delivery: '',
    notes: ''
  });
  const [editFormData, setEditFormData] = useState<ShipmentUpdate>({});
  const loadShipments = async (params: ShipmentListParams) => {
    setLoading(true);
    try {
      const res = await list_shipments(params);
      setShipments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  const loadOrders = async () => {
    try {
      const res = await list_orders({ page_size: 100 });
      setOrders(res.items.filter(o => o.status === 'confirmed' || o.status === 'processing'));
    } catch (e) {
      console.error('Failed to load orders', e);
    }
  };
  useEffect(() => {
    loadShipments(filters);
    loadOrders();
  }, [filters]);
  const showToast = (message: string, error = false) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_shipment(formData);
      showToast('Shipment created successfully');
      setShowModal(false);
      resetForm();
      loadShipments(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleUpdate = async () => {
    if (!editingShipment) return;
    try {
      await update_shipment(editingShipment.id, editFormData);
      showToast('Shipment updated successfully');
      setShowModal(false);
      setEditingShipment(null);
      loadShipments(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleDelete = async (id: string, status: ShipmentStatus) => {
    if (status !== 'preparing') {
      showToast('Only preparing shipments can be deleted', true);
      return;
    }
    if (!window.confirm('Are you sure you want to delete this shipment?')) return;
    try {
      await delete_shipment(id);
      showToast('Shipment deleted successfully');
      loadShipments(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const openEditModal = (shipment: Shipment) => {
    setEditingShipment(shipment);
    setEditFormData({
      carrier: shipment.carrier,
      status: shipment.status,
      shipped_at: shipment.shipped_at || '',
      estimated_delivery: shipment.estimated_delivery || '',
      delivered_at: shipment.delivered_at || '',
      notes: shipment.notes || ''
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setFormData({
      order_id: '',
      carrier: 'fedex',
      estimated_delivery: '',
      notes: ''
    });
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString();
  };
  const getStatusPill = (status: ShipmentStatus) => {
    const classes: Record<ShipmentStatus, string> = {
      preparing: 'pill pill-yellow',
      dispatched: 'pill pill-blue',
      in_transit: 'pill pill-purple',
      delivered: 'pill pill-green',
      returned: 'pill pill-red'
    };
    return <span className={classes[status]}>{status.replace('_', ' ')}</span>;
  };
  const getCarrierBadge = (carrier: ShipmentCarrier) => {
    const classes: Record<ShipmentCarrier, string> = {
      fedex: 'pill pill-purple',
      ups: 'pill pill-brown',
      dhl: 'pill pill-yellow',
      usps: 'pill pill-blue'
    };
    return <span className={classes[carrier]}>{carrier.toUpperCase()}</span>;
  };
  const columns: Column<Shipment>[] = [
    { key: 'tracking_number', header: 'Tracking Number' },
    { key: 'order_id', header: 'Order ID', render: (v) => String(v).slice(0, 8) + '...' },
    { key: 'carrier', header: 'Carrier', render: (_, row) => getCarrierBadge(row.carrier) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'shipped_at', header: 'Shipped At', render: (v) => formatDate(v as string | null) },
    { key: 'estimated_delivery', header: 'Estimated Delivery', render: (v) => formatDate(v as string | null) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button
            className="action-btn danger"
            onClick={() => handleDelete(row.id, row.status)}
            title="Delete"
            disabled={row.status !== 'preparing'}
            style={{ opacity: row.status !== 'preparing' ? 0.5 : 1 }}
          >🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shipments</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingShipment(null); setShowModal(true); }}>
          + Add Shipment
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by tracking number..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ShipmentStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {SHIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.carrier || ''}
          onChange={(e) => setFilters(f => ({ ...f, carrier: e.target.value as ShipmentCarrier || undefined, page: 1 }))}
        >
          <option value="">All Carriers</option>
          {SHIPMENT_CARRIER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<Shipment>
          data={shipments}
          columns={columns}
          loading={loading}
          emptyMessage="No shipments found. Add your first shipment or adjust your filters."
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {shipments.length} of {total} shipments</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
              >
                Previous
              </button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingShipment ? 'Edit Shipment' : 'Add Shipment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {editingShipment ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Tracking Number</label>
                    <input type="text" className="form-input" value={editingShipment.tracking_number} disabled />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Carrier</label>
                    <select
                      className="form-select"
                      value={editFormData.carrier || 'fedex'}
                      onChange={(e) => setEditFormData(f => ({ ...f, carrier: e.target.value as ShipmentCarrier }))}
                    >
                      {SHIPMENT_CARRIER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editFormData.status || 'preparing'}
                      onChange={(e) => setEditFormData(f => ({ ...f, status: e.target.value as ShipmentStatus }))}
                    >
                      {SHIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Shipped At</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editFormData.shipped_at?.slice(0, 16) || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, shipped_at: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Delivery</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editFormData.estimated_delivery || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, estimated_delivery: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivered At</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editFormData.delivered_at?.slice(0, 16) || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, delivered_at: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={editFormData.notes || ''}
                      onChange={(e) => setEditFormData(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label required">Order</label>
                    <select
                      className="form-select"
                      value={formData.order_id}
                      onChange={(e) => setFormData(f => ({ ...f, order_id: e.target.value }))}
                    >
                      <option value="">Select Order</option>
                      {orders.map(o => <option key={o.id} value={o.id}>{o.order_number} - {o.customer_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Carrier</label>
                    <select
                      className="form-select"
                      value={formData.carrier}
                      onChange={(e) => setFormData(f => ({ ...f, carrier: e.target.value as ShipmentCarrier }))}
                    >
                      {SHIPMENT_CARRIER_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Delivery</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.estimated_delivery || ''}
                      onChange={(e) => setFormData(f => ({ ...f, estimated_delivery: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingShipment ? handleUpdate : handleCreate}>
                {editingShipment ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.message}</div>}
    </div>
  );
}