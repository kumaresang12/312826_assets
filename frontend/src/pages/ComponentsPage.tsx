import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, ComponentStatus, ComponentComplexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    complexity: undefined,
    phase: undefined,
    assignee_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', angular_path: '', complexity: 'simple', phase: 1 });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadTeamMembers(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', angular_path: '', complexity: 'simple', phase: 1, status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || undefined,
      angular_path: item.angular_path,
      react_path: item.react_path || undefined,
      complexity: item.complexity,
      status: item.status,
      phase: item.phase,
      assignee_id: item.assignee_id || undefined,
      test_coverage: item.test_coverage ?? undefined,
      notes: item.notes || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setItems((prev) => [created, ...prev]);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: Component, status: ComponentStatus) => {
    try {
      const updated = await update_component(item.id, { status });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'angular_path', header: 'Angular Path' },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => handleStatusChange(row, e.target.value as ComponentStatus)}>
        {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'phase', header: 'Phase', render: (v) => <span>Phase {String(v)}</span> },
    { key: 'assignee_name', header: 'Assignee', render: (v) => String(v || 'Unassigned') },
    { key: 'test_coverage', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as ComponentStatus) || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={(e) => setFilters((f) => ({ ...f, complexity: (e.target.value as ComponentComplexity) || undefined, page: 1 }))}>
          <option value="">All Complexity</option>
          {COMPONENT_COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters((f) => ({ ...f, phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>Phase {p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/components/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path *</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm((f) => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm((f) => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity *</label>
                <select className="form-select" value={form.complexity} onChange={(e) => setForm((f) => ({ ...f, complexity: e.target.value as ComponentComplexity }))}>
                  {COMPONENT_COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase *</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm((f) => ({ ...f, phase: Number(e.target.value) }))}>
                  {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value || undefined }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.test_coverage ?? ''} onChange={(e) => setForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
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