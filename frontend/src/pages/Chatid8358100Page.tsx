import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_projects, archive_project } from '../api-client';
import type { ProjectResponse, ProjectListParams, FilterCounts, ProjectFilter } from '../types';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = d.getDate().toString().padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `Created on: ${day} ${month} ${year}`;
}

interface ContextMenuProps {
  onClose: () => void;
  onArchive: () => void;
  onEdit: () => void;
}

function ContextMenu({ onClose, onArchive, onEdit }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);
  return (
    <div className="context-menu context-menu-small" ref={menuRef}>
      <button className="context-menu-item" type="button" onClick={onEdit}>Edit</button>
      <button className="context-menu-item context-menu-item-active" type="button" onClick={onArchive}>Archive</button>
    </div>
  );
}

interface ProjectCardProps {
  project: ProjectResponse;
  onMenuOpen: (project: ProjectResponse) => void;
  menuOpen: boolean;
  onMenuClose: () => void;
  onArchive: () => void;
  onEdit: () => void;
  onNavigate: () => void;
}

function ProjectCard({ project, onMenuOpen, menuOpen, onMenuClose, onArchive, onEdit, onNavigate }: ProjectCardProps) {
  const avatarColors = ['green', 'blue', 'yellow'];
  const displayAvatars = project.assigned_users.slice(0, 2);
  const overflow = project.assigned_users_count > 2 ? project.assigned_users_count - 2 : 0;
  return (
    <div className="project-card" onClick={onNavigate}>
      <div>
        <div className="card-header">
          <div className="card-icon">
            <img src={`${BASE}/icons/svg-2.svg`} alt="project" />
          </div>
          <div className="card-actions">
            <button 
              className="card-action-btn" 
              type="button" 
              onClick={(e) => { e.stopPropagation(); onNavigate(); }}
            >
              <img src={`${BASE}/icons/eye.svg`} alt="view" />
            </button>
            <button className="card-action-btn" type="button" onClick={(e) => e.stopPropagation()}>
              <img src={`${BASE}/icons/bookmark.svg`} alt="favorite" />
            </button>
            <div style={{ position: 'relative' }}>
              <button 
                className="card-action-btn" 
                type="button" 
                onClick={(e) => { e.stopPropagation(); onMenuOpen(project); }}
              >
                <img src={`${BASE}/icons/dots-vertical.svg`} alt="menu" />
              </button>
              {menuOpen && (
                <ContextMenu 
                  onClose={onMenuClose} 
                  onArchive={onArchive}
                  onEdit={onEdit}
                />
              )}
            </div>
          </div>
        </div>
        <h3 className="card-title">{project.name}</h3>
        <p className="card-description">{project.description || ''}</p>
        <div className="card-meta">
          <span className="card-client">{project.client.name}</span>
          <span className="card-meta-dot" />
          <div className="card-date">
            <img src={`${BASE}/icons/svg-3.svg`} alt="calendar" />
            <span>{formatDate(project.created_at)}</span>
          </div>
        </div>
      </div>
      <div className="card-footer">
        <div className="card-avatars">
          {displayAvatars.map((user, idx) => (
            <div key={user.id} className={`avatar ${avatarColors[idx % avatarColors.length]}`}>
              {user.initials}
            </div>
          ))}
          {overflow > 0 && (
            <div className="avatar yellow overflow">+{overflow}</div>
          )}
        </div>
        {project.assigned_users_count > 2 && (
          <div className="card-arrow" onClick={(e) => { e.stopPropagation(); onNavigate(); }}>
            <img src={`${BASE}/icons/svg-13.svg`} alt="go" />
          </div>
        )}
      </div>
    </div>
  );
}

interface ArchiveModalProps {
  projectName: string;
  isShared: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

function ArchiveModal({ projectName, isShared, onConfirm, onCancel, loading }: ArchiveModalProps) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal archive-modal" onClick={(e) => e.stopPropagation()}>
        <div className="archive-modal-icon">
          <img src={`${BASE}/icons/info-circle.svg`} alt="warning" style={{ width: 24, height: 24 }} />
        </div>
        <h2 className="archive-modal-title">Archive project?</h2>
        <p className="archive-modal-message">
          {isShared ? 'It is in a shared state, and associated steps and tasks will also be affected. ' : 'Associated steps and tasks will also be affected. '}
          This action can be undone later.
        </p>
        <div className="archive-modal-actions">
          <button className="archive-modal-btn secondary" type="button" onClick={onCancel} disabled={loading}>
            No, Cancel
          </button>
          <button className="archive-modal-btn primary" type="button" onClick={onConfirm} disabled={loading}>
            {loading ? 'Archiving...' : 'Yes, Proceed'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ToastProps {
  message: string;
  onClose: () => void;
}

function Toast({ message, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);
  return <div className="toast">{message}</div>;
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [filterCounts, setFilterCounts] = useState<FilterCounts>({ all: 0, created_by_me: 0, assigned_to_me: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<ProjectFilter>('all');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<ProjectResponse | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_projects(params);
      setProjects(response.items);
      setFilterCounts(response.filter_counts);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects({ filter: activeFilter });
  }, [activeFilter]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadProjects({ search: value, filter: activeFilter });
    }, 300);
  };

  const handleFilterChange = (filter: ProjectFilter) => {
    setActiveFilter(filter);
    setSearch('');
  };

  const handleArchiveClick = (project: ProjectResponse) => {
    setMenuOpenId(null);
    setArchiveTarget(project);
    setIsArchiveModalOpen(true);
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await archive_project(archiveTarget.id);
      setToast(`${archiveTarget.name} project moved to Archive`);
      setIsArchiveModalOpen(false);
      setArchiveTarget(null);
      loadProjects({ search, filter: activeFilter });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setArchiving(false);
    }
  };

  const handleArchiveCancel = () => {
    setIsArchiveModalOpen(false);
    setArchiveTarget(null);
  };

  const handleEditClick = (project: ProjectResponse) => {
    setMenuOpenId(null);
    navigate(`/projects/${project.id}`);
  };

  const renderProjects = () => {
    if (loading) return <div className="loading">Loading projects...</div>;
    if (error) return <div className="loading" style={{ color: 'red' }}>{error}</div>;
    if (projects.length === 0) {
      return (
        <div className="empty-state">
          <div className="empty-state-title">No projects found</div>
          <div className="empty-state-message">Try adjusting your search or filters</div>
        </div>
      );
    }
    const rows: ProjectResponse[][] = [];
    for (let i = 0; i < projects.length; i += 3) {
      rows.push(projects.slice(i, i + 3));
    }
    return (
      <div className="projects-grid">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="projects-row">
            {row.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onMenuOpen={(p) => setMenuOpenId(p.id)}
                menuOpen={menuOpenId === project.id}
                onMenuClose={() => setMenuOpenId(null)}
                onArchive={() => handleArchiveClick(project)}
                onEdit={() => handleEditClick(project)}
                onNavigate={() => navigate(`/projects/${project.id}`)}
              />
            ))}
            {row.length < 3 && Array.from({ length: 3 - row.length }).map((_, i) => (
              <div key={`empty-${i}`} style={{ flex: 1, minWidth: 0, maxWidth: 'calc(33.333% - 14px)' }} />
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-section">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage and track all your transformation initiatives</p>
        </div>
        <button className="create-btn" type="button" onClick={() => navigate('/projects/new')}>
          <img src={`${BASE}/icons/svg.svg`} alt="create" />
          <span>Create Project</span>
        </button>
      </div>
      <div className="search-container">
        <img src={`${BASE}/icons/svg-1.svg`} alt="search" className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search projects or clients..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>
      <div className="filter-tabs">
        <button
          className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`}
          type="button"
          onClick={() => handleFilterChange('all')}
        >
          <span className="filter-tab-label">All</span>
          <span className="filter-tab-count">{String(filterCounts.all).padStart(2, '0')}</span>
        </button>
        <button
          className={`filter-tab ${activeFilter === 'created_by_me' ? 'active' : ''}`}
          type="button"
          onClick={() => handleFilterChange('created_by_me')}
        >
          <span className="filter-tab-label">Created by Me</span>
          <span className="filter-tab-count">{String(filterCounts.created_by_me).padStart(2, '0')}</span>
        </button>
        <button
          className={`filter-tab ${activeFilter === 'assigned_to_me' ? 'active' : ''}`}
          type="button"
          onClick={() => handleFilterChange('assigned_to_me')}
        >
          <span className="filter-tab-label">Assigned to Me</span>
          <span className="filter-tab-count">{String(filterCounts.assigned_to_me).padStart(2, '0')}</span>
        </button>
      </div>
      {renderProjects()}
      {isArchiveModalOpen && archiveTarget && (
        <ArchiveModal
          projectName={archiveTarget.name}
          isShared={archiveTarget.is_shared}
          onConfirm={handleArchiveConfirm}
          onCancel={handleArchiveCancel}
          loading={archiving}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}