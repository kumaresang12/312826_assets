import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_projects, get_project, get_clients, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ClientResponse, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<ProjectListParams>({ search: '', client_id: '', status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    client_id: '',
    status: 'Active',
    start_date: '',
    end_date: null,
  });
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadProjects = async (params: ProjectListParams) => {
    try {
      setLoading(true);
      const cleanParams: ProjectListParams = { page: params.page, page_size: params.page_size };
      if (params.search) cleanParams.search = params.search;
      if (params.client_id) cleanParams.client_id = params.client_id;
      if (params.status) cleanParams.status = params.status;
      const data = await get_projects(cleanParams);
      setProjects(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setPage(data.page);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadClients = async () => {
      try {
        const data = await get_clients();
        setClients(data.items);
      } catch (e) {
        console.error('Failed to load clients', e);
      }
    };
    loadClients();
  }, []);
  useEffect(() => {
    loadProjects(filters);
  }, [filters]);
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        try {
          setDetailLoading(true);
          const data = await get_project(id);
          setSelectedProject(data);
        } catch (e) {
          showToast((e as Error).message, 'error');
          navigate('/projects');
        } finally {
          setDetailLoading(false);
        }
      };
      loadDetail();
    } else {
      setSelectedProject(null);
    }
  }, [id, navigate]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
  };
  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const handleOpenCreate = () => {
    setEditingProject(null);
    setForm({ name: '', description: '', client_id: '', status: 'Active', start_date: '', end_date: null });
    setShowModal(true);
  };
  const handleOpenEdit = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      client_id: project.client_id,
      status: project.status,
      start_date: project.start_date,
      end_date: project.end_date,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        const updateData: ProjectUpdateRequest = {
          name: form.name,
          description: form.description || undefined,
          status: form.status,
          start_date: form.start_date,
          end_date: form.end_date || null,
        };
        const updated = await update_project(editingProject.id, updateData);
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        if (selectedProject?.id === updated.id) setSelectedProject(updated);
        showToast('Project updated', 'success');
      } else {
        const createData: ProjectCreateRequest = {
          name: form.name,
          description: form.description || undefined,
          client_id: form.client_id,
          status: form.status,
          start_date: form.start_date,
          end_date: form.end_date || null,
        };
        const created = await create_project(createData);
        setProjects((prev) => [created, ...prev]);
        showToast('Project created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      if (selectedProject?.id === project.id) navigate('/projects');
      showToast('Project deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusBadgeClass = (status: ProjectStatus): string => {
    switch (status) {
      case 'Active': return 'badge-success';
      case 'On Hold': return 'badge-warning';
      case 'Completed': return 'badge-blue';
      case 'Cancelled': return 'badge-error';
      default: return 'badge-gray';
    }
  };
  if (id && selectedProject) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-ghost btn-icon" onClick={() => navigate('/projects')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 className="page-title">{selectedProject.name}</h2>
            <span className={`badge ${getStatusBadgeClass(selectedProject.status)}`}>{selectedProject.status}</span>
          </div>
          <button className="btn btn-primary" onClick={() => handleOpenEdit(selectedProject)}>Edit Project</button>
        </div>
        {detailLoading ? (
          <div className="card">
            <div className="detail-grid">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="detail-item">
                  <div className="loading-skeleton" style={{ width: '80px', height: '12px', marginBottom: '8px' }} />
                  <div className="loading-skeleton" style={{ width: '140px', height: '20px' }} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{selectedProject.name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Client</div>
                <div className="detail-value">{selectedProject.client_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`badge ${getStatusBadgeClass(selectedProject.status)}`}>{selectedProject.status}</span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Start Date</div>
                <div className="detail-value">{selectedProject.start_date}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">End Date</div>
                <div className="detail-value">{selectedProject.end_date || '—'}</div>
              </div>
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Description</div>
                <div className="detail-value">{selectedProject.description || '—'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(selectedProject.created_at).toLocaleString()}</div>
              </div>
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Project</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Client</label>
                    <select className="select" value={form.client_id} disabled>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Start Date</label>
                    <input className="input" type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input className="input" type="date" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                      {PROJECT_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  const columns = [
    { key: 'name' as keyof ProjectResponse, header: 'Name' },
    { key: 'client_name' as keyof ProjectResponse, header: 'Client' },
    {
      key: 'status' as keyof ProjectResponse,
      header: 'Status',
      render: (v: ProjectResponse[keyof ProjectResponse]) => {
        const status = v as ProjectStatus;
        return <span className={`badge ${getStatusBadgeClass(status)}`}>{status}</span>;
      },
    },
    { key: 'start_date' as keyof ProjectResponse, header: 'Start Date' },
    { key: 'end_date' as keyof ProjectResponse, header: 'End Date', render: (v: ProjectResponse[keyof ProjectResponse]) => v || '—' },
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Projects</h2>
        <button className="btn btn-primary" onClick={handleOpenCreate}>+ Add Project</button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input type="text" className="input" placeholder="Search projects..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <select className="select" value={filters.client_id || ''} onChange={(e) => handleFilterChange('client_id', e.target.value)}>
          <option value="">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select className="select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <div className="empty-state-title">Unable to load projects</div>
          <div className="empty-state-text">{error}</div>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => loadProjects(filters)}>Retry</button>
        </div>
      ) : (
        <>
          <DataTable
            data={projects}
            columns={columns}
            loading={loading}
            emptyMessage="No projects found"
            actions={(row) => (
              <>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate(`/projects/${row.id}`)} title="View">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleOpenEdit(row)} title="Edit">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                </button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                  </svg>
                </button>
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {projects.length} of {total} projects (Page {page} of {totalPages})
              </div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>
                  Previous
                </button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Client</label>
                  <select className="select" required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} disabled={!!editingProject}>
                    <option value="">Select a client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input className="input" type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input className="input" type="date" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                    {PROJECT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingProject ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}