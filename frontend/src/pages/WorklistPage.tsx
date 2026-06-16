import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_tasks, get_clients, get_projects, update_task_status, get_tasks_grouped } from '../api-client';
import type { TaskResponse, ClientResponse, ProjectResponse, GroupedTasksResponse, ClientTaskGroup } from '../types';

const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<string[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const [groupedData, setGroupedData] = useState<GroupedTasksResponse | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState<number>(10);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: pageSize,
        sort_by: sortBy,
        order: sortOrder,
        view: viewMode,
      };
      if (searchTerm) params.search = searchTerm;
      if (selectedClients.length === 1) params.client_id = selectedClients[0];
      if (selectedProjects.length === 1) params.project_id = selectedProjects[0];
      if (selectedTaskTypes.length === 1) params.task_type = selectedTaskTypes[0];
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, sortBy, sortOrder, viewMode, searchTerm, selectedClients, selectedProjects, selectedTaskTypes]);

  const fetchGroupedTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        clients_page: currentPage,
        clients_per_page: clientsPerPage,
      };
      if (searchTerm) params.search = searchTerm;
      if (selectedClients.length === 1) params.client_id = selectedClients[0];
      if (selectedProjects.length === 1) params.project_id = selectedProjects[0];
      if (selectedTaskTypes.length === 1) params.task_type = selectedTaskTypes[0];
      const response = await get_tasks_grouped(params);
      setGroupedData(response);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set<string>();
      response.clients.forEach(c => c.projects.forEach(p => allProjectIds.add(p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError((e as Error).message || 'Unable to load grouped tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, clientsPerPage, searchTerm, selectedClients, selectedProjects, selectedTaskTypes]);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [clientsRes, projectsRes] = await Promise.all([
          get_clients(),
          get_projects()
        ]);
        setClients(clientsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        console.error('Failed to load filter options:', e);
      }
    };
    loadInitialData();
  }, []);

  useEffect(() => {
    if (viewMode === 'flat') {
      fetchTasks();
    } else {
      fetchGroupedTasks();
    }
  }, [viewMode, fetchTasks, fetchGroupedTasks]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setSearchTerm(value);
      setCurrentPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus: 'pending' | 'completed' = task.status === 'completed' ? 'pending' : 'completed';
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'flat') {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      } else if (groupedData) {
        const updatedClients: ClientTaskGroup[] = groupedData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
          }))
        }));
        setGroupedData({ ...groupedData, clients: updatedClients });
      }
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleFilterApply = () => {
    setCurrentPage(1);
    setIsFilterOpen(false);
    if (viewMode === 'flat') {
      fetchTasks();
    } else {
      fetchGroupedTasks();
    }
  };

  const handleFilterClear = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
    setCurrentPage(1);
  };

  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

  const hasActiveFilters = searchTerm || selectedClients.length > 0 || selectedProjects.length > 0 || selectedTaskTypes.length > 0;

  const getTaskTypeColor = (taskType: string): string => {
    switch (taskType) {
      case 'Review': return '#59C0B7';
      case 'Approval': return '#8C47D1';
      case 'Input Required': return '#DD3C3C';
      default: return '#75787A';
    }
  };

  const renderSortIcon = (column: string) => (
    <img
      src={`${BASE}/icons/button-2.svg`}
      alt="sort"
      style={{
        width: '12px',
        height: '12px',
        opacity: sortBy === column ? 1 : 0.5,
        transform: sortBy === column && sortOrder === 'asc' ? 'rotate(180deg)' : 'none'
      }}
    />
  );

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);

  const totalTasksAcrossClients = groupedData?.summary?.total_tasks ?? groupedData?.clients.reduce((acc, c) => acc + c.task_count, 0) ?? 0;
  const totalClientsCount = groupedData?.summary?.total_clients ?? groupedData?.clients.length ?? 0;

  return (
    <Layout>
      <div style={{ padding: '0 var(--space-8)', paddingTop: 'var(--space-4)' }}>
        <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 500, color: '#1B203C', marginBottom: '2px', fontFamily: 'Inter' }}>
            My Worklist
          </h1>
          <p style={{ fontSize: '14px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
            Tasks assigned to you across all projects
          </p>
        </div>
        <div className="toolbar" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <div className="search-container" style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              placeholder="Search clients, projects or steps..."
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                height: '44px',
                padding: '13px 16px 13px 40px',
                fontSize: '14px',
                fontFamily: 'Inter',
                color: '#1B203C',
                background: '#FCFCFC',
                border: '1px solid #E1E6EA',
                borderRadius: '8px',
                outline: 'none'
              }}
            />
            <img
              src={`${BASE}/icons/container-8.svg`}
              alt="search"
              style={{ position: 'absolute', left: '14px', top: '14px', width: '16px', height: '16px' }}
            />
          </div>
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            style={{
              width: '44px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M2 4H16M4 9H14M6 14H12" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="view-toggle" style={{ display: 'flex', border: '1px solid #E1E6EA', borderRadius: '8px', overflow: 'hidden', background: '#FCFCFC' }}>
            <button
              onClick={() => setViewMode('flat')}
              style={{
                width: '40px',
                height: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: viewMode === 'flat' ? 'rgba(27, 32, 60, 0.10)' : 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <img src={`${BASE}/icons/button-33.svg`} alt="list" style={{ width: '16px', height: '16px' }} />
            </button>
            <div style={{ width: '1px', background: '#E1E6EA', margin: '12px 0' }} />
            <button
              onClick={() => setViewMode('grouped')}
              style={{
                width: '40px',
                height: '42px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: viewMode === 'grouped' ? 'rgba(27, 32, 60, 0.10)' : 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <img src={`${BASE}/icons/button-34.svg`} alt="grouped" style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        </div>
        {isFilterOpen && (
          <div className="filter-controls" style={{
            background: '#FCFCFC',
            border: '1px solid #E1E6EA',
            borderRadius: '8px',
            padding: 'var(--space-4)',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            gap: 'var(--space-4)',
            flexWrap: 'wrap',
            alignItems: 'flex-end'
          }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-1)' }}>Client</label>
              <select
                multiple
                value={selectedClients}
                onChange={(e) => setSelectedClients(Array.from(e.target.selectedOptions, o => o.value))}
                style={{ width: '100%', height: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '6px', fontSize: '13px' }}
              >
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-1)' }}>Project</label>
              <select
                multiple
                value={selectedProjects}
                onChange={(e) => setSelectedProjects(Array.from(e.target.selectedOptions, o => o.value))}
                style={{ width: '100%', height: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '6px', fontSize: '13px' }}
              >
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-1)' }}>Task Type</label>
              <select
                multiple
                value={selectedTaskTypes}
                onChange={(e) => setSelectedTaskTypes(Array.from(e.target.selectedOptions, o => o.value))}
                style={{ width: '100%', height: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '6px', fontSize: '13px' }}
              >
                {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button onClick={handleFilterApply} style={{ padding: '8px 16px', background: '#1B203C', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}>Apply</button>
              <button onClick={handleFilterClear} style={{ padding: '8px 16px', background: '#FCFCFC', color: '#75787A', border: '1px solid #E1E6EA', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}>Clear</button>
            </div>
          </div>
        )}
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
            <button onClick={() => viewMode === 'flat' ? fetchTasks() : fetchGroupedTasks()} style={{ padding: '4px 12px', background: '#DC2626', color: '#fff', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>Retry</button>
          </div>
        )}
        
        {viewMode === 'flat' ? (
          <>
            <div className="data-table-wrapper" style={{
              background: '#FFFFFF',
              border: '1px solid #E1E6EA',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 0.9fr 0.9fr 180px',
                gap: '16px',
                padding: '10px 16px',
                background: 'rgba(243, 245, 247, 0.30)',
                borderBottom: '1px solid #E1E6EA'
              }}>
                <button onClick={() => handleSort('client_name')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>Client</span>
                  {renderSortIcon('client_name')}
                </button>
                <button onClick={() => handleSort('project_name')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>Project</span>
                  {renderSortIcon('project_name')}
                </button>
                <button onClick={() => handleSort('step_name')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>Step</span>
                  {renderSortIcon('step_name')}
                </button>
                <button onClick={() => handleSort('task_type')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>Task</span>
                  {renderSortIcon('task_type')}
                </button>
                <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>Status</span>
              </div>
              {isLoading && (
                <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column' }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="skeleton-row" style={{
                      height: '53px',
                      borderBottom: '1px solid #E1E6EA',
                      background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                      backgroundSize: '200% 100%',
                      animation: 'skeleton-pulse 1.5s infinite'
                    }} />
                  ))}
                </div>
              )}
              {!isLoading && tasks.length === 0 && (
                <div className="empty-state" style={{
                  textAlign: 'center',
                  padding: 'var(--space-16) var(--space-4)',
                  color: '#75787A'
                }}>
                  <p style={{ fontSize: '1rem', fontWeight: 500 }}>
                    {hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
                  </p>
                  <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                    {hasActiveFilters ? 'Try adjusting your filters.' : 'You\'re all caught up!'}
                  </p>
                </div>
              )}
              {!isLoading && tasks.length > 0 && tasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 0.9fr 0.9fr 180px',
                    gap: '16px',
                    padding: '16px',
                    borderBottom: '1px solid #E1E6EA',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>
                    {task.client_name}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                    {task.project_name}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                    {task.step_name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '9999px',
                      background: getTaskTypeColor(task.task_type)
                    }} />
                    <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', fontFamily: 'Inter' }}>
                      {task.task_type}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {task.status === 'completed' ? (
                      <button
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTaskId === task.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          background: 'rgba(89, 192, 183, 0.12)',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          opacity: updatingTaskId === task.id ? 0.6 : 1
                        }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: 500, color: '#59C0B7', fontFamily: 'Inter' }}>
                          {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                        </span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusToggle(task)}
                        disabled={updatingTaskId === task.id}
                        style={{
                          padding: '4px 10px',
                          background: '#FCFCFC',
                          border: '1px solid #E1E6EA',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 500,
                          color: '#75787A',
                          fontFamily: 'Inter',
                          cursor: 'pointer',
                          opacity: updatingTaskId === task.id ? 0.6 : 1
                        }}
                      >
                        {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      style={{
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        opacity: 0
                      }}
                    >
                      <img src={`${BASE}/icons/button-17.svg`} alt="view" style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {!isLoading && tasks.length > 0 && (
              <div className="pagination-bar" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 'var(--space-4)',
                padding: '0 var(--space-2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                    Showing {startIndex}–{endIndex} of {totalItems} results
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                      Results per page
                    </span>
                    <div style={{ position: 'relative' }}>
                      <select
                        value={pageSize}
                        onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                        style={{
                          width: '50px',
                          height: '32px',
                          padding: '6px 9px',
                          paddingRight: '24px',
                          background: '#FCFCFC',
                          border: '1px solid #E1E6EA',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 400,
                          color: '#1B203C',
                          fontFamily: 'Inter',
                          appearance: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                      <img
                        src={`${BASE}/icons/image-fill.svg`}
                        alt="dropdown"
                        style={{ position: 'absolute', right: '9px', top: '10px', width: '12px', height: '12px', pointerEvents: 'none' }}
                      />
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    style={{
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: currentPage === 1 ? 'rgba(252, 252, 252, 0.4)' : '#FCFCFC',
                      border: '1px solid #E1E6EA',
                      borderRadius: '8px',
                      cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                      opacity: currentPage === 1 ? 0.4 : 1
                    }}
                  >
                    <img src={`${BASE}/icons/button-16.svg`} alt="prev" style={{ width: '16px', height: '16px' }} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      style={{
                        width: '36px',
                        height: '36px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: currentPage === page ? '#1B203C' : '#FCFCFC',
                        color: currentPage === page ? '#FCFCFC' : '#75787A',
                        border: currentPage === page ? 'none' : '1px solid #E1E6EA',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 500,
                        fontFamily: 'Inter',
                        cursor: 'pointer'
                      }}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    style={{
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: currentPage === totalPages ? 'rgba(252, 252, 252, 0.4)' : '#FCFCFC',
                      border: '1px solid #E1E6EA',
                      borderRadius: '8px',
                      cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                      opacity: currentPage === totalPages ? 0.4 : 1
                    }}
                  >
                    <img src={`${BASE}/icons/button-17.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="grouped-list" style={{
              background: '#FFFFFF',
              border: '1px solid #E1E6EA',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              {isLoading && (
                <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column' }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="skeleton-row" style={{
                      height: '53px',
                      borderBottom: '1px solid #E1E6EA',
                      background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                      backgroundSize: '200% 100%',
                      animation: 'skeleton-pulse 1.5s infinite'
                    }} />
                  ))}
                </div>
              )}
              {!isLoading && (!groupedData || groupedData.clients.length === 0) && (
                <div className="empty-state" style={{
                  textAlign: 'center',
                  padding: 'var(--space-16) var(--space-4)',
                  color: '#75787A'
                }}>
                  <p style={{ fontSize: '1rem', fontWeight: 500 }}>
                    {hasActiveFilters ? 'No matching tasks found' : 'No tasks pending'}
                  </p>
                  <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                    {hasActiveFilters ? 'Try adjusting your filters.' : 'You\'re all caught up!'}
                  </p>
                </div>
              )}
              {!isLoading && groupedData && groupedData.clients.length > 0 && groupedData.clients.map((client) => (
                <div key={client.client_id} className="client-accordion">
                  <div
                    className="client-header"
                    onClick={() => toggleClientExpand(client.client_id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 16px',
                      background: 'rgba(243, 245, 247, 0.40)',
                      cursor: 'pointer',
                      borderBottom: '0px solid #E1E6EA'
                    }}
                  >
                    <img
                      src={`${BASE}/icons/button-35.svg`}
                      alt="expand"
                      style={{
                        width: '16px',
                        height: '16px',
                        transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)',
                        transition: 'transform 0.2s'
                      }}
                    />
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#1B203C', fontFamily: 'Inter' }}>
                      {client.client_name}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter', marginLeft: '4px' }}>
                      {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  {expandedClients.has(client.client_id) && client.projects.map((project) => (
                    <div key={project.project_id} className="project-accordion">
                      <div
                        className="project-header"
                        onClick={() => toggleProjectExpand(project.project_id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '8px 16px 8px 44px',
                          background: 'rgba(243, 245, 247, 0.20)',
                          cursor: 'pointer',
                          borderBottom: '0px solid #E1E6EA'
                        }}
                      >
                        <img
                          src={`${BASE}/icons/button-36.svg`}
                          alt="expand"
                          style={{
                            width: '14px',
                            height: '14px',
                            transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)',
                            transition: 'transform 0.2s'
                          }}
                        />
                        <span style={{ fontSize: '13px', fontWeight: 500, color: '#1B203C', fontFamily: 'Inter' }}>
                          {project.project_name}
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter', marginLeft: '4px' }}>
                          {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                        </span>
                      </div>
                      {expandedProjects.has(project.project_id) && (
                        <>
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 140px 160px',
                            gap: '12px',
                            padding: '6px 16px 6px 72px',
                            background: 'rgba(252, 252, 252, 0.50)',
                            borderBottom: '0px solid #E1E6EA'
                          }}>
                            <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', fontFamily: 'Inter', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Step</span>
                            <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', fontFamily: 'Inter', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Task</span>
                            <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', fontFamily: 'Inter', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Status</span>
                          </div>
                          {project.tasks.map((task) => (
                            <div
                              key={task.id}
                              className="nested-task-row"
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 140px 160px',
                                gap: '12px',
                                padding: '8px 16px 8px 72px',
                                borderBottom: '0px solid #E1E6EA',
                                alignItems: 'center'
                              }}
                            >
                              <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', fontFamily: 'Inter' }}>
                                {task.step_name}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{
                                  width: '8px',
                                  height: '8px',
                                  borderRadius: '9999px',
                                  background: getTaskTypeColor(task.task_type)
                                }} />
                                <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', fontFamily: 'Inter' }}>
                                  {task.task_type}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                {task.status === 'completed' ? (
                                  <button
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingTaskId === task.id}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      padding: '4px 10px',
                                      background: 'rgba(89, 192, 183, 0.12)',
                                      border: 'none',
                                      borderRadius: '8px',
                                      cursor: 'pointer',
                                      opacity: updatingTaskId === task.id ? 0.6 : 1
                                    }}
                                  >
                                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#59C0B7', fontFamily: 'Inter' }}>
                                      {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                                    </span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleStatusToggle(task)}
                                    disabled={updatingTaskId === task.id}
                                    style={{
                                      padding: '4px 10px',
                                      background: '#FCFCFC',
                                      border: '1px solid #E1E6EA',
                                      borderRadius: '8px',
                                      fontSize: '12px',
                                      fontWeight: 500,
                                      color: '#75787A',
                                      fontFamily: 'Inter',
                                      cursor: 'pointer',
                                      opacity: updatingTaskId === task.id ? 0.6 : 1
                                    }}
                                  >
                                    {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {!isLoading && groupedData && groupedData.clients.length > 0 && (
              <div className="grouped-summary" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 'var(--space-4)',
                padding: '0 var(--space-2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                    {totalTasksAcrossClients} task{totalTasksAcrossClients !== 1 ? 's' : ''} across {totalClientsCount} client{totalClientsCount !== 1 ? 's' : ''}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
                      Clients per page
                    </span>
                    <div style={{ position: 'relative' }}>
                      <select
                        value={clientsPerPage}
                        onChange={(e) => { setClientsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                        style={{
                          width: '50px',
                          height: '32px',
                          padding: '6px 9px',
                          paddingRight: '24px',
                          background: '#FCFCFC',
                          border: '1px solid #E1E6EA',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 400,
                          color: '#1B203C',
                          fontFamily: 'Inter',
                          appearance: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                      <img
                        src={`${BASE}/icons/image-fill.svg`}
                        alt="dropdown"
                        style={{ position: 'absolute', right: '9px', top: '10px', width: '12px', height: '12px', pointerEvents: 'none' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <footer style={{
          padding: '20px 32px 18px',
          textAlign: 'right',
          marginTop: 'var(--space-8)'
        }}>
          <span style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', fontFamily: 'Inter' }}>
            © 2026 Accenture. All rights reserved.
          </span>
        </footer>
      </div>
      <style>{`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </Layout>
  );
}