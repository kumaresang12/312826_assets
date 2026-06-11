import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { get_projects, get_project, get_clients, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ClientResponse, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPillClass(status: ProjectStatus): string {
  switch (status) {
    case 'Active': return 'pill pill-green';
    case 'On Hold': return 'pill pill-orange';
    case 'Completed': return 'pill pill-blue';
    case 'Archived': return 'pill pill-gray';
    default: return 'pill pill-gray';
  }
}
export default function ProjectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    client_id: '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    client_id: '',
    status: 'Active',
    start_date: '',
    end_date: ''
  });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_projects(params);
      setProjects(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients({ page_size: 100 });
      setClients(data.items);
    } catch (e) {
      console.error('Failed to load clients', e);
    }
  }, []);
  const loadProjectDetail = useCallback(async (projectId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_project(projectId);
      setSelectedProject(data);
    } catch (e) {
      setToast((e as Error).message);
      navigate('/projects');
    } finally {
      setDetailLoading(false);
    }
  }, [navigate]);
  useEffect(() => {
    loadClients();
  }, [loadClients]);
  useEffect(() => {
    if (id) {
      loadProjectDetail(id);
    } else {
      setSelectedProject(null);
      loadProjects(filters);
    }
  }, [id, filters, loadProjects, loadProjectDetail]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
  };
  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setForm({ name: '', description: '', client_id: '', status: 'Active', start_date: '', end_date: '' });
    setEditMode(false);
    setShowModal(true);
  };
  const openEditModal = (project: ProjectResponse) => {
    setForm({
      name: project.name,
      description: project.description || '',
      client_id: project.client_id,
      status: project.status,
      start_date: project.start_date || '',
      end_date: project.end_date || ''
    });
    setSelectedProject(project);
    setEditMode(true);
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form };
      if (!payload.start_date) delete payload.start_date;
      if (!payload.end_date) delete payload.end_date;
      if (editMode && selectedProject) {
        const updated = await update_project(selectedProject.id, payload as ProjectUpdateRequest);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        if (id) setSelectedProject(updated);
        setToast('Project updated successfully');
      } else {
        const created = await create_project(payload);
        setProjects(prev => [created, ...prev]);
        setToast('Project created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setProjects(prev => prev.filter(p => p.id !== project.id));
      setToast('Project deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'client_name', header: 'Client' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => <span className={getStatusPillClass(row.status)}>{row.status}</span>
    },
    { key: 'start_date', header: 'Start Date', render: v => v || '—' },
    { key: 'end_date', header: 'End Date', render: v => v || '—' },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-secondary" onClick={() => navigate(`/projects/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      )
    }
  ];
  if (id && selectedProject) {
    return (
      <div className="detail-page">
        <div className="detail-header">
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
          <button className="btn btn-primary" onClick={() => openEditModal(selectedProject)}>Edit</button>
        </div>
        {detailLoading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : (
          <div className="card">
            <h3 style={{ marginBottom: 24 }}>{selectedProject.name}</h3>
            <div className="detail-grid">
              <div className="detail-field">
                <label>Client</label>
                <p>{selectedProject.client_name}</p>
              </div>
              <div className="detail-field">
                <label>Status</label>
                <p><span className={getStatusPillClass(selectedProject.status)}>{selectedProject.status}</span></p>
              </div>
              <div className="detail-field">
                <label>Start Date</label>
                <p>{selectedProject.start_date || '—'}</p>
              </div>
              <div className="detail-field">
                <label>End Date</label>
                <p>{selectedProject.end_date || '—'}</p>
              </div>
              <div className="detail-field">
                <label>Created</label>
                <p>{new Date(selectedProject.created_at).toLocaleDateString()}</p>
              </div>
              <div className="detail-field">
                <label>Updated</label>
                <p>{new Date(selectedProject.updated_at).toLocaleDateString()}</p>
              </div>
            </div>
            {selectedProject.description && (
              <div className="detail-field" style={{ marginTop: 16 }}>
                <label>Description</label>
                <p>{selectedProject.description}</p>
              </div>
            )}
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Edit Project</h3>
                <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Name *</label>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Client *</label>
                  <select value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value })} required>
                    <option value="">Select client</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Start Date</label>
                  <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>End Date</label>
                  <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.client_id || ''}
          onChange={e => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={openCreateModal}>+ Add Project</button>
      </div>
      {error ? (
        <div className="error-state">
          <p>Unable to load projects. {error}</p>
          <button className="btn btn-primary" onClick={() => loadProjects(filters)}>Retry</button>
        </div>
      ) : (
        <DataTable data={projects} columns={columns} loading={loading} emptyMessage="No projects found" />
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editMode ? 'Edit Project' : 'Add Project'}</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Client *</label>
                <select value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value })} required>
                  <option value="">Select client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editMode ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}