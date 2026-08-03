import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    phase: (searchParams.get('phase') as ComponentListParams['phase']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', phase: 'foundation', priority: 3 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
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

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    try {
      await create_component(form);
      setShowModal(false);
      setForm({ name: '', phase: 'foundation', priority: 3 });
      setToast('Component created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: ComponentUpdate = { ...form };
      await update_component(editing.id, updateData);
      setShowModal(false);
      setEditing(null);
      setToast('Component updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (comp: ComponentResponse, status: ComponentResponse['status']) => {
    try {
      await update_component(comp.id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (comp: ComponentResponse) => {
    setEditing(comp);
    setForm({
      name: comp.name,
      description: comp.description || '',
      angular_path: comp.angular_path || '',
      react_path: comp.react_path || '',
      phase: comp.phase,
      priority: comp.priority,
      estimated_hours: comp.estimated_hours || undefined,
      assigned_developer: comp.assigned_developer || '',
    });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', phase: 'foundation', priority: 3 });
    setShowModal(true);
  };

  const renderStars = (priority: number) => '★'.repeat(priority) + '☆'.repeat(5 - priority);

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select
        className="inline-select"
        value={row.status}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => handleStatusChange(row, e.target.value as ComponentResponse['status'])}
      >
        {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className="stars">{renderStars(Number(v))}</span> },
    { key: 'assigned_developer', header: 'Developer', render: (v) => String(v || '-') },
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${Number(v)}%` }} />
        </div>
        <span>{Number(v)}%</span>
      </div>
    )},
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-secondary" onClick={() => navigate(`/components/${row.id}`)}>View</button>
        <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.phase || ''}
          onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value as ComponentListParams['phase'] || undefined, page: 1 }))}
        >
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : components.length === 0 ? (
          <div className="empty-state">
            <p>No components found</p>
            <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
          </div>
        ) : (
          <>
            <DataTable<ComponentResponse> data={components} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">
                Showing {(filters.page! - 1) * filters.page_size! + 1} - {Math.min(filters.page! * filters.page_size!, total)} of {total}
              </div>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page! - 1 }))}
                >
                  Previous
                </button>
                <select
                  className="filter-select"
                  value={filters.page_size}
                  onChange={(e) => setFilters((f) => ({ ...f, page_size: Number(e.target.value), page: 1 }))}
                >
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button
                  className="btn btn-secondary"
                  disabled={filters.page! * filters.page_size! >= total}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page! + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ComponentCreate['phase'] })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              {editing && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as ComponentUpdate).status || editing.status} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentUpdate['status'] } as ComponentCreate)}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Priority (1-5)</label>
                <input type="number" min="1" max="5" className="form-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" min="0" className="form-input" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              {editing && (
                <>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input type="number" min="0" className="form-input" value={(form as ComponentUpdate).actual_hours || ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined } as ComponentCreate)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rollout Percentage</label>
                    <input type="number" min="0" max="100" className="form-input" value={(form as ComponentUpdate).rollout_percentage || ''} onChange={(e) => setForm({ ...form, rollout_percentage: e.target.value ? Number(e.target.value) : undefined } as ComponentCreate)} />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Assigned Developer</label>
                <input className="form-input" value={form.assigned_developer || ''} onChange={(e) => setForm({ ...form, assigned_developer: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>
                {editing ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}