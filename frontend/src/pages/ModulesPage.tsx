import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_modules, create_module, update_module, delete_module } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleStatus, ModulePhase, Priority } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PHASE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const phaseLabels: Record<ModulePhase, string> = { foundation: 'Phase 1', core_features: 'Phase 2', advanced_features: 'Phase 3', optimization: 'Phase 4' };
const statusColors: Record<ModuleStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<Priority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
export default function ModulesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ModuleResponse | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ModuleStatus) || undefined,
    phase: (searchParams.get('phase') as ModulePhase) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
  });
  const [createForm, setCreateForm] = useState<ModuleCreate>({ name: '', phase: 'foundation', priority: 'medium' });
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    try {
      const res = await list_modules(params);
      setModules(res.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadModules(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setSearchParams(p => { val ? p.set('search', val) : p.delete('search'); return p; });
    }, 300));
  };
  const handleFilterChange = (key: keyof ModuleListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val || undefined }));
    setSearchParams(p => { val ? p.set(key, val) : p.delete(key); return p; });
  };
  const handleCreate = async () => {
    try {
      await create_module(createForm);
      showToast('Module created');
      setShowCreate(false);
      setCreateForm({ name: '', phase: 'foundation', priority: 'medium' });
      loadModules(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_module(editItem.id, editForm);
      showToast('Module updated');
      setEditItem(null);
      loadModules(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try {
      await delete_module(id);
      showToast('Module deleted');
      loadModules(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (m: ModuleResponse) => {
    setEditItem(m);
    setEditForm({ name: m.name, description: m.description || '', phase: m.phase, status: m.status, priority: m.priority, progress: m.progress, estimated_hours: m.estimated_hours || undefined, actual_hours: m.actual_hours, target_start_date: m.target_start_date || '', target_end_date: m.target_end_date || '', notes: m.notes || '' });
  };
  const columns: Column<ModuleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (_, r) => phaseLabels[r.phase] },
    { key: 'status', header: 'Status', render: (_, r) => <span className={`pill ${statusColors[r.status]}`}>{r.status.replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (_, r) => <span className={`pill ${priorityColors[r.priority]}`}>{r.priority}</span> },
    { key: 'progress', header: 'Progress', render: (_, r) => {
      const cls = r.progress < 25 ? 'low' : r.progress < 75 ? 'mid' : 'high';
      return <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '80px' }}><div className={`progress-fill ${cls}`} style={{ width: `${r.progress}%` }} /></div><span>{r.progress}%</span></div>;
    }},
    { key: 'estimated_hours', header: 'Est. Hours', render: (_, r) => r.estimated_hours ?? '-' },
    { key: 'target_end_date', header: 'Target End', render: (_, r) => r.target_end_date || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Module</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.phase || ''} onChange={e => handleFilterChange('phase', e.target.value)}>
          <option value="">All Phases</option>
          {MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{phaseLabels[p]}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={modules} columns={columns} onRowClick={m => navigate(`/modules/${m.id}`)} actions={m => (
            <div className="actions">
              <button className="btn-icon" onClick={() => openEdit(m)}>✏️</button>
              <button className="btn-icon danger" onClick={() => handleDelete(m.id)}>🗑️</button>
            </div>
          )} />
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Create Module</span><button className="btn-icon" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Phase</label><select className="form-select" value={createForm.phase} onChange={e => setCreateForm({ ...createForm, phase: e.target.value as ModulePhase })}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{phaseLabels[p]}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={createForm.priority} onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={createForm.estimated_hours || ''} onChange={e => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Target Start</label><input type="date" className="form-input" value={createForm.target_start_date || ''} onChange={e => setCreateForm({ ...createForm, target_start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Target End</label><input type="date" className="form-input" value={createForm.target_end_date || ''} onChange={e => setCreateForm({ ...createForm, target_end_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Module</span><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Phase</label><select className="form-select" value={editForm.phase || ''} onChange={e => setEditForm({ ...editForm, phase: e.target.value as ModulePhase })}>{MODULE_PHASE_OPTIONS.map(p => <option key={p} value={p}>{phaseLabels[p]}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Progress (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.progress ?? ''} onChange={e => setEditForm({ ...editForm, progress: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Target Start</label><input type="date" className="form-input" value={editForm.target_start_date || ''} onChange={e => setEditForm({ ...editForm, target_start_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Target End</label><input type="date" className="form-input" value={editForm.target_end_date || ''} onChange={e => setEditForm({ ...editForm, target_end_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}