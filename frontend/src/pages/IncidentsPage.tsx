import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_incidents, list_modules, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ModuleResponse, IncidentPriority, IncidentStatus } from '../types';
import { INCIDENT_PRIORITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: searchParams.get('search') || '',
    priority: (searchParams.get('priority') as IncidentPriority) || undefined,
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    module_id: searchParams.get('module_id') || undefined,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentResponse | null>(null);
  const [createForm, setCreateForm] = useState<IncidentCreate>({ title: '', priority: 'P2' });
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error('Failed to load modules', e);
    }
  };
  const loadData = async (params: IncidentListParams, pageNum: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_incidents({ ...params, page: pageNum, page_size: 20 });
      setIncidents(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_incident(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', priority: 'P2' });
      setToast('Incident reported successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editingIncident) return;
    setSaving(true);
    try {
      await update_incident(editingIncident.id, editForm);
      setShowEditModal(false);
      setEditingIncident(null);
      setToast('Incident updated successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) return;
    try {
      await delete_incident(id);
      setToast('Incident deleted successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (incident: IncidentResponse) => {
    setEditingIncident(incident);
    setEditForm({
      title: incident.title,
      description: incident.description,
      module_id: incident.module_id,
      priority: incident.priority,
      status: incident.status,
      assigned_to: incident.assigned_to,
      resolution_notes: incident.resolution_notes,
    });
    setShowEditModal(true);
  };
  const getPriorityPillClass = (priority: IncidentPriority) => {
    const map: Record<IncidentPriority, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
    return map[priority];
  };
  const getStatusPillClass = (status: IncidentStatus) => {
    const map: Record<IncidentStatus, string> = { open: 'pill-red', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
    return map[status];
  };
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPillClass(v as IncidentPriority)}`}>{v}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as IncidentStatus)}`}>{v}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Report Incident</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search incidents..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, priority: (e.target.value as IncidentPriority) || undefined })); setPage(1); }}
        >
          <option value="">All Priorities</option>
          {INCIDENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, status: (e.target.value as IncidentStatus) || undefined })); setPage(1); }}
        >
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, module_id: e.target.value || undefined })); setPage(1); }}
        >
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={incidents}
        columns={columns}
        loading={loading}
        emptyMessage="No incidents reported"
        actions={(row) => (
          <>
            <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Report Incident</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Module</label>
                <select className="form-select" value={createForm.module_id || ''} onChange={(e) => setCreateForm({ ...createForm, module_id: e.target.value || undefined })}>
                  <option value="">No module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as IncidentPriority })}>
                  {INCIDENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={createForm.reported_by || ''} onChange={(e) => setCreateForm({ ...createForm, reported_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={createForm.assigned_to || ''} onChange={(e) => setCreateForm({ ...createForm, assigned_to: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.title}>{saving ? 'Saving...' : 'Report'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingIncident && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Incident</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Module</label>
                <select className="form-select" value={editForm.module_id || ''} onChange={(e) => setEditForm({ ...editForm, module_id: e.target.value || undefined })}>
                  <option value="">No module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as IncidentPriority })}>
                  {INCIDENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as IncidentStatus })}>
                  {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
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
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}