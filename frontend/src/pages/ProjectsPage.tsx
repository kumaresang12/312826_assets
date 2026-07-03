import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProjectListParams>({ search: '', status: searchParams.get('status') as ProjectListParams['status'] || undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: null });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(params);
      setProjects(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProjects(filters); }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditingProject(null);
    setForm({ name: '', description: '', status: 'active', due_date: null });
    setShowModal(true);
  };

  const openEdit = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({ name: project.name, description: project.description || '', status: project.status, due_date: project.due_date });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form as ProjectUpdate);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setToast('Project updated!');
      } else {
        await create_project(form);
        setToast('Project created!');
        loadProjects(filters);
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setToast('Project deleted!');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '—' },
    { key: 'task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Project</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search projects..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ProjectListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<ProjectResponse>
            data={projects}
            columns={columns}
            onRowClick={(row) => navigate(`/projects/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))} disabled={page === 1}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))} disabled={page === totalPages}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingProject ? 'Edit Project' : 'Create Project'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}