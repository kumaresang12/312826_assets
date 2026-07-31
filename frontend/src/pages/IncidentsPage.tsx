import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_incidents, list_modules, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ModuleResponse } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';

export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>(() => {
    const initial: IncidentListParams = {};
    const status = searchParams.get('status');
    const severity = searchParams.get('severity');
    if (status) initial.status = status as IncidentListParams['status'];
    if (severity) initial.severity = severity as IncidentListParams['severity'];
    return initial;
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<IncidentResponse | null>(null);
  const [formData, setFormData] = useState<IncidentCreate>({ title: '', severity: 'minor', module_id: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: IncidentListParams) => {
    setLoading(true);
    try {
      const [incidentsRes, modulesRes] = await Promise.all([
        list_incidents(params),
        list_modules({ page_size: 100 }),
      ]);
      setIncidents(incidentsRes.items);
      setModules(modulesRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: val || undefined })), 300));
  };

  const severityClass = (s: string) => {
    if (s === 'critical') return 'pill-red';
    if (s === 'major') return 'pill-orange';
    return 'pill-yellow';
  };

  const statusClass = (s: string) => {
    if (s === 'open') return 'pill-red';
    if (s === 'investigating') return 'pill-orange';
    if (s === 'resolved') return 'pill-blue';
    return 'pill-gray';
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill ${severityClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusClass(String(v))}`}>{String(v)}</span> },
    { key: 'module_name', header: 'Module' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];

  const openCreate = () => {
    setEditing(null);
    setFormData({ title: '', severity: 'minor', module_id: modules[0]?.id ?? '' });
    setShowModal(true);
  };

  const openEdit = (inc: IncidentResponse) => {
    setEditing(inc);
    setFormData({
      title: inc.title,
      description: inc.description ?? undefined,
      severity: inc.severity,
      module_id: inc.module_id,
      root_cause: inc.root_cause ?? undefined,
      resolution: inc.resolution ?? undefined,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editing) {
        const updateData: IncidentUpdate = { ...formData };
        await update_incident(editing.id, updateData);
        setToast('Incident updated');
      } else {
        await create_incident(formData);
        setToast('Incident created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(id);
      setToast('Incident deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Incident</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search incidents..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.severity ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as IncidentListParams['severity'] || undefined }))}
        >
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as IncidentListParams['status'] || undefined }))}
        >
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.module_id ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined }))}
        >
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={incidents}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Incident' : 'Add Incident'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description ?? ''} onChange={(e) => setFormData({ ...formData, description: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={formData.severity} onChange={(e) => setFormData({ ...formData, severity: e.target.value as IncidentCreate['severity'] })}>
                  {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={formData.module_id} onChange={(e) => setFormData({ ...formData, module_id: e.target.value })}>
                  <option value="">Select module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={formData.root_cause ?? ''} onChange={(e) => setFormData({ ...formData, root_cause: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={formData.resolution ?? ''} onChange={(e) => setFormData({ ...formData, resolution: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}