import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProjectResponse, ClientResponse, ProjectCreate } from '../types';
import { get_projects, get_clients, create_project, delete_project, archive_project } from '../api-client';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [archiving, setArchiving] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState<ProjectCreate>({ name: '', description: '', client_id: '' });

  const fetchProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { search?: string; client_id?: string } = {};
      if (search) params.search = search;
      if (clientFilter) params.client_id = clientFilter;
      const res = await get_projects(params);
      setProjects(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadInitial = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [projectsRes, clientsRes] = await Promise.all([get_projects(), get_clients()]);
        setProjects(projectsRes.items);
        setClients(clientsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        fetchProjects();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [search, clientFilter]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.client_id) return;
    setCreating(true);
    try {
      const newProject = await create_project(formData);
      setProjects(prev => [...prev, newProject]);
      setShowCreateModal(false);
      setFormData({ name: '', description: '', client_id: '' });
      setToast('Project created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    setDeleting(id);
    try {
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project deleted');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleArchiveProject = async (project: ProjectResponse) => {
    setArchiving(project.id);
    try {
      const updated = await archive_project(project.id, !project.archived);
      setProjects(prev => prev.map(p => (p.id === updated.id ? updated : p)));
      setToast(updated.archived ? 'Project archived' : 'Project unarchived');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setArchiving(null);
    }
  };

  const handleRowClick = (row: ProjectResponse) => {
    navigate(`/projects/${row.id}`);
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Project Name' },
    { key: 'client_name', header: 'Client' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => {
        const d = new Date(value as string);
        return d.toLocaleDateString();
      }
    },
    {
      key: 'archived',
      header: 'Status',
      render: (value) => (
        <span
          style={{
            display: 'inline-block',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            fontWeight: 500,
            background: value ? '#6B7280' : '#10B981',
            color: '#fff'
          }}
        >
          {value ? 'Archived' : 'Active'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleArchiveProject(row);
            }}
            disabled={archiving === row.id}
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              border: '1px solid var(--color-border)',
              borderRadius: '4px',
              background: 'transparent',
              cursor: archiving === row.id ? 'not-allowed' : 'pointer',
              color: 'var(--color-accent)'
            }}
          >
            {archiving === row.id ? '...' : row.archived ? 'Unarchive' : 'Archive'}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteProject(row.id);
            }}
            disabled={deleting === row.id}
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              border: '1px solid #FCA5A5',
              borderRadius: '4px',
              background: 'transparent',
              cursor: deleting === row.id ? 'not-allowed' : 'pointer',
              color: '#DC2626'
            }}
          >
            {deleting === row.id ? '...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <Layout>
      <div style={{ padding: 'var(--space-6)', maxWidth: '1200px', margin: '0 auto' }}>
        {toast && (
          <div
            style={{
              position: 'fixed',
              top: 'calc(var(--topbar-height) + var(--space-4))',
              right: 'var(--space-6)',
              padding: 'var(--space-3) var(--space-4)',
              background: 'var(--color-surface)',
              color: 'var(--color-text)',
              borderRadius: '6px',
              zIndex: 1000,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            {toast}
          </div>
        )}
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--color-accent)' }}>Projects</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
              color: '#fff',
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
        <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
          <input
            type="text"
            placeholder="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              maxWidth: '300px',
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '14px',
              outline: 'none'
            }}
          />
          <select
            value={clientFilter || ''}
            onChange={(e) => setClientFilter(e.target.value || null)}
            style={{
              padding: 'var(--space-2) var(--space-3)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '14px',
              outline: 'none',
              minWidth: '180px'
            }}
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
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
              marginBottom: 'var(--space-4)'
            }}
          >
            {error}
          </div>
        )}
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
                  animation: 'skeleton-pulse 1.5s infinite'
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
              color: 'var(--color-text-secondary)'
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No projects found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
              Try adjusting your filters or create your first project to get started.
            </p>
          </div>
        )}
        {!isLoading && projects.length > 0 && (
          <div className="data-table-wrapper" style={{ background: 'var(--color-secondary)', borderRadius: '8px', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
            <DataTable<ProjectResponse>
              columns={columns}
              data={projects}
              sortable={['name', 'client_name', 'created_at']}
              onRowClick={handleRowClick}
            />
          </div>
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
              zIndex: 1000
            }}
            onClick={() => setShowCreateModal(false)}
          >
            <div
              style={{
                background: 'var(--color-secondary)',
                borderRadius: '12px',
                padding: 'var(--space-6)',
                width: '100%',
                maxWidth: '480px',
                boxShadow: '0 4px 24px rgba(0,0,0,0.15)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: 'var(--space-4)', color: 'var(--color-accent)' }}>Create Project</h2>
              <form onSubmit={handleCreateProject}>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Project Name <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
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
                      resize: 'vertical'
                    }}
                  />
                </div>
                <div style={{ marginBottom: 'var(--space-6)' }}>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, marginBottom: 'var(--space-1)', color: 'var(--color-accent)' }}>
                    Client <span style={{ color: '#DC2626' }}>*</span>
                  </label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: 'var(--space-2) var(--space-3)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '6px',
                      fontSize: '14px',
                      outline: 'none'
                    }}
                  >
                    <option value="">Select a client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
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
                      borderRadius: '6px',
                      background: 'transparent',
                      fontSize: '14px',
                      cursor: 'pointer',
                      color: 'var(--color-accent)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating || !formData.name.trim() || !formData.client_id}
                    style={{
                      padding: 'var(--space-2) var(--space-4)',
                      background: 'linear-gradient(90deg, var(--color-teal-start), var(--color-gold-end))',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: creating ? 'not-allowed' : 'pointer',
                      opacity: creating || !formData.name.trim() || !formData.client_id ? 0.6 : 1
                    }}
                  >
                    {creating ? 'Creating...' : 'Create Project'}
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