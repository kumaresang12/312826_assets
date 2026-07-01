import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_projects, create_project, update_project, delete_project } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>(searchParams.get('status') as ProjectStatus || '');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    try {
      setLoading(true);
      const data = await get_projects(params);
      setProjects(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const params: ProjectListParams = { page };
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    loadProjects(params);
  }, [page, statusFilter, loadProjects, search]);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setPage(1);
      const params = new URLSearchParams();
      if (value) params.set('search', value);
      if (statusFilter) params.set('status', statusFilter);
      setSearchParams(params);
    }, 300));
  };
  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as ProjectStatus | '');
    setPage(1);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (value) params.set('status', value);
    setSearchParams(params);
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', description: '', status: 'active', due_date: '' });
    setModalOpen(true);
  };
  const openEditModal = (project: Project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      due_date: project.due_date || '',
    });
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
      const payload: ProjectCreate | ProjectUpdate = {
        name: form.name,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date || null,
      };
      if (editingProject) {
        const updated = await update_project(editingProject.id, payload);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        setToast('Project updated successfully');
      } else {
        const created = await create_project(payload as ProjectCreate);
        setProjects(prev => [created, ...prev]);
        setTotal(prev => prev + 1);
        setToast('Project created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: Project) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await delete_project(project.id);
      setProjects(prev => prev.filter(p => p.id !== project.id));
      setTotal(prev => prev - 1);
      setToast('Project deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (project: Project, newStatus: ProjectStatus) => {
    try {
      const updated = await update_project(project.id, { status: newStatus });
      setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.status}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown" onClick={e => e.stopPropagation()}>
              {PROJECT_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '—' },
    { key: 'task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'completed_task_count', header: 'Completed', render: (v) => String(v) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          value={search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select className="filter-input" value={statusFilter} onChange={e => handleStatusFilterChange(e.target.value)}>
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading projects...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-text">No projects found</div>
            <button className="btn btn-primary" onClick={openCreateModal}>Create Project</button>
          </div>
        ) : (
          <>
            <DataTable data={projects} columns={columns} />
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-control" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}