import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ChevronRight, Trash2 } from 'lucide-react';
import { getUser, createUser, updateUser, deleteUser, getProjects } from '../api-client';
import type { User, UserCreate, UserUpdate, UserRole, Project } from '../types';

const ROLE_OPTIONS: UserRole[] = ['Admin', 'Member'];
const COLOR_OPTIONS = [
  '#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#84CC16', '#06B6D4'
];

export default function UserForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const [form, setForm] = useState<UserCreate & { project_ids: string[] }>({
    name: '',
    email: '',
    role: 'Member',
    avatar_color: '#6366F1',
    project_ids: [],
  });

  useEffect(() => {
    loadProjects();
    if (isEdit && id) {
      loadUser(id);
    }
  }, [id, isEdit]);

  async function loadProjects() {
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  }

  async function loadUser(userId: string) {
    setLoading(true);
    try {
      const data = await getUser(userId);
      setUser(data);
      setForm({
        name: data.name,
        email: data.email,
        role: data.role,
        avatar_color: data.avatar_color,
        project_ids: data.assigned_projects.map((p) => p.id),
      });
    } catch (error) {
      console.error('Failed to load user:', error);
      navigate('/users');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;

    setSaving(true);
    try {
      const payload: UserCreate | UserUpdate = {
        name: form.name,
        email: form.email,
        role: form.role,
        avatar_color: form.avatar_color,
      };

      if (isEdit && id) {
        await updateUser(id, payload);
      } else {
        await createUser(payload as UserCreate);
      }
      navigate('/users');
    } catch (error) {
      console.error('Failed to save user:', error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!id) return;
    try {
      await deleteUser(id);
      navigate('/users');
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  }

  function toggleProject(projectId: string) {
    setForm((prev) => ({
      ...prev,
      project_ids: prev.project_ids.includes(projectId)
        ? prev.project_ids.filter((id) => id !== projectId)
        : [...prev.project_ids, projectId],
    }));
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }

  const assignedCount = form.project_ids.length;
  const totalProjects = projects.length;

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/users">Users</Link>
        <span className="breadcrumb-separator"><ChevronRight size={14} /></span>
        <span className="breadcrumb-current">
          {isEdit ? 'Edit user' : 'Add user'}
        </span>
      </div>

      <div className="page-header">
        <h1 className="page-title">{isEdit ? 'Edit User' : 'Add New User'}</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
        <div className="card">
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Full name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Avatar color</label>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                    {COLOR_OPTIONS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm({ ...form, avatar_color: color })}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: color,
                          border: form.avatar_color === color ? '3px solid var(--color-gray-900)' : '2px solid transparent',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Assigned Projects 
                  <span style={{ fontWeight: 400, color: 'var(--color-gray-500)', marginLeft: 'var(--space-2)' }}>
                    {assignedCount} of {totalProjects} assigned
                  </span>
                </label>
                <div style={{ 
                  border: '1px solid var(--color-gray-200)', 
                  borderRadius: 'var(--radius-md)',
                  maxHeight: '250px',
                  overflow: 'auto'
                }}>
                  {projects.map((project) => (
                    <label
                      key={project.id}
                      className="form-checkbox"
                      style={{
                        padding: 'var(--space-3)',
                        borderBottom: '1px solid var(--color-gray-100)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={form.project_ids.includes(project.id)}
                        onChange={() => toggleProject(project.id)}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500 }}>{project.name}</div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                          {project.status} • {project.total_tasks} tasks
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save user'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => navigate('/users')}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>

        <div>
          {isEdit && user && (
            <>
              <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
                <div className="card-header">
                  <h3 className="card-title">User Preview</h3>
                </div>
                <div className="card-body" style={{ textAlign: 'center' }}>
                  <div
                    className="avatar avatar-lg"
                    style={{ backgroundColor: form.avatar_color, margin: '0 auto var(--space-3)' }}
                  >
                    {form.name ? form.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??'}
                  </div>
                  <div style={{ fontWeight: 600 }}>{form.name || 'Name'}</div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                    {form.email || 'email@example.com'}
                  </div>
                  <div style={{ marginTop: 'var(--space-2)' }}>
                    <span className={`badge ${form.role === 'Admin' ? 'badge-primary' : 'badge-gray'}`}>
                      {form.role}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
                <div className="card-body">
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                    Total tasks assigned
                  </div>
                  <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600 }}>
                    {user.task_count}
                  </div>
                </div>
              </div>

              <div className="danger-zone">
                <h4 className="danger-zone-title">Remove user</h4>
                <p className="danger-zone-description">
                  This will revoke access and unassign all projects.
                </p>
                <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(true)}>
                  <Trash2 size={14} />
                  Remove user
                </button>
              </div>
            </>
          )}

          {!isEdit && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Preview</h3>
              </div>
              <div className="card-body" style={{ textAlign: 'center' }}>
                <div
                  className="avatar avatar-lg"
                  style={{ backgroundColor: form.avatar_color, margin: '0 auto var(--space-3)' }}
                >
                  {form.name ? form.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??'}
                </div>
                <div style={{ fontWeight: 600 }}>{form.name || 'Name'}</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                  {form.email || 'email@example.com'}
                </div>
                <div style={{ marginTop: 'var(--space-2)' }}>
                  <span className={`badge ${form.role === 'Admin' ? 'badge-primary' : 'badge-gray'}`}>
                    {form.role}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Remove User</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(false)}>×</button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to remove "{user?.name}"? This will revoke their access and unassign them from all projects.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
