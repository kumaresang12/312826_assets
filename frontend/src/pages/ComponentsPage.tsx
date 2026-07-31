import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, WAVE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    migration_status: (searchParams.get('migration_status') as ComponentListParams['migration_status']) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    component_type: (searchParams.get('component_type') as ComponentListParams['component_type']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreateRequest>({ name: '', component_type: 'primitive', wave: 1, angular_path: '', priority: 3 });
  const [editForm, setEditForm] = useState<ComponentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(p => { if (value) p.set('search', value); else p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(p => { if (value) p.set(key, value); else p.delete(key); return p; });
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_component(createForm);
      setToast('Component created');
      setShowCreate(false);
      setCreateForm({ name: '', component_type: 'primitive', wave: 1, angular_path: '', priority: 3 });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      component_type: item.component_type,
      wave: item.wave,
      angular_path: item.angular_path,
      react_path: item.react_path,
      priority: item.priority,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      migration_status: item.migration_status,
      test_coverage: item.test_coverage,
      assignee: item.assignee
    });
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setSaving(true);
    try {
      await update_component(editItem.id, editForm);
      setToast('Component updated');
      setEditItem(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, status: ComponentUpdateRequest['migration_status']) => {
    try {
      await update_component(item.id, { migration_status: status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const renderStars = (priority: number) => {
    return <span className="stars">{'★'.repeat(priority)}{'☆'.repeat(5 - priority)}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type' },
    { key: 'wave', header: 'Wave', render: v => `Wave ${v}` },
    {
      key: 'migration_status',
      header: 'Status',
      render: (v, row) => (
        <div className="inline-dropdown">
          <span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {MIGRATION_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'priority', header: 'Priority', render: v => renderStars(Number(v)) },
    {
      key: 'test_coverage',
      header: 'Coverage',
      render: v => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar" style={{ width: 60 }}>
            <div className="progress-fill" style={{ width: `${Number(v) || 0}%` }} />
          </div>
          <span style={{ fontSize: '0.75rem' }}>{Number(v)?.toFixed(0) || 0}%</span>
        </div>
      )
    },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search components..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.migration_status || ''} onChange={e => handleFilterChange('migration_status', e.target.value)}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.wave ?? ''} onChange={e => handleFilterChange('wave', e.target.value)}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={e => handleFilterChange('component_type', e.target.value)}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No components found</p>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Component</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyExtractor={r => r.id} onRowClick={r => navigate(`/components/${r.id}`)} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>←</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>→</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Component</h3>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" required value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-select" required value={createForm.component_type} onChange={e => setCreateForm({ ...createForm, component_type: e.target.value as ComponentCreateRequest['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" required value={createForm.wave} onChange={e => setCreateForm({ ...createForm, wave: Number(e.target.value) as ComponentCreateRequest['wave'] })}>
                    {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Angular Path</label>
                  <input className="form-input" required value={createForm.angular_path} onChange={e => setCreateForm({ ...createForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={createForm.react_path || ''} onChange={e => setCreateForm({ ...createForm, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={createForm.priority || 3} onChange={e => setCreateForm({ ...createForm, priority: Number(e.target.value) })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p} {'★'.repeat(p)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={createForm.estimated_hours ?? ''} onChange={e => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={createForm.assignee || ''} onChange={e => setCreateForm({ ...createForm, assignee: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={editForm.component_type || ''} onChange={e => setEditForm({ ...editForm, component_type: e.target.value as ComponentUpdateRequest['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={editForm.wave ?? ''} onChange={e => setEditForm({ ...editForm, wave: Number(e.target.value) as ComponentUpdateRequest['wave'] })}>
                    {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input className="form-input" value={editForm.angular_path || ''} onChange={e => setEditForm({ ...editForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm({ ...editForm, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select className="form-select" value={editForm.migration_status || ''} onChange={e => setEditForm({ ...editForm, migration_status: e.target.value as ComponentUpdateRequest['migration_status'] })}>
                    {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority ?? ''} onChange={e => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p} {'★'.repeat(p)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" min="0" step="0.5" className="form-input" value={editForm.actual_hours ?? ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm({ ...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({ ...editForm, assignee: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}