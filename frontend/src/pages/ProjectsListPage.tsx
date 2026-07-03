import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_projects, create_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectListParams, ProjectCreateRequest, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as ProjectStatus | null;

  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: initialStatus || undefined,
    page: 1,
    page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', description: '', status: 'active' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_projects(params);
      setProjects(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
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
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleStatusChange = (value: string) => {
    setFilters((prev) => ({
      ...prev,
      status: value === '' ? undefined : (value as ProjectStatus),
      page: 1
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handleCreate = async () => {
    if (!formData.name.trim()) return;
    try {
      setSubmitting(true);
      await create_project(formData);
      setShowModal(false);
      setFormData({ name: '', description: '', status: 'active' });
      setToast('Project created successfully');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value).replace('_', ' ')}</span>
      )
    },
    { key: 'task_count', header: 'Tasks', render: (value) => String(value ?? 0) },
    { key: 'created_at', header: 'Created', render: (value) => formatDate(String(value)) },
    { key: 'updated_at', header: 'Updated', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/projects/${row.id}`)}>
            View
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Projects</h2>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Project
        </button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search projects..."
          defaultValue={filters.search || ''}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleStatusChange(e.target.value)}
        >
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="card card-body">Error: {error}</div>}

      <div className="card">
        <DataTable<ProjectResponse>
          data={projects}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/projects/${row.id}`)}
          emptyMessage="No projects found."
        />
        {!loading && projects.length > 0 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={filters.page === 1}
              onClick={() => handlePageChange((filters.page || 1) - 1)}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {filters.page} of {totalPages} ({total} total)
            </span>
            <button
              className="pagination-btn"
              disabled={filters.page === totalPages}
              onClick={() => handlePageChange((filters.page || 1) + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {projects.length === 0 && !loading && !error && (
        <div className="empty-state">
          <div className="empty-icon">📁</div>
          <h3 className="empty-title">No projects yet</h3>
          <p className="empty-text">Create your first project to get started</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            Create your first project
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Project</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status || 'active'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
                >
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !formData.name.trim()}>
                {submitting ? <span className="spinner" /> : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}