import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMemberResponse, ComponentStatus, ComponentPriority } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const ComponentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', phase: 0, priority: 'medium', status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadTeam = async () => {
      try {
        const res = await list_team_members({ page_size: 100 });
        setTeamMembers(res.items);
      } catch (e) { console.error(e); }
    };
    loadTeam();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_components({ ...filters, page, page_size: 20 });
      setComponents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters((f) => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', phase: 0, priority: 'medium', status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, angular_path: item.angular_path, react_path: item.react_path, phase: item.phase, priority: item.priority, status: item.status, estimated_hours: item.estimated_hours, actual_hours: item.actual_hours, assigned_to: item.assigned_to, due_date: item.due_date, test_coverage: item.test_coverage, notes: item.notes });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setComponents((list) => list.map((c) => (c.id === updated.id ? updated : c)));
        showToast('Component updated');
      } else {
        const created = await create_component(form);
        setComponents((list) => [...list, created]);
        showToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents((list) => list.filter((c) => c.id !== id));
      showToast('Component deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, status: ComponentStatus) => {
    try {
      const updated = await update_component(item.id, { status });
      setComponents((list) => list.map((c) => (c.id === updated.id ? updated : c)));
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ComponentStatus) => {
    const map: Record<ComponentStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
    return map[status] || 'pill-gray';
  };
  const getPriorityPill = (priority: ComponentPriority) => {
    const map: Record<ComponentPriority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
    return map[priority] || 'pill-gray';
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityPill(v as ComponentPriority)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => { e.stopPropagation(); handleStatusChange(row, e.target.value as ComponentStatus); }} onClick={(e) => e.stopPropagation()}>
        {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    ) },
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '—' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-bar-fill" style={{ width: `${v}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v).toFixed(0)}%</span>
      </div>
    ) },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span>{v ? new Date(String(v)).toLocaleDateString() : '—'}{row.is_overdue && <span className="badge-overdue">Overdue</span>}</span>
    ) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Phase</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('phase', e.target.value)}>
            <option value="">All</option>
            {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Priority</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Assigned To</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('assigned_to', e.target.value)}>
            <option value="">All</option>
            {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : components.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
            <p>No components found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Add your first component</button>
          </div>
        ) : (
          <>
            <DataTable data={components} columns={columns} keyField="id" onRowClick={(row) => navigate(`/components/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {components.length} of {total} components</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Angular Path <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                    {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority <span className="required">*</span></label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ComponentPriority })}>
                    {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <select className="form-select" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Estimated Hours</label>
                  <input type="number" className="form-input" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label>Test Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={form.test_coverage || ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.angular_path}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default ComponentsPage;