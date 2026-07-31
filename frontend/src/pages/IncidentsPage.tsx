import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_incidents, create_incident, update_incident, delete_incident, list_team_members, list_components } from '../api-client';
import type { Incident, IncidentCreate, IncidentUpdate, IncidentListParams, TeamMember, Component, IncidentSeverity, IncidentStatus } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [filters, setFilters] = useState<IncidentListParams>({
    search: searchParams.get('search') || '',
    severity: (searchParams.get('severity') as IncidentSeverity) || undefined,
    status: (searchParams.get('status') as IncidentStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Incident | null>(null);
  const [form, setForm] = useState<IncidentCreate>({
    title: '',
    description: '',
    severity: 'P3',
    status: 'open',
    component_id: null,
    reported_by_id: null,
    assigned_to_id: null,
    root_cause: '',
    resolution: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [team, comp] = await Promise.all([list_team_members({ page_size: 100 }), list_components({ page_size: 100 })]);
        setTeamMembers(team.items);
        setComponents(comp.items);
      } catch (e) { /* ignore */ }
    };
    loadRefs();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_incidents(filters);
      setIncidents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
      setSearchParams((p) => { value ? p.set('search', value) : p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof IncidentListParams, value: string) => {
    const val = value || undefined;
    setFilters((f) => ({ ...f, [key]: val, page: 1 }));
    setSearchParams((p) => { val ? p.set(key, val) : p.delete(key); return p; });
  };
  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ title: '', description: '', severity: 'P3', status: 'open', component_id: null, reported_by_id: null, assigned_to_id: null, root_cause: '', resolution: '' });
    setModalOpen(true);
  };
  const openEditModal = (item: Incident) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      component_id: item.component_id,
      reported_by_id: item.reported_by_id,
      assigned_to_id: item.assigned_to_id,
      root_cause: item.root_cause || '',
      resolution: item.resolution || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_incident(editItem.id, form as IncidentUpdate);
        setIncidents((c) => c.map((x) => (x.id === updated.id ? updated : x)));
        showToast('Incident updated', 'success');
      } else {
        const created = await create_incident(form);
        setIncidents((c) => [created, ...c]);
        showToast('Incident created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) return;
    try {
      await delete_incident(id);
      setIncidents((c) => c.filter((x) => x.id !== id));
      showToast('Incident deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Incident>[] = [
    { key: 'incident_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'component_name', header: 'Component', render: (v) => v || '—' },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => navigate(`/incidents/${row.id}`)} title="View">👁️</button>
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Incidents</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Report Incident</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.severity || ''} onChange={(e) => handleFilterChange('severity', e.target.value)}>
          <option value="">All Severities</option>
          {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading incidents...</div>
      ) : (
        <>
          <DataTable data={incidents} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Incident' : 'Report Incident'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as IncidentSeverity })}>
                    {INCIDENT_SEVERITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as IncidentStatus })}>
                    {INCIDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Related Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">None</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Reported By</label>
                  <select className="form-select" value={form.reported_by_id || ''} onChange={(e) => setForm({ ...form, reported_by_id: e.target.value || null })}>
                    <option value="">Unknown</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <select className="form-select" value={form.assigned_to_id || ''} onChange={(e) => setForm({ ...form, assigned_to_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Root Cause</label>
                <textarea className="form-textarea" value={form.root_cause || ''} onChange={(e) => setForm({ ...form, root_cause: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea className="form-textarea" value={form.resolution || ''} onChange={(e) => setForm({ ...form, resolution: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}