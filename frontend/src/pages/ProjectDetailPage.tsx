import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, list_modules, create_module, update_module, delete_module, list_team_members } from '../api-client';
import type { ProjectResponse, ProjectUpdate, ModuleResponse, ModuleCreate, ModuleUpdate, TeamMemberResponse } from '../types';
import { PROJECT_STATUS_OPTIONS, PROJECT_PRIORITY_OPTIONS, COMPLEXITY_OPTIONS, MODULE_STATUS_OPTIONS } from '../types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditProject, setShowEditProject] = useState(false);
  const [showAddModule, setShowAddModule] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleResponse | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectUpdate>({});
  const [moduleForm, setModuleForm] = useState<ModuleCreate>({ project_id: id || '', name: '', complexity: 'medium', estimated_hours: 8 });
  const [editModuleForm, setEditModuleForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [projectData, modulesData, teamData] = await Promise.all([
        get_project(id),
        list_modules({ project_id: id, page_size: 100 }),
        list_team_members({ is_active: true, page_size: 100 })
      ]);
      setProject(projectData);
      setModules(modulesData.items);
      setTeamMembers(teamData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEditProject = () => {
    if (!project) return;
    setProjectForm({
      name: project.name, description: project.description || '', priority: project.priority, status: project.status,
      user_count: project.user_count, complexity: project.complexity, start_date: project.start_date,
      target_completion_date: project.target_completion_date, budget_inr: project.budget_inr || undefined,
      progress_percentage: project.progress_percentage
    });
    setShowEditProject(true);
  };

  const handleUpdateProject = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, projectForm);
      setProject(updated);
      setShowEditProject(false);
      setToast('Project updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleCreateModule = async () => {
    setSaving(true);
    try {
      await create_module({ ...moduleForm, project_id: id || '' });
      setShowAddModule(false);
      setModuleForm({ project_id: id || '', name: '', complexity: 'medium', estimated_hours: 8 });
      setToast('Module created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const openEditModule = (mod: ModuleResponse) => {
    setEditingModule(mod);
    setEditModuleForm({
      name: mod.name, description: mod.description || '', complexity: mod.complexity, status: mod.status,
      estimated_hours: mod.estimated_hours, actual_hours: mod.actual_hours || undefined,
      assigned_member_id: mod.assigned_member_id, angular_components_count: mod.angular_components_count,
      react_components_count: mod.react_components_count, progress_percentage: mod.progress_percentage
    });
  };

  const handleUpdateModule = async () => {
    if (!editingModule) return;
    setSaving(true);
    try {
      await update_module(editingModule.id, editModuleForm);
      setEditingModule(null);
      setToast('Module updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDeleteModule = async (modId: string) => {
    if (!window.confirm('Delete this module?')) return;
    try { await delete_module(modId); setToast('Module deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };

  const getPriorityClass = (p: string) => p === 'P0' ? 'pill-red' : p === 'P1' ? 'pill-amber' : 'pill-blue';
  const getStatusClass = (s: string) => {
    if (s === 'completed') return 'pill-green';
    if (s === 'in_progress') return 'pill-blue';
    if (s === 'testing') return 'pill-purple';
    if (s === 'code_review') return 'pill-purple';
    if (s === 'on_hold') return 'pill-amber';
    return 'pill-gray';
  };
  const getComplexityClass = (c: string) => c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-amber' : 'pill-red';
  const getProgressClass = (p: number) => p < 34 ? 'red' : p < 67 ? 'amber' : 'green';

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!project) return <div className="error-message">Project not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/projects')}>← Back to Projects</button>
      <div className="page-header">
        <h1 className="page-title">{project.name}</h1>
        <button className="btn btn-primary" onClick={openEditProject}>Edit Project</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${getPriorityClass(project.priority)}`}>{project.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusClass(project.status)}`}>{project.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Complexity</div><div className="detail-value"><span className={`pill ${getComplexityClass(project.complexity)}`}>{project.complexity}</span></div></div>
          <div className="detail-item"><div className="detail-label">User Count</div><div className="detail-value">{project.user_count}</div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{project.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">Target Date</div><div className="detail-value">{project.target_completion_date}</div></div>
          <div className="detail-item"><div className="detail-label">Budget (INR)</div><div className="detail-value">{project.budget_inr ? `₹${project.budget_inr.toLocaleString()}` : 'N/A'}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: 80 }}><div className={`progress-fill ${getProgressClass(project.progress_percentage)}`} style={{ width: `${project.progress_percentage}%` }}></div></div>{project.progress_percentage}%</div></div></div>
        </div>
        {project.description && <div style={{ marginTop: '1rem', color: 'var(--gray-600)' }}>{project.description}</div>}
      </div>
      <div className="section-header">
        <h2 className="section-title">Modules ({modules.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAddModule(true)}>+ Add Module</button>
      </div>
      <div className="card">
        {modules.length === 0 ? (
          <div className="empty-state"><div className="empty-state-text">No modules yet</div><button className="btn btn-primary" onClick={() => setShowAddModule(true)}>Add Module</button></div>
        ) : (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Assignee</th><th>Status</th><th>Complexity</th><th>Progress</th><th>Est. Hours</th><th>Actions</th></tr></thead>
            <tbody>
              {modules.map(m => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 500 }}>{m.name}</td>
                  <td>{m.assigned_member_name || '-'}</td>
                  <td><span className={`pill ${getStatusClass(m.status)}`}>{m.status.replace('_', ' ')}</span></td>
                  <td><span className={`pill ${getComplexityClass(m.complexity)}`}>{m.complexity}</span></td>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar"><div className={`progress-fill ${getProgressClass(m.progress_percentage)}`} style={{ width: `${m.progress_percentage}%` }}></div></div><span style={{ fontSize: '0.75rem' }}>{m.progress_percentage}%</span></div></td>
                  <td>{m.estimated_hours}h</td>
                  <td className="actions-cell">
                    <button className="btn btn-icon btn-sm" onClick={() => openEditModule(m)}>✏️</button>
                    <button className="btn btn-icon btn-sm" onClick={() => handleDeleteModule(m.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditProject && (
        <div className="modal-overlay" onClick={() => setShowEditProject(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Project</h2><button className="btn btn-icon" onClick={() => setShowEditProject(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={projectForm.name || ''} onChange={e => setProjectForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={projectForm.description || ''} onChange={e => setProjectForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={projectForm.priority || ''} onChange={e => setProjectForm(f => ({ ...f, priority: e.target.value as ProjectUpdate['priority'] }))}>{PROJECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={projectForm.status || ''} onChange={e => setProjectForm(f => ({ ...f, status: e.target.value as ProjectUpdate['status'] }))}>{PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={projectForm.complexity || ''} onChange={e => setProjectForm(f => ({ ...f, complexity: e.target.value as ProjectUpdate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">User Count</label><input type="number" className="form-input" min={1} value={projectForm.user_count || ''} onChange={e => setProjectForm(f => ({ ...f, user_count: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" value={projectForm.start_date || ''} onChange={e => setProjectForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-input" value={projectForm.target_completion_date || ''} onChange={e => setProjectForm(f => ({ ...f, target_completion_date: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Progress: {projectForm.progress_percentage}%</label><input type="range" className="form-slider" min={0} max={100} value={projectForm.progress_percentage || 0} onChange={e => setProjectForm(f => ({ ...f, progress_percentage: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditProject(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateProject} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showAddModule && (
        <div className="modal-overlay" onClick={() => setShowAddModule(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Module</h2><button className="btn btn-icon" onClick={() => setShowAddModule(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={moduleForm.name} onChange={e => setModuleForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={moduleForm.description || ''} onChange={e => setModuleForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Complexity <span className="required">*</span></label><select className="form-select" value={moduleForm.complexity} onChange={e => setModuleForm(f => ({ ...f, complexity: e.target.value as ModuleCreate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Est. Hours <span className="required">*</span></label><input type="number" className="form-input" min={1} value={moduleForm.estimated_hours} onChange={e => setModuleForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={moduleForm.assigned_member_id || ''} onChange={e => setModuleForm(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={moduleForm.angular_components_count || 0} onChange={e => setModuleForm(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">React Components</label><input type="number" className="form-input" min={0} value={moduleForm.react_components_count || 0} onChange={e => setModuleForm(f => ({ ...f, react_components_count: Number(e.target.value) }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAddModule(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateModule} disabled={saving || !moduleForm.name}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editingModule && (
        <div className="modal-overlay" onClick={() => setEditingModule(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="btn btn-icon" onClick={() => setEditingModule(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input type="text" className="form-input" value={editModuleForm.name || ''} onChange={e => setEditModuleForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editModuleForm.description || ''} onChange={e => setEditModuleForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={editModuleForm.complexity || ''} onChange={e => setEditModuleForm(f => ({ ...f, complexity: e.target.value as ModuleUpdate['complexity'] }))}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editModuleForm.status || ''} onChange={e => setEditModuleForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Est. Hours</label><input type="number" className="form-input" min={1} value={editModuleForm.estimated_hours || ''} onChange={e => setEditModuleForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" min={0} value={editModuleForm.actual_hours || ''} onChange={e => setEditModuleForm(f => ({ ...f, actual_hours: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={editModuleForm.assigned_member_id || ''} onChange={e => setEditModuleForm(f => ({ ...f, assigned_member_id: e.target.value || null }))}><option value="">Unassigned</option>{teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Angular Components</label><input type="number" className="form-input" min={0} value={editModuleForm.angular_components_count || 0} onChange={e => setEditModuleForm(f => ({ ...f, angular_components_count: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">React Components</label><input type="number" className="form-input" min={0} value={editModuleForm.react_components_count || 0} onChange={e => setEditModuleForm(f => ({ ...f, react_components_count: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Progress: {editModuleForm.progress_percentage}%</label><input type="range" className="form-slider" min={0} max={100} value={editModuleForm.progress_percentage || 0} onChange={e => setEditModuleForm(f => ({ ...f, progress_percentage: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingModule(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateModule} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}