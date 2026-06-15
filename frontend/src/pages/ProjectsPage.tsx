import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectCreateRequest, ProjectListParams, UserResponse } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest>({ name: '', owner_id: '', status: 'planning' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, [filters, page]);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await list_projects({ ...filters, page, page_size: 20 });
      setProjects(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) { console.error(e); }
  };

  const openCreate = () => {
    setEditProject(null);
    setForm({ name: '', owner_id: users[0]?.id || '', status: 'planning' });
    setShowModal(true);
  };

  const openEdit = (p: ProjectResponse) => {
    setEditProject(p);
    setForm({ name: p.name, description: p.description, owner_id: p.owner_id, status: p.status, start_date: p.start_date, end_date: p.end_date });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editProject) {
        await update_project(editProject.id, form);
        setToast('Project updated');
      } else {
        await create_project(form);
        setToast('Project created');
      }
      setShowModal(false);
      loadProjects();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (p: ProjectResponse) => {
    if (!window.confirm(`Delete project "${p.name}"?`)) return;
    try {
      await delete_project(p.id);
      setToast('Project deleted');
      loadProjects();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'owner', header: 'Owner', render: (_, r) => (
      <div className="user-cell">
        <div className="avatar avatar-sm">{r.owner?.first_name?.[0]}{r.owner?.last_name?.[0]}</div>
        <span>{r.owner?.full_name}</span>
      </div>
    )},
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'start_date', header: 'Start', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'end_date', header: 'End', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'task_count', header: 'Tasks' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: '', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Projects</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input input-sm" placeholder="Search projects..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input input-sm" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ProjectCreateRequest['status'] || undefined })}>
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Owner</label>
          <select className="input input-sm" value={filters.owner_id || ''} onChange={e => setFilters({ ...filters, owner_id: e.target.value || undefined })}>
            <option value="">All Owners</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select className="input input-sm" value={filters.sort_by || 'created_at'} onChange={e => setFilters({ ...filters, sort_by: e.target.value as ProjectListParams['sort_by'] })}>
            <option value="created_at">Created</option>
            <option value="name">Name</option>
            <option value="start_date">Start Date</option>
            <option value="end_date">End Date</option>
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={projects} columns={columns} loading={loading} onRowClick={p => navigate(`/projects/${p.id}`)} emptyMessage="No projects found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProject ? 'Edit Project' : 'Create Project'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Owner <span className="required">*</span></label>
                  <select className="form-input" value={form.owner_id} onChange={e => setForm({ ...form, owner_id: e.target.value })}>
                    <option value="">Select Owner</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'planning'} onChange={e => setForm({ ...form, status: e.target.value as ProjectCreateRequest['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}