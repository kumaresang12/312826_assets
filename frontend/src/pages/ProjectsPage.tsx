import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest } from '../types';
import { get_projects, get_clients, create_project, delete_project } from '../api-client';
import Layout from '../components/Layout';
import './ProjectsPage.css';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'name' | 'created_at' | 'status' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', client_id: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: 10
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (statusFilter) params.status = statusFilter;
      if (sortField) {
        params.sort_by = sortField;
        params.order = sortOrder;
      }
      const res = await get_projects(params as Parameters<typeof get_projects>[0]);
      setProjects(res.items);
      setTotalPages(res.pagination?.total_pages || 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const res = await get_clients({ page_size: 100 });
      setClients(res.items);
    } catch (e) {
      console.error('Failed to fetch clients:', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchProjects(), fetchClients()]);
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [currentPage, searchTerm, clientFilter, statusFilter, sortField, sortOrder]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: 'client' | 'status', value: string) => {
    if (filter === 'client') {
      setClientFilter(value || null);
    } else {
      setStatusFilter(value || null);
    }
    setCurrentPage(1);
  };

  const handleSort = (field: 'name' | 'created_at' | 'status') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.client_id) return;
    setIsSubmitting(true);
    try {
      await create_project(formData);
      setToast('Project created successfully');
      setShowCreateModal(false);
      setFormData({ name: '', client_id: '', description: '' });
      fetchProjects();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    setDeletingId(id);
    try {
      await delete_project(id);
      setToast('Project deleted');
      fetchProjects();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#10B981';
      case 'completed': return '#3B82F6';
      case 'archived': return '#6B7280';
      default: return '#6B7280';
    }
  };

  return (
    <Layout>
      <div className="projects-page">
        {toast && (
          <div className="toast-notification">
            {toast}
            <button onClick={() => setToast(null)} className="toast-close">×</button>
          </div>
        )}
        <div className="page-header">
          <h1 className="page-title">Projects</h1>
          <button className="create-btn" onClick={() => setShowCreateModal(true)}>
            Create Project
          </button>
        </div>
        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}
        <div className="filter-bar">
          <input
            type="text"
            className="search-input"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
          >
            <option value="">All Clients</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={statusFilter || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="data-table-wrapper">
          {isLoading && (
            <div className="skeleton-container">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" />
              ))}
            </div>
          )}
          {!isLoading && projects.length === 0 && (
            <div className="empty-state">
              <p className="empty-title">No projects yet</p>
              <p className="empty-subtitle">
                Try adjusting your filters or create your first one to get started.
              </p>
            </div>
          )}
          {!isLoading && projects.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')} className="sortable">
                      Project Name {sortField === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                    <th>Client</th>
                    <th onClick={() => handleSort('status')} className="sortable">
                      Status {sortField === 'status' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                    <th onClick={() => handleSort('created_at')} className="sortable">
                      Created {sortField === 'created_at' && (sortOrder === 'asc' ? '↑' : '↓')}
                    </th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map(project => (
                    <tr key={project.id} onClick={() => navigate(`/projects/${project.id}`)} className="clickable-row">
                      <td>
                        <span className="project-name-link">{project.name}</span>
                      </td>
                      <td>{project.client_name}</td>
                      <td>
                        <span
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(project.status) }}
                        >
                          {project.status}
                        </span>
                      </td>
                      <td>{formatDate(project.created_at)}</td>
                      <td>
                        <button
                          className="delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProject(project.id);
                          }}
                          disabled={deletingId === project.id}
                        >
                          {deletingId === project.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="pagination-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="pagination-btn"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Next
            </button>
          </div>
        )}
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Create Project</h2>
                <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
              </div>
              <form onSubmit={handleCreateProject} className="modal-form">
                <div className="form-group">
                  <label className="form-label">Project Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Client *</label>
                  <select
                    className="form-select"
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    required
                  >
                    <option value="">Select a client</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}