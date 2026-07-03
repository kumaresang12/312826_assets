import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_projects, add_project_to_favorites, remove_project_from_favorites } from '../api-client';
import type { ProjectResponse, ProjectListParams } from '../types';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [togglingFavorite, setTogglingFavorite] = useState<string | null>(null);

  const loadProjects = useCallback(async (params: ProjectListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_projects({
        search: params.search || undefined,
        status: params.status,
        page: params.page || pagination.page,
        page_size: params.page_size || pagination.page_size,
      });
      setProjects(response.items);
      setPagination(response.pagination);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size]);

  useEffect(() => {
    loadProjects({});
  }, []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadProjects({ search: value, page: 1 });
    }, 300);
    setDebounceTimer(timer);
  };

  const handleToggleFavorite = async (project: ProjectResponse) => {
    setTogglingFavorite(project.id);
    try {
      if (project.is_favorited) {
        await remove_project_from_favorites(project.id);
      } else {
        await add_project_to_favorites(project.id);
      }
      setProjects(prev => prev.map(p => 
        p.id === project.id ? { ...p, is_favorited: !p.is_favorited } : p
      ));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTogglingFavorite(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    loadProjects({ search, page: newPage });
  };

  const handlePageSizeChange = (newSize: number) => {
    setPagination(prev => ({ ...prev, page_size: newSize, page: 1 }));
    loadProjects({ search, page_size: newSize, page: 1 });
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Active': return 'status-active';
      case 'Completed': return 'status-completed';
      case 'On Hold': return 'status-on-hold';
      case 'Cancelled': return 'status-cancelled';
      default: return '';
    }
  };

  const startItem = (pagination.page - 1) * pagination.page_size + 1;
  const endItem = Math.min(pagination.page * pagination.page_size, pagination.total_items);

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Browse and manage all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-48.svg`} alt="" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>
      {loading && <div className="loading-state">Loading projects...</div>}
      {error && <div className="error-state">{error}</div>}
      {!loading && !error && projects.length === 0 && (
        <div className="empty-state">
          <p>No projects found.</p>
        </div>
      )}
      {!loading && !error && projects.length > 0 && (
        <>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th><span>Project Name</span></th>
                  <th><span>Client</span></th>
                  <th><span>Status</span></th>
                  <th><span>Steps</span></th>
                  <th><span>Tasks</span></th>
                  <th><span>Favorite</span></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td><span className="client-name">{project.project_name}</span></td>
                    <td><span className="project-name">{project.client_name}</span></td>
                    <td>
                      <span className={`project-status-badge ${getStatusClass(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td><span className="project-name">{project.step_count}</span></td>
                    <td><span className="project-name">{project.task_count}</span></td>
                    <td>
                      <button
                        className="favorite-btn"
                        onClick={() => handleToggleFavorite(project)}
                        disabled={togglingFavorite === project.id}
                        type="button"
                        aria-label={project.is_favorited ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <span className={`star ${project.is_favorited ? 'filled' : 'empty'}`}>★</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="showing-text">Showing {startItem}–{endItem} of {pagination.total_items} results</span>
              <span className="page-size-label">Results per page</span>
              <select
                className="page-size-select"
                value={pagination.page_size}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                type="button"
              >
                <img src={`${BASE}/icons/svg-67.svg`} alt="Previous" />
              </button>
              {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  className={`pagination-btn ${pagination.page === pageNum ? 'active' : ''}`}
                  onClick={() => handlePageChange(pageNum)}
                  type="button"
                >
                  {pageNum}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
                type="button"
              >
                <img src={`${BASE}/icons/svg-68.svg`} alt="Next" />
              </button>
            </div>
          </div>
        </>
      )}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}