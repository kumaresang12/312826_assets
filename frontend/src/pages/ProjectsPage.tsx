import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_projects, get_project, get_clients, create_project, update_project, delete_project } from '../api-client';
import DataTable from '../components/DataTable';
import type { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ClientResponse, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [filters, setFilters] = useState<ProjectListParams>({ search: '', client_id: '', status: undefined, sort_by: 'created_at', order: 'desc' });
  const [form, setForm] = useState<ProjectCreateRequest>({ name: '', description: '', client_id: '', status: 'Active', start_date: '', end_date: '' });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    try {
      setLoading(true);
      const cleanParams: ProjectListParams = { ...params };
      if (!cleanParams.search) delete cleanParams.search;
      if (!cleanParams.client_id) delete cleanParams.client_id;
      if (!cleanParams.status) delete cleanParams.status;
      const data = await get_projects(cleanParams);
      setProjects(data.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadProjectDetail = useCallback(async (projectId: string) => {
    try {
      setLoading(true);
      const data = await get_project(projectId);
      setSelectedProject(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadClients = async () => {
      try {
        const data = await get_clients();
        setClients(data.items);
      } catch (e) {
        console.error('Failed to load clients:', e);
      }
    };
    loadClients();
  }, []);
  useEffect(() => {
    if (id) {
      loadProjectDetail(id);
    } else {
      loadProjects(filters);
      setSelectedProject(null);
    }
  }, [id, filters, loadProjects, loadProjectDetail]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
    }, 300);
  };
  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };
  const handleSort = (key: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: key as ProjectListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreateModal = () => {
    setForm({ name: '', description: '', client_id: clients[0]?.id || '', status: 'Active', start_date: '', end_date: '' });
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
  const handleSubmit = async () => {
    try {
      if (editMode && selectedProject) {
        const updateData: ProjectUpdateRequest = {
          name: form.name,
          description: form.description,
          status: form.status,
          start_date: form.start_date || undefined,
          end_date: form.end_date || undefined
        };
        const updated = await update_project(selectedProject.id, updateData);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        if (id) setSelectedProject(updated);
        showToast('Project updated successfully', 'success');
      } else {
        const createData: ProjectCreateRequest = {
          ...form,
          start_date: form.start_date || undefined,
          end_date: form.end_date || undefined
        };
        const created = await create_project(createData);
        setProjects(prev => [...prev, created]);
        showToast('Project created successfully', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setProjects(prev => prev.filter(p => p.id !== project.id));
      showToast('Project deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPillClass = (status: ProjectStatus) => {
    switch (status) {
      case 'Active': return 'pill-success';
      case 'On Hold': return 'pill-warning';
      case 'Completed': return 'pill-info';
      case 'Cancelled': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const columns = [
    { key: 'name' as keyof ProjectResponse, header: 'Name', sortable: true },
    { key: 'client_name' as keyof ProjectResponse, header: 'Client', sortable: true },
    {
      key: 'status' as keyof ProjectResponse,
      header: 'Status',
      sortable: true,
      render: (value: ProjectResponse[keyof ProjectResponse]) => (
        <span className={`pill ${getStatusPillClass(value as ProjectStatus)}`}>{value as string}</span>
      )
    },
    { key: 'start_date' as keyof ProjectResponse, header: 'Start Date', render: (v: ProjectResponse[keyof ProjectResponse]) => v ? new Date(v as string).toLocaleDateString() : '—' },
    { key: 'end_date' as keyof ProjectResponse, header: 'End Date', render: (v: ProjectResponse[keyof ProjectResponse]) => v ? new Date(v as string).toLocaleDateString() : '—' },
    { key: 'task_count' as keyof ProjectResponse, header: 'Tasks' }
  ];
  if (id && selectedProject) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Project Details</h1>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
            <button className="btn btn-primary" onClick={() => openEditModal(selectedProject)}>Edit</button>
          </div>
        </div>
        <div className="detail-card">
          <div className="detail-header">
            <div>
              <h2 className="detail-title">{selectedProject.name}</h2>
              <span className={`pill ${getStatusPillClass(selectedProject.status)}`}>{selectedProject.status}</span>
            </div>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Client</div>
              <div className="detail-value">{selectedProject.client_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{selectedProject.description || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Start Date</div>
              <div className="detail-value">{selectedProject.start_date ? new Date(selectedProject.start_date).toLocaleDateString() : '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">End Date</div>
              <div className="detail-value">{selectedProject.end_date ? new Date(selectedProject.end_date).toLocaleDateString() : '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Task Count</div>
              <div className="detail-value">{selectedProject.task_count}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(selectedProject.created_at).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Project</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input className="input form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input className="input form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name}>Save</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  if (error && !loading) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Unable to load projects</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => loadProjects(filters)}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage your projects and track progress</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Project</button>
      </div>
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="input input-with-icon"
            placeholder="Search projects..."
            defaultValue={filters.search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <select
          className="select"
          value={filters.client_id || ''}
          onChange={(e) => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        sortBy={filters.sort_by}
        sortOrder={filters.order}
        onSort={handleSort}
        emptyMessage="No projects found"
        actions={(row) => (
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/projects/${row.id}`)}>View</button>
            <button className="btn btn-ghost btn-sm" onClick={() => openEditModal(row)}>Edit</button>
            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-error)' }} onClick={() => handleDelete(row)}>Delete</button>
          </>
        )}
      />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editMode ? 'Edit Project' : 'Create Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              {!editMode && (
                <div className="form-group">
                  <label className="form-label">Client <span className="required">*</span></label>
                  <select className="select form-input" value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value })}>
                    <option value="">Select a client</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="input form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="input form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.name || (!editMode && !form.client_id)}>{editMode ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}