import { useState, useEffect } from 'react';
import { list_visits, create_visit, update_visit, delete_visit, checkin_visit, checkout_visit, list_routes, list_stores } from '../api-client';
import type { VisitResponse, VisitCreate, VisitUpdate, VisitListParams, VisitStatus, RouteResponse, StoreResponse, CheckInRequest, CheckOutRequest } from '../types';
import { VISIT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function VisitsPage() {
  const [visits, setVisits] = useState<VisitResponse[]>([]);
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VisitListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<VisitResponse | null>(null);
  const [form, setForm] = useState<VisitCreate>({ route_id: '', store_id: '', sequence_number: 1 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [checkinVisit, setCheckinVisit] = useState<VisitResponse | null>(null);
  const [checkinForm, setCheckinForm] = useState<CheckInRequest>({ latitude: 0, longitude: 0 });
  const [processingId, setProcessingId] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [visitsData, routesData, storesData] = await Promise.all([
        list_visits(filters),
        list_routes({ page_size: 100 }),
        list_stores({ page_size: 100 }),
      ]);
      setVisits(visitsData.items);
      setTotal(visitsData.total);
      setRoutes(routesData.items);
      setStores(storesData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ route_id: '', store_id: '', sequence_number: 1 }); setShowModal(true); };
  const openEdit = (item: VisitResponse) => { setEditItem(item); setForm({ route_id: item.route_id, store_id: item.store_id, sequence_number: item.sequence_number, scheduled_time: item.scheduled_time, estimated_duration_minutes: item.estimated_duration_minutes, notes: item.notes }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_visit(editItem.id, { sequence_number: form.sequence_number, scheduled_time: form.scheduled_time, estimated_duration_minutes: form.estimated_duration_minutes, notes: form.notes, status: (form as VisitUpdate).status } as VisitUpdate);
        setVisits(visits.map(v => v.id === updated.id ? updated : v));
        setToast('Visit updated');
      } else {
        const created = await create_visit(form);
        setVisits([...visits, created]);
        setTotal(total + 1);
        setToast('Visit created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this visit?')) return;
    try {
      await delete_visit(id);
      setVisits(visits.filter(v => v.id !== id));
      setTotal(total - 1);
      setToast('Visit deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openCheckin = (v: VisitResponse) => {
    setCheckinVisit(v);
    setCheckinForm({ latitude: 0, longitude: 0 });
  };
  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinVisit) return;
    setProcessingId(checkinVisit.id);
    try {
      const updated = await checkin_visit(checkinVisit.id, checkinForm);
      setVisits(visits.map(v => v.id === updated.id ? updated : v));
      setCheckinVisit(null);
      setToast('Checked in successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessingId(null); }
  };
  const handleCheckout = async (v: VisitResponse) => {
    setProcessingId(v.id);
    try {
      const checkoutData: CheckOutRequest = {};
      const updated = await checkout_visit(v.id, checkoutData);
      setVisits(visits.map(vis => vis.id === updated.id ? updated : vis));
      setToast('Checked out successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setProcessingId(null); }
  };
  const columns: Column<VisitResponse>[] = [
    { key: 'sequence_number', header: '#' },
    { key: 'store_name', header: 'Store' },
    { key: 'scheduled_time', header: 'Scheduled', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'check_in_time', header: 'Check In', render: (v) => v ? new Date(String(v)).toLocaleTimeString() : '-' },
    { key: 'check_out_time', header: 'Check Out', render: (v) => v ? new Date(String(v)).toLocaleTimeString() : '-' },
    { key: 'time_on_site_minutes', header: 'On Site (min)', render: (v) => v ?? '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Visits</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Visit</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Route</label>
          <select className="select" value={filters.route_id || ''} onChange={e => setFilters({ ...filters, route_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Routes</option>
            {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as VisitStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {VISIT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={visits}
              columns={columns}
              actions={(row) => (
                <>
                  {row.status === 'planned' && (
                    <button className="btn btn-primary btn-sm" onClick={() => openCheckin(row)} disabled={processingId === row.id}>
                      {processingId === row.id ? '...' : 'Check In'}
                    </button>
                  )}
                  {row.status === 'in_progress' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => handleCheckout(row)} disabled={processingId === row.id}>
                      {processingId === row.id ? '...' : 'Check Out'}
                    </button>
                  )}
                  <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
              emptyMessage="No visits found."
            />
            <div className="pagination">
              <span className="pagination-info">Showing {visits.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={visits.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Visit' : 'Create Visit'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Route</label>
                  <select className="select form-input" value={form.route_id} onChange={e => setForm({ ...form, route_id: e.target.value })} required disabled={!!editItem}>
                    <option value="">Select a route</option>
                    {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Store</label>
                  <select className="select form-input" value={form.store_id} onChange={e => setForm({ ...form, store_id: e.target.value })} required disabled={!!editItem}>
                    <option value="">Select a store</option>
                    {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Sequence Number</label>
                  <input type="number" min="1" className="input form-input" value={form.sequence_number} onChange={e => setForm({ ...form, sequence_number: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Time</label>
                  <input type="datetime-local" className="input form-input" value={form.scheduled_time?.slice(0, 16) || ''} onChange={e => setForm({ ...form, scheduled_time: e.target.value ? e.target.value + ':00Z' : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (min)</label>
                  <input type="number" min="1" className="input form-input" value={form.estimated_duration_minutes || ''} onChange={e => setForm({ ...form, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="select form-input" value={(form as VisitUpdate).status || editItem.status} onChange={e => setForm({ ...form, status: e.target.value as VisitStatus } as unknown as VisitCreate)}>
                      {VISIT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {checkinVisit && (
        <div className="modal-overlay" onClick={() => setCheckinVisit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Check In: {checkinVisit.store_name}</h2>
              <button className="modal-close" onClick={() => setCheckinVisit(null)}>&times;</button>
            </div>
            <form onSubmit={handleCheckin}>
              <div className="modal-body">
                <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Enter your current location to check in to this visit.</p>
                <div className="form-group">
                  <label className="form-label required">Latitude</label>
                  <input type="number" step="any" min="-90" max="90" className="input form-input" value={checkinForm.latitude} onChange={e => setCheckinForm({ ...checkinForm, latitude: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Longitude</label>
                  <input type="number" step="any" min="-180" max="180" className="input form-input" value={checkinForm.longitude} onChange={e => setCheckinForm({ ...checkinForm, longitude: Number(e.target.value) })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCheckinVisit(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={processingId === checkinVisit.id}>{processingId === checkinVisit.id ? 'Checking In...' : 'Check In'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}