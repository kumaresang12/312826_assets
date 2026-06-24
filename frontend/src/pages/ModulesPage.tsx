import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, Priority } from '../types';
import { MODULE_STATUS_OPTIONS, PRIORITY_OPTIONS, SOURCE_LANGUAGE_OPTIONS, TARGET_LANGUAGE_OPTIONS } from '../types';

export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    has_ai_features: searchParams.get('has_ai_features') === 'true' ? true : undefined,
    page: 1,
    page_size: 20
  });
  const [selectedPriority, setSelectedPriority] = useState<Priority | ''>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [createForm, setCreateForm] = useState<ModuleCreate>({
    name: '',
    source_language: 'java',
    target_language: 'python',
    priority: 'medium'
  });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadModules = async (params: ModuleListParams, priorityFilter?: Priority | '') => {
    setLoading(true);
    try {
      const data = await list_modules(params);
      let items = data.items;
      if (priorityFilter) {
        items = items.filter(m => m.priority === priorityFilter);
      }
      setModules(items);
      setTotal(priorityFilter ? items.length : data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules(filters, selectedPriority);
  }, [filters, selectedPriority]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    try {
      await create_module(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', source_language: 'java', target_language: 'python', priority: 'medium' });
      setToast('Module created successfully');
      loadModules(filters, selectedPriority);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditForm({
      description: mod.description || '',
      source_path: mod.source_path || '',
      target_path: mod.target_path || '',
      status: mod.status,
      progress_percent: mod.progress_percent,
      has_ai_features: mod.has_ai_features,
      ai_capabilities: mod.ai_capabilities || '',
      priority: mod.priority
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
      loadModules(filters, selectedPriority);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this module?')) return;
    try {
      await delete_module(id);
      setToast('Module deleted successfully');
      loadModules(filters, selectedPriority);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className="progress-fill" style={{ width: `${v}%` }} />
        </div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'has_ai_features', header: 'AI', render: (v) => v ? '✓' : '—' },
    { key: 'source_language', header: 'Source' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search modules..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={selectedPriority}
          onChange={e => setSelectedPriority(e.target.value as Priority | '')}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={filters.has_ai_features || false}
            onChange={e => setFilters(f => ({ ...f, has_ai_features: e.target.checked || undefined, page: 1 }))}
          />
          AI Features
        </label>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading modules...</div> : (
        <div className="card">
          <DataTable
            data={modules}
            columns={columns}
            onRowClick={row => navigate(`/modules/${row.id}`)}
            actions={row => (
              <>
                <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          {total > filters.page_size! && (
            <div className="pagination">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
              <span>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
              <button className="btn btn-secondary" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Module</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Source Language *</label>
              <select className="form-select" value={createForm.source_language} onChange={e => setCreateForm(f => ({ ...f, source_language: e.target.value as 'java' }))}>
                {SOURCE_LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Target Language *</label>
              <select className="form-select" value={createForm.target_language} onChange={e => setCreateForm(f => ({ ...f, target_language: e.target.value as 'python' }))}>
                {TARGET_LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Source Path</label>
              <input className="form-input" value={createForm.source_path || ''} onChange={e => setCreateForm(f => ({ ...f, source_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Path</label>
              <input className="form-input" value={createForm.target_path || ''} onChange={e => setCreateForm(f => ({ ...f, target_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={createForm.has_ai_features || false} onChange={e => setCreateForm(f => ({ ...f, has_ai_features: e.target.checked }))} />
                Has AI Features
              </label>
            </div>
            {createForm.has_ai_features && (
              <div className="form-group">
                <label className="form-label">AI Capabilities</label>
                <textarea className="form-textarea" value={createForm.ai_capabilities || ''} onChange={e => setCreateForm(f => ({ ...f, ai_capabilities: e.target.value }))} />
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingModule && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={editingModule.name} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Progress (%) *</label>
              <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Source Path</label>
              <input className="form-input" value={editForm.source_path || ''} onChange={e => setEditForm(f => ({ ...f, source_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Path</label>
              <input className="form-input" value={editForm.target_path || ''} onChange={e => setEditForm(f => ({ ...f, target_path: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={editForm.has_ai_features || false} onChange={e => setEditForm(f => ({ ...f, has_ai_features: e.target.checked }))} />
                Has AI Features
              </label>
            </div>
            {editForm.has_ai_features && (
              <div className="form-group">
                <label className="form-label">AI Capabilities</label>
                <textarea className="form-textarea" value={editForm.ai_capabilities || ''} onChange={e => setEditForm(f => ({ ...f, ai_capabilities: e.target.value }))} />
              </div>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}