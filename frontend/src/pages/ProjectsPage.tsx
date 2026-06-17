import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  UserProjectResponse,
  ClientResponse,
  ProjectCreateRequest,
  UserProjectListParams
} from '../types';
import { BASE } from '../api-client';
import Layout from '../components/Layout';
import DataTable, { Column } from '../components/DataTable';

async function get_user_projects(params: UserProjectListParams = {}): Promise<{ items: UserProjectResponse[]; pagination: { page: number; page_size: number; total_items: number; total_pages: number } }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/user/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function get_clients(): Promise<{ items: ClientResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/clients`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function create_project(data: ProjectCreateRequest): Promise<UserProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/user/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function delete_user_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/user/projects/${project_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<UserProjectResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', client_id: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [projectsData, clientsData] = await Promise.all([
          get_user_projects({ page: 1, page_size: 10, sort_by: sortBy, order: sortOrder }),
          get_clients()
        ]);
        setProjects(projectsData.items);
        setTotalPages(projectsData.pagination.total_pages);
        setClients(clientsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: UserProjectListParams = {
        page: currentPage,
        page_size: 10,
        sort_by: sortBy,
        order: sortOrder
      };
      if (search) params.search = search;
      if (clientFilter) params.client_id = clientFilter;
      if (statusFilter) params.status = statusFilter;
      const data = await get_user_projects(params);
      setProjects(data.items);
      setTotalPages(data.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [search, clientFilter, statusFilter, sortBy, sortOrder, currentPage]);

  const handleSearch = (value: string) => {
    setSearch(value);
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
      setToast('Please fill in all required fields');
      return;
    }
    setIsSubmitting(true);
    try {
      const newProject = await create_project(formData);
      setProjects((prev) => [newProject, ...prev]);
      setIsCreateModalOpen(false);
      setFormData({ name: '', client_id: '', description: '' });
      setToast('Project created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to archive this project?')) return;
    setDeletingId(id);
    try {
      await delete_user_project(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast('Project archived successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#22c55e';
      case 'completed': return '#6366f1';
      case 'archived': return '#94a3b8';
      default: return '#94a3b8';
    }
  };

  const columns: Column<UserProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (_, row) => (
        <span style={{ color: 'var(--color-bg)', fontWeight: 500, cursor: 'pointer' }}>
          {row.name}
        </span>
      )
    },
    { key: 'client_name', header: 'Client' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '12px',
          fontWeight: 500,
          backgroundColor: `${getStatusColor(String(value))}20`,
          color: getStatusColor(String(value))
        }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'pending_task_count',
      header: 'Pending Tasks',
      render: (value) => <span>{value ?? 0}</span>
    },
    {
      key: 'updated_at',
      header: 'Last Updated',
      render: (value) => <span>{formatDate(String(value))}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          onClick={(e) => { e.stopPropagation(); handleDeleteProject(row.id); }}
          disabled={deletingId === row.id}
          style={{
            padding: '6px 12px',
            fontSize: '12px',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            background: 'transparent',
            color: 'var(--color-secondary)',
            cursor: deletingId === row.id ? 'not-allowed' : 'pointer'
          }}
        >
          {deletingId === row.id ? 'Archiving...' : 'Archive'}
        </button>
      )
    }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-6)'
        }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 500,
            color: 'var(--color-accent)',
            fontFamily: 'var(--font-inter)'
          }}>Projects</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--color-bg)',
              color: 'var(--color-primary)',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Create Project
          </button>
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
            alignItems: 'center'
          }}>
            <span>{error}</span>
            <button onClick={fetchProjects} style={{
              padding: '6px 12px',
              background: '#DC2626',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}>Retry</button>
          </div>
        )}

        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-4)',
          flexWrap: 'wrap'
        }}>
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            style={{
              flex: 1,
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
              fontFamily: 'var(--font-inter)'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => { setClientFilter(e.target.value || null); setCurrentPage(1); }}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'var(--color-primary)',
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
            onChange={(e) => { setStatusFilter(e.target.value || null); setCurrentPage(1); }}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'var(--color-primary)',
              cursor: 'pointer',
              minWidth: '150px'
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="data-table-wrapper" style={{
          background: 'var(--color-primary)',
          borderRadius: '12px',
          border: '1px solid var(--color-success)',
          overflow: 'hidden'
        }}>
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: 'var(--space-4)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" style={{
                  height: '48px',
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 1.5s infinite'
                }} />
              ))}
            </div>
          )}
          {!isLoading && projects.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-secondary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No projects yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Create your first project to get started.
              </p>
            </div>
          )}
          {!isLoading && projects.length > 0 && (
            <DataTable<UserProjectResponse>
              columns={columns}
              data={projects}
              onRowClick={(row) => navigate(`/projects/${row.id}`)}
            />
          )}
        </div>

        {totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-4)'
          }}>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1
              }}
            >
              Previous
            </button>
            <span style={{ fontSize: '14px', color: 'var(--color-secondary)' }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1
              }}
            >
              Next
            </button>
          </div>
        )}

        {isCreateModalOpen && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div style={{
              background: 'var(--color-primary)',
              borderRadius: '12px',
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: '480px',
              margin: 'var(--space-4)'
            }}>
              <h2 style={{
                fontSize: '20px',
                fontWeight: 500,
                color: 'var(--color-accent)',
                marginBottom: 'var(--space-4)'
              }}>Create Project</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    Project Name <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  />
                </div>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      background: 'var(--color-primary)',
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
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      resize: 'vertical',
                      fontFamily: 'var(--font-inter)'
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end', marginTop: 'var(--space-2)' }}>
                  <button
                    onClick={() => { setIsCreateModalOpen(false); setFormData({ name: '', client_id: '', description: '' }); }}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      background: 'transparent',
                      fontSize: '14px',
                      cursor: 'pointer',
                      color: 'var(--color-secondary)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateProject}
                    disabled={isSubmitting}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'var(--color-bg)',
                      color: 'var(--color-primary)',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: isSubmitting ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting ? 0.7 : 1
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </div>
    </Layout>
  );
}