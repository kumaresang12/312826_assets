import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest, ProjectListParams } from '../types';
import { get_projects, get_clients, create_project, archive_project, delete_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    client_id: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = async (params: ProjectListParams = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_projects({ ...params, page: currentPage, page_size: 10 });
      setProjects(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await get_clients();
      setClients(response.items);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchProjects(filters), fetchClients()]);
  }, []);

  useEffect(() => {
    fetchProjects(filters);
  }, [filters, currentPage]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Project name is required');
      return;
    }
    if (!formData.client_id) {
      setFormError('Please select a client');
      return;
    }
    setIsSubmitting(true);
    setFormError(null);
    try {
      await create_project(formData);
      setToast('Project created successfully');
      setIsCreateModalOpen(false);
      setFormData({ name: '', description: '', client_id: '' });
      fetchProjects(filters);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async (id: string) => {
    if (!window.confirm('Archive this project?')) return;
    setActionPending(id);
    try {
      await archive_project(id);
      setToast('Project archived');
      fetchProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
    setActionPending(id);
    try {
      await delete_project(id);
      setToast('Project deleted');
      fetchProjects(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    const colors: Record<string, string> = {
      Active: '#10B981',
      Completed: '#3B82F6',
      'On Hold': '#F59E0B',
      Archived: '#6B7280',
    };
    return {
      display: 'inline-block',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: 500,
      color: '#FFFFFF',
      background: colors[status] || 'var(--color-muted)',
    };
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (_, row) => (
        <span
          style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); navigate(`/projects/${row.id}`); }}
        >
          {row.name}
        </span>
      ),
    },
    { key: 'client_name', header: 'Client' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span style={getStatusBadgeStyle(value as string)}>{value as string}</span>,
    },
    {
      key: 'task_count',
      header: 'Tasks',
      render: (value) => <span>{value ?? 0}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{new Date(value as string).toLocaleDateString()}</span>,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: 'var(--space-2)' }} onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleArchive(row.id)}
            disabled={actionPending === row.id}
            style={{
              padding: 'var(--space-1) var(--space-2)',
              fontSize: '12px',
              border: '1px solid var(--color-border)',
              borderRadius: '4px',
              background: 'transparent',
              cursor: actionPending === row.id ? 'not-allowed' : 'pointer',
              color: 'var(--color-primary)',
            }}
          >
            {actionPending === row.id ? 'Archiving...' : 'Archive'}
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={actionPending === row.id}
            style={{
              padding: 'var(--space-1) var(--space-2)',
              fontSize: '12px',
              border: '1px solid #FCA5A5',
              borderRadius: '4px',
              background: 'transparent',
              cursor: actionPending === row.id ? 'not-allowed' : 'pointer',
              color: '#DC2626',
            }}
          >
            {actionPending === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', paddingTop: 'calc(var(--topbar-height) + var(--space-6))' }}>
        {toast && (
          <div
            style={{
              position: 'fixed',
              top: 'var(--space-4)',
              right: 'var(--space-4)',
              padding: 'var(--space-3) var(--space-4)',
              background: 'var(--color-accent)',
              color: 'var(--color-secondary)',
              borderRadius: '6px',
              zIndex: 1000,
              fontSize: '14px',
            }}
          >
            {toast}
          </div>
        )}
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-accent)' }}>Projects</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Create Project
          </button>
        </div>
        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search projects..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '14px',
              minWidth: '200px',
              outline: 'none',
            }}
          />
          <select
            value={filters.client_id || ''}
            onChange={(e) => setFilters({ ...filters, client_id: e.target.value || undefined })}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '14px',
              minWidth: '150px',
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
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as ProjectListParams['status'] })}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '14px',
              minWidth: '150px',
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
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>{error}</span>
            <button
              onClick={() => fetchProjects(filters)}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                border: '1px solid #DC2626',
                borderRadius: '4px',
                background: 'transparent',
                color: '#DC2626',
                cursor: 'pointer',
                fontSize: '12px',
              }}
            >
              Retry
            </button>
          </div>
        )}
        <div className="data-table-wrapper">
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }} />
              ))}
            </div>
          )}
          {!isLoading && projects.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No projects yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
                Create your first project to get started.
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                style={{
                  marginTop: 'var(--space-4)',
                  padding: 'var(--space-2) var(--space-4)',
                  background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Create Project
              </button>
            </div>
          )}
          {!isLoading && projects.length > 0 && (
            <DataTable<ProjectResponse>
              columns={columns}
              data={projects}
              sortable
              onRowClick={(row) => navigate(`/projects/${row.id}`)}
            />
          )}
        </div>
        {!isLoading && totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-4)', marginTop: 'var(--space-6)' }}>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                background: 'transparent',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                color: currentPage === 1 ? 'var(--color-muted)' : 'var(--color-accent)',
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: '14px', color: 'var(--color-primary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                background: 'transparent',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                color: currentPage === totalPages ? 'var(--color-muted)' : 'var(--color-accent)',
              }}
            >
              Next
            </button>
          </div>
        )}
        {isCreateModalOpen && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
            }}
            onClick={() => setIsCreateModalOpen(false)}
          >
            <div
              style={{
                background: 'var(--color-secondary)',
                borderRadius: '12px',
                padding: 'var(--space-6)',
                width: '100%',
                maxWidth: '480px',
                boxShadow: '0px 4px 24px rgba(0, 0, 0, 0.15)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--color-accent)', marginBottom: 'var(--space-6)' }}>
                Create Project
              </h2>
              <form onSubmit={handleCreateProject}>
                {formError && (
                  <div style={{
                    padding: 'var(--space-2) var(--space-3)',
                    background: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    borderRadius: '6px',
                    color: '#DC2626',
                    marginBottom: 'var(--space-4)',
                    fontSize: '14px',
                  }}>
                    {formError}
                  </div>
                )}
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: '14px', fontWeight: 500, color: 'var(--color-accent)' }}>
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
                      borderRadius: '6px',
                      fontSize: '14px',
                      outline: 'none',
                    }}
                    placeholder="Enter project name"
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: '14px', fontWeight: 500, color: 'var(--color-accent)' }}>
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
                      borderRadius: '6px',
                      fontSize: '14px',
                      outline: 'none',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                    }}
                    placeholder="Enter project description (optional)"
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <label style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: '14px', fontWeight: 500, color: 'var(--color-accent)' }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '14px',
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
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateModalOpen(false);
                      setFormData({ name: '', description: '', client_id: '' });
                      setFormError(null);
                    }}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '8px',
                      background: 'transparent',
                      fontSize: '14px',
                      cursor: 'pointer',
                      color: 'var(--color-primary)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.7 : 1,
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
          background: var(--color-secondary);
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0px 1px 3px rgba(0, 0, 0, 0.08);
        }
        .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          background: var(--color-light);
          font-size: 12px;
          font-weight: 600;
          color: var(--color-primary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          border-bottom: 1px solid var(--color-border);
        }
        .data-table td {
          padding: var(--space-3) var(--space-4);
          font-size: 14px;
          color: var(--color-accent);
          border-bottom: 1px solid var(--color-border);
        }
        .data-table tr:last-child td {
          border-bottom: none;
        }
        .data-table tbody tr:hover {
          background: rgba(0, 0, 0, 0.02);
        }
      `}</style>
    </Layout>
  );
}