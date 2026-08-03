import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, PHASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', component_type: 'presentational', phase: 1, status: 'pending' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components({ ...params, page, page_size: pageSize });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', component_type: 'presentational', phase: 1, status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description ?? undefined,
      component_type: item.component_type,
      phase: item.phase,
      status: item.status,
      angular_path: item.angular_path ?? undefined,
      react_path: item.react_path ?? undefined,
      test_coverage: item.test_coverage ?? undefined,
      assignee: item.assignee ?? undefined,
      notes: item.notes ?? undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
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
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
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
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'test_coverage', header: 'Coverage', render: (v) => (v !== null && v !== undefined ? `${v}%` : '-') },
    { key: 'assignee', header: 'Assignee', render: (v) => v ?? '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => formatDate(String(v)) },
  ];
  const totalPages = Math.ceil(total / pageSize);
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
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" value={filters.status ?? ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase ?? ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
          <option value="">All Phases</option>
          {PHASE_OPTIONS.map((p) => <option key={p} value={p}>Phase {p}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type ?? ''} onChange={(e) => handleFilterChange('component_type', e.target.value)}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No components found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Component</button>
          </div>
        ) : (
          <>
            <DataTable<Component>
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/components/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Type</label>
              <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as typeof form.component_type })}>
                {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Phase</label>
              <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                {PHASE_OPTIONS.map((p) => <option key={p} value={p}>Phase {p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status ?? 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Angular Path</label>
              <input className="form-input" value={form.angular_path ?? ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">React Path</label>
              <input className="form-input" value={form.react_path ?? ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input type="number" className="form-input" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <input className="form-input" value={form.assignee ?? ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}