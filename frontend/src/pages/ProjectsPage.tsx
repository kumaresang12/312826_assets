import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_projects, get_clients, create_project, update_project, delete_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ProjectListParams, ClientResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest>({ name: '', client_id: '', status: 'Active' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    try {
      setLoading(true);
      const res = await get_projects(params);
      setProjects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClients = useCallback(async () => {
    try {
      const res = await get_clients();
      setClients(res.items);
    } catch (e) {
      console.error('Failed to load clients', e);
    }
  }, []);
  useEffect(() => {
    loadClients();
  }, [loadClients]);
  useEffect(() => {
    loadProjects(filters);
  }, [filters, loadProjects]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
  };
  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handleSort = (key: string) => {
    const validKeys = ['name', 'client_name', 'status', 'created_at'];
    if (!validKeys.includes(key)) return;
    setFilters(prev => ({
      ...prev,
      sort_by: key as ProjectListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', client_id: clients[0]?.id || '', status: 'Active' });
    setShowModal(true);
  };
  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({ name: project.name, client_id: project.client_id, description: project.description || '', status: project.status });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!form.name.trim() || !form.client_id) {
      setToast('Name and Client are required');
      return;
    }
    setSaving(true);
    try {
      if (editingProject) {
        const body: ProjectUpdateRequest = { name: form.name, description: form.description, status: form.status };
        await update_project(editingProject.id, body);
        setToast('Project updated');
      } else {
        await create_project(form);
        setToast('Project created');
      }
      setShowModal(false);
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted');
      loadProjects(filters);
    } catch (e) {
      setToast((e as Error).message || 'Failed to delete project');
    }
  };
  const getStatusPill = (status: ProjectStatus) => {
    switch (status) {
      case 'Active': return 'pill-green';
      case 'On Hold': return 'pill-yellow';
      case 'Completed': return 'pill-blue';
      case 'Archived': return 'pill-gray';
      default: return 'pill-gray';
    }
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Project Name', sortable: true },
    { key: 'client_name', header: 'Client Name', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (value) => <span className={`pill ${getStatusPill(value as ProjectStatus)}`}>{value as string}</span>
    },
    { key: 'step_count', header: 'Steps' },
    { key: 'task_count', header: 'Tasks' },
    {
      key: 'created_at',
      header: 'Created',
      sortable: true,
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => navigate(`/projects/${row.id}`)} title="View">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3,6 5,6 21,6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Project</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.client_id || ''}
          onChange={(e) => handleFilterChange('client_id', e.target.value)}
        >
          <option value="">All Clients</option>
          {clients.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable<ProjectResponse>
          data={projects}
          columns={columns}
          sortBy={filters.sort_by}
          sortOrder={filters.order}
          onSort={handleSort}
          loading={loading}
          emptyMessage="No projects found."
        />
        {totalPages > 1 && (
          <div className="pagination">
            <span>Showing {projects.length} of {total} projects</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary"
                disabled={filters.page === 1}
                onClick={() => handlePageChange((filters.page || 1) - 1)}
              >
                Previous
              </button>
              <span style={{ padding: '0 8px' }}>Page {filters.page} of {totalPages}</span>
              <button
                className="btn btn-secondary"
                disabled={filters.page === totalPages}
                onClick={() => handlePageChange((filters.page || 1) + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingProject ? 'Edit Project' : 'Create Project'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              {!editingProject && (
                <div className="form-group">
                  <label className="form-label">Client <span className="required">*</span></label>
                  <select
                    className="form-select"
                    value={form.client_id}
                    onChange={(e) => setForm(prev => ({ ...prev, client_id: e.target.value }))}
                  >
                    <option value="">Select Client</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || 'Active'}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                >
                  {PROJECT_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingProject ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}