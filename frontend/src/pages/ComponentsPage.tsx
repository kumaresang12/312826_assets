import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, MIGRATION_WAVE_OPTIONS } from '../types';

const statusPill: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
const typePill: Record<string, string> = { vue_component: 'pill-blue', vuex_store: 'pill-purple', router: 'pill-orange', service: 'pill-teal', directive: 'pill-pink' };
const wavePill: Record<string, string> = { foundation: 'pill-indigo', core_services: 'pill-blue', critical_features: 'pill-orange', secondary_features: 'pill-teal', optimization: 'pill-green' };

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<ComponentCreate>({
    name: '', vue_path: '', component_type: 'vue_component', migration_wave: 'foundation', priority: 3, estimated_hours: 0
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_component(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', vue_path: '', component_type: 'vue_component', migration_wave: 'foundation', priority: 3, estimated_hours: 0 });
      setToast('Component created');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_component(editItem.id, editForm);
      setShowEdit(false);
      setEditItem(null);
      setToast('Component updated');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: Component) => {
    if (!window.confirm(`Delete component "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEdit = (item: Component) => {
    setEditItem(item);
    setEditForm({
      name: item.name, description: item.description, angularjs_path: item.angularjs_path,
      component_type: item.component_type, migration_wave: item.migration_wave, status: item.status,
      priority: item.priority, estimated_hours: item.estimated_hours, actual_hours: item.actual_hours, notes: item.notes
    });
    setShowEdit(true);
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: v => <span className={`pill ${typePill[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'migration_wave', header: 'Wave', render: v => <span className={`pill ${wavePill[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPill[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className="priority-stars">{'★'.repeat(v as number)}{'☆'.repeat(5 - (v as number))}</span> },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => `${v}h` },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v !== null ? `${v}h` : '-' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined })); }}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Migration Wave</label>
          <select className="filter-select" value={filters.migration_wave || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, migration_wave: e.target.value as typeof filters.migration_wave || undefined })); }}>
            <option value="">All</option>
            {MIGRATION_WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Component Type</label>
          <select className="filter-select" value={filters.component_type || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, component_type: e.target.value as typeof filters.component_type || undefined })); }}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            onRowClick={row => navigate(`/components/${row.id}`)}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          {items.length === 0 && <div className="empty-state"><p>No components found.</p><button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Component</button></div>}
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Component</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Vue Path</label><input className="form-input" required value={createForm.vue_path} onChange={e => setCreateForm(f => ({ ...f, vue_path: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">AngularJS Path</label><input className="form-input" value={createForm.angularjs_path || ''} onChange={e => setCreateForm(f => ({ ...f, angularjs_path: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label required">Component Type</label><select className="form-select" required value={createForm.component_type} onChange={e => setCreateForm(f => ({ ...f, component_type: e.target.value as typeof createForm.component_type }))}>{COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Migration Wave</label><select className="form-select" required value={createForm.migration_wave} onChange={e => setCreateForm(f => ({ ...f, migration_wave: e.target.value as typeof createForm.migration_wave }))}>{MIGRATION_WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Priority (1-5)</label><input className="form-input" type="number" min={1} max={5} required value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Estimated Hours</label><input className="form-input" type="number" min={0} step={0.5} required value={createForm.estimated_hours} onChange={e => setCreateForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Component</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" required value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">AngularJS Path</label><input className="form-input" value={editForm.angularjs_path || ''} onChange={e => setEditForm(f => ({ ...f, angularjs_path: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label required">Component Type</label><select className="form-select" required value={editForm.component_type || ''} onChange={e => setEditForm(f => ({ ...f, component_type: e.target.value as typeof editForm.component_type }))}>{COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Migration Wave</label><select className="form-select" required value={editForm.migration_wave || ''} onChange={e => setEditForm(f => ({ ...f, migration_wave: e.target.value as typeof editForm.migration_wave }))}>{MIGRATION_WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof editForm.status }))}>{STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Priority (1-5)</label><input className="form-input" type="number" min={1} max={5} required value={editForm.priority || 1} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Estimated Hours</label><input className="form-input" type="number" min={0} step={0.5} required value={editForm.estimated_hours || 0} onChange={e => setEditForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Actual Hours</label><input className="form-input" type="number" min={0} step={0.5} value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}