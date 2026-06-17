import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_incidents, create_incident, update_incident, delete_incident, list_components } from '../api-client';
import type { IncidentResponse, IncidentCreateRequest, IncidentUpdateRequest, IncidentListParams, ComponentResponse } from '../types';
import { INCIDENT_STATUS_OPTIONS, INCIDENT_SEVERITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as IncidentListParams['status'] || undefined;
  const initialSeverity = searchParams.get('severity') as IncidentListParams['severity'] || undefined;
  
  const [items, setItems] = useState<IncidentResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({ page: 1, page_size: 20, status: initialStatus, severity: initialSeverity });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<IncidentResponse | null>(null);
  const [form, setForm] = useState<IncidentCreateRequest>({ title: '', severity: 'medium' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: IncidentListParams) => {
    setLoading(true);
    try {
      const data = await list_incidents(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', severity: 'medium' });
    setShowModal(true);
  };

  const openEdit = (item: IncidentResponse) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      component_id: item.component_id,
      severity: item.severity,
      status: item.status,
      reporter: item.reporter,
      assignee: item.assignee,
      resolution: item.resolution
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updated = await update_incident(editItem.id, form as IncidentUpdateRequest);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setToast('Incident updated');
      } else {
        const created = await create_incident(form);
        setItems([created, ...items]);
        setToast('Incident created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(id);
      setItems(items.filter(i => i.id !== id));
      setToast('Incident deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() }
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
          placeholder="Search by title..."
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.severity || ''}
          onChange={e => setFilters(f => ({ ...f, severity: e.target.value as IncidentListParams['severity'] || undefined, page: 1 }))}
        >
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as IncidentListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div style={{ color: 'var(--priority-critical)' }}>Error: {error}</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="btn-icon delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Incident' : 'Report Incident'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select
                  className="form-control"
                  value={form.component_id || ''}
                  onChange={e => setForm({ ...form, component_id: e.target.value || undefined })}
                >
                  <option value="">No component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select
                  className="form-control"
                  value={form.severity}
                  onChange={e => setForm({ ...form, severity: e.target.value as IncidentCreateRequest['severity'] })}
                  required
                >
                  {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={form.status || 'open'}
                  onChange={e => setForm({ ...form, status: e.target.value as IncidentCreateRequest['status'] })}
                >
                  {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reporter</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.reporter || ''}
                  onChange={e => setForm({ ...form, reporter: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.assignee || ''}
                  onChange={e => setForm({ ...form, assignee: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea
                  className="form-control"
                  value={form.resolution || ''}
                  onChange={e => setForm({ ...form, resolution: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}