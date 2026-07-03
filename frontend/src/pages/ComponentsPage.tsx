import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const statusColors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green' };
const priorityColors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
const typeColors: Record<string, string> = { atom: 'pill-pink', molecule: 'pill-orange', organism: 'pill-blue', page: 'pill-green' };

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    component_type: (searchParams.get('component_type') as ComponentListParams['component_type']) || undefined,
    migration_status: (searchParams.get('migration_status') as ComponentListParams['migration_status']) || undefined,
    priority: (searchParams.get('priority') as ComponentListParams['priority']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    component_type: 'atom',
    angular_path: '',
    react_path: '',
    description: '',
    priority: 'medium',
    migration_status: 'pending',
    has_rxjs: false,
    has_ngrx: false,
    complexity_score: 5,
  });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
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

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', component_type: 'atom', angular_path: '', react_path: '', description: '', priority: 'medium', migration_status: 'pending', has_rxjs: false, has_ngrx: false, complexity_score: 5 });
    setModalOpen(true);
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      component_type: item.component_type,
      angular_path: item.angular_path,
      react_path: item.react_path ?? '',
      description: item.description ?? '',
      priority: item.priority,
      migration_status: item.migration_status,
      has_rxjs: item.has_rxjs,
      has_ngrx: item.has_ngrx,
      complexity_score: item.complexity_score,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: ComponentResponse, newStatus: string) => {
    setStatusDropdown(null);
    try {
      const updated = await update_component(item.id, { migration_status: newStatus as ComponentUpdate['migration_status'] });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.component_type || ''} onChange={(e) => setFilters((f) => ({ ...f, component_type: e.target.value as ComponentListParams['component_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.migration_status || ''} onChange={(e) => setFilters((f) => ({ ...f, migration_status: e.target.value as ComponentListParams['migration_status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as ComponentListParams['priority'] || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : items.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🧩</div>
            <div className="empty-title">No components found</div>
            <div className="empty-text">Add your first component to start tracking migration.</div>
            <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
          </div>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Complexity</th>
                  <th>RxJS</th>
                  <th>NgRx</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td><span className={`badge ${typeColors[item.component_type]}`}>{item.component_type}</span></td>
                    <td>
                      <div className="inline-dropdown">
                        <span className={`pill ${statusColors[item.migration_status]}`} onClick={() => setStatusDropdown(statusDropdown === item.id ? null : item.id)}>
                          {item.migration_status.replace('_', ' ')}
                        </span>
                        {statusDropdown === item.id && (
                          <div className="dropdown-menu">
                            {MIGRATION_STATUS_OPTIONS.map((s) => (
                              <button key={s} className="dropdown-item" onClick={() => handleStatusChange(item, s)}>{s.replace('_', ' ')}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td><span className={`pill ${priorityColors[item.priority]}`}>{item.priority}</span></td>
                    <td>
                      <div className="progress-bar"><div className="progress-fill" style={{ width: `${item.complexity_score * 10}%` }} /></div>
                      {item.complexity_score}
                    </td>
                    <td>{item.has_rxjs ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}</td>
                    <td>{item.has_ngrx ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}</td>
                    <td>{new Date(item.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="icon-btn" title="View" onClick={() => navigate(`/components/${item.id}`)}>👁</button>
                        <button className="icon-btn" title="Edit" onClick={() => openEdit(item)}>✏️</button>
                        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(item.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <div className="pagination-info">Showing {items.length} of {total} components</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentCreate['component_type'] })}>
                      {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority <span className="required">*</span></label>
                    <select className="form-select" required value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ComponentCreate['priority'] })}>
                      {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path <span className="required">*</span></label>
                  <input className="form-input" required value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input className="form-input" value={form.react_path ?? ''} onChange={(e) => setForm({ ...form, react_path: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Migration Status <span className="required">*</span></label>
                    <select className="form-select" required value={form.migration_status} onChange={(e) => setForm({ ...form, migration_status: e.target.value as ComponentCreate['migration_status'] })}>
                      {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Complexity (1-10) <span className="required">*</span></label>
                    <input className="form-input" type="number" min={1} max={10} required value={form.complexity_score} onChange={(e) => setForm({ ...form, complexity_score: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-checkbox"><input type="checkbox" checked={form.has_rxjs} onChange={(e) => setForm({ ...form, has_rxjs: e.target.checked })} /> Has RxJS</label>
                  </div>
                  <div className="form-group">
                    <label className="form-checkbox"><input type="checkbox" checked={form.has_ngrx} onChange={(e) => setForm({ ...form, has_ngrx: e.target.checked })} /> Has NgRx</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}