import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = async (params: ProjectListParams) => {
    try {
      setLoading(true);
      const res = await list_projects(params);
      setProjects(res.items);
      setTotalPages(res.total_pages);
      setCurrentPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProjects(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleStatusChange = (value: string) => {
    setFilters((prev) => ({ ...prev, status: value ? (value as ProjectStatus) : undefined, page: 1 }));
    if (value) {
      setSearchParams({ status: value });
    } else {
      setSearchParams({});
    }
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
  const handleSubmit = async () => {
    try {
      const payload: ProjectCreate | ProjectUpdate = {
        name: form.name,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date || null,
      };
      if (editingProject) {
        const updated = await update_project(editingProject.id, payload);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setToast('Project updated successfully');
      } else {
        const created = await create_project(payload as ProjectCreate);
        setProjects((prev) => [created, ...prev]);
        setToast('Project created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast('Project deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>,
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => (value ? new Date(String(value)).toLocaleDateString() : '-'),
    },
    { key: 'task_count', header: 'Tasks' },
    { key: 'completed_task_count', header: 'Completed' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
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
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : error ? (
        <div className="empty-state text-danger">{error}</div>
      ) : (
        <>
          <DataTable data={projects} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: currentPage - 1 }))}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${p === currentPage ? 'active' : ''}`}
                  onClick={() => setFilters((prev) => ({ ...prev, page: p }))}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: currentPage + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as ProjectStatus }))}
                >
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, due_date: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name.trim()}>
                {editingProject ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}