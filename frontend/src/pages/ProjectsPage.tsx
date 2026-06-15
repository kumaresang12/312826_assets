import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, list_users } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, User, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [form, setForm] = useState<ProjectCreate>({ name: '', owner_id: '' });
  const loadProjects = async () => {
    setLoading(true);
    try {
      const [projectsRes, usersRes] = await Promise.all([list_projects(filters), list_users({ page_size: 100 })]);
      setProjects(projectsRes.items);
      setUsers(usersRes.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadProjects(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_project(form);
      setShowModal(false);
      setForm({ name: '', owner_id: '' });
      setToast({ message: 'Project created', type: 'success' });
      loadProjects();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editingProject) return;
    try {
      const data: ProjectUpdate = { name: form.name, description: form.description, status: form.status, owner_id: form.owner_id, start_date: form.start_date, end_date: form.end_date };
      await update_project(editingProject.id, data);
      setShowModal(false);
      setEditingProject(null);
      setToast({ message: 'Project updated', type: 'success' });
      loadProjects();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (project: Project) => {
    if (!window.confirm(`Delete project ${project.name}?`)) return;
    try {
      await delete_project(project.id);
      setToast({ message: 'Project deleted', type: 'success' });
      loadProjects();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleStatusChange = async (project: Project, newStatus: ProjectStatus) => {
    try {
      await update_project(project.id, { status: newStatus });
      setToast({ message: 'Status updated', type: 'success' });
      loadProjects();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const openEdit = (project: Project) => {
    setEditingProject(project);
    setForm({ name: project.name, description: project.description, status: project.status, owner_id: project.owner_id, start_date: project.start_date, end_date: project.end_date });
    setShowModal(true);
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (val, row) => (
      <div className="inline-select" onClick={e => e.stopPropagation()}>
        <select className="input" style={{ padding: '4px 24px 4px 8px', fontSize: 12 }} value={val as string} onChange={e => handleStatusChange(row, e.target.value as ProjectStatus)}>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'owner', header: 'Owner', render: (val) => val ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="avatar">{(val as User).full_name.charAt(0)}</div>{(val as User).full_name}</div> : '-' },
    { key: 'task_count', header: 'Tasks' },
    { key: 'start_date', header: 'Start', render: (val) => val ? new Date(val as string).toLocaleDateString() : '-' },
    { key: 'end_date', header: 'End', render: (val) => val ? new Date(val as string).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage your projects</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingProject(null); setForm({ name: '', owner_id: '' }); setShowModal(true); }}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search projects..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ProjectStatus || undefined })}>
            <option value="">All</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Owner</label>
          <select className="input" value={filters.owner_id || ''} onChange={e => setFilters({ ...filters, owner_id: e.target.value || undefined })}>
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={projects} columns={columns} loading={loading} keyField="id" onRowClick={(p) => navigate(`/projects/${p.id}`)} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingProject ? 'Edit Project' : 'Create Project'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={form.status || 'planning'} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Owner</label>
                <select className="form-input" value={form.owner_id} onChange={e => setForm({ ...form, owner_id: e.target.value })}>
                  <option value="">Select owner...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingProject ? handleUpdate : handleCreate}>{editingProject ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}