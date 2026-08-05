import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ChevronRight, Trash2 } from 'lucide-react';
import { getProject, createProject, updateProject, deleteProject, getUsers } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectStatus, User } from '../types';

const STATUS_OPTIONS: ProjectStatus[] = ['On track', 'At risk', 'Planning', 'Overdue'];

export default function ProjectForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [form, setForm] = useState<ProjectCreate>({
    name: '',
    description: '',
    status: 'Planning',
    due_date: '',
    member_ids: [],
  });

  useEffect(() => {
    loadUsers();
    if (isEdit && id) {
      loadProject(id);
    }
  }, [id, isEdit]);

  async function loadUsers() {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }

  async function loadProject(projectId: string) {
    setLoading(true);
    try {
      const data = await getProject(projectId);
      setProject(data);
      setForm({
        name: data.name,
        description: data.description || '',
        status: data.status,
        due_date: data.due_date ? data.due_date.split('T')[0] : '',
        member_ids: data.members.map((m) => m.id),
      });
    } catch (error) {
      console.error('Failed to load project:', error);
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;

    setSaving(true);
    try {
      const payload: ProjectCreate | ProjectUpdate = {
        name: form.name,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
        member_ids: form.member_ids,
      };

      if (isEdit && id) {
        await updateProject(id, payload);
      } else {
        await createProject(payload as ProjectCreate);
      }
      navigate('/projects');
    } catch (error) {
      console.error('Failed to save project:', error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteProject(id);
      navigate('/projects');
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }

  function toggleMember(userId: string) {
    setForm((prev) => ({
      ...prev,
      member_ids: prev.member_ids?.includes(userId)
        ? prev.member_ids.filter((id) => id !== userId)
        : [...(prev.member_ids || []), userId],
    }));
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/projects">Projects</Link>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-current">
          {isEdit ? `Edit — ${project?.name}` : 'New Project'}
        </span>
      </div>

      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit Project' : 'Create New Project'}</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
        <div className="card">
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Project name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter project name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  placeholder="Enter project description"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={4}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Due date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date || ''}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Members</label>
                <div style={{ 
                  border: '1px solid var(--color-gray-200)', 
                  borderRadius: 'var(--radius-md)',
                  maxHeight: '200px',
                  overflow: 'auto'
                }}>
                  {users.map((user) => (
                    <label
                      key={user.id}
                      className="form-checkbox"
                      style={{
                        padding: 'var(--space-3)',
                        borderBottom: '1px solid var(--color-gray-100)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.member_ids?.includes(user.id) || false}
                        onChange={() => toggleMember(user.id)}
                      />
                      <div
                        className="avatar avatar-sm"
                        style={{ backgroundColor: user.avatar_color }}
                      >
                        {user.initials}
                      </div>
                      <span style={{ flex: 1 }}>{user.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/projects')}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>

        {isEdit && project && (
          <div>
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h3 className="card-title">Task Summary</h3>
              </div>
              <div className="card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-3)', textAlign: 'center' }}>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-success)' }}>
                      {project.completed_tasks}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>Completed</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-info)' }}>
                      {project.total_tasks - project.completed_tasks}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>In Progress</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-gray-900)' }}>
                      {project.total_tasks}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>Total</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="danger-zone">
              <h4 className="danger-zone-title">Danger zone</h4>
              <p className="danger-zone-description">
                Deleting this project will permanently remove all tasks and data.
              </p>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(true)}>
                <Trash2 size={14} />
                Delete project
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Project</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete "{project?.name}"? This action cannot be undone and will remove all associated tasks.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
