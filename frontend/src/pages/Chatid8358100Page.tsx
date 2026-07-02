import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_projects, archive_project, get_current_user } from '../api-client';
import type { ProjectResponse, FilterOption, FilterCounts, UserResponse } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [filterCounts, setFilterCounts] = useState<FilterCounts>({ all: 0, created_by_me: 0, assigned_to_me: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [, setCurrentUser] = useState<UserResponse | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadProjects = async (searchTerm: string, filterVal: FilterOption) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_projects({ search: searchTerm || undefined, filter: filterVal });
      setProjects(response.items);
      setFilterCounts(response.filter_counts);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    get_current_user().then(setCurrentUser).catch(() => {});
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadProjects(search, filter);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search, filter]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleFilterChange = (newFilter: FilterOption) => {
    setFilter(newFilter);
  };

  const handleMenuToggle = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === projectId ? null : projectId);
  };

  const handleEditClick = (e: React.MouseEvent, project: ProjectResponse) => {
    e.stopPropagation();
    setOpenMenuId(null);
    navigate(`/projects/${project.id}`);
  };

  const handleArchiveClick = (e: React.MouseEvent, project: ProjectResponse) => {
    e.stopPropagation();
    setSelectedProject(project);
    setIsArchiveModalOpen(true);
    setOpenMenuId(null);
  };

  const handleArchiveConfirm = async () => {
    if (!selectedProject) return;
    setArchiving(true);
    try {
      const response = await archive_project(selectedProject.id);
      setIsArchiveModalOpen(false);
      setToast(response.message || `${selectedProject.name} project moved to Archive`);
      setSelectedProject(null);
      loadProjects(search, filter);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setArchiving(false);
    }
  };

  const handleArchiveCancel = () => {
    setIsArchiveModalOpen(false);
    setSelectedProject(null);
  };

  const handleCardClick = (projectId: string) => {
    navigate(`/projects/${projectId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `Created on: ${day} ${month} ${year}`;
  };

  const getAvatarColor = (index: number) => {
    const colors = ['teal', 'blue', 'yellow'];
    return colors[index % colors.length];
  };

  const renderAvatars = (users: ProjectResponse['assigned_users'], count: number) => {
    const displayUsers = users.slice(0, 2);
    const remaining = count - displayUsers.length;
    return (
      <div className="project-card-avatars">
        {displayUsers.map((user, idx) => (
          <div key={user.id} className={`project-card-avatar ${getAvatarColor(idx)}`}>
            {user.initials}
          </div>
        ))}
        {remaining > 0 && (
          <div className="project-card-avatar yellow overflow">+{remaining}</div>
        )}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage and track all your transformation initiatives</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/projects/new')}>
          <img src={`${BASE}/icons/svg.svg`} alt="Add" style={{ width: 16, height: 16 }} />
          <span>Create Project</span>
        </button>
      </div>
      <div className="search-container">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-1.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search projects or clients..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </div>
      <div className="filter-tabs">
        <button
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => handleFilterChange('all')}
        >
          <span className="filter-tab-text">All</span>
          <span className="filter-tab-count">{String(filterCounts.all).padStart(2, '0')}</span>
        </button>
        <button
          className={`filter-tab ${filter === 'created_by_me' ? 'active' : ''}`}
          onClick={() => handleFilterChange('created_by_me')}
        >
          <span className="filter-tab-text">Created by Me</span>
          <span className="filter-tab-count">{String(filterCounts.created_by_me).padStart(2, '0')}</span>
        </button>
        <button
          className={`filter-tab ${filter === 'assigned_to_me' ? 'active' : ''}`}
          onClick={() => handleFilterChange('assigned_to_me')}
        >
          <span className="filter-tab-text">Assigned to Me</span>
          <span className="filter-tab-count">{String(filterCounts.assigned_to_me).padStart(2, '0')}</span>
        </button>
      </div>
      {loading ? (
        <div className="projects-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="project-card loading-skeleton" style={{ minHeight: 237 }} />
          ))}
        </div>
      ) : error ? (
        <div className="empty-state">{error}</div>
      ) : projects.length === 0 ? (
        <div className="empty-state">No projects found.</div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div
              key={project.id}
              className="project-card"
              onClick={() => handleCardClick(project.id)}
            >
              <div>
                <div className="project-card-header">
                  <div className="project-card-icon">
                    <img src={`${BASE}/icons/svg-2.svg`} alt="Project" style={{ width: 20, height: 20 }} />
                  </div>
                  <div className="project-card-actions">
                    <button className="project-card-action" onClick={(e) => { e.stopPropagation(); handleCardClick(project.id); }}>
                      <img src={`${BASE}/icons/svg-5.svg`} alt="View" style={{ width: 20, height: 20 }} />
                    </button>
                    <button className="project-card-action" onClick={(e) => e.stopPropagation()}>
                      <img src={`${BASE}/icons/svg-6.svg`} alt="Bookmark" style={{ width: 20, height: 20 }} />
                    </button>
                    <button className="project-card-action" onClick={(e) => handleMenuToggle(e, project.id)}>
                      <img src={`${BASE}/icons/svg-9.svg`} alt="Menu" style={{ width: 20, height: 20 }} />
                      {openMenuId === project.id && (
                        <div className="context-menu context-menu-compact" ref={menuRef} onClick={(e) => e.stopPropagation()}>
                          <button className="context-menu-item" onClick={(e) => handleEditClick(e, project)}>
                            <span>Edit</span>
                          </button>
                          <button className="context-menu-item context-menu-item-active" onClick={(e) => handleArchiveClick(e, project)}>
                            <span>Archive</span>
                          </button>
                        </div>
                      )}
                    </button>
                  </div>
                </div>
                <h3 className="project-card-title">{project.name}</h3>
                <p className="project-card-description">{project.description || ''}</p>
              </div>
              <div>
                <div className="project-card-meta">
                  <span className="project-card-client">{project.client.name}</span>
                  <span className="project-card-separator" />
                  <div className="project-card-date">
                    <img src={`${BASE}/icons/svg-3.svg`} alt="Calendar" style={{ width: 12, height: 12 }} />
                    <span>{formatDate(project.created_at)}</span>
                  </div>
                </div>
                <div className="project-card-footer">
                  {renderAvatars(project.assigned_users, project.assigned_users_count)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {isArchiveModalOpen && selectedProject && (
        <div className="modal-overlay" onClick={handleArchiveCancel}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Archive Project</h2>
            <p className="modal-content">
              Are you sure you want to archive "{selectedProject.name}"?
              {selectedProject.is_shared && (
                <><br /><br /><strong>Warning:</strong> This project has shared state.</>
              )}
              <br /><br />
              This action will affect all associated steps and tasks. Archived projects can be restored later from the Archives section.
            </p>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={handleArchiveCancel} disabled={archiving}>
                No, Cancel
              </button>
              <button className="btn-danger" onClick={handleArchiveConfirm} disabled={archiving}>
                {archiving ? 'Archiving...' : 'Yes, Proceed'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}