import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import { get_projects, get_clients, create_project, archive_project, delete_project } from '../api-client';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', client_id: '', description: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: 10,
        sort_by: sortBy,
        order: sortOrder,
      };
      if (search) params.search = search;
      if (clientFilter) params.client_id = clientFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await get_projects(params);
      setProjects(res.items);
      setTotalPages(res.pagination.total_pages);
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
      console.error('Failed to load clients', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchProjects(), fetchClients()]);
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [currentPage, search, clientFilter, statusFilter, sortBy, sortOrder]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (type: 'client' | 'status', value: string) => {
    if (type === 'client') {
      setClientFilter(value || null);
    } else {
      setStatusFilter(value || null);
    }
    setCurrentPage(1);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const handleCreateProject = async () => {
    if (!formData.name.trim() || !formData.client_id) {
      setFormError('Name and Client are required');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const newProject = await create_project(formData);
      setProjects((prev) => [newProject, ...prev]);
      setIsModalOpen(false);
      setFormData({ name: '', client_id: '', description: '' });
      setToast('Project created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async (id: string) => {
    if (!window.confirm('Archive this project?')) return;
    setActionLoading(id);
    try {
      const updated = await archive_project(id);
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      setToast('Project archived');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    setActionLoading(id);
    try {
      await delete_project(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast('Project deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setActionLoading(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return '#10B981';
      case 'Completed': return '#3B82F6';
      case 'Archived': return '#6B7280';
      default: return 'var(--color-primary)';
    }
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (_, row) => (
        <span style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}>{row.name}</span>
      ),
    },
    { key: 'client_name', header: 'Client' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span style={{
          display: 'inline-block',
          padding: 'var(--space-1) var(--space-2)',
          borderRadius: 4,
          fontSize: 12,
          fontWeight: 500,
          color: '#fff',
          background: getStatusColor(value as string),
        }}>
          {value as string}
        </span>
      ),
    },
    {
      key: 'task_count',
      header: 'Tasks',
      render: (value) => <span>{value ?? 0}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(value as string)}</span>,
    },
  ];

  const sortableColumns = ['name', 'created_at', 'updated_at'];

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--color-accent)' }}>Projects</h1>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--color-accent)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Create Project
          </button>
        </div>

        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 14,
              minWidth: 200,
              outline: 'none',
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 14,
              background: 'var(--color-secondary)',
              cursor: 'pointer',
            }}
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={statusFilter || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 14,
              background: 'var(--color-secondary)',
              cursor: 'pointer',
            }}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: 6,
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>{error}</span>
            <button
              onClick={fetchProjects}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: '#DC2626',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: 48,
                borderRadius: 4,
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite',
              }} />
            ))}
          </div>
        )}

        {!isLoading && projects.length === 0 && !error && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)',
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No projects yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Create your first project to get started.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              style={{
                marginTop: 'var(--space-4)',
                padding: 'var(--space-2) var(--space-4)',
                background: 'var(--color-accent)',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              Create Project
            </button>
          </div>
        )}

        {!isLoading && projects.length > 0 && (
          <div className="data-table-wrapper" style={{ background: 'var(--color-secondary)', borderRadius: 12, border: '1px solid var(--color-border)', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={String(col.key)}
                        onClick={() => sortableColumns.includes(String(col.key)) ? handleSort(String(col.key)) : undefined}
                        style={{
                          textAlign: 'left',
                          padding: 'var(--space-3) var(--space-4)',
                          borderBottom: '1px solid var(--color-border)',
                          fontSize: 12,
                          fontWeight: 500,
                          color: 'var(--color-primary)',
                          cursor: sortableColumns.includes(String(col.key)) ? 'pointer' : 'default',
                          userSelect: 'none',
                        }}
                      >
                        {col.header}
                        {sortBy === String(col.key) && (
                          <span style={{ marginLeft: 4 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </th>
                    ))}
                    <th style={{ textAlign: 'right', padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', fontSize: 12, fontWeight: 500, color: 'var(--color-primary)' }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr
                      key={project.id}
                      onClick={() => navigate(`/projects/${project.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      {columns.map((col) => (
                        <td key={String(col.key)} style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', fontSize: 14 }}>
                          {col.render ? col.render(project[col.key], project) : String(project[col.key] ?? '')}
                        </td>
                      ))}
                      <td style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--color-border)', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleArchive(project.id)}
                            disabled={actionLoading === project.id || project.status === 'Archived'}
                            style={{
                              padding: 'var(--space-1) var(--space-2)',
                              background: 'transparent',
                              border: '1px solid var(--color-border)',
                              borderRadius: 4,
                              fontSize: 12,
                              cursor: project.status === 'Archived' ? 'not-allowed' : 'pointer',
                              opacity: project.status === 'Archived' ? 0.5 : 1,
                            }}
                          >
                            {actionLoading === project.id ? '...' : 'Archive'}
                          </button>
                          <button
                            onClick={() => handleDelete(project.id)}
                            disabled={actionLoading === project.id}
                            style={{
                              padding: 'var(--space-1) var(--space-2)',
                              background: 'transparent',
                              border: '1px solid #FCA5A5',
                              borderRadius: 4,
                              fontSize: 12,
                              color: '#DC2626',
                              cursor: 'pointer',
                            }}
                          >
                            {actionLoading === project.id ? '...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                background: 'var(--color-secondary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: 14, color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                background: 'var(--color-secondary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
        }} onClick={() => setIsModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--color-secondary)',
              borderRadius: 12,
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: 480,
              boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
            }}
          >
            <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-4)' }}>
              Create Project
            </h2>
            {formError && (
              <div style={{ padding: 'var(--space-2)', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: 4, color: '#DC2626', fontSize: 14, marginBottom: 'var(--space-4)' }}>
                {formError}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                  Project Name <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    fontSize: 14,
                    outline: 'none',
                  }}
                  placeholder="Enter project name"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                  Client <span style={{ color: '#DC2626' }}>*</span>
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    fontSize: 14,
                    background: 'var(--color-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">Select a client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                  Description
                </label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 8,
                    fontSize: 14,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                  placeholder="Enter project description"
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setFormData({ name: '', client_id: '', description: '' });
                  setFormError(null);
                }}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  background: 'transparent',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProject}
                disabled={submitting}
                style={{
                  padding: 'var(--space-2) var(--space-4)',
                  background: 'var(--color-accent)',
                  color: 'var(--color-secondary)',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.7 : 1,
                }}
              >
                {submitting ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 'var(--space-6)',
          right: 'var(--space-6)',
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-accent)',
          color: 'var(--color-secondary)',
          borderRadius: 8,
          fontSize: 14,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 200,
        }}>
          {toast}
        </div>
      )}
    </Layout>
  );
}