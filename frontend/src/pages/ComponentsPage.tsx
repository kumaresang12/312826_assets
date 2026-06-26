import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus } from '../types';
import { COMPONENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComponentListParams>({
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    search: ''
  });
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', priority: 3 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setComponents(data.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadComponents(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
    }, 300);
    setDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditingComponent(null);
    setForm({ name: '', angular_path: '', priority: 3, status: 'pending' });
    setShowModal(true);
  };
  const openEditModal = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({
      name: comp.name,
      description: comp.description,
      angular_path: comp.angular_path,
      react_path: comp.react_path,
      priority: comp.priority,
      status: comp.status,
      estimated_hours: comp.estimated_hours,
      target_week: comp.target_week
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingComponent) {
        const updated = await update_component(editingComponent.id, form as ComponentUpdate);
        setComponents(prev => prev.map(c => c.id === updated.id ? updated : c));
        showToast('Component updated', 'success');
      } else {
        const created = await create_component(form);
        setComponents(prev => [created, ...prev]);
        showToast('Component created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(prev => prev.filter(c => c.id !== id));
      showToast('Component deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'testing': return 'pill pill-yellow';
      case 'completed': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as string)}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`priority-badge priority-${v}`}>{String(v)}</span> },
    { key: 'target_week', header: 'Week', render: (v) => v ? `Week ${v}` : '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v ? `${v}h` : '-' },
    { key: 'actual_hours', header: 'Actual', render: (v) => v ? `${v}h` : '-' },
    { key: 'task_count', header: 'Tasks', render: (_, row) => `${row.completed_task_count}/${row.task_count}` },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as ComponentStatus || undefined }))}
        >
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={components}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/components/${row.id}`)}
          emptyMessage="No components found"
        />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Angular Path <span className="required">*</span></label>
                    <input type="text" className="form-input" value={form.angular_path} onChange={e => setForm({ ...form, angular_path: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">React Path</label>
                    <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority <span className="required">*</span></label>
                    <select className="form-input" value={form.priority} onChange={e => setForm({ ...form, priority: Number(e.target.value) })}>
                      {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>{p} {p === 1 ? '(Highest)' : p === 5 ? '(Lowest)' : ''}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input type="number" min="0" step="0.5" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Week (1-8)</label>
                    <input type="number" min="1" max="8" className="form-input" value={form.target_week || ''} onChange={e => setForm({ ...form, target_week: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}