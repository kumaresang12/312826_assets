import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_projects, get_clients, create_project, delete_project, BASE } from '../api-client';
import type { ProjectResponse, ClientResponse, ProjectCreateRequest } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProjectCreateRequest>({
    name: '',
    description: '',
    client_id: ''
  });

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (searchTerm) params.search = searchTerm;
      if (clientFilter) params.client_id = clientFilter;
      if (statusFilter) params.status = statusFilter;
      const response = await get_projects(params);
      setProjects(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await get_clients({ page_size: 100 });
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
  }, [searchTerm, clientFilter, statusFilter]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.client_id) return;
    setIsSubmitting(true);
    try {
      const newProject = await create_project(formData);
      setProjects(prev => [newProject, ...prev]);
      setIsModalOpen(false);
      setFormData({ name: '', description: '', client_id: '' });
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
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project archived successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleFilterChange = (type: 'search' | 'client' | 'status', value: string) => {
    if (type === 'search') setSearchTerm(value);
    if (type === 'client') setClientFilter(value || null);
    if (type === 'status') setStatusFilter(value || null);
  };

  const getStatusBadgeStyle = (status: string) => {
    const colors: Record<string, string> = {
      'Active': '#10B981',
      'Completed': '#3B82F6',
      'On Hold': '#F59E0B',
      'Archived': '#6B7280'
    };
    return {
      display: 'inline-block',
      padding: '4px 12px',
      borderRadius: 'var(--radius-full)',
      fontSize: 'var(--font-overline)',
      fontWeight: 500,
      background: `${colors[status] || '#6B7280'}20`,
      color: colors[status] || '#6B7280'
    };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (value) => (
        <span style={{ color: 'var(--color-accent)', fontWeight: 500, cursor: 'pointer' }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'client_name',
      header: 'Client',
      render: (value) => <span>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span style={getStatusBadgeStyle(String(value))}>{String(value)}</span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(String(value))}</span>
    }
  ];

  return (
    <Layout>
      <header className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/home-6.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="topbar-icon" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <main className="page-content" style={{ padding: 'var(--space-6)' }}>
        {toast && (
          <div style={{
            position: 'fixed',
            top: 'var(--space-4)',
            right: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            background: toast.includes('success') ? '#10B981' : '#DC2626',
            color: 'var(--color-secondary)',
            borderRadius: 'var(--radius-sm)',
            zIndex: 1000,
            fontSize: 'var(--font-caption)',
            fontWeight: 500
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
          <h1 style={{
            fontSize: 'var(--font-heading-lg)',
            fontWeight: 600,
            color: 'var(--color-accent)'
          }}>Projects</h1>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
              color: 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            Create Project
          </button>
        </div>
        <div className="filter-bar" style={{
          display: 'flex',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
          flexWrap: 'wrap'
        }}>
          <input
            type="text"
            placeholder="Search projects"
            value={searchTerm}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            style={{
              flex: '1',
              minWidth: '200px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              outline: 'none',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => handleFilterChange('client', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer',
              minWidth: '150px'
            }}
          >
            <option value="">All Clients</option>
            {clients.map(client => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </select>
          <select
            value={statusFilter || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 'var(--font-caption)',
              background: 'var(--color-secondary)',
              color: 'var(--color-accent)',
              cursor: 'pointer',
              minWidth: '150px'
            }}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: 'var(--radius-sm)',
            color: '#DC2626',
            marginBottom: 'var(--space-4)'
          }}>
            {error}
          </div>
        )}
        <div className="data-table-wrapper" style={{
          background: 'var(--color-secondary)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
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
                  animation: 'skeleton-pulse 1.5s infinite'
                }} />
              ))}
            </div>
          )}
          {!isLoading && projects.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-primary)'
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500 }}>No projects yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                Try adjusting your filters or create your first project to get started.
              </p>
            </div>
          )}
          {!isLoading && projects.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={String(col.key)}
                        style={{
                          textAlign: 'left',
                          padding: 'var(--space-3) var(--space-4)',
                          borderBottom: '1px solid var(--color-border)',
                          fontSize: 'var(--font-caption)',
                          fontWeight: 500,
                          color: 'var(--color-primary)',
                          background: 'var(--color-light)'
                        }}
                      >
                        {col.header}
                      </th>
                    ))}
                    <th style={{
                      textAlign: 'right',
                      padding: 'var(--space-3) var(--space-4)',
                      borderBottom: '1px solid var(--color-border)',
                      fontSize: 'var(--font-caption)',
                      fontWeight: 500,
                      color: 'var(--color-primary)',
                      background: 'var(--color-light)',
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
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      {columns.map((col) => (
                        <td
                          key={String(col.key)}
                          style={{
                            padding: 'var(--space-3) var(--space-4)',
                            borderBottom: '1px solid var(--color-border)',
                            fontSize: 'var(--font-caption)',
                            color: 'var(--color-accent)'
                          }}
                        >
                          {col.render
                            ? col.render(project[col.key], project)
                            : String(project[col.key] ?? '')}
                        </td>
                      ))}
                      <td style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--color-border)',
                        textAlign: 'right'
                      }}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProject(project.id);
                          }}
                          disabled={deletingId === project.id}
                          style={{
                            padding: 'var(--space-1) var(--space-2)',
                            background: 'transparent',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 'var(--font-overline)',
                            color: deletingId === project.id ? 'var(--color-muted)' : '#DC2626',
                            cursor: deletingId === project.id ? 'not-allowed' : 'pointer'
                          }}
                        >
                          {deletingId === project.id ? 'Archiving...' : 'Archive'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {isModalOpen && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}>
            <div style={{
              background: 'var(--color-secondary)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-6)',
              width: '100%',
              maxWidth: '480px',
              margin: 'var(--space-4)'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--space-6)'
              }}>
                <h2 style={{
                  fontSize: 'var(--font-heading-lg)',
                  fontWeight: 600,
                  color: 'var(--color-accent)'
                }}>Create Project</h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '24px',
                    cursor: 'pointer',
                    color: 'var(--color-primary)',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>
              <form onSubmit={handleCreateProject}>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 'var(--font-caption)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-2)'
                  }}>
                    Project Name <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                    style={{
                      width: '100%',
                      padding: 'var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-caption)',
                      outline: 'none',
                      background: 'var(--color-secondary)',
                      color: 'var(--color-accent)'
                    }}
                    placeholder="Enter project name"
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 'var(--font-caption)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-2)'
                  }}>
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    style={{
                      width: '100%',
                      padding: 'var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-caption)',
                      outline: 'none',
                      resize: 'vertical',
                      fontFamily: 'inherit',
                      background: 'var(--color-secondary)',
                      color: 'var(--color-accent)'
                    }}
                    placeholder="Enter project description"
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 'var(--font-caption)',
                    fontWeight: 500,
                    color: 'var(--color-accent)',
                    marginBottom: 'var(--space-2)'
                  }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, client_id: e.target.value }))}
                    required
                    style={{
                      width: '100%',
                      padding: 'var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-caption)',
                      background: 'var(--color-secondary)',
                      color: 'var(--color-accent)',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">Select a client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>{client.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'transparent',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-caption)',
                      fontWeight: 500,
                      cursor: 'pointer',
                      color: 'var(--color-accent)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || !formData.name || !formData.client_id}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: isSubmitting || !formData.name || !formData.client_id
                        ? 'var(--color-muted)'
                        : 'linear-gradient(135deg, var(--color-teal-start) 0%, var(--color-teal-end) 100%)',
                      color: 'var(--color-secondary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--font-caption)',
                      fontWeight: 500,
                      cursor: isSubmitting || !formData.name || !formData.client_id ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </Layout>
  );
}