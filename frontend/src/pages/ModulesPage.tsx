import { useState, useEffect } from 'react';
import { list_modules, create_module, update_module, delete_module, list_projects, list_team_members } from '../api-client';
import type { ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ProjectResponse, TeamMemberResponse } from '../types';
import { COMPLEXITY_OPTIONS, MODULE_STATUS_OPTIONS } from '../types';

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModuleListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [formData, setFormData] = useState<ModuleCreate>({ project_id: '', name: '', complexity: 'medium', estimated_hours: 8 });
  const [editFormData, setEditFormData] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadModules = async (params: ModuleListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_modules(params);
      setModules(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadRelated = async () => {
    try {
      const [pData, tData] = await Promise.all([
        list_projects({ page_size: 100 }),
        list_team_members({ is_active: true, page_size: 100 })
      ]);
      setProjects(pData.items);
      setTeamMembers(tData.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadModules(filters); }, [filters]);
  useEffect(() => { loadRelated(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_module(formData);
      setShowModal(false);
      setFormData({ project_id: '', name: '', complexity: 'medium', estimated_hours: 8 });
      setToast('Module created');
      loadModules(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const openEditModal = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditFormData({
      name: mod.name, description: mod.description || '', complexity: mod.complexity, status: mod.status,
      estimated_hours: mod.estimated_hours, actual_hours: mod.actual_hours || undefined,
      assigned_member_id: mod.assigned_member_id, angular_components_count: mod.angular_components_count,
      react_components_count: mod.react_components_count, progress_percentage: mod.progress_percentage
    });
  };

  const handleUpdate = async () => {
    if (!editingModule) return;
    setSaving(true);
    try {
      await update_module(editingModule.id, editFormData);
      setEditingModule(null);
      setToast('Module updated');
      loadModules(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this module?')) return;
    try { await delete_module(id); setToast('Module deleted'); loadModules(filters); }
    catch (e) { setToast((e as Error).message); }
  };

  const getStatusClass = (s: string) => {
    if (s === 'completed') return 'pill-green';
    if (s === 'in_progress') return 'pill-blue';
    if (s === 'code_review' || s === 'testing') return 'pill-purple';
    return 'pill-gray';
  };
  const getComplexityClass = (c: string) => c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-amber' : 'pill-red';
  const getProgressClass = (p: number) => p < 34 ? 'red' : p < 67 ? 'amber' : 'green';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Modules</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search modules..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.project_id || ''} onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ModuleListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={e => setFilters(f => ({ ...f, complexity: e.target.value as ModuleListParams['complexity'] || undefined, page: 1 }))}>
          <option value="">All Complexity</option>
          {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : modules.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">🧩</div><div className="empty-state-text">No modules found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Module</button></div>
        ) : (
          <>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Project</th><th>Assignee</th><th>Status</th><th>Complexity</th><th>Progress</th><th>Est. Hours</th><th>Actions</th></tr></thead>
              <tbody>
                {modules.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 500 }}>{m.name}</td>
                    <td>{m.project_name}</td>
                    <td>{m.assigned_member_name || '-'}</td>
                    <td><span className={`pill ${getStatusClass(m.status)}`}>{m.status.replace('_', ' ')}</span></td>
                    <td><span className={`pill ${getComplexityClass(m.complexity)}`}>{m.complexity}</span></td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar"><div className={`progress-fill ${getProgressClass(m.progress_percentage)}`} style={{ width: `${m.progress_percentage}%` }}></div></div><span style={{ fontSize: '0.75rem' }}>{m.progress_percentage}%</span></div></td>
                    <td>{m.estimated_hours}h</td>
                    <td className="actions-cell">
                      <button className="btn btn-icon btn-sm" onClick={() => openEditModal(m)}>✏️</button>
                      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(m.id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {Math.ceil(total / 20)}</span>
              <button className="pagination-btn" disabled={page >= Math.ceil(total / 20)} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Module</h2><button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Project <span className="required">*</span></label><select className="form-select" value={formData.project_id} onChange={e => setFormData(f => ({ ...f, project_id: e.target.value }))}><option value="">Select project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Complexity <span className="required">*</span></label><select className="form-select" value={formData.complexity} onChange={e => setFormData(f => ({ ...f, complexity: e.target.value as ModuleCreate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Est. Hours <span className="required">*</span></label><input type="number" className="form-input" min={1} value={formData.estimated_hours} onChange={e => setFormData(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={formData.assigned_member_id || ''} onChange={e => setFormData(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={formData.angular_components_count || 0} onChange={e => setFormData(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">React Components</label><input type="number" className="form-input" min={0} value={formData.react_components_count || 0} onChange={e => setFormData(f => ({ ...f, react_components_count: Number(e.target.value) }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving || !formData.project_id || !formData.name}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="btn btn-icon" onClick={() => setEditingModule(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={editFormData.name || ''} onChange={e => setEditFormData(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editFormData.description || ''} onChange={e => setEditFormData(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={editFormData.complexity || ''} onChange={e => setEditFormData(f => ({ ...f, complexity: e.target.value as ModuleUpdate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editFormData.status || ''} onChange={e => setEditFormData(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Est. Hours</label><input type="number" className="form-input" min={1} value={editFormData.estimated_hours || ''} onChange={e => setEditFormData(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" min={0} value={editFormData.actual_hours || ''} onChange={e => setEditFormData(f => ({ ...f, actual_hours: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={editFormData.assigned_member_id || ''} onChange={e => setEditFormData(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={editFormData.angular_components_count || 0} onChange={e => setEditFormData(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">React Components</label><input type="number" className="form-input" min={0} value={editFormData.react_components_count || 0} onChange={e => setEditFormData(f => ({ ...f, react_components_count: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Progress: {editFormData.progress_percentage}%</label><input type="range" className="form-slider" min={0} max={100} value={editFormData.progress_percentage || 0} onChange={e => setEditFormData(f => ({ ...f, progress_percentage: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}