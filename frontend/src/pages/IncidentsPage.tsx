import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_incidents, create_incident, update_incident, delete_incident, list_components } from '../api-client';
import type { IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, ComponentResponse } from '../types';
import { SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as IncidentListParams['severity']) || undefined,
    status: (searchParams.get('status') as IncidentListParams['status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<IncidentResponse | null>(null);
  const [form, setForm] = useState<IncidentCreate>({ title: '', severity: 'P2' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async (params: IncidentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_incidents(params);
      setIncidents(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    try {
      await create_incident(form);
      setShowModal(false);
      setForm({ title: '', severity: 'P2' });
      setToast('Incident reported');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: IncidentUpdate = { ...form };
      await update_incident(editing.id, updateData);
      setShowModal(false);
      setEditing(null);
      setToast('Incident updated');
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

  const openEdit = (inc: IncidentResponse) => {
    setEditing(inc);
    setForm({
      title: inc.title,
      description: inc.description || '',
      component_id: inc.component_id || undefined,
      severity: inc.severity,
      reported_by: inc.reported_by || '',
    });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', severity: 'P2' });
    setShowModal(true);
  };

  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'assigned_to', header: 'Assigned', render: (v) => String(v || '-') },
    { key: 'reported_at', header: 'Reported', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-secondary" onClick={() => navigate(`/incidents/${row.id}`)}>View</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Incident</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value as IncidentListParams['severity'] || undefined, page: 1 }))}
        >
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as IncidentListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : incidents.length === 0 ? (
          <div className="empty-state">
            <p>No incidents reported</p>
            <button className="btn btn-primary" onClick={openCreate}>+ Report Incident</button>
          </div>
        ) : (
          <>
            <DataTable<IncidentResponse> data={incidents} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">
                Showing {(filters.page! - 1) * filters.page_size! + 1} - {Math.min(filters.page! * filters.page_size!, total)} of {total}
              </div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <select className="filter-select" value={filters.page_size} onChange={(e) => setFilters((f) => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-secondary" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters((f) => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Incident' : 'Report Incident'}</h2>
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
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentCreate['severity'] })}>
                  {SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {editing && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as IncidentUpdate).status || editing.status} onChange={(e) => setForm({ ...form, status: e.target.value as IncidentUpdate['status'] } as IncidentCreate)}>
                    {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">{editing ? 'Assigned To' : 'Reported By'}</label>
                <input className="form-input" value={editing ? ((form as IncidentUpdate).assigned_to || '') : (form.reported_by || '')} onChange={(e) => editing ? setForm({ ...form, assigned_to: e.target.value } as IncidentCreate) : setForm({ ...form, reported_by: e.target.value })} />
              </div>
              {editing && (
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea className="form-textarea" value={(form as IncidentUpdate).resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value } as IncidentCreate)} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}