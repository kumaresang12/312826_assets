import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentListParams, ComponentCreate, ComponentUpdate, Complexity, Status, SortByComponent, Order } from '../types';
import { COMPLEXITY_OPTIONS, STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as Status) || undefined,
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    complexity: (searchParams.get('complexity') as Complexity) || undefined,
    sort_by: 'wave',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [createForm, setCreateForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    angular_path: '',
    react_path: '',
    wave: 1,
    complexity: 'low',
    dependencies: [],
    notes: ''
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const handleSort = (key: keyof ComponentResponse) => {
    const sortKey = key as SortByComponent;
    if (['name', 'wave', 'complexity', 'status', 'created_at'].includes(sortKey)) {
      setFilters(f => ({
        ...f,
        sort_by: sortKey,
        order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc'
      }));
    }
  };
  const handleCreate = async () => {
    try {
      await create_component({
        ...createForm,
        dependencies: createForm.dependencies?.length ? createForm.dependencies : []
      });
      setShowCreate(false);
      setCreateForm({ name: '', description: '', angular_path: '', react_path: '', wave: 1, complexity: 'low', dependencies: [], notes: '' });
      loadData(filters);
      setToast('Component created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_component(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      loadData(filters);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ComponentResponse, newStatus: Status) => {
    try {
      await update_component(item.id, { status: newStatus });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'wave', header: 'Wave', sortable: true, render: (v) => <span className={`wave-badge wave-${v}`}>Wave {String(v)}</span> },
    { key: 'complexity', header: 'Complexity', sortable: true, render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', sortable: true, render: (v, row) => (
      <select
        className={`status-select pill-${v}`}
        value={String(v)}
        onChange={(e) => handleStatusChange(row, e.target.value as Status)}
      >
        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'test_coverage', header: 'Coverage', render: (v) => {
      const val = Number(v) || 0;
      const color = val >= 80 ? 'green' : val >= 60 ? 'yellow' : 'red';
      return (
        <div style={{ width: '80px' }}>
          <div style={{ fontSize: '0.75rem', marginBottom: '2px' }}>{val.toFixed(0)}%</div>
          <div className="progress-bar"><div className={`progress-fill progress-${color}`} style={{ width: `${val}%` }} /></div>
        </div>
      );
    }},
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              placeholder="Search components..."
              defaultValue={filters.search}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as Status || undefined, page: 1 }))}>
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Wave</label>
            <select value={filters.wave || ''} onChange={(e) => setFilters(f => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
              <option value="">All Waves</option>
              {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Complexity</label>
            <select value={filters.complexity || ''} onChange={(e) => setFilters(f => ({ ...f, complexity: e.target.value as Complexity || undefined, page: 1 }))}>
              <option value="">All Complexity</option>
              {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>{error}</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No components found</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>Add your first component</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onSort={handleSort}
              sortBy={filters.sort_by as keyof ComponentResponse}
              sortOrder={filters.order as Order}
              actions={(row) => (
                <>
                  <button className="btn btn-icon" onClick={() => navigate(`/components/${row.id}`)} title="View">👁️</button>
                  <button className="btn btn-icon" onClick={() => { setEditItem(row); setEditForm({ name: row.name, description: row.description, react_path: row.react_path, wave: row.wave, complexity: row.complexity, status: row.status, test_coverage: row.test_coverage, dependencies: row.dependencies, notes: row.notes }); }} title="Edit">✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const page = i + 1;
                  return <button key={page} className={`page-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
                })}
                <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
        <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total: {total} components</div>
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Component</h2>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Angular Path *</label>
              <input className="form-input" value={createForm.angular_path} onChange={e => setCreateForm(f => ({ ...f, angular_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={createForm.react_path} onChange={e => setCreateForm(f => ({ ...f, react_path: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Wave *</label>
                <select className="form-input" value={createForm.wave} onChange={e => setCreateForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select className="form-input" value={createForm.complexity} onChange={e => setCreateForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Dependencies (comma-separated)</label>
              <input className="form-input" value={createForm.dependencies?.join(', ')} onChange={e => setCreateForm(f => ({ ...f, dependencies: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input" value={createForm.notes} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || !createForm.angular_path}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={editForm.react_path || ''} onChange={e => setEditForm(f => ({ ...f, react_path: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Wave *</label>
                <select className="form-input" value={editForm.wave || 1} onChange={e => setEditForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {[1, 2, 3, 4].map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select className="form-input" value={editForm.complexity || 'low'} onChange={e => setEditForm(f => ({ ...f, complexity: e.target.value as Complexity }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select className="form-input" value={editForm.status || 'pending'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage || 0} onChange={e => setEditForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Dependencies (comma-separated)</label>
              <input className="form-input" value={editForm.dependencies?.join(', ') || ''} onChange={e => setEditForm(f => ({ ...f, dependencies: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}