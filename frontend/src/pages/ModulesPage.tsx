import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, Priority } from '../types';
import { MODULE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    priority: undefined,
    phase: undefined,
    sort_by: 'priority',
    order: 'asc',
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<ModuleCreate>({
    name: '',
    description: '',
    priority: 'P1',
    phase: 1,
    estimated_weeks: 4,
    angular_loc: undefined,
    test_coverage_target: 80,
  });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timer);
  };
  const handleSort = (key: keyof ModuleResponse) => {
    const sortKey = key as ModuleListParams['sort_by'];
    if (!['name', 'priority', 'progress', 'created_at'].includes(key as string)) return;
    setFilters(f => ({
      ...f,
      sort_by: sortKey,
      order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };
  const handleCreate = async () => {
    try {
      await create_module(form);
      setShowModal(false);
      setForm({ name: '', description: '', priority: 'P1', phase: 1, estimated_weeks: 4, test_coverage_target: 80 });
      setToast('Module created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, editForm);
      setEditingModule(null);
      setToast('Module updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (id: string, status: ModuleStatus) => {
    try {
      await update_module(id, { status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description || '',
      priority: mod.priority,
      phase: mod.phase,
      status: mod.status,
      progress: mod.progress,
      estimated_weeks: mod.estimated_weeks,
      angular_loc: mod.angular_loc || undefined,
      react_loc: mod.react_loc || undefined,
      test_coverage_actual: mod.test_coverage_actual || undefined,
      test_coverage_target: mod.test_coverage_target,
    });
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-green' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const getStatusPill = (status: ModuleStatus, id: string) => {
    const colors: Record<ModuleStatus, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-purple', completed: 'pill-green', blocked: 'pill-red'
    };
    return (
      <div className="status-dropdown">
        <span className={`pill ${colors[status]}`} onClick={() => setStatusDropdown(statusDropdown === id ? null : id)} style={{ cursor: 'pointer' }}>
          {status.replace('_', ' ')}
        </span>
        {statusDropdown === id && (
          <div className="status-dropdown-menu">
            {MODULE_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'priority', header: 'Priority', sortable: true, render: (_, row) => getPriorityPill(row.priority) },
    { key: 'phase', header: 'Phase', render: (v) => `Phase ${v}` },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status, row.id) },
    { key: 'progress', header: 'Progress', sortable: true, render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }} />
        </div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'estimated_weeks', header: 'Est. Weeks' },
    { key: 'test_coverage_actual', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => navigate(`/modules/${row.id}`)} title="View">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search modules..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={(e) => setFilters(f => ({ ...f, phase: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}>
          <option value="">All Phases</option>
          {[1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
        </select>
      </div>
      <DataTable data={modules} columns={columns} loading={loading} onSort={handleSort} sortBy={filters.sort_by as keyof ModuleResponse} sortOrder={filters.order} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Module</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>×</button>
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
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Weeks</label>
                <input type="number" className="form-input" min={1} max={52} value={form.estimated_weeks} onChange={(e) => setForm({ ...form, estimated_weeks: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular LOC</label>
                <input type="number" className="form-input" min={0} value={form.angular_loc || ''} onChange={(e) => setForm({ ...form, angular_loc: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage Target (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.test_coverage_target || ''} onChange={(e) => setForm({ ...form, test_coverage_target: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setEditingModule(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress || ''} onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Weeks</label>
                <input type="number" className="form-input" min={1} max={52} value={editForm.estimated_weeks || ''} onChange={(e) => setEditForm({ ...editForm, estimated_weeks: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular LOC</label>
                <input type="number" className="form-input" min={0} value={editForm.angular_loc || ''} onChange={(e) => setEditForm({ ...editForm, angular_loc: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">React LOC</label>
                <input type="number" className="form-input" min={0} value={editForm.react_loc || ''} onChange={(e) => setEditForm({ ...editForm, react_loc: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage Actual (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage_actual || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_actual: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage Target (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage_target || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_target: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}