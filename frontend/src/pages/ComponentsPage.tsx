import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, Phase, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

const phaseLabels: Record<Phase, string> = {
  phase_1: 'Phase 1',
  phase_2: 'Phase 2',
  phase_3: 'Phase 3',
  phase_4: 'Phase 4',
};

const statusColors: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-red',
};

const complexityColors: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-red',
};

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    phase: undefined,
    complexity: undefined,
  });
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    phase: 'phase_1',
    complexity: 'medium',
    status: 'pending',
    progress: 0,
    priority: 3,
    estimated_hours: undefined,
    angular_path: '',
    react_path: '',
    owner: '',
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_components({ ...params, page: pagination.page, page_size: pagination.page_size });
      setComponents(res.items);
      setPagination({ page: res.page, page_size: res.page_size, total: res.total, total_pages: res.total_pages });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, pagination.page]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPagination((p) => ({ ...p, page: 1 }));
    }, 300);
    setDebounce(timer);
  };

  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', phase: 'phase_1', complexity: 'medium', status: 'pending', progress: 0, priority: 3, estimated_hours: undefined, angular_path: '', react_path: '', owner: '' });
    setModalOpen(true);
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      phase: item.phase,
      complexity: item.complexity,
      status: item.status,
      progress: item.progress,
      priority: item.priority,
      estimated_hours: item.estimated_hours || undefined,
      angular_path: item.angular_path || '',
      react_path: item.react_path || '',
      owner: item.owner || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => phaseLabels[v as Phase] },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusColors[v as ComponentStatus]}`}>{v}</span> },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill ${complexityColors[v as Complexity]}`}>{v}</span> },
    {
      key: 'progress',
      header: 'Progress',
      render: (v) => {
        const num = v as number;
        const color = num < 34 ? 'red' : num < 67 ? 'yellow' : 'green';
        return (
          <div>
            <div className="progress-bar" style={{ width: '80px' }}>
              <div className={`progress-fill ${color}`} style={{ width: `${num}%` }} />
            </div>
            <div className="progress-text">{num}%</div>
          </div>
        );
      },
    },
    { key: 'priority', header: 'Priority' },
    { key: 'owner', header: 'Owner', render: (v) => v || '-' },
    { key: 'task_count', header: 'Tasks' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => navigate(`/components/${row.id}`)}>👁️</button>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData()}>🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Search name..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase || ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
            <option value="">All</option>
            {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{phaseLabels[p]}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={(e) => handleFilterChange('complexity', e.target.value)}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">Error: {error}</div> : <DataTable data={components} columns={columns} keyField="id" />}
        {!loading && !error && (
          <div className="pagination">
            <div className="pagination-info">Showing {components.length} of {pagination.total}</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={pagination.page === 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={pagination.page >= pagination.total_pages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Component' : 'New Component'}</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase <span className="required">*</span></label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as Phase })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{phaseLabels[p]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity <span className="required">*</span></label>
                <select className="form-select" value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-5)</label>
                <input className="form-input" type="number" min="1" max="5" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}