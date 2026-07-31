import { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_incidents, create_incident, update_incident, delete_incident, list_routes } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, RouteResponse } from '../types';
import { SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({ page: 1, page_size: 20 });
  const [form, setForm] = useState<IncidentCreate>({ title: '', description: '', severity: 'p2', route_id: null, occurred_at: new Date().toISOString().slice(0, 16), root_cause: '', resolution: '' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: IncidentListParams) => {
    setLoading(true);
    try {
      const [incidentsData, routesData] = await Promise.all([list_incidents(params), list_routes({ page_size: 100 })]);
      setIncidents(incidentsData.items);
      setTotal(incidentsData.total);
      setPage(incidentsData.page);
      setTotalPages(incidentsData.total_pages);
      setRoutes(routesData.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof IncidentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    try {
      await create_incident({ ...form, occurred_at: new Date(form.occurred_at).toISOString() });
      setShowModal(false);
      setForm({ title: '', description: '', severity: 'p2', route_id: null, occurred_at: new Date().toISOString().slice(0, 16), root_cause: '', resolution: '' });
      loadData(filters);
      setToast('Incident reported successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingIncident) return;
    try {
      const payload: IncidentUpdate = { ...editForm };
      if (editForm.occurred_at) payload.occurred_at = new Date(editForm.occurred_at).toISOString();
      if (editForm.resolved_at) payload.resolved_at = new Date(editForm.resolved_at).toISOString();
      await update_incident(editingIncident.id, payload);
      setEditingIncident(null);
      loadData(filters);
      setToast('Incident updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) return;
    try { await delete_incident(id); loadData(filters); setToast('Incident deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (incident: IncidentResponse, newStatus: string) => {
    try { await update_incident(incident.id, { status: newStatus as IncidentUpdate['status'] }); loadData(filters); setToast('Status updated'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({ title: incident.title, description: incident.description || '', severity: incident.severity, status: incident.status, route_id: incident.route_id, occurred_at: incident.occurred_at.slice(0, 16), resolved_at: incident.resolved_at?.slice(0, 16) || '', root_cause: incident.root_cause || '', resolution: incident.resolution || '' });
  };
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={`inline-select pill-${v}`} value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value)}>
        {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'route_name', header: 'Related Route', render: v => v || '-' },
    { key: 'occurred_at', header: 'Occurred', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Report Incident</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search incidents..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={incidents} columns={columns} keyField="id" onRowClick={openEdit} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Report Incident</h2><button className="icon-btn" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title <span className="required">*</span></label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity <span className="required">*</span></label><select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as typeof form.severity })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Related Route</label><select className="form-select" value={form.route_id || ''} onChange={e => setForm({ ...form, route_id: e.target.value || null })}><option value="">None</option>{routes.map(r => <option key={r.id} value={r.id}>{r.route_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Occurred At <span className="required">*</span></label><input type="datetime-local" className="form-input" value={form.occurred_at} onChange={e => setForm({ ...form, occurred_at: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Root Cause</label><textarea className="form-textarea" value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolution</label><textarea className="form-textarea" value={form.resolution || ''} onChange={e => setForm({ ...form, resolution: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!form.title || !form.occurred_at}>Create</button></div>
          </div>
        </div>
      )}
      {editingIncident && (
        <div className="modal-overlay" onClick={() => setEditingIncident(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Incident</h2><button className="icon-btn" onClick={() => setEditingIncident(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm({ ...editForm, severity: e.target.value as IncidentUpdate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as IncidentUpdate['status'] })}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Related Route</label><select className="form-select" value={editForm.route_id || ''} onChange={e => setEditForm({ ...editForm, route_id: e.target.value || null })}><option value="">None</option>{routes.map(r => <option key={r.id} value={r.id}>{r.route_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Occurred At</label><input type="datetime-local" className="form-input" value={editForm.occurred_at || ''} onChange={e => setEditForm({ ...editForm, occurred_at: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolved At</label><input type="datetime-local" className="form-input" value={editForm.resolved_at || ''} onChange={e => setEditForm({ ...editForm, resolved_at: e.target.value || undefined })} /></div>
              <div className="form-group"><label className="form-label">Root Cause</label><textarea className="form-textarea" value={editForm.root_cause || ''} onChange={e => setEditForm({ ...editForm, root_cause: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolution</label><textarea className="form-textarea" value={editForm.resolution || ''} onChange={e => setEditForm({ ...editForm, resolution: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingIncident(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}