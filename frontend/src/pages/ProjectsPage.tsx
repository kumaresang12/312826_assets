import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_projects, get_users, create_project, update_project, delete_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, UserResponse } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as ProjectListParams['status'] || undefined;
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20, status: initialStatus });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', owner_id: '', status: 'planning' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await get_projects(params);
      setProjects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const res = await get_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadUsers();
  }, []);
  useEffect(() => {
    loadProjects(filters);
  }, [filters]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', owner_id: users[0]?.id || '', status: 'planning' });
    setModalOpen(true);
  };
  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({ name: project.name, description: project.description, owner_id: project.owner_id, status: project.status, start_date: project.start_date, end_date: project.end_date });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingProject(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form as ProjectUpdate);
        setProjects(projects.map(p => p.id === updated.id ? updated : p));
        showToast('Project updated successfully');
      } else {
        const created = await create_project(form);
        setProjects([created, ...projects]);
        showToast('Project created successfully');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setProjects(projects.filter(p => p.id !== project.id));
      showToast('Project deleted successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'blue';
      case 'active': return 'green';
      case 'on_hold': return 'yellow';
      case 'completed': return 'gray';
      case 'cancelled': return 'red';
      default: return 'gray';
    }
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'owner_name', header: 'Owner' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'start_date', header: 'Start Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'end_date', header: 'End Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search projects..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProjectListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Owner</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, owner_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Owners</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading">Loading projects...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <>
            <DataTable data={projects} columns={columns} keyField="id" actions={(project) => (
              <>
                <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate(`/projects/${project.id}`)}>View</button>
                <button className="icon-btn edit" onClick={() => openEditModal(project)} title="Edit">✏️</button>
                <button className="icon-btn delete" onClick={() => handleDelete(project)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {projects.length} of {total} projects</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="icon-btn" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Owner</label>
                  <select className="form-select" value={form.owner_id} onChange={e => setForm({ ...form, owner_id: e.target.value })} required>
                    <option value="">Select owner</option>
                    {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'planning'} onChange={e => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.name || !form.owner_id}>{saving ? 'Saving...' : editingProject ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}