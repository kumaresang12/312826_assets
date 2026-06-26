import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Priority, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PRIORITY_OPTIONS, COMPLEXITY_OPTIONS, WAVE_OPTIONS } from '../types';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    wave: 1,
    priority: 'medium',
    complexity: 'moderate'
  });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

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
      name: '',
      angular_path: '',
      wave: 1,
      priority: 'medium',
      complexity: 'moderate'
    });
    setShowModal(true);
  };

  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      angular_path: item.angular_path,
      react_path: item.react_path || '',
      wave: item.wave,
      priority: item.priority,
      status: item.status,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours || undefined,
      assignee: item.assignee || '',
      notes: item.notes || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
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
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: v => `Wave ${v}` },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity' },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => v !== null ? String(v) : '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v !== null ? String(v) : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          defaultValue={filters.search}
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={e => setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}
        >
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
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
            onRowClick={row => navigate(`/components/${row.id}`)}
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
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={form.angular_path} onChange={e => setForm(f => ({ ...f, angular_path: e.target.value }))} readOnly={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm(f => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Complexity <span className="required">*</span></label>
                <select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} min="0" step="0.5" />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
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