import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, Status, Wave, Priority } from '../types';
import { STATUS_OPTIONS, WAVE_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    wave: undefined
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    wave: 'wave_1',
    story_points: 1,
    status: 'pending',
    priority: 'medium',
    rollout_percentage: 0
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ name: '', wave: 'wave_1', story_points: 1, status: 'pending', priority: 'medium', rollout_percentage: 0 });
    setModalOpen(true);
  };
  const openEditModal = (item: ComponentResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      wave: item.wave,
      status: item.status,
      story_points: item.story_points,
      priority: item.priority,
      assignee: item.assignee || undefined,
      angular_path: item.angular_path || undefined,
      react_path: item.react_path || undefined,
      rollout_percentage: item.rollout_percentage
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingItem) {
        const updated = await update_component(editingItem.id, form as ComponentUpdate);
        setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setComponents(prev => [...prev, created]);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'story_points', header: 'Story Points' },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'rollout_percentage', header: 'Rollout', render: v => (
      <div className="progress-container">
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }} />
        </div>
        <span className="progress-label">{v}%</span>
      </div>
    )},
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as Status) || undefined }))}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.wave || ''}
          onChange={e => setFilters(f => ({ ...f, wave: (e.target.value as Wave) || undefined }))}
        >
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading components...</div>
      ) : (
        <DataTable
          data={components}
          columns={columns}
          emptyMessage="No components found. Add your first migration component."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)} title="View">👁️</button>
              <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Component' : 'New Component'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as Wave })}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Status })}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Story Points</label>
                <input type="number" className="form-input" min="1" max="100" value={form.story_points} onChange={e => setForm({ ...form, story_points: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="range" className="range-input" min="0" max="100" value={form.rollout_percentage || 0} onChange={e => setForm({ ...form, rollout_percentage: Number(e.target.value) })} />
                <div className="range-value">{form.rollout_percentage || 0}%</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}