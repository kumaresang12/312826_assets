import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_incidents, list_applications, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ApplicationResponse, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const severityPillClass = (s: IncidentSeverity) => {
  const map: Record<IncidentSeverity, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[s] || 'pill-gray';
};
const statusPillClass = (s: IncidentStatus) => {
  const map: Record<IncidentStatus, string> = { open: 'pill-blue', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
  return map[s] || 'pill-gray';
};

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<IncidentResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: '',
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    severity: (searchParams.get('severity') as IncidentSeverity) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<IncidentResponse | null>(null);
  const [createForm, setCreateForm] = useState<IncidentCreate>({ application_id: '', title: '', severity: 'medium' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (p: IncidentListParams) => {
    setLoading(true);
    try {
      const res = await list_incidents(p);
      setData(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadApps(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };

  const handleCreate = async () => {
    try {
      await create_incident(createForm);
      setShowCreate(false);
      setCreateForm({ application_id: '', title: '', severity: 'medium' });
      setToast('Incident created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_incident(editItem.id, editForm);
      setEditItem(null);
      setToast('Incident updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(id);
      setToast('Incident deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: IncidentResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description || '',
      severity: item.severity,
      status: item.status,
      assigned_to: item.assigned_to || '',
      resolution_notes: item.resolution_notes || ''
    });
  };

  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'application_name', header: 'Application' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${severityPillClass(v as IncidentSeverity)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as IncidentStatus)}`}>{String(v)}</span> },
    { key: 'reported_by', header: 'Reported By', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Incident</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: (e.target.value as IncidentSeverity) || undefined, page: 1 }))}>
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as IncidentStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/incidents/${row.id}`)}>View</button>
                  <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                  <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
                </div>
              )}
            />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
                <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Incident</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={createForm.application_id} onChange={e => setCreateForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select...</option>{apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reported By</label><input className="form-input" value={createForm.reported_by || ''} onChange={e => setCreateForm(f => ({ ...f, reported_by: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Incident</h2><button className="modal-close" onClick={() => setEditItem(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Severity</label><select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as IncidentStatus }))}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm(f => ({ ...f, resolution_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}