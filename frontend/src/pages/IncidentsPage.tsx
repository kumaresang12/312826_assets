import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_incidents, list_modules, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ModuleResponse } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: '',
    status: (searchParams.get('status') as IncidentListParams['status']) || undefined,
    severity: (searchParams.get('severity') as IncidentListParams['severity']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [createForm, setCreateForm] = useState<IncidentCreate>({ title: '', severity: 'P3', module_id: '' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadModules = async () => {
    try {
      const res = await list_modules({ page_size: 100 });
      setModules(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_incidents(filters);
      setIncidents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_incident(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', severity: 'P3', module_id: '' });
      setToast('Incident created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingIncident) return;
    try {
      await update_incident(editingIncident.id, editForm);
      setShowEditModal(false);
      setEditingIncident(null);
      setToast('Incident updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (inc: IncidentResponse) => {
    if (!window.confirm(`Delete incident "${inc.title}"?`)) return;
    try {
      await delete_incident(inc.id);
      setToast('Incident deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (inc: IncidentResponse) => {
    setEditingIncident(inc);
    setEditForm({
      title: inc.title,
      description: inc.description,
      severity: inc.severity,
      status: inc.status,
      assigned_to: inc.assigned_to,
      root_cause: inc.root_cause,
      resolution: inc.resolution
    });
    setShowEditModal(true);
  };
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'module_name', header: 'Module' },
    { key: 'assigned_to', header: 'Assigned', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => <span title={String(v)}>{formatRelative(String(v))}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Incident</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search incidents..." defaultValue={filters.search || ''} onChange={e => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: e.target.value as IncidentListParams['severity'] || undefined, page: 1 }))}>
            <option value="">All Severities</option>
            {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as IncidentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={incidents} columns={columns} loading={loading} onEdit={openEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Incident</h2><button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={createForm.severity} onChange={e => setCreateForm(f => ({ ...f, severity: e.target.value as IncidentCreate['severity'] }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={createForm.module_id} onChange={e => setCreateForm(f => ({ ...f, module_id: e.target.value }))}><option value="">Select module...</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={createForm.assigned_to || ''} onChange={e => setCreateForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && editingIncident && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Incident</h2><button className="btn btn-icon" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as IncidentUpdate['severity'] }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as IncidentUpdate['status'] }))}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Root Cause</label><textarea className="form-textarea" value={editForm.root_cause || ''} onChange={e => setEditForm(f => ({ ...f, root_cause: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Resolution</label><textarea className="form-textarea" value={editForm.resolution || ''} onChange={e => setEditForm(f => ({ ...f, resolution: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}