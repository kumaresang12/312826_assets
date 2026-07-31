import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_shipments, list_depots, create_shipment, update_shipment, delete_shipment } from '../api-client';
import type { ShipmentResponse, ShipmentCreate, ShipmentUpdate, ShipmentListParams, DepotResponse, ShipmentStatus, ShipmentPriority } from '../types';
import { SHIPMENT_STATUS_OPTIONS, SHIPMENT_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ShipmentsPage() {
  const [searchParams] = useSearchParams();
  const [shipments, setShipments] = useState<ShipmentResponse[]>([]);
  const [depots, setDepots] = useState<DepotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as ShipmentStatus | null;
  const [filters, setFilters] = useState<ShipmentListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShipment, setEditingShipment] = useState<ShipmentResponse | null>(null);
  const [form, setForm] = useState<ShipmentCreate>({ customer_name: '', weight: 0, volume: 0, pickup_address: '', pickup_latitude: 0, pickup_longitude: 0, delivery_address: '', delivery_latitude: 0, delivery_longitude: 0, priority: 'normal' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [shipmentData, depotData] = await Promise.all([list_shipments(filters), list_depots({ page_size: 100 })]);
      setShipments(shipmentData.items);
      setTotal(shipmentData.total);
      setTotalPages(shipmentData.total_pages);
      setDepots(depotData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setEditingShipment(null);
    setForm({ customer_name: '', weight: 0, volume: 0, pickup_address: '', pickup_latitude: 0, pickup_longitude: 0, delivery_address: '', delivery_latitude: 0, delivery_longitude: 0, priority: 'normal' });
    setModalOpen(true);
  };
  const openEditModal = (s: ShipmentResponse) => {
    setEditingShipment(s);
    setForm({ customer_name: s.customer_name, weight: s.weight, volume: s.volume, pickup_address: s.pickup_address, pickup_latitude: s.pickup_latitude, pickup_longitude: s.pickup_longitude, delivery_address: s.delivery_address, delivery_latitude: s.delivery_latitude, delivery_longitude: s.delivery_longitude, delivery_deadline: s.delivery_deadline, priority: s.priority, depot_id: s.depot_id || undefined, notes: s.notes || undefined });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingShipment) {
        const updated = await update_shipment(editingShipment.id, form as ShipmentUpdate);
        setShipments(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Shipment updated');
      } else {
        await create_shipment(form);
        setToast('Shipment created');
        loadData();
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this shipment?')) return;
    try {
      await delete_shipment(id);
      setShipments(prev => prev.filter(s => s.id !== id));
      setToast('Shipment deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ShipmentStatus) => {
    const cls = status === 'pending' ? 'pill-gray' : status === 'assigned' ? 'pill-blue' : status === 'in_transit' ? 'pill-yellow' : status === 'delivered' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getPriorityPill = (priority: ShipmentPriority) => {
    const cls = priority === 'low' ? 'pill-gray' : priority === 'normal' ? 'pill-blue' : priority === 'high' ? 'pill-orange' : 'pill-red';
    return <span className={`pill ${cls}`}>{priority}</span>;
  };
  const columns: Column<ShipmentResponse>[] = [
    { key: 'reference', header: 'Reference' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'weight', header: 'Weight', render: v => `${v} kg` },
    { key: 'volume', header: 'Volume', render: v => `${v} m³` },
    { key: 'priority', header: 'Priority', render: (_, row) => getPriorityPill(row.priority) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'delivery_deadline', header: 'Deadline', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'depot_name', header: 'Depot', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shipments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Shipment</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as ShipmentStatus | undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {SHIPMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: (e.target.value || undefined) as ShipmentPriority | undefined, page: 1 })}>
            <option value="">All Priorities</option>
            {SHIPMENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="filter-select" value={filters.depot_id || ''} onChange={e => setFilters({ ...filters, depot_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Depots</option>
            {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        {loading ? <div className="loading-page"><div className="loading-spinner"></div></div> : error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : (
          <>
            <DataTable data={shipments} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {shipments.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editingShipment ? 'Edit Shipment' : 'Add Shipment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Customer Name</label>
                <input className="form-input" value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Weight (kg)</label>
                  <input className="form-input" type="number" step="0.01" value={form.weight} onChange={e => setForm({ ...form, weight: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Volume (m³)</label>
                  <input className="form-input" type="number" step="0.01" value={form.volume} onChange={e => setForm({ ...form, volume: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Pickup Address</label>
                <input className="form-input" value={form.pickup_address} onChange={e => setForm({ ...form, pickup_address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Pickup Lat</label>
                  <input className="form-input" type="number" step="0.000001" value={form.pickup_latitude} onChange={e => setForm({ ...form, pickup_latitude: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Pickup Lng</label>
                  <input className="form-input" type="number" step="0.000001" value={form.pickup_longitude} onChange={e => setForm({ ...form, pickup_longitude: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Delivery Address</label>
                <input className="form-input" value={form.delivery_address} onChange={e => setForm({ ...form, delivery_address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Delivery Lat</label>
                  <input className="form-input" type="number" step="0.000001" value={form.delivery_latitude} onChange={e => setForm({ ...form, delivery_latitude: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Delivery Lng</label>
                  <input className="form-input" type="number" step="0.000001" value={form.delivery_longitude} onChange={e => setForm({ ...form, delivery_longitude: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Deadline</label>
                  <input className="form-input" type="datetime-local" value={form.delivery_deadline ? form.delivery_deadline.slice(0, 16) : ''} onChange={e => setForm({ ...form, delivery_deadline: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || 'normal'} onChange={e => setForm({ ...form, priority: e.target.value as ShipmentPriority })}>
                    {SHIPMENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Depot</label>
                <select className="form-select" value={form.depot_id || ''} onChange={e => setForm({ ...form, depot_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}