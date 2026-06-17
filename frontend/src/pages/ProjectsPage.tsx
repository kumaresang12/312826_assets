import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest } from '../types';
import { get_projects, get_clients, create_project, delete_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProjectCreateRequest>({
    name: '',
    client_id: '',
    description: '',
    status: 'Active'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: 10
      };
      if (searchTerm) params.search = searchTerm;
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
      console.error('Failed to load clients:', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchProjects(), fetchClients()]);
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [searchTerm, clientFilter, statusFilter, page]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleFilter = (filterType: 'client' | 'status', value: string) => {
    if (filterType === 'client') {
      setClientFilter(value || null);
    } else {
      setStatusFilter(value || null);
    }
    setPage(1);
  };

  const handleCreateProject = async () => {
    if (!formData.name.trim() || !formData.client_id) {
      setToast('Please fill in required fields');
      return;
    }
    setIsSubmitting(true);
    try {
      await create_project(formData);
      setToast('Project created successfully');
      setIsModalOpen(false);
      setFormData({ name: '', client_id: '', description: '', status: 'Active' });
      fetchProjects();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to archive this project?')) return;
    try {
      await delete_project(id);
      setToast('Project archived successfully');
      fetchProjects();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Active': '#10B981',
      'Completed': '#3B82F6',
      'On Hold': '#F59E0B',
      'Archived': '#6B7280'
    };
    return colors[status] || '#6B7280';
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
      )
    },
    {
      key: 'client_name',
      header: 'Client',
      render: (value) => <span>{String(value || '')}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 500,
            color: '#FFFFFF',
            background: getStatusColor(String(value))
          }}
        >
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(String(value))}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          onClick={(e) => { e.stopPropagation(); handleDeleteProject(row.id); }}
          style={{
            background: 'transparent',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-1) var(--space-2)',
            cursor: 'pointer',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-error)'
          }}
        >
          Delete
        </button>
      )
    }
  ];

  return (
    <Layout>
      <div className="page-content" style={{ padding: 'var(--space-6)' }}>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600, color: 'var(--color-accent)' }}>Projects</h1>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              background: 'var(--gradient-brand)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-2) var(--space-4)',
              fontSize: 'var(--font-size-md)',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Create Project
          </button>
        </div>

        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: '1 1 200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              outline: 'none',
              background: 'var(--color-input-bg)'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilter('client', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              background: 'var(--color-input-bg)',
              cursor: 'pointer',
              minWidth: '150px'
            }}
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={statusFilter || ''}
            onChange={(e) => handleFilter('status', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-size-md)',
              background: 'var(--color-input-bg)',
              cursor: 'pointer',
              minWidth: '150px'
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
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}

        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '48px',
                borderRadius: '4px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}

        {!isLoading && projects.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No projects yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters or create your first project to get started.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              style={{
                marginTop: 'var(--space-4)',
                background: 'var(--gradient-brand)',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                padding: 'var(--space-2) var(--space-4)',
                fontSize: 'var(--font-size-md)',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              Create Project
            </button>
          </div>
        )}

        {!isLoading && projects.length > 0 && (
          <div className="data-table-wrapper">
            <DataTable<ProjectResponse>
              columns={columns}
              data={projects}
              onRowClick={(row) => navigate(`/projects/${row.id}`)}
            />
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination" style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-6)' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: page === 1 ? 'var(--color-muted)' : 'var(--color-secondary)',
                cursor: page === 1 ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)'
              }}
            >
              Previous
            </button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 var(--space-3)', fontSize: 'var(--font-size-sm)' }}>
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                background: page === totalPages ? 'var(--color-muted)' : 'var(--color-secondary)',
                cursor: page === totalPages ? 'not-allowed' : 'pointer',
                fontSize: 'var(--font-size-sm)'
              }}
            >
              Next
            </button>
          </div>
        )}

        {isModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100
            }}
            onClick={() => setIsModalOpen(false)}
          >
            <div
              style={{
                background: 'var(--color-secondary)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--space-6)',
                width: '100%',
                maxWidth: '480px',
                boxShadow: '0px 4px 32px rgba(0,0,0,0.15)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-4)', color: 'var(--color-accent)' }}>
                Create Project
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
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
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      outline: 'none'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      background: 'var(--color-secondary)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">Select a client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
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
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      outline: 'none',
                      resize: 'vertical'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Status
                  </label>
                  <select
                    value={formData.status || 'Active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as typeof PROJECT_STATUS_OPTIONS[number] })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-size-md)',
                      background: 'var(--color-secondary)',
                      cursor: 'pointer'
                    }}
                  >
                    {PROJECT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end', marginTop: 'var(--space-2)' }}>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-secondary)',
                      fontSize: 'var(--font-size-md)',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateProject}
                    disabled={isSubmitting}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      background: isSubmitting ? 'var(--color-muted)' : 'var(--gradient-brand)',
                      color: 'var(--color-secondary)',
                      fontSize: 'var(--font-size-md)',
                      fontWeight: 500,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div
            style={{
              position: 'fixed',
              bottom: 'var(--space-6)',
              right: 'var(--space-6)',
              background: 'var(--color-accent)',
              color: 'var(--color-secondary)',
              padding: 'var(--space-3) var(--space-4)',
              borderRadius: 'var(--radius-sm)',
              boxShadow: '0px 4px 16px rgba(0,0,0,0.2)',
              zIndex: 200,
              fontSize: 'var(--font-size-md)'
            }}
          >
            {toast}
          </div>
        )}
      </div>

      <style>{`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .data-table-wrapper {
          overflow-x: auto;
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--font-size-md);
        }
        .data-table th {
          text-align: left;
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--color-border);
          font-weight: 500;
          color: var(--color-primary);
          background: var(--color-light);
        }
        .data-table td {
          padding: var(--space-3) var(--space-4);
          border-bottom: 1px solid var(--color-border);
          color: var(--color-accent);
        }
        .data-table tbody tr:hover {
          background: var(--color-input-bg);
        }
      `}</style>
    </Layout>
  );
}