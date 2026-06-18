import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest, ProjectListParams } from '../types';
import { get_projects, get_clients, create_project, delete_project, archive_project } from '../api-client';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<ProjectCreateRequest>({ name: '', description: '', client_id: undefined });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: ProjectListParams = {
        page: currentPage,
        page_size: 10,
        sort_by: sortBy as 'name' | 'created_at' | 'updated_at',
        order: sortOrder,
      };
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (statusFilter) params.status = statusFilter as 'active' | 'archived' | 'completed';
      const response = await get_projects(params);
      setProjects(response.items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [projectsRes, clientsRes] = await Promise.all([
          get_projects({ page: 1, page_size: 10, sort_by: 'updated_at', order: 'desc' }),
          get_clients(),
        ]);
        setProjects(projectsRes.items);
        setTotalPages(projectsRes.pagination.total_pages);
        setClients(clientsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      fetchProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, searchTerm, clientFilter, statusFilter, sortBy, sortOrder]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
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

  const handleSort = (field: string, order: 'asc' | 'desc') => {
    setSortBy(field);
    setSortOrder(order);
    setCurrentPage(1);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setIsSubmitting(true);
    try {
      const newProject = await create_project({
        name: createForm.name,
        description: createForm.description || undefined,
        client_id: createForm.client_id || undefined,
      });
      setProjects((prev) => [newProject, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', client_id: undefined });
      setToast('Project created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async (projectId: string) => {
    if (!window.confirm('Archive this project?')) return;
    setActionInProgress(projectId);
    try {
      const updated = await archive_project(projectId);
      setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));
      setToast('Project archived');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!window.confirm('Delete this project?')) return;
    setActionInProgress(projectId);
    try {
      await delete_project(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setToast('Project deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setActionInProgress(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusBadgeStyle = (status: string): React.CSSProperties => {
    const colors: Record<string, string> = {
      active: '#10B981',
      archived: '#6B7280',
      completed: '#3B82F6',
    };
    return {
      display: 'inline-block',
      padding: 'var(--space-1) var(--space-2)',
      borderRadius: 'var(--radius-sm)',
      fontSize: 'var(--font-size-sm)',
      fontWeight: 500,
      color: '#FFFFFF',
      background: colors[status] || 'var(--color-primary)',
      textTransform: 'capitalize' as const,
    };
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (_, row) => (
        <span
          style={{ color: 'var(--color-warning)', cursor: 'pointer', fontWeight: 500 }}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/projects/${row.id}`);
          }}
        >
          {row.name}
        </span>
      ),
    },
    {
      key: 'client_name',
      header: 'Client',
      render: (value) => <span>{value || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span style={getStatusBadgeStyle(String(value))}>{value}</span>,
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(String(value))}</span>,
    },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            style={{
              padding: 'var(--space-1) var(--space-2)',
              fontSize: 'var(--font-size-sm)',
              background: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              color: 'var(--color-primary)',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleArchive(row.id);
            }}
            disabled={actionInProgress === row.id || row.status === 'archived'}
          >
            {actionInProgress === row.id ? '...' : 'Archive'}
          </button>
          <button
            style={{
              padding: 'var(--space-1) var(--space-2)',
              fontSize: 'var(--font-size-sm)',
              background: 'transparent',
              border: '1px solid #FCA5A5',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              color: '#DC2626',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row.id);
            }}
            disabled={actionInProgress === row.id}
          >
            {actionInProgress === row.id ? '...' : 'Delete'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', paddingTop: 'calc(72px + var(--space-6))' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-accent)' }}>Projects</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--color-warning)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Create Project
          </button>
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        <div
          className="filter-bar"
          style={{
            display: 'flex',
            gap: 'var(--space-4)',
            marginBottom: 'var(--space-4)',
            flexWrap: 'wrap',
          }}
        >
          <input
            type="text"
            placeholder="Search projects"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              minWidth: '200px',
              flex: 1,
              maxWidth: '300px',
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              minWidth: '150px',
              background: 'var(--color-secondary)',
            }}
          >
            <option value="">All Clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              minWidth: '150px',
              background: 'var(--color-secondary)',
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-row"
                style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'skeleton-pulse 1.5s infinite',
                }}
              />
            ))}
          </div>
        )}

        {!isLoading && projects.length === 0 && (
          <div
            className="empty-state"
            style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>No projects yet.</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>Create your first project to get started.</p>
          </div>
        )}

        {!isLoading && projects.length > 0 && (
          <>
            <div className="data-table-wrapper">
              <DataTable<ProjectResponse>
                columns={columns}
                data={projects}
                sortable
                onSort={handleSort}
                onRowClick={(row) => navigate(`/projects/${row.id}`)}
              />
            </div>
            {totalPages > 1 && (
              <div
                className="pagination"
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  marginTop: 'var(--space-4)',
                }}
              >
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--color-secondary)',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPage === 1 ? 0.5 : 1,
                  }}
                >
                  Previous
                </button>
                <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-primary)' }}>
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--color-secondary)',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    opacity: currentPage === totalPages ? 0.5 : 1,
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

        {showCreateModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
            }}
            onClick={() => setShowCreateModal(false)}
          >
            <div
              style={{
                background: 'var(--color-secondary)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-6)',
                width: '100%',
                maxWidth: '480px',
                boxShadow: 'var(--shadow-card)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-4)', color: 'var(--color-accent)' }}>
                Create Project
              </h2>
              <form onSubmit={handleCreateProject}>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Project Name *
                  </label>
                  <input
                    type="text"
                    value={createForm.name}
                    onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                    required
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Description
                  </label>
                  <textarea
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      resize: 'vertical',
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Client
                  </label>
                  <select
                    value={createForm.client_id || ''}
                    onChange={(e) => setCreateForm((f) => ({ ...f, client_id: e.target.value || undefined }))}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      background: 'var(--color-secondary)',
                    }}
                  >
                    <option value="">Select a client</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'transparent',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-md)',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !createForm.name.trim()}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'var(--color-warning)',
                      color: 'var(--color-secondary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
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

        {toast && (
          <div
            style={{
              position: 'fixed',
              bottom: 'var(--space-6)',
              right: 'var(--space-6)',
              padding: 'var(--space-3) var(--space-4)',
              background: 'var(--color-surface)',
              color: 'var(--color-secondary)',
              borderRadius: 'var(--radius-sm)',
              boxShadow: 'var(--shadow-card)',
              zIndex: 1001,
              fontSize: 'var(--font-size-md)',
            }}
          >
            {toast}
          </div>
        )}
      </div>
    </Layout>
  );
}