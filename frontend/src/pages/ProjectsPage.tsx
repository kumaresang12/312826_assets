import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { BASE, get_user_projects, get_clients, create_user_project, delete_user_project } from '../api-client';
import type { UserProjectResponse, ClientResponse, CreateProjectRequest } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<UserProjectResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateProjectRequest>({ name: '', client_id: '', description: null });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_user_projects({
        search: searchTerm || undefined,
        client_id: selectedClient || undefined,
        status: selectedStatus || undefined,
        sort_by: sortBy,
        order: sortOrder,
        page: currentPage,
        page_size: 10
      });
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
      console.error('Failed to fetch clients:', e);
    }
  };

  useEffect(() => {
    Promise.all([fetchProjects(), fetchClients()]);
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [searchTerm, selectedClient, selectedStatus, sortBy, sortOrder, currentPage]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: 'client' | 'status', value: string) => {
    if (filter === 'client') {
      setSelectedClient(value || null);
    } else {
      setSelectedStatus(value || null);
    }
    setCurrentPage(1);
  };

  const handleSort = (column: string) => {
    if (column === sortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const handleCreateProject = async () => {
    if (!formData.name.trim() || !formData.client_id) return;
    setIsSubmitting(true);
    try {
      const newProject = await create_user_project(formData);
      setProjects(prev => [newProject, ...prev]);
      setIsCreateModalOpen(false);
      setFormData({ name: '', client_id: '', description: null });
      setToast('Project created successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Are you sure you want to archive this project?')) return;
    setDeletingId(id);
    try {
      await delete_user_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project archived successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: '#22c55e',
      completed: '#6366f1',
      archived: '#94a3b8'
    };
    return colors[status] || '#94a3b8';
  };

  const columns: Column<UserProjectResponse>[] = [
    { key: 'name', header: 'Project Name' },
    { key: 'client_name', header: 'Client', render: (val) => String(val || '-') },
    {
      key: 'status',
      header: 'Status',
      render: (val) => (
        <span style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: '12px',
          fontSize: '12px',
          fontWeight: 500,
          background: `${getStatusColor(String(val))}20`,
          color: getStatusColor(String(val)),
          textTransform: 'capitalize'
        }}>
          {String(val)}
        </span>
      )
    },
    { key: 'task_count', header: 'Tasks', render: (val) => String(val ?? 0) },
    { key: 'updated_at', header: 'Last Updated', render: (val) => formatDate(String(val)) }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: 'var(--space-3) var(--space-4)',
            background: toast.includes('success') ? '#22c55e' : '#ef4444',
            color: 'white',
            borderRadius: '8px',
            zIndex: 1000,
            fontSize: '14px',
            fontWeight: 500,
            boxShadow: '0px 4px 12px rgba(0,0,0,0.15)'
          }}>
            {toast}
          </div>
        )}

        <div className="page-header" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-6)'
        }}>
          <div>
            <h1 style={{
              fontFamily: 'var(--font-graphik)',
              fontSize: '28px',
              fontWeight: 500,
              color: 'var(--color-accent)',
              marginBottom: 'var(--space-1)'
            }}>Projects</h1>
            <p style={{
              fontFamily: 'var(--font-graphik)',
              fontSize: '14px',
              color: 'var(--color-secondary)'
            }}>Manage your projects and track progress</p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              background: 'var(--gradient-primary)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'var(--font-graphik)'
            }}
          >
            <img src={`${BASE}/icons/folder-plus.svg`} alt="create" style={{ width: '18px', height: '18px', filter: 'brightness(0) invert(1)' }} />
            Create Project
          </button>
        </div>

        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          flexWrap: 'wrap'
        }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '300px' }}>
            <img
              src={`${BASE}/icons/search-lg.svg`}
              alt="search"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '18px',
                height: '18px',
                opacity: 0.5
              }}
            />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                padding: 'var(--space-2) var(--space-3) var(--space-2) 40px',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontSize: '14px',
                fontFamily: 'var(--font-graphik)',
                outline: 'none',
                background: 'var(--color-primary)'
              }}
            />
          </div>
          <select
            value={selectedClient || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'var(--font-graphik)',
              background: 'var(--color-primary)',
              minWidth: '150px',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="">All Clients</option>
            {clients.map(client => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </select>
          <select
            value={selectedStatus || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontSize: '14px',
              fontFamily: 'var(--font-graphik)',
              background: 'var(--color-primary)',
              minWidth: '150px',
              cursor: 'pointer',
              outline: 'none',
              textTransform: 'capitalize'
            }}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status} style={{ textTransform: 'capitalize' }}>{status}</option>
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
            alignItems: 'center'
          }}>
            <span>{error}</span>
            <button
              onClick={() => fetchProjects()}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: '#DC2626',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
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
                height: '48px',
                borderRadius: '4px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}

        {!isLoading && !error && projects.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <img src={`${BASE}/icons/folder-plus.svg`} alt="no projects" style={{ width: '48px', height: '48px', opacity: 0.3, marginBottom: 'var(--space-4)' }} />
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No projects yet</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              Create your first project to get started.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              style={{
                marginTop: 'var(--space-4)',
                padding: 'var(--space-2) var(--space-4)',
                background: 'var(--gradient-primary)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'var(--font-graphik)'
              }}
            >
              Create Project
            </button>
          </div>
        )}

        {!isLoading && !error && projects.length > 0 && (
          <div className="data-table-wrapper" style={{
            background: 'var(--color-primary)',
            borderRadius: '12px',
            border: '1px solid var(--color-success)',
            overflow: 'hidden'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-success)' }}>
                  {columns.map((col) => {
                    const isSortable = ['name', 'created_at', 'updated_at'].includes(String(col.key));
                    return (
                      <th
                        key={String(col.key)}
                        onClick={() => isSortable && handleSort(String(col.key))}
                        style={{
                          padding: 'var(--space-3) var(--space-4)',
                          textAlign: 'left',
                          fontFamily: 'var(--font-graphik)',
                          fontSize: '12px',
                          fontWeight: 500,
                          color: 'var(--color-secondary)',
                          cursor: isSortable ? 'pointer' : 'default',
                          userSelect: 'none',
                          background: 'var(--color-error)'
                        }}
                      >
                        {col.header}
                        {isSortable && sortBy === String(col.key) && (
                          <span style={{ marginLeft: '4px' }}>{sortOrder === 'asc' ? '▲' : '▼'}</span>
                        )}
                      </th>
                    );
                  })}
                  <th style={{
                    padding: 'var(--space-3) var(--space-4)',
                    textAlign: 'right',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: 'var(--color-secondary)',
                    background: 'var(--color-error)',
                    width: '80px'
                  }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr
                    key={project.id}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    style={{
                      borderBottom: '1px solid var(--color-success)',
                      cursor: 'pointer',
                      transition: 'background 0.2s ease'
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-error)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    {columns.map((col) => (
                      <td
                        key={String(col.key)}
                        style={{
                          padding: 'var(--space-3) var(--space-4)',
                          fontFamily: 'var(--font-graphik)',
                          fontSize: '14px',
                          color: 'var(--color-accent)'
                        }}
                      >
                        {col.render ? col.render(project[col.key], project) : String(project[col.key] ?? '-')}
                      </td>
                    ))}
                    <td style={{ padding: 'var(--space-3) var(--space-4)', textAlign: 'right' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProject(project.id);
                        }}
                        disabled={deletingId === project.id}
                        style={{
                          padding: 'var(--space-1) var(--space-2)',
                          background: 'transparent',
                          border: '1px solid #FCA5A5',
                          borderRadius: '4px',
                          cursor: deletingId === project.id ? 'not-allowed' : 'pointer',
                          opacity: deletingId === project.id ? 0.5 : 1
                        }}
                      >
                        <img src={`${BASE}/icons/trash-01.svg`} alt="delete" style={{ width: '16px', height: '16px' }} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && totalPages > 1 && (
          <div className="pagination-bar" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'var(--space-2)',
            marginTop: 'var(--space-4)'
          }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.5 : 1,
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px'
              }}
            >
              Previous
            </button>
            <span style={{
              fontFamily: 'var(--font-graphik)',
              fontSize: '14px',
              color: 'var(--color-secondary)'
            }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: 'var(--space-2) var(--space-3)',
                border: '1px solid var(--color-success)',
                borderRadius: '6px',
                background: 'var(--color-primary)',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.5 : 1,
                fontFamily: 'var(--font-graphik)',
                fontSize: '14px'
              }}
            >
              Next
            </button>
          </div>
        )}

        {isCreateModalOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}>
            <div style={{
              background: 'var(--color-primary)',
              borderRadius: '16px',
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0px 4px 27px rgba(0,0,0,0.15)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--space-4)'
              }}>
                <h2 style={{
                  fontFamily: 'var(--font-graphik)',
                  fontSize: '20px',
                  fontWeight: 500,
                  color: 'var(--color-accent)'
                }}>Create Project</h2>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 'var(--space-1)'
                  }}
                >
                  <img src={`${BASE}/icons/x-close.svg`} alt="close" style={{ width: '20px', height: '20px' }} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontFamily: 'var(--font-graphik)',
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
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter project name"
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'var(--font-graphik)',
                      outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, client_id: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'var(--font-graphik)',
                      outline: 'none',
                      background: 'var(--color-primary)'
                    }}
                  >
                    <option value="">Select a client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>{client.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{
                    display: 'block',
                    fontFamily: 'var(--font-graphik)',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-1)'
                  }}>
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                    placeholder="Enter project description"
                    rows={4}
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontFamily: 'var(--font-graphik)',
                      outline: 'none',
                      resize: 'vertical'
                    }}
                  />
                </div>

                <div style={{
                  display: 'flex',
                  gap: 'var(--space-3)',
                  justifyContent: 'flex-end',
                  marginTop: 'var(--space-2)'
                }}>
                  <button
                    onClick={() => setIsCreateModalOpen(false)}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      border: '1px solid var(--color-success)',
                      borderRadius: '8px',
                      background: 'transparent',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-graphik)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateProject}
                    disabled={isSubmitting || !formData.name.trim() || !formData.client_id}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'var(--gradient-primary)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: isSubmitting || !formData.name.trim() || !formData.client_id ? 'not-allowed' : 'pointer',
                      fontFamily: 'var(--font-graphik)',
                      opacity: isSubmitting || !formData.name.trim() || !formData.client_id ? 0.5 : 1
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}