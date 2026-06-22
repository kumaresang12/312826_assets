import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_route, update_route, optimize_route, list_visits, create_visit, update_visit, delete_visit, list_stores } from '../api-client';
import type { RouteResponse, RouteUpdate, VisitResponse, VisitCreate, VisitUpdate, StoreResponse, RouteStatus, VisitStatus } from '../types';
import { ROUTE_STATUS_OPTIONS, VISIT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RouteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [visits, setVisits] = useState<VisitResponse[]>([]);
  const [stores, setStores] = useState<StoreResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [showEditRoute, setShowEditRoute] = useState(false);
  const [routeForm, setRouteForm] = useState<RouteUpdate>({});
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [editVisit, setEditVisit] = useState<VisitResponse | null>(null);
  const [visitForm, setVisitForm] = useState<VisitCreate | VisitUpdate>({ route_id: '', store_id: '', sequence_number: 1 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [routeData, visitsData, storesData] = await Promise.all([
        get_route(id),
        list_visits({ route_id: id, page_size: 100 }),
        list_stores({ page_size: 100 }),
      ]);
      setRoute(routeData);
      setVisits(visitsData.items);
      setStores(storesData.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleOptimize = async () => {
    if (!id) return;
    setOptimizing(true);
    try {
      await optimize_route(id);
      setToast('Route optimized');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setOptimizing(false); }
  };
  const openEditRoute = () => {
    if (!route) return;
    setRouteForm({ name: route.name, scheduled_date: route.scheduled_date, total_distance_km: route.total_distance_km, estimated_duration_minutes: route.estimated_duration_minutes, status: route.status });
    setShowEditRoute(true);
  };
  const handleRouteUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_route(id, routeForm);
      setRoute(updated);
      setShowEditRoute(false);
      setToast('Route updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openCreateVisit = () => {
    setEditVisit(null);
    setVisitForm({ route_id: id || '', store_id: '', sequence_number: visits.length + 1 });
    setShowVisitModal(true);
  };
  const openEditVisit = (v: VisitResponse) => {
    setEditVisit(v);
    setVisitForm({ route_id: v.route_id, store_id: v.store_id, sequence_number: v.sequence_number, scheduled_time: v.scheduled_time, estimated_duration_minutes: v.estimated_duration_minutes, notes: v.notes });
    setShowVisitModal(true);
  };
  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editVisit) {
        const updatePayload: VisitUpdate = {
          sequence_number: visitForm.sequence_number,
          scheduled_time: visitForm.scheduled_time,
          estimated_duration_minutes: visitForm.estimated_duration_minutes,
          notes: visitForm.notes,
          status: (visitForm as VisitUpdate).status,
        };
        const updated = await update_visit(editVisit.id, updatePayload);
        setVisits(visits.map(v => v.id === updated.id ? updated : v));
        setToast('Visit updated');
      } else {
        const created = await create_visit(visitForm as VisitCreate);
        setVisits([...visits, created]);
        setToast('Visit created');
      }
      setShowVisitModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDeleteVisit = async (vid: string) => {
    if (!window.confirm('Delete this visit?')) return;
    try {
      await delete_visit(vid);
      setVisits(visits.filter(v => v.id !== vid));
      setToast('Visit deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const visitColumns: Column<VisitResponse>[] = [
    { key: 'sequence_number', header: '#' },
    { key: 'store_name', header: 'Store' },
    { key: 'scheduled_time', header: 'Scheduled', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'check_in_time', header: 'Check In', render: (v) => v ? new Date(String(v)).toLocaleTimeString() : '-' },
    { key: 'check_out_time', header: 'Check Out', render: (v) => v ? new Date(String(v)).toLocaleTimeString() : '-' },
    { key: 'time_on_site_minutes', header: 'On Site (min)', render: (v) => v ?? '-' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!route) return <div className="empty-state"><p>Route not found</p><button className="btn btn-secondary" onClick={() => navigate('/routes')}>Back</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/routes')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{route.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditRoute}>Edit</button>
          <button className="btn btn-primary" onClick={handleOptimize} disabled={optimizing}>{optimizing ? 'Optimizing...' : 'Optimize Route'}</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>Scheduled Date</label><p>{route.scheduled_date}</p></div>
          <div className="detail-item"><label>Status</label><p><span className={`pill pill-${route.status}`}>{route.status.replace('_', ' ')}</span></p></div>
          <div className="detail-item"><label>Total Distance</label><p>{route.total_distance_km?.toFixed(1) ?? '-'} km</p></div>
          <div className="detail-item"><label>Est. Duration</label><p>{route.estimated_duration_minutes ?? '-'} min</p></div>
          <div className="detail-item"><label>Stores</label><p>{route.stores_count}</p></div>
          <div className="detail-item"><label>Completed Visits</label><p>{route.completed_visits}</p></div>
        </div>
      </div>
      <div className="page-header">
        <h2>Visits</h2>
        <button className="btn btn-primary btn-sm" onClick={openCreateVisit}>+ Add Visit</button>
      </div>
      <div className="card">
        <DataTable
          data={visits}
          columns={visitColumns}
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEditVisit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDeleteVisit(row.id)} title="Delete">🗑️</button>
            </>
          )}
          emptyMessage="No visits yet. Add a visit to this route."
        />
      </div>
      {showEditRoute && (
        <div className="modal-overlay" onClick={() => setShowEditRoute(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Route</h2>
              <button className="modal-close" onClick={() => setShowEditRoute(false)}>&times;</button>
            </div>
            <form onSubmit={handleRouteUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="input form-input" value={routeForm.name || ''} onChange={e => setRouteForm({ ...routeForm, name: e.target.value })} maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Date</label>
                  <input type="date" className="input form-input" value={routeForm.scheduled_date || ''} onChange={e => setRouteForm({ ...routeForm, scheduled_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Distance (km)</label>
                  <input type="number" step="0.1" min="0" className="input form-input" value={routeForm.total_distance_km || ''} onChange={e => setRouteForm({ ...routeForm, total_distance_km: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (min)</label>
                  <input type="number" min="0" className="input form-input" value={routeForm.estimated_duration_minutes || ''} onChange={e => setRouteForm({ ...routeForm, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select form-input" value={routeForm.status || ''} onChange={e => setRouteForm({ ...routeForm, status: e.target.value as RouteStatus })}>
                    {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditRoute(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showVisitModal && (
        <div className="modal-overlay" onClick={() => setShowVisitModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editVisit ? 'Edit Visit' : 'Add Visit'}</h2>
              <button className="modal-close" onClick={() => setShowVisitModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleVisitSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Store</label>
                  <select className="select form-input" value={(visitForm as VisitCreate).store_id || ''} onChange={e => setVisitForm({ ...visitForm, store_id: e.target.value } as VisitCreate)} required disabled={!!editVisit}>
                    <option value="">Select a store</option>
                    {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Sequence Number</label>
                  <input type="number" min="1" className="input form-input" value={visitForm.sequence_number || ''} onChange={e => setVisitForm({ ...visitForm, sequence_number: Number(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Time</label>
                  <input type="datetime-local" className="input form-input" value={visitForm.scheduled_time?.slice(0, 16) || ''} onChange={e => setVisitForm({ ...visitForm, scheduled_time: e.target.value ? e.target.value + ':00Z' : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (min)</label>
                  <input type="number" min="1" className="input form-input" value={visitForm.estimated_duration_minutes || ''} onChange={e => setVisitForm({ ...visitForm, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                {editVisit && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="select form-input" value={(visitForm as VisitUpdate).status || editVisit.status} onChange={e => setVisitForm({ ...visitForm, status: e.target.value as VisitStatus })}>
                      {VISIT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="textarea" value={visitForm.notes || ''} onChange={e => setVisitForm({ ...visitForm, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowVisitModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}