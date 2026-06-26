import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_incidents, create_incident, update_incident, delete_incident, list_components } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { Incident, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentSeverity, IncidentStatus, Component } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Incident[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as IncidentSeverity) || undefined,
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Incident | null>(null);
  const [form, setForm] = useState<IncidentCreate>({
    title: '',
    description: '',
    severity: 'minor',
    reported_by: '',
    reported_at: new Date().toISOString().slice(0, 16)
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: IncidentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_incidents(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData(filters);
    loadComponents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({
      title: '',
      description: '',
      severity: 'minor',
      reported_by: '',
      reported_at: new Date().toISOString().slice(0, 16)
    });
    setShowModal(true);
  };

  const openEdit = (item: Incident) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id || undefined,
      reported_by: item.reported_by,
      assigned_to: item.assigned_to || '',
      reported_at: item.reported_at.slice(0, 16)
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: IncidentUpdate = {
          title: form.title,
          description: form.description,
          severity: form.severity,
          status: form.status,
          component_id: form.component_id,
          assigned_to: form.assigned_to
        };
        await update_incident(editItem.id, updateData);
        setToast('Incident updated');
      } else {
        await create_incident({ ...form, reported_at: new Date(form.reported_at).toISOString() });
        setToast('Incident created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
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

  const columns: Column<Incident>[] = [
    { key: 'incident_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'component_name', header: 'Component', render: v => v || '-' },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'assigned_to', header: 'Assigned To', render: v => v || '-' },
    { key: 'reported_at', header: 'Reported', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Incident</button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search incidents..."
          defaultValue={filters.search}
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.severity || ''}
          onChange={e => setFilters(f => ({ ...f, severity: e.target.value as IncidentSeverity || undefined, page: 1 }))}
        >
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as IncidentStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={row => navigate(`/incidents/${row.id}`)}
            actions={row => (
              <>
                <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Incident' : 'Report Incident'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Severity <span className="required">*</span></label>
                <select className="form-select" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>
                  {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={e => setForm(f => ({ ...f, status: e.target.value as IncidentStatus }))}>
                    {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm(f => ({ ...f, component_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By <span className="required">*</span></label>
                <input className="form-input" value={form.reported_by} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Reported At <span className="required">*</span></label>
                  <input type="datetime-local" className="form-input" value={form.reported_at} onChange={e => setForm(f => ({ ...f, reported_at: e.target.value }))} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}