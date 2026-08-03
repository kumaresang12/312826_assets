import { useState, useEffect } from 'react';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, ComponentStatus, ComponentType, Priority } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '', angular_path: '', react_path: '', component_type: 'leaf', priority: 'medium', complexity_score: 5, assigned_to_id: null, notes: ''
  });
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    try {
      setLoading(true);
      const [compRes, teamRes] = await Promise.all([
        list_components({ ...params, page, page_size: 20 }),
        list_team_members({ page_size: 100 })
      ]);
      setComponents(compRes.items);
      setTotalPages(compRes.total_pages);
      setTeamMembers(teamRes.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };

  const handleCreate = async () => {
    try {
      await create_component(form);
      setShowModal(false);
      setToast('Component created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: ComponentUpdate = { ...form };
      await update_component(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Component updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleStatusChange = async (comp: Component, newStatus: ComponentStatus) => {
    try {
      await update_component(comp.id, { status: newStatus });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', react_path: '', component_type: 'leaf', priority: 'medium', complexity_score: 5, assigned_to_id: null, notes: '' });
    setShowModal(true);
  };

  const openEdit = (comp: Component) => {
    setEditItem(comp);
    setForm({
      name: comp.name, angular_path: comp.angular_path, react_path: comp.react_path || '',
      component_type: comp.component_type, priority: comp.priority, complexity_score: comp.complexity_score,
      assigned_to_id: comp.assigned_to_id, notes: comp.notes || ''
    });
    setShowModal(true);
  };

  const statusColors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', testing: 'pill-purple', deployed: 'pill-green' };
  const priorityColors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  const typeColors: Record<string, string> = { leaf: 'pill-green', container: 'pill-blue', feature_module: 'pill-purple' };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className={`pill ${typeColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as string]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-content">
            {COMPONENT_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-option" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as string]}`}>{String(v)}</span> },
    { key: 'complexity_score', header: 'Complexity' },
    { key: 'assigned_to_name', header: 'Assignee', render: v => v || '-' },
    { key: 'updated_at', header: 'Updated', render: v => new Date(v as string).toLocaleDateString() }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined })); setPage(1); }}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, component_type: e.target.value as ComponentType || undefined })); setPage(1); }}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined })); setPage(1); }}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Assignees</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<Component>
            data={components}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Component' : 'New Component'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={form.component_type} onChange={e => setForm(f => ({ ...f, component_type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity (1-10)</label>
                <input type="number" className="form-input" min={1} max={10} value={form.complexity_score} onChange={e => setForm(f => ({ ...f, complexity_score: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assigned_to_id || ''} onChange={e => setForm(f => ({ ...f, assigned_to_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}