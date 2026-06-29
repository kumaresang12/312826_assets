import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ProjectStatus, string> = {
  planning: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  on_hold: 'pill-orange',
};
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', angular_version: '', vue_version: '' });
  const [editForm, setEditForm] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const data = await list_projects(params);
      setProjects(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadProjects(filters);
  }, [filters, loadProjects]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_project(form);
      setProjects((prev) => [created, ...prev]);
      setShowModal(false);
      setForm({ name: '', angular_version: '', vue_version: '' });
      setToast('Project created successfully');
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
      const updated = await update_project(editingProject.id, editForm);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditingProject(null);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast('Project deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (project: ProjectResponse, newStatus: ProjectStatus) => {
    setStatusDropdown(null);
    try {
      const updated = await update_project(project.id, { status: newStatus });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getProgressClass = (percent: number) => {
    if (percent < 34) return 'progress-low';
    if (percent < 67) return 'progress-medium';
    return 'progress-high';
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${statusColors[row.status]}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-options">
              {PROJECT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-option" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'angular_version',
      header: 'Migration',
      render: (_, row) => `${row.angular_version} → ${row.vue_version}`,
    },
    {
      key: 'progress_percent',
      header: 'Progress',
      render: (val) => (
        <div style={{ width: '100px' }}>
          <div className="progress-bar">
            <div className={`progress-fill ${getProgressClass(val as number)}`} style={{ width: `${val}%` }} />
          </div>
          <span style={{ fontSize: '0.75rem' }}>{val}%</span>
        </div>
      ),
    },
    { key: 'total_components', header: 'Components' },
    {
      key: 'target_date',
      header: 'Target Date',
      render: (val) => (val ? new Date(val as string).toLocaleDateString() : '-'),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as ProjectStatus || undefined }))}
        >
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={projects}
            columns={columns}
            onRowClick={(row) => navigate(`/projects/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => { setEditingProject(row); setEditForm({ name: row.name, description: row.description || '', status: row.status, target_date: row.target_date || '', repository_url: row.repository_url || '', notes: row.notes || '' }); }}>✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Project</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Version</label>
                <input className="form-input" value={form.angular_version} onChange={(e) => setForm({ ...form, angular_version: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Vue Version</label>
                <input className="form-input" value={form.vue_version} onChange={(e) => setForm({ ...form, vue_version: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name || !form.angular_version || !form.vue_version}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingProject && (
        <div className="modal-overlay" onClick={() => setEditingProject(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button className="btn btn-icon" onClick={() => setEditingProject(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm({ ...editForm, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingProject(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}