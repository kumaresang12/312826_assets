import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, get_project_stats, update_project, delete_project, list_migration_tasks, create_migration_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectUpdate, ProjectStats, MigrationTaskResponse, MigrationTaskCreate, TaskStatus, Priority } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  planning: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', on_hold: 'pill-orange',
  pending: 'pill-gray', code_review: 'pill-purple', blocked: 'pill-red'
};
const priorityColors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
const resultColors: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', error: 'pill-orange', skipped: 'pill-gray' };
function formatDate(d: string | null): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString();
}
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  const [taskForm, setTaskForm] = useState<MigrationTaskCreate>({ project_id: '', name: '', source_file_path: '', target_file_path: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [p, s, t] = await Promise.all([
          get_project(id),
          get_project_stats(id),
          list_migration_tasks({ project_id: id, page_size: 100 })
        ]);
        setProject(p);
        setStats(s);
        setTasks(t.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!project) return;
    setForm({
      name: project.name,
      description: project.description,
      source_repository: project.source_repository,
      target_repository: project.target_repository,
      target_date: project.target_date || undefined,
      status: project.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setShowEditModal(false);
      showToast('Project updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !project) return;
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(id);
      navigate('/projects');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openAddTask = () => {
    setTaskForm({ project_id: id!, name: '', source_file_path: '', target_file_path: '', priority: 'medium' });
    setShowTaskModal(true);
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      const created = await create_migration_task(taskForm);
      setTasks(ts => [created, ...ts]);
      setShowTaskModal(false);
      showToast('Task created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const taskColumns: Column<MigrationTaskResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${priorityColors[v as Priority]}`}>{v as string}</span> },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'last_test_result', header: 'Last Test', render: v => v ? <span className={`pill ${resultColors[v as string]}`}>{v as string}</span> : '-' }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!project) return <div className="empty-state"><h3>Project not found</h3></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{project.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${statusColors[project.status]}`}>{project.status.replace('_', ' ')}</span>
            <span>Created {formatDate(project.created_at)}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-item-label">Progress</div>
          <div className="detail-item-value">
            <div className="progress-bar"><div className="progress-fill" style={{ width: `${project.progress_percentage}%` }} /></div>
            <div className="progress-text">{project.progress_percentage}% ({project.completed_tasks}/{project.total_tasks} tasks)</div>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Target Date</div>
          <div className="detail-item-value">{project.target_date || 'Not set'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Source Repo</div>
          <div className="detail-item-value">{project.source_repository}</div>
        </div>
        <div className="detail-item">
          <div className="detail-item-label">Target Repo</div>
          <div className="detail-item-value">{project.target_repository}</div>
        </div>
      </div>
      {project.description && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-body">{project.description}</div>
        </div>
      )}
      {stats && (
        <div className="stat-cards">
          <div className="stat-card"><div className="stat-value">{stats.total_tasks}</div><div className="stat-label">Total Tasks</div></div>
          <div className="stat-card"><div className="stat-value">{stats.total_test_runs}</div><div className="stat-label">Test Runs</div></div>
          <div className="stat-card"><div className="stat-value">{stats.overall_pass_rate.toFixed(1)}%</div><div className="stat-label">Pass Rate</div></div>
        </div>
      )}
      <div className="section">
        <div className="page-header">
          <h2 className="section-title">Migration Tasks</h2>
          <button className="btn btn-primary btn-sm" onClick={openAddTask}>+ Add Task</button>
        </div>
        <div className="card">
          {tasks.length === 0 ? (
            <div className="empty-state">
              <h3>No tasks yet</h3>
              <p>Add migration tasks to track file-by-file progress.</p>
              <button className="btn btn-primary" onClick={openAddTask}>+ Add Task</button>
            </div>
          ) : (
            <DataTable data={tasks} columns={taskColumns} getId={r => r.id} onRowClick={r => navigate(`/tasks/${r.id}`)} />
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Repository</label>
                <input className="form-input" value={form.source_repository || ''} onChange={e => setForm(f => ({ ...f, source_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Repository</label>
                <input className="form-input" value={form.target_repository || ''} onChange={e => setForm(f => ({ ...f, target_repository: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={e => setForm(f => ({ ...f, target_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'planning'} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Task</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={taskForm.name} onChange={e => setTaskForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source File Path <span className="required">*</span></label>
                <input className="form-input" value={taskForm.source_file_path} onChange={e => setTaskForm(f => ({ ...f, source_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target File Path <span className="required">*</span></label>
                <input className="form-input" value={taskForm.target_file_path} onChange={e => setTaskForm(f => ({ ...f, target_file_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={taskForm.priority || 'medium'} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={taskForm.status || 'pending'} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={taskForm.assignee || ''} onChange={e => setTaskForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={taskForm.notes || ''} onChange={e => setTaskForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !taskForm.name || !taskForm.source_file_path || !taskForm.target_file_path} onClick={handleCreateTask}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}