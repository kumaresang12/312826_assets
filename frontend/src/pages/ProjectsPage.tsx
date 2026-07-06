import React, { useState, useEffect, useCallback } from 'react';
import { BASE, list_projects, list_clients, create_project } from '../api-client';
import type { ProjectListResponse, ClientListResponse, ProjectCreateRequest } from '../types';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectListResponse | null>(null);
  const [clients, setClients] = useState<ClientListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<ProjectCreateRequest>({ name: '', client_id: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_projects({
        search: search || undefined,
        client_id: selectedClient || undefined,
        page,
        page_size: pageSize
      });
      setProjects(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedClient, page, pageSize]);

  const loadClients = useCallback(async () => {
    try {
      const data = await list_clients({ page_size: 100 });
      setClients(data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateProject = async () => {
    if (!createForm.name.trim() || !createForm.client_id) {
      setToast({ message: 'Please fill in required fields', type: 'error' });
      return;
    }
    setCreating(true);
    try {
      await create_project(createForm);
      setToast({ message: 'Project created successfully', type: 'success' });
      setShowCreateModal(false);
      setCreateForm({ name: '', client_id: '', description: '' });
      loadProjects();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setCreating(false);
    }
  };

  const totalPages = projects?.pagination.total_pages || 1;
  const totalItems = projects?.pagination.total_items || 0;
  const startItem = totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="projects-page">
      <div className="projects-header-section">
        <h1 className="projects-title">Projects</h1>
        <p className="projects-subtitle">Manage all your projects across clients</p>
      </div>
      <div className="projects-toolbar">
        <div className="projects-search-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="Search" className="projects-search-icon" />
          <input
            type="text"
            className="projects-search-input"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="projects-filter-select-wrapper">
          <select
            className="projects-filter-select"
            value={selectedClient}
            onChange={(e) => { setSelectedClient(e.target.value); setPage(1); }}
          >
            <option value="">All Clients</option>
            {clients?.data.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="projects-filter-select-icon" />
        </div>
        <button className="projects-create-btn" type="button" onClick={() => setShowCreateModal(true)}>
          <span>+ New Project</span>
        </button>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      ) : projects?.data && projects.data.length > 0 ? (
        <>
          <div className="projects-table-container">
            <div className="projects-table-header">
              <div className="projects-table-header-cell name">
                <span>Project Name</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="projects-table-header-cell client">
                <span>Client</span>
                <img src={`${BASE}/icons/svg-61.svg`} alt="Sort" style={{ width: 12, height: 12 }} />
              </div>
              <div className="projects-table-header-cell steps">Steps</div>
              <div className="projects-table-header-cell tasks">Tasks</div>
              <div className="projects-table-header-cell created">Created</div>
            </div>
            {projects.data.map(project => (
              <div className="projects-table-row" key={project.id}>
                <div className="projects-table-cell name">
                  <img src={`${BASE}/icons/svg-85.svg`} alt="Project" className="projects-table-cell-icon" />
                  <span>{project.name}</span>
                </div>
                <div className="projects-table-cell client">{project.client_name || '-'}</div>
                <div className="projects-table-cell steps">{project.step_count ?? 0}</div>
                <div className="projects-table-cell tasks">{project.task_count ?? 0}</div>
                <div className="projects-table-cell created">
                  {project.created_at ? new Date(project.created_at).toLocaleDateString() : '-'}
                </div>
              </div>
            ))}
          </div>
          <div className="projects-pagination">
            <div className="projects-pagination-info">
              <span className="projects-pagination-text">Showing {startItem}–{endItem} of {totalItems} results</span>
              <div className="projects-page-size">
                <span className="projects-page-size-label">Results per page</span>
                <div className="projects-page-size-select-wrapper">
                  <select
                    className="projects-page-size-select"
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="projects-page-size-icon" />
                </div>
              </div>
            </div>
            <div className="projects-pagination-controls">
              <button
                className="projects-pagination-btn prev"
                type="button"
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
              >
                <img src={`${BASE}/icons/svg-77.svg`} alt="Prev" style={{ width: 16, height: 16 }} />
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`projects-pagination-btn num ${page === p ? 'active' : ''}`}
                  type="button"
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                className="projects-pagination-btn next"
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
              >
                <img src={`${BASE}/icons/svg-78.svg`} alt="Next" style={{ width: 16, height: 16 }} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">No projects found.</div>
      )}
      {showCreateModal && (
        <>
          <div className="create-modal-overlay" onClick={() => setShowCreateModal(false)} />
          <div className="create-modal">
            <div className="create-modal-header">
              <span className="create-modal-title">Create New Project</span>
              <button className="create-modal-close" type="button" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="create-modal-body">
              <div className="create-modal-field">
                <label className="create-modal-label">Project Name *</label>
                <input
                  type="text"
                  className="create-modal-input"
                  placeholder="Enter project name"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="create-modal-field">
                <label className="create-modal-label">Client *</label>
                <div className="create-modal-select-wrapper">
                  <select
                    className="create-modal-select"
                    value={createForm.client_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, client_id: e.target.value }))}
                  >
                    <option value="">Select a client</option>
                    {clients?.data.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <img src={`${BASE}/icons/image.svg`} alt="Dropdown" className="create-modal-select-icon" />
                </div>
              </div>
              <div className="create-modal-field">
                <label className="create-modal-label">Description</label>
                <textarea
                  className="create-modal-textarea"
                  placeholder="Enter project description (optional)"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>
            <div className="create-modal-footer">
              <button className="create-modal-cancel" type="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="create-modal-submit" type="button" onClick={handleCreateProject} disabled={creating}>
                {creating ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}