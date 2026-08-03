import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'migrated': return 'pill pill-yellow';
    case 'verified': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};
const complexityPillClass = (c: string) => {
  switch (c) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    phase: undefined,
    complexity: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    status: 'pending',
    phase: 'phase_1',
    complexity: 'low',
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
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300));
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', status: 'pending', phase: 'phase_1', complexity: 'low' });
    setShowModal(true);
  };
  const openEditModal = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path,
      react_path: item.react_path || undefined,
      status: item.status,
      phase: item.phase,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours ?? undefined,
      assignee: item.assignee || undefined,
      notes: item.notes || undefined,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form, actual_hours: (form as ComponentUpdate).actual_hours };
        const updated = await update_component(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Component created');
      }
      setShowModal(false);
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
  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={() => navigate(`/components/${row.id}`)}>{row.name}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as string)}>{v}</span> },
    { key: 'phase', header: 'Phase', render: (v) => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={complexityPillClass(v as string)}>{v}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v ?? '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => v ?? '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value as ComponentListParams['phase'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" value={filters.complexity || ''} onChange={(e) => setFilters((f) => ({ ...f, complexity: e.target.value as ComponentListParams['complexity'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '16px' }}>Error: {error}</div>}
      <div className="table-container">
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              keyExtractor={(row) => row.id}
              actions={(row) => (
                <>
                  <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                  <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
                </>
              )}
            />
            {items.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {items.length} of {total} components</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <span style={{ padding: '0 12px', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                  <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Path <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.angular_path} onChange={(e) => setForm((f) => ({ ...f, angular_path: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={(e) => setForm((f) => ({ ...f, react_path: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ComponentCreate['status'] }))}>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phase <span className="required">*</span></label>
                    <select className="form-select" required value={form.phase} onChange={(e) => setForm((f) => ({ ...f, phase: e.target.value as ComponentCreate['phase'] }))}>
                      {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Complexity <span className="required">*</span></label>
                    <select className="form-select" required value={form.complexity} onChange={(e) => setForm((f) => ({ ...f, complexity: e.target.value as ComponentCreate['complexity'] }))}>
                      {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours || ''} onChange={(e) => setForm((f) => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input type="number" className="form-input" min="0" step="0.5" value={(form as ComponentUpdate).actual_hours || ''} onChange={(e) => setForm((f) => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" value={form.assignee || ''} onChange={(e) => setForm((f) => ({ ...f, assignee: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}