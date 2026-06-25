import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { MODULE_STATUS_OPTIONS, COMPLEXITY_OPTIONS, FRAMEWORK_OPTIONS } from '../types';
import type { ModuleResponse, ModuleListParams, ModuleCreate, ModuleUpdate, ModuleStatus, Complexity, Framework } from '../types';

export default function ModulesPage() {
  const navigate = useNavigate();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', complexity: 'medium', priority: 5 });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof ModuleListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleCreate = async () => {
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', complexity: 'medium', priority: 5 });
      setToast('Module created successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      name: mod.name,
      description: mod.description || '',
      complexity: mod.complexity,
      priority: mod.priority,
      status: mod.status,
      framework: mod.framework,
      progress_percent: mod.progress_percent,
      estimated_hours: mod.estimated_hours || undefined,
      actual_hours: mod.actual_hours || undefined,
      dependencies: mod.dependencies,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingModule) return;
    try {
      await update_module(editingModule.id, editForm);
      setShowEditModal(false);
      setEditingModule(null);
      setToast('Module updated successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted successfully');
      loadModules(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: ModuleStatus) => {
    switch (status) {
      case 'pending': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'completed': return 'pill pill-green';
      case 'blocked': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const getComplexityPillClass = (complexity: Complexity) => {
    switch (complexity) {
      case 'low': return 'pill pill-green';
      case 'medium': return 'pill pill-yellow';
      case 'high': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const getFrameworkPillClass = (framework: Framework) => {
    switch (framework) {
      case 'angular': return 'pill pill-red';
      case 'react': return 'pill pill-blue';
      case 'hybrid': return 'pill pill-purple';
      default: return 'pill pill-gray';
    }
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'complexity', header: 'Complexity', render: (v) => <span className={getComplexityPillClass(v as Complexity)}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as ModuleStatus)}>{(v as string).replace('_', ' ')}</span> },
    { key: 'framework', header: 'Framework', render: (v) => <span className={getFrameworkPillClass(v as Framework)}>{v as string}</span> },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (v) => (
        <div>
          <div className="progress-bar" style={{ width: '100px' }}>
            <div className="progress-fill" style={{ width: `${v}%` }}></div>
          </div>
          <div className="progress-text">{v}%</div>
        </div>
      ),
    },
    { key: 'priority', header: 'Priority' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => (v !== null ? String(v) : '-') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/modules/${row.id}`)}>View</button>
          <button className="btn btn-icon" onClick={() => handleEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search by name..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('complexity', e.target.value)}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('framework', e.target.value)}>
            <option value="">All</option>
            {FRAMEWORK_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable data={modules} columns={columns} keyField="id" />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Module</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={createForm.complexity} onChange={(e) => setCreateForm({ ...createForm, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority (1-10)</label>
                <input type="number" className="form-input" min="1" max="10" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="1" value={createForm.estimated_hours || ''} onChange={(e) => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies (comma-separated)</label>
                <input type="text" className="form-input" value={createForm.dependencies?.join(', ') || ''} onChange={(e) => setCreateForm({ ...createForm, dependencies: e.target.value ? e.target.value.split(',').map((s) => s.trim()) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-10)</label>
                <input type="number" className="form-input" min="1" max="10" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Framework</label>
                <select className="form-select" value={editForm.framework} onChange={(e) => setEditForm({ ...editForm, framework: e.target.value as Framework })}>
                  {FRAMEWORK_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm({ ...editForm, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="1" value={editForm.estimated_hours || ''} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" value={editForm.actual_hours || ''} onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies (comma-separated)</label>
                <input type="text" className="form-input" value={editForm.dependencies?.join(', ') || ''} onChange={(e) => setEditForm({ ...editForm, dependencies: e.target.value ? e.target.value.split(',').map((s) => s.trim()) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}