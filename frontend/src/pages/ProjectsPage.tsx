import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS, PROJECT_PRIORITY_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: (searchParams.get('status') as ProjectListParams['status']) || undefined,
    priority: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [formData, setFormData] = useState<ProjectCreate>({
    name: '',
    description: '',
    priority: 'P1',
    user_count: 1,
    complexity: 'medium',
    start_date: new Date().toISOString().split('T')[0],
    target_completion_date: ''
  });
  const [editFormData, setEditFormData] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_projects(params);
      setProjects(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProjects(filters); }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_project(formData);
      setShowModal(false);
      setFormData({ name: '', description: '', priority: 'P1', user_count: 1, complexity: 'medium', start_date: new Date().toISOString().split('T')[0], target_completion_date: '' });
      setToast('Project created successfully');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingProject) return;
    setSaving(true);
    try {
      await update_project(editingProject.id, editFormData);
      setEditingProject(null);
      setToast('Project updated successfully');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setEditFormData({
      name: project.name,
      description: project.description || '',
      priority: project.priority,
      status: project.status,
      user_count: project.user_count,
      complexity: project.complexity,
      start_date: project.start_date,
      target_completion_date: project.target_completion_date,
      budget_inr: project.budget_inr || undefined,
      progress_percentage: project.progress_percentage
    });
  };

  const getPriorityClass = (p: string) => p === 'P0' ? 'pill-red' : p === 'P1' ? 'pill-amber' : 'pill-blue';
  const getStatusClass = (s: string) => {
    if (s === 'completed') return 'pill-green';
    if (s === 'in_progress') return 'pill-blue';
    if (s === 'testing') return 'pill-purple';
    if (s === 'on_hold') return 'pill-amber';
    return 'pill-gray';
  };
  const getComplexityClass = (c: string) => c === 'low' ? 'pill-green' : c === 'medium' ? 'pill-amber' : 'pill-red';
  const getProgressClass = (p: number) => p < 34 ? 'red' : p < 67 ? 'amber' : 'green';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Project</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search || ''}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProjectListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ProjectListParams['priority'] || undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {PROJECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-text">No projects found</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Project</button>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Complexity</th>
                  <th>Users</th>
                  <th>Progress</th>
                  <th>Target Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(p => (
                  <tr key={p.id} className="clickable-row" onClick={() => navigate(`/projects/${p.id}`)}>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td><span className={`pill ${getPriorityClass(p.priority)}`}>{p.priority}</span></td>
                    <td><span className={`pill ${getStatusClass(p.status)}`}>{p.status.replace('_', ' ')}</span></td>
                    <td><span className={`pill ${getComplexityClass(p.complexity)}`}>{p.complexity}</span></td>
                    <td>{p.user_count}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar">
                          <div className={`progress-fill ${getProgressClass(p.progress_percentage)}`} style={{ width: `${p.progress_percentage}%` }}></div>
                        </div>
                        <span style={{ fontSize: '0.75rem' }}>{p.progress_percentage}%</span>
                      </div>
                    </td>
                    <td>{p.target_completion_date}</td>
                    <td className="actions-cell" onClick={e => e.stopPropagation()}>
                      <button className="btn btn-icon btn-sm" onClick={() => openEditModal(p)}>✏️</button>
                      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(p.id)}>🗑️</button>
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
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={formData.priority} onChange={e => setFormData(f => ({ ...f, priority: e.target.value as ProjectCreate['priority'] }))}>
                    {PROJECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity <span className="required">*</span></label>
                  <select className="form-select" value={formData.complexity} onChange={e => setFormData(f => ({ ...f, complexity: e.target.value as ProjectCreate['complexity'] }))}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">User Count <span className="required">*</span></label>
                  <input type="number" className="form-input" min={1} value={formData.user_count} onChange={e => setFormData(f => ({ ...f, user_count: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget (INR)</label>
                  <input type="number" className="form-input" min={0} value={formData.budget_inr || ''} onChange={e => setFormData(f => ({ ...f, budget_inr: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={formData.start_date} onChange={e => setFormData(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={formData.target_completion_date} onChange={e => setFormData(f => ({ ...f, target_completion_date: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !formData.name || !formData.target_completion_date}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingProject && (
        <div className="modal-overlay" onClick={() => setEditingProject(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="btn btn-icon" onClick={() => setEditingProject(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editFormData.name || ''} onChange={e => setEditFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editFormData.description || ''} onChange={e => setEditFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority <span className="required">*</span></label>
                  <select className="form-select" value={editFormData.priority || ''} onChange={e => setEditFormData(f => ({ ...f, priority: e.target.value as ProjectUpdate['priority'] }))}>
                    {PROJECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editFormData.status || ''} onChange={e => setEditFormData(f => ({ ...f, status: e.target.value as ProjectUpdate['status'] }))}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Complexity <span className="required">*</span></label>
                  <select className="form-select" value={editFormData.complexity || ''} onChange={e => setEditFormData(f => ({ ...f, complexity: e.target.value as ProjectUpdate['complexity'] }))}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">User Count <span className="required">*</span></label>
                  <input type="number" className="form-input" min={1} value={editFormData.user_count || ''} onChange={e => setEditFormData(f => ({ ...f, user_count: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editFormData.start_date || ''} onChange={e => setEditFormData(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={editFormData.target_completion_date || ''} onChange={e => setEditFormData(f => ({ ...f, target_completion_date: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Budget (INR)</label>
                <input type="number" className="form-input" min={0} value={editFormData.budget_inr || ''} onChange={e => setEditFormData(f => ({ ...f, budget_inr: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Progress: {editFormData.progress_percentage}%</label>
                <input type="range" className="form-slider" min={0} max={100} value={editFormData.progress_percentage || 0} onChange={e => setEditFormData(f => ({ ...f, progress_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingProject(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}