import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_incidents, list_modules, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ModuleResponse, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: '',
    severity: (searchParams.get('severity') as IncidentSeverity) || undefined,
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [form, setForm] = useState<IncidentCreate>({ title: '', severity: 'p2' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadIncidents = async (params: IncidentListParams) => {
    setLoading(true);
    try {
      const data = await list_incidents(params);
      setIncidents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadIncidents(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_incident(form);
      setShowModal(false);
      setForm({ title: '', severity: 'p2' });
      setToast('Incident reported');
      loadIncidents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingIncident) return;
    setSubmitting(true);
    try {
      await update_incident(editingIncident.id, editForm);
      setEditingIncident(null);
      setToast('Incident updated');
      loadIncidents(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (incident: IncidentResponse) => {
    if (!window.confirm(`Delete incident "${incident.title}"?`)) return;
    try {
      await delete_incident(incident.id);
      setToast('Incident deleted');
      loadIncidents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({
      title: incident.title,
      description: incident.description || '',
      severity: incident.severity,
      status: incident.status,
      module_id: incident.module_id || '',
      assigned_to: incident.assigned_to || '',
      resolution_notes: incident.resolution_notes || '',
    });
  };
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: '#', render: (_, row) => <span className="link" onClick={() => navigate(`/incidents/${row.id}`)}>{row.incident_number}</span> },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    { key: 'reported_by', header: 'Reporter', render: (v) => v || '-' },
    { key: 'assigned_to', header: 'Assignee', render: (v) => v || '-' },
    { key: 'reported_at', header: 'Reported', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Report Incident</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search incidents..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as IncidentSeverity || undefined, page: 1 }))}>
            <option value="">All</option>
            {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as IncidentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">No incidents reported</div>
        ) : (
          <>
            <DataTable<IncidentResponse> data={incidents} columns={columns} actions={(row) => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {incidents.length} of {total} incidents</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '2.25rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Report Incident</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Module</label>
                <select className="form-select" value={form.module_id || ''} onChange={(e) => setForm({ ...form, module_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.title}>{submitting ? 'Reporting...' : 'Report'}</button>
            </div>
          </div>
        </div>
      )}
      {editingIncident && (
        <div className="modal-overlay" onClick={() => setEditingIncident(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="btn btn-icon" onClick={() => setEditingIncident(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={editForm.severity || ''} onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as IncidentSeverity })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as IncidentStatus })}>
                  {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Module</label>
                <select className="form-select" value={editForm.module_id || ''} onChange={(e) => setEditForm({ ...editForm, module_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingIncident(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}