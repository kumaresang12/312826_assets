import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_delivery_partners, create_delivery_partner, update_delivery_partner, delete_delivery_partner, update_delivery_partner_status } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DeliveryPartnerResponse, DeliveryPartnerCreate, DeliveryPartnerUpdate, DeliveryPartnerListParams, PartnerStatus, VehicleType } from '../types';
import { PARTNER_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';

export default function DeliveryPartnersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DeliveryPartnerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as PartnerStatus | null;
  const [filters, setFilters] = useState<DeliveryPartnerListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DeliveryPartnerResponse | null>(null);
  const [form, setForm] = useState<DeliveryPartnerCreate>({ name: '', phone: '', vehicle_type: 'motorcycle', vehicle_number: '', status: 'offline' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async (params: DeliveryPartnerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_delivery_partners(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', phone: '', vehicle_type: 'motorcycle', vehicle_number: '', status: 'offline' });
    setModalOpen(true);
  };

  const openEdit = (item: DeliveryPartnerResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      phone: item.phone,
      email: item.email || '',
      vehicle_type: item.vehicle_type,
      vehicle_number: item.vehicle_number,
      license_number: item.license_number || '',
      status: item.status
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_delivery_partner(editItem.id, form as DeliveryPartnerUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Partner updated');
      } else {
        const created = await create_delivery_partner(form);
        setItems([created, ...items]);
        showToast('Partner created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this delivery partner?')) return;
    try {
      await delete_delivery_partner(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Partner deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: DeliveryPartnerResponse, newStatus: PartnerStatus) => {
    try {
      const updated = await update_delivery_partner_status(item.id, newStatus);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const statusPillClass = (s: PartnerStatus) => {
    if (s === 'available') return 'pill pill-green';
    if (s === 'on_delivery') return 'pill pill-blue';
    return 'pill pill-gray';
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const columns: Column<DeliveryPartnerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phone', header: 'Phone' },
    { key: 'vehicle_type', header: 'Vehicle', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'vehicle_number', header: 'Number' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as PartnerStatus)}>
        {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'rating', header: 'Rating', render: v => v ? `${Number(v).toFixed(1)} ⭐` : '-' },
    { key: 'total_deliveries', header: 'Deliveries' },
    { key: 'created_at', header: 'Joined', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => navigate(`/delivery-partners/${row.id}`)}>👁️</button>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Delivery Partners ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Partner</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or phone" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PartnerStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Vehicle Type</label>
          <select value={filters.vehicle_type || ''} onChange={e => setFilters({ ...filters, vehicle_type: e.target.value as VehicleType || undefined, page: 1 })}>
            <option value="">All</option>
            {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Partner' : 'Add Partner'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Vehicle Type</label>
                <select value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value as VehicleType })}>
                  {VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Vehicle Number</label>
                <input value={form.vehicle_number} onChange={e => setForm({ ...form, vehicle_number: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>License Number</label>
                <input value={form.license_number || ''} onChange={e => setForm({ ...form, license_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || 'offline'} onChange={e => setForm({ ...form, status: e.target.value as PartnerStatus })}>
                  {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}