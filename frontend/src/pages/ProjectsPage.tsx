import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_projects, get_clients } from '../api-client';
import type { ProjectSummary, ClientSummary, ProjectListParams } from '../types';
const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadClients = useCallback(async () => {
    try {
      const data = await get_clients();
      setClients(data.clients);
    } catch {
      setClients([
        { id: 'c1', client_name: 'Blue Wave', project_count: 2, task_count: 5 },
        { id: 'c2', client_name: 'Apex Global', project_count: 2, task_count: 3 },
        { id: 'c3', client_name: 'Meridian Corp', project_count: 2, task_count: 3 },
        { id: 'c4', client_name: 'NovaTech', project_count: 1, task_count: 2 },
        { id: 'c5', client_name: 'Quantum Ltd', project_count: 1, task_count: 2 },
      ]);
    }
  }, []);
  const loadProjects = useCallback(async (params: ProjectListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_projects(params);
      setProjects(data.projects);
      setTotalItems(data.pagination.total_items);
      setTotalPages(data.pagination.total_pages);
    } catch {
      setProjects([
        { id: 'p1', project_name: 'Technology Reinvention', client_id: 'c1', client_name: 'Blue Wave', step_count: 2, task_count: 3, status: 'Active' },
        { id: 'p2', project_name: 'SAP S/4HANA Enhancement', client_id: 'c1', client_name: 'Blue Wave', step_count: 2, task_count: 2, status: 'Active' },
        { id: 'p3', project_name: 'SAP S/4HANA Optimization', client_id: 'c2', client_name: 'Apex Global', step_count: 2, task_count: 2, status: 'On Hold' },
        { id: 'p4', project_name: 'SAP S/4HANA Future', client_id: 'c2', client_name: 'Apex Global', step_count: 1, task_count: 1, status: 'Active' },
        { id: 'p5', project_name: 'SAP S/4HANA Maintenance', client_id: 'c3', client_name: 'Meridian Corp', step_count: 2, task_count: 2, status: 'Completed' },
        { id: 'p6', project_name: 'SAP S/4HANA Documentation', client_id: 'c3', client_name: 'Meridian Corp', step_count: 1, task_count: 1, status: 'Active' },
        { id: 'p7', project_name: 'SAP S/4HANA Security', client_id: 'c4', client_name: 'NovaTech', step_count: 2, task_count: 2, status: 'Active' },
        { id: 'p8', project_name: 'SAP S/4HANA Improvement', client_id: 'c5', client_name: 'Quantum Ltd', step_count: 2, task_count: 2, status: 'Archived' },
      ]);
      setTotalItems(8);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadClients();
  }, [loadClients]);
  useEffect(() => {
    const params: ProjectListParams = {
      page: currentPage,
      page_size: pageSize,
    };
    if (search) params.search = search;
    if (clientFilter) params.client_id = clientFilter;
    loadProjects(params);
  }, [loadProjects, currentPage, pageSize, clientFilter]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setCurrentPage(1);
      const params: ProjectListParams = {
        page: 1,
        page_size: pageSize,
        search: value,
      };
      if (clientFilter) params.client_id = clientFilter;
      loadProjects(params);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleClientFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setClientFilter(e.target.value);
    setCurrentPage(1);
  };
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };
  const handleProjectClick = (projectId: string) => {
    navigate(`/projects/${projectId}`);
  };
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'Active': return { bg: 'var(--color-stat-completed-bg)', text: 'var(--color-stat-completed-text)' };
      case 'On Hold': return { bg: 'var(--color-stat-review-bg)', text: 'var(--color-stat-review-text)' };
      case 'Completed': return { bg: 'var(--color-stat-approval-bg)', text: 'var(--color-stat-approval-text)' };
      case 'Archived': return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
      default: return { bg: 'var(--color-bg)', text: 'var(--color-primary)' };
    }
  };
  if (loading && projects.length === 0) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">View and manage all your projects</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">View and manage all your projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg-58.svg`} alt="search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search projects..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <select
          className="marketplace-category-select"
          value={clientFilter}
          onChange={handleClientFilterChange}
        >
          <option value="">All Clients</option>
          {clients.map(client => (
            <option key={client.id} value={client.id}>{client.client_name}</option>
          ))}
        </select>
      </div>
      <div className="flat-table-container">
        <div className="flat-table-header">
          <div className="flat-table-header-cell" style={{ width: '280px', minWidth: '280px' }}>Project Name</div>
          <div className="flat-table-header-cell" style={{ width: '200px', minWidth: '200px' }}>Client</div>
          <div className="flat-table-header-cell" style={{ width: '100px', minWidth: '100px' }}>Steps</div>
          <div className="flat-table-header-cell" style={{ width: '100px', minWidth: '100px' }}>Tasks</div>
          <div className="flat-table-header-cell" style={{ width: '120px', minWidth: '120px' }}>Status</div>
          <div className="flat-table-header-cell" style={{ width: '80px', minWidth: '80px' }}></div>
        </div>
        {projects.map(project => {
          const statusColors = getStatusColor(project.status);
          return (
            <div key={project.id} className="flat-table-row" style={{ cursor: 'pointer' }} onClick={() => handleProjectClick(project.id)}>
              <div className="flat-table-cell" style={{ width: '280px', minWidth: '280px' }}>
                <span className="cell-client-name">{project.project_name}</span>
              </div>
              <div className="flat-table-cell" style={{ width: '200px', minWidth: '200px' }}>
                <span className="cell-project-name">{project.client_name}</span>
              </div>
              <div className="flat-table-cell" style={{ width: '100px', minWidth: '100px' }}>
                <span className="cell-step-name">{project.step_count}</span>
              </div>
              <div className="flat-table-cell" style={{ width: '100px', minWidth: '100px' }}>
                <span className="cell-step-name">{project.task_count}</span>
              </div>
              <div className="flat-table-cell" style={{ width: '120px', minWidth: '120px' }}>
                {project.status && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-md)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 'var(--font-weight-medium)',
                      background: statusColors.bg,
                      color: statusColors.text,
                      lineHeight: '18px',
                    }}
                  >
                    {project.status}
                  </span>
                )}
              </div>
              <div className="flat-table-cell" style={{ width: '80px', minWidth: '80px' }}>
                <img src={`${BASE}/icons/svg-78.svg`} alt="view" style={{ width: '16px', height: '16px' }} />
              </div>
            </div>
          );
        })}
      </div>
      {projects.length === 0 && !loading && (
        <div className="marketplace-empty">
          <p>No projects found. Try adjusting your search or filters.</p>
        </div>
      )}
      <div className="worklist-footer">
        <div className="worklist-summary">
          <span className="worklist-summary-text">
            Showing {((currentPage - 1) * pageSize) + 1}–{Math.min(currentPage * pageSize, totalItems)} of {totalItems} projects
          </span>
          <div className="worklist-page-size">
            <span className="worklist-page-size-label">Projects per page</span>
            <select className="worklist-page-size-select" value={pageSize} onChange={handlePageSizeChange}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
        {totalPages > 1 && (
          <div className="pagination-controls">
            <button
              className="pagination-btn prev"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <img src={`${BASE}/icons/svg-77.svg`} alt="prev" style={{ width: '16px', height: '16px' }} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => (
              <button
                key={page}
                className={`pagination-btn page ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            ))}
            <button
              className="pagination-btn next"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <img src={`${BASE}/icons/svg-78.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}