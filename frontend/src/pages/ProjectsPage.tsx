import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [createForm, setCreateForm] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    status: 'ACTIVE',
    color: '#3B82F6'
  });
  const [editForm, setEditForm] = useState<ProjectUpdateRequest>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params: { page: number; limit: number; search?: string; status?: ProjectStatus } = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter as ProjectStatus;
      const result = await list_projects(params);
      setProjects(result.data);
      setTotalPages(result.meta.total_pages);
      setTotal(result.meta.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);
  useEffect(() => {
    loadData();
  }, [loadData]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_project(createForm);
      setCreateModalOpen(false);
      setCreateForm({ name: '', description: '', status: 'ACTIVE', color: '#3B82F6' });
      loadData();
      showToast('Project created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingProject) return;
    setSubmitting(true);
    try {
      await update_project(editingProject.id, editForm);
      setEditModalOpen(false);
      setEditingProject(null);
      loadData();
      showToast('Project updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      loadData();
      showToast('Project deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setEditForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      color: project.color
    });
    setEditModalOpen(true);
  };
  const getStatusClass = (status: string) => `pill pill-${status.toLowerCase().replace('_', '-')}`;
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };
  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <span className="flex items-center gap-2">
          <span className="color-dot" style={{ background: row.color }} />
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    { key: 'color', header: 'Color', render: (value) => <span className="color-dot" style={{ background: String(value) }} /> },
    { key: 'task_count', header: 'Total Tasks' },
    { key: 'open_task_count', header: 'Open Tasks' },
    { key: 'created_at', header: 'Created', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      width: '120px',
      render: (_, row) => (
        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/projects/${row.id}`)} title="View">
            👁️
          </button>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{total} total projects</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
          + New Project
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search projects..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select
            className="filter-input"
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<ProjectResponse>
          data={projects}
          columns={columns}
          keyField="id"
          onRowClick={row => navigate(`/projects/${row.id}`)}
          loading={loading}
          emptyMessage="No projects found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Page {page} of {totalPages} ({total} items)
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <button
                className="pagination-btn"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
              <button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Enter project name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Enter project description"
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={e => setCreateForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    style={{ height: '46px', padding: '4px' }}
                    value={createForm.color || '#3B82F6'}
                    onChange={e => setCreateForm(f => ({ ...f, color: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={!createForm.name || submitting}
              >
                {submitting ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModalOpen && editingProject && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || 'ACTIVE'}
                    onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input
                    type="color"
                    className="form-input"
                    style={{ height: '46px', padding: '4px' }}
                    value={editForm.color || '#3B82F6'}
                    onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}