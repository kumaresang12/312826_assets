import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleListParams['status']) || undefined,
    priority: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', php_path: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_modules(filters);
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
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', php_path: '', priority: 'medium' });
      setToast('Module created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, editForm);
      setShowEditModal(false);
      setEditingModule(null);
      setToast('Module updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (mod: ModuleResponse) => {
    if (!window.confirm(`Delete module "${mod.name}"?`)) return;
    try {
      await delete_module(mod.id);
      setToast('Module deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description,
      php_path: mod.php_path,
      python_path: mod.python_path,
      status: mod.status,
      priority: mod.priority,
      test_coverage: mod.test_coverage,
      traffic_percentage: mod.traffic_percentage,
      estimated_effort_hours: mod.estimated_effort_hours,
      actual_effort_hours: mod.actual_effort_hours,
      assigned_to: mod.assigned_to
    });
    setShowEditModal(true);
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'traffic_percentage', header: 'Traffic', render: (v) => `${v}%` },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => <span title={String(v)}>{formatRelative(String(v))}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search modules..." defaultValue={filters.search || ''} onChange={e => handleSearchChange(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ModuleListParams['priority'] || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <DataTable data={modules} columns={columns} loading={loading} onView={mod => navigate(`/modules/${mod.id}`)} onEdit={openEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Module</h2><button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">PHP Path</label><input className="form-input" value={createForm.php_path} onChange={e => setCreateForm(f => ({ ...f, php_path: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Python Path</label><input className="form-input" value={createForm.python_path || ''} onChange={e => setCreateForm(f => ({ ...f, python_path: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as ModuleCreate['priority'] }))}>{MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Effort (hours)</label><input type="number" className="form-input" value={createForm.estimated_effort_hours || ''} onChange={e => setCreateForm(f => ({ ...f, estimated_effort_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={createForm.assigned_to || ''} onChange={e => setCreateForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="btn btn-icon" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} readOnly /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">PHP Path</label><input className="form-input" value={editForm.php_path || ''} onChange={e => setEditForm(f => ({ ...f, php_path: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Python Path</label><input className="form-input" value={editForm.python_path || ''} onChange={e => setEditForm(f => ({ ...f, python_path: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ModuleUpdate['priority'] }))}>{MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Test Coverage (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Traffic (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.traffic_percentage ?? ''} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Estimated Effort (hours)</label><input type="number" className="form-input" value={editForm.estimated_effort_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_effort_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Actual Effort (hours)</label><input type="number" className="form-input" value={editForm.actual_effort_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_effort_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}