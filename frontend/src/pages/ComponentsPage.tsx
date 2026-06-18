import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams, ComponentType, StateManagement, MigrationStatus, Priority } from '../types';
import { COMPONENT_TYPE_OPTIONS, STATE_MANAGEMENT_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreateRequest>({ name: '', component_type: 'functional', state_management: 'local', migration_phase: 1, priority: 'medium', typescript_coverage: 0 });
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(filters);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters(prev => ({ ...prev, search: value, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const handleSort = (key: keyof ComponentResponse) => {
    const sortableKeys = ['name', 'priority', 'created_at', 'migration_status'];
    if (!sortableKeys.includes(String(key))) return;
    setFilters(prev => ({
      ...prev,
      sort_by: String(key),
      order: prev.sort_by === String(key) && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', component_type: 'functional', state_management: 'local', migration_phase: 1, priority: 'medium', typescript_coverage: 0 });
      setToast('Component created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setEditForm({ name: item.name, description: item.description || '', angular_path: item.angular_path || '', migration_status: item.migration_status, priority: item.priority, typescript_coverage: item.typescript_coverage, notes: item.notes || '' });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_component(editItem.id, editForm);
      setEditItem(null);
      setToast('Component updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: MigrationStatus) => {
    const colors: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const getCoverageDisplay = (coverage: number) => {
    const color = coverage >= 80 ? 'green' : coverage >= 50 ? 'yellow' : 'red';
    return (
      <div className="coverage-display">
        <div className="coverage-bar">
          <div className="progress-bar"><div className={`progress-fill ${color}`} style={{ width: `${coverage}%` }} /></div>
        </div>
        <span className="coverage-text">{coverage.toFixed(0)}%</span>
      </div>
    );
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'component_type', header: 'Type', render: v => String(v).replace('-', ' ') },
    { key: 'state_management', header: 'State Mgmt' },
    { key: 'migration_phase', header: 'Phase' },
    { key: 'migration_status', header: 'Status', sortable: true, render: (_, row) => getStatusPill(row.migration_status) },
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => getPriorityPill(row.priority) },
    { key: 'typescript_coverage', header: 'TS Coverage', render: (_, row) => getCoverageDisplay(row.typescript_coverage) },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)} title="View">👁️</button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.component_type || ''} onChange={e => setFilters(prev => ({ ...prev, component_type: e.target.value as ComponentType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.state_management || ''} onChange={e => setFilters(prev => ({ ...prev, state_management: e.target.value as StateManagement || undefined, page: 1 }))}>
          <option value="">All State Mgmt</option>
          {STATE_MANAGEMENT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_status || ''} onChange={e => setFilters(prev => ({ ...prev, migration_status: e.target.value as MigrationStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_phase || ''} onChange={e => setFilters(prev => ({ ...prev, migration_phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {[1,2,3,4,5,6,7,8].map(p => <option key={p} value={p}>Phase {p}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="card">Loading components...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>No components found.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add your first component</button>
        </div>
      ) : (
        <div className="table-container">
          <DataTable<ComponentResponse> data={items} columns={columns} onSort={handleSort} sortBy={filters.sort_by} sortOrder={filters.order} />
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total} components</span>
            <div className="pagination-btns">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </div>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Component</h3>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select className="form-select" value={createForm.component_type} onChange={e => setCreateForm({ ...createForm, component_type: e.target.value as ComponentType })}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">State Management</label>
                <select className="form-select" value={createForm.state_management} onChange={e => setCreateForm({ ...createForm, state_management: e.target.value as StateManagement })}>
                  {STATE_MANAGEMENT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={createForm.react_path || ''} onChange={e => setCreateForm({ ...createForm, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={createForm.angular_path || ''} onChange={e => setCreateForm({ ...createForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Migration Phase</label>
                <select className="form-select" value={createForm.migration_phase} onChange={e => setCreateForm({ ...createForm, migration_phase: Number(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8].map(p => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={createForm.priority || 'medium'} onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">TypeScript Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={createForm.typescript_coverage || 0} onChange={e => setCreateForm({ ...createForm, typescript_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Migration Status</label>
                <select className="form-select" value={editForm.migration_status || ''} onChange={e => setEditForm({ ...editForm, migration_status: e.target.value as MigrationStatus })}>
                  {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">TypeScript Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.typescript_coverage ?? ''} onChange={e => setEditForm({ ...editForm, typescript_coverage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}