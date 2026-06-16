import React, { useState, useEffect, useCallback } from 'react';
import type { TaskResponse, ClientResponse, ProjectResponse, GroupedTaskListResponse } from '../types';
import { get_tasks, get_clients, get_projects, update_task_status, get_tasks_grouped, BASE } from '../api-client';

export default function WorklistPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [clientFilter, setClientFilter] = useState<string[]>([]);
  const [projectFilter, setProjectFilter] = useState<string[]>([]);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const [groupedData, setGroupedData] = useState<GroupedTaskListResponse | null>(null);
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
        sort_by: sortBy as 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at',
        order: sortOrder,
        view: viewMode
      };
      if (search) params.search = search;
      if (clientFilter.length === 1) params.client_id = clientFilter[0];
      if (projectFilter.length === 1) params.project_id = projectFilter[0];
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0];
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalPages(response.pagination.total_pages);
      setTotalItems(response.pagination.total_items);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, sortBy, sortOrder, search, clientFilter, projectFilter, taskTypeFilter, viewMode]);

  const fetchGroupedTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        clients_per_page: clientsPerPage,
        page: currentPage
      };
      if (search) params.search = search;
      if (clientFilter.length === 1) params.client_id = clientFilter[0];
      if (projectFilter.length === 1) params.project_id = projectFilter[0];
      if (taskTypeFilter.length === 1) params.task_type = taskTypeFilter[0];
      const response = await get_tasks_grouped(params);
      setGroupedData(response);
      setTotalPages(response.pagination.total_pages);
      setTotalItems(response.total_tasks);
      const allClientIds = response.clients.map(c => c.client_id);
      const allProjectIds = response.clients.flatMap(c => c.projects.map(p => p.project_id));
      setExpandedClients(new Set(allClientIds));
      setExpandedProjects(new Set(allProjectIds));
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, clientsPerPage, search, clientFilter, projectFilter, taskTypeFilter]);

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
    if (viewMode === 'grouped') {
      fetchGroupedTasks();
    } else {
      fetchTasks();
    }
  }, [fetchTasks, fetchGroupedTasks, viewMode]);

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setSearch(value);
      setCurrentPage(1);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_task_status(task.id, { status: newStatus });
      if (viewMode === 'grouped' && groupedData) {
        setGroupedData({
          ...groupedData,
          clients: groupedData.clients.map(client => ({
            ...client,
            projects: client.projects.map(project => ({
              ...project,
              tasks: project.tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t)
            }))
          }))
        });
      } else {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      }
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleFilterApply = () => {
    setCurrentPage(1);
    setIsFilterOpen(false);
    if (viewMode === 'grouped') {
      fetchGroupedTasks();
    } else {
      fetchTasks();
    }
  };

  const handleFilterClear = () => {
    setClientFilter([]);
    setProjectFilter([]);
    setTaskTypeFilter([]);
    setCurrentPage(1);
  };

  const handleViewToggle = (mode: 'flat' | 'grouped') => {
    setViewMode(mode);
    setCurrentPage(1);
  };

  const toggleFilterOption = (
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    if (current.includes(value)) {
      setter(current.filter(v => v !== value));
    } else {
      setter([...current, value]);
    }
  };

  const toggleClientExpand = (clientId: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });
  };

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(projectId)) {
        next.delete(projectId);
      } else {
        next.add(projectId);
      }
      return next;
    });
  };

  const getTaskTypeBadgeColor = (taskType: string): string => {
    switch (taskType) {
      case 'Review': return '#59C0B7';
      case 'Approval': return '#8C47D1';
      case 'Input Required': return '#DD3C3C';
      default: return '#6B7280';
    }
  };

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const renderGroupedView = () => {
    if (!groupedData) return null;

    return (
      <div className="grouped-view">
        {groupedData.clients.map((client) => (
          <div key={client.client_id} className="client-accordion">
            <button
              onClick={() => toggleClientExpand(client.client_id)}
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '12px',
                padding: '10px 16px',
                alignItems: 'center',
                width: '100%',
                background: 'rgba(243, 245, 247, 0.40)',
                border: 'none',
                borderBottom: '0px solid #E1E6EA',
                cursor: 'pointer',
                textAlign: 'left'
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
              <span style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: '14px',
                fontWeight: 600,
                lineHeight: '21px',
                color: '#1B203C'
              }}>{client.client_name}</span>
              <span className="count-badge" style={{
                fontFamily: 'Inter, sans-serif',
                fontSize: '12px',
                fontWeight: 400,
                lineHeight: '18px',
                color: '#75787A',
                marginLeft: '4px'
              }}>{client.project_count} projects · {client.task_count} tasks</span>
            </button>

            {expandedClients.has(client.client_id) && (
              <div>
                {client.projects.map((project) => (
                  <div key={project.project_id} className="project-accordion">
                    <button
                      onClick={() => toggleProjectExpand(project.project_id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        gap: '12px',
                        padding: '8px 16px 8px 44px',
                        alignItems: 'center',
                        width: '100%',
                        background: 'rgba(243, 245, 247, 0.20)',
                        border: 'none',
                        borderBottom: '0px solid #E1E6EA',
                        cursor: 'pointer',
                        textAlign: 'left'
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
                      <span style={{
                        fontFamily: 'Inter, sans-serif',
                        fontSize: '13px',
                        fontWeight: 500,
                        lineHeight: '20px',
                        color: '#1B203C'
                      }}>{project.project_name}</span>
                      <span className="count-badge" style={{
                        fontFamily: 'Inter, sans-serif',
                        fontSize: '12px',
                        fontWeight: 400,
                        lineHeight: '18px',
                        color: '#75787A',
                        marginLeft: '4px'
                      }}>{project.step_count} steps · {project.task_count} tasks</span>
                    </button>

                    {expandedProjects.has(project.project_id) && (
                      <div>
                        <div style={{
                          display: 'flex',
                          flexDirection: 'row',
                          gap: '12px',
                          padding: '6px 16px 6px 72px',
                          justifyContent: 'center',
                          background: 'rgba(252, 252, 252, 0.50)',
                          borderBottom: '0px solid #E1E6EA'
                        }}>
                          <div style={{ width: '767px' }}>
                            <span style={{
                              fontFamily: 'Inter, sans-serif',
                              fontSize: '12px',
                              fontWeight: 500,
                              lineHeight: '18px',
                              letterSpacing: '0.6px',
                              color: '#75787A',
                              textTransform: 'uppercase'
                            }}>Step</span>
                          </div>
                          <div style={{ width: '120px' }}>
                            <span style={{
                              fontFamily: 'Inter, sans-serif',
                              fontSize: '12px',
                              fontWeight: 500,
                              lineHeight: '18px',
                              letterSpacing: '0.6px',
                              color: '#75787A',
                              textTransform: 'uppercase'
                            }}>Task</span>
                          </div>
                          <div style={{ width: '140px' }}>
                            <span style={{
                              fontFamily: 'Inter, sans-serif',
                              fontSize: '12px',
                              fontWeight: 500,
                              lineHeight: '18px',
                              letterSpacing: '0.6px',
                              color: '#75787A',
                              textTransform: 'uppercase'
                            }}>Status</span>
                          </div>
                          <div style={{ width: '110px' }} />
                        </div>

                        {project.tasks.map((task) => (
                          <div
                            key={task.id}
                            className="task-row"
                            style={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '12px',
                              padding: '8px 16px 8px 72px',
                              alignItems: 'center',
                              borderBottom: '0px solid #E1E6EA'
                            }}
                          >
                            <div style={{ width: '767px', display: 'flex', alignItems: 'center' }}>
                              <span style={{
                                fontFamily: 'Inter, sans-serif',
                                fontSize: '13px',
                                fontWeight: 400,
                                lineHeight: '20px',
                                color: '#1B203C'
                              }}>{task.step_name}</span>
                            </div>
                            <div style={{ width: '120px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '9999px',
                                background: getTaskTypeBadgeColor(task.task_type)
                              }} />
                              <span style={{
                                fontFamily: 'Inter, sans-serif',
                                fontSize: '13px',
                                fontWeight: 400,
                                lineHeight: '20px',
                                color: '#1B203C'
                              }}>{task.task_type}</span>
                            </div>
                            <div style={{ width: '140px' }}>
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
                                  <span style={{
                                    fontFamily: 'Inter, sans-serif',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    color: '#59C0B7'
                                  }}>
                                    {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStatusToggle(task)}
                                  disabled={updatingTaskId === task.id}
                                  style={{
                                    padding: '4px 10px 4px 10px',
                                    background: 'transparent',
                                    border: '1px solid #E1E6EA',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    opacity: updatingTaskId === task.id ? 0.6 : 1
                                  }}
                                >
                                  <span style={{
                                    fontFamily: 'Inter, sans-serif',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    color: '#75787A'
                                  }}>
                                    {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                                  </span>
                                </button>
                              )}
                            </div>
                            <div style={{ width: '110px' }} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', background: '#FCFCFC' }}>
      <main style={{ flex: 1, padding: '64px 0 0 0' }}>
        <div style={{ maxWidth: '1298px', margin: '0 auto', padding: '0 8px' }}>
          <div className="page-header" style={{ marginBottom: '16px' }}>
            <h1 style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '24px',
              fontWeight: 500,
              lineHeight: '32px',
              color: '#1B203C',
              margin: 0
            }}>My Worklist</h1>
            <p style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: '14px',
              fontWeight: 400,
              lineHeight: '20px',
              color: '#75787A',
              margin: '2px 0 0 0'
            }}>Tasks assigned to you across all projects</p>
          </div>
          <div className="toolbar" style={{
            display: 'flex',
            flexDirection: 'row',
            gap: '12px',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <div className="search-wrapper" style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '13px 16px 13px 40px',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '14px',
                  fontWeight: 400,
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
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '16px',
                  height: '16px'
                }}
              />
            </div>
            <button
              className="filter-button"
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
                <path d="M2 4h14M4 9h10M6 14h6" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
            <div className="view-toggle" style={{
              display: 'flex',
              alignItems: 'center',
              background: '#FCFCFC',
              border: '1px solid #E1E6EA',
              borderRadius: '8px',
              overflow: 'hidden'
            }}>
              <button
                onClick={() => handleViewToggle('flat')}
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
                <img src={`${BASE}/icons/button-33.svg`} alt="list view" style={{ width: '16px', height: '16px' }} />
              </button>
              <div style={{ width: '1px', height: '20px', background: '#E1E6EA' }} />
              <button
                onClick={() => handleViewToggle('grouped')}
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
                <img src={`${BASE}/icons/button-34.svg`} alt="grouped view" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          </div>
          {isFilterOpen && (
            <div style={{
              position: 'fixed',
              top: 0,
              right: 0,
              width: '320px',
              height: '100vh',
              background: '#FFFFFF',
              boxShadow: '-4px 0 12px rgba(0,0,0,0.1)',
              zIndex: 100,
              padding: '24px',
              overflowY: 'auto'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontFamily: 'Inter', fontSize: '16px', fontWeight: 500, color: '#1B203C', margin: 0 }}>Filters</h3>
                <button onClick={() => setIsFilterOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: '#75787A' }}>×</button>
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', display: 'block', marginBottom: '8px' }}>Client</label>
                {clients.map(c => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={clientFilter.includes(c.id)}
                      onChange={() => toggleFilterOption(clientFilter, setClientFilter, c.id)}
                    />
                    <span style={{ fontFamily: 'Inter', fontSize: '14px', color: '#1B203C' }}>{c.name}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', display: 'block', marginBottom: '8px' }}>Project</label>
                {projects.map(p => (
                  <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={projectFilter.includes(p.id)}
                      onChange={() => toggleFilterOption(projectFilter, setProjectFilter, p.id)}
                    />
                    <span style={{ fontFamily: 'Inter', fontSize: '14px', color: '#1B203C' }}>{p.name}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', display: 'block', marginBottom: '8px' }}>Task Type</label>
                {['Review', 'Approval', 'Input Required'].map(t => (
                  <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={taskTypeFilter.includes(t)}
                      onChange={() => toggleFilterOption(taskTypeFilter, setTaskTypeFilter, t)}
                    />
                    <span style={{ fontFamily: 'Inter', fontSize: '14px', color: '#1B203C' }}>{t}</span>
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={handleFilterClear}
                  style={{
                    flex: 1,
                    padding: '10px',
                    background: '#FCFCFC',
                    border: '1px solid #E1E6EA',
                    borderRadius: '8px',
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    color: '#75787A',
                    cursor: 'pointer'
                  }}
                >Clear</button>
                <button
                  onClick={handleFilterApply}
                  style={{
                    flex: 1,
                    padding: '10px',
                    background: '#1B203C',
                    border: 'none',
                    borderRadius: '8px',
                    fontFamily: 'Inter',
                    fontSize: '14px',
                    color: '#FFFFFF',
                    cursor: 'pointer'
                  }}
                >Apply</button>
              </div>
            </div>
          )}
          {error && (
            <div className="error-banner" role="alert" style={{
              padding: '12px 16px',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '6px',
              color: '#DC2626',
              marginBottom: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>{error}</span>
              <button
                onClick={() => { setError(null); viewMode === 'grouped' ? fetchGroupedTasks() : fetchTasks(); }}
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontFamily: 'Inter',
                  fontSize: '12px'
                }}
              >Retry</button>
            </div>
          )}
          <div className="data-table-wrapper" style={{
            background: '#FFFFFF',
            border: '1px solid #E1E6EA',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            {viewMode === 'flat' && (
              <>
                <div style={{
                  display: 'flex',
                  gap: '16px',
                  padding: '10px 16px',
                  background: 'rgba(243, 245, 247, 0.30)',
                  borderBottom: '1px solid #E1E6EA'
                }}>
                  <button
                    onClick={() => handleSort('client_name')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      width: '265px',
                      padding: 0
                    }}
                  >
                    <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C' }}>Client</span>
                    <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button
                    onClick={() => handleSort('project_name')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      width: '265px',
                      padding: 0
                    }}
                  >
                    <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C' }}>Project</span>
                    <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button
                    onClick={() => handleSort('step_name')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      width: '221px',
                      padding: 0
                    }}
                  >
                    <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C' }}>Step</span>
                    <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button
                    onClick={() => handleSort('task_type')}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      width: '220px',
                      padding: 0
                    }}
                  >
                    <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C' }}>Task</span>
                    <img src={`${BASE}/icons/button-2.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <div style={{ width: '160px' }}>
                    <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C' }}>Status</span>
                  </div>
                </div>
                {isLoading && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} style={{
                        height: '48px',
                        borderRadius: '4px',
                        background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                        backgroundSize: '200% 100%',
                        animation: 'skeleton-pulse 1.5s infinite'
                      }} />
                    ))}
                  </div>
                )}
                {!isLoading && tasks.length === 0 && !search && (clientFilter.length === 0 && projectFilter.length === 0 && taskTypeFilter.length === 0) && (
                  <div style={{
                    textAlign: 'center',
                    padding: '64px 16px',
                    color: '#75787A'
                  }}>
                    <p style={{ fontSize: '16px', fontWeight: 500, fontFamily: 'Inter' }}>No tasks pending</p>
                    <p style={{ fontSize: '14px', marginTop: '8px', fontFamily: 'Inter' }}>You have no tasks assigned at the moment.</p>
                  </div>
                )}
                {!isLoading && tasks.length === 0 && (search || clientFilter.length > 0 || projectFilter.length > 0 || taskTypeFilter.length > 0) && (
                  <div style={{
                    textAlign: 'center',
                    padding: '64px 16px',
                    color: '#75787A'
                  }}>
                    <p style={{ fontSize: '16px', fontWeight: 500, fontFamily: 'Inter' }}>No matching tasks found</p>
                    <p style={{ fontSize: '14px', marginTop: '8px', fontFamily: 'Inter' }}>Try adjusting your search or filters.</p>
                  </div>
                )}
                {!isLoading && tasks.length > 0 && tasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      gap: '16px',
                      padding: '16px',
                      borderBottom: '1px solid #E1E6EA',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ width: '264px' }}>
                      <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 500, color: '#1B203C', lineHeight: '20px' }}>{task.client_name}</span>
                    </div>
                    <div style={{ width: '264px' }}>
                      <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>{task.project_name}</span>
                    </div>
                    <div style={{ width: '220px' }}>
                      <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>{task.step_name}</span>
                    </div>
                    <div style={{ width: '220px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '9999px',
                        background: getTaskTypeBadgeColor(task.task_type)
                      }} />
                      <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#1B203C', lineHeight: '20px' }}>{task.task_type}</span>
                    </div>
                    <div style={{ width: '160px' }}>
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
                          <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#59C0B7' }}>
                            {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                          </span>
                          {updatingTaskId !== task.id && (
                            <img src={`${BASE}/icons/container-1.svg`} alt="completed" style={{ width: '13px', height: '13px' }} />
                          )}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTaskId === task.id}
                          style={{
                            padding: '4px 10px',
                            background: 'transparent',
                            border: '1px solid #E1E6EA',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            opacity: updatingTaskId === task.id ? 0.6 : 1
                          }}
                        >
                          <span style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#75787A' }}>
                            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}

            {viewMode === 'grouped' && (
              <>
                {isLoading && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} style={{
                        height: '48px',
                        borderRadius: '4px',
                        background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                        backgroundSize: '200% 100%',
                        animation: 'skeleton-pulse 1.5s infinite'
                      }} />
                    ))}
                  </div>
                )}
                {!isLoading && (!groupedData || groupedData.clients.length === 0) && !search && (clientFilter.length === 0 && projectFilter.length === 0 && taskTypeFilter.length === 0) && (
                  <div style={{
                    textAlign: 'center',
                    padding: '64px 16px',
                    color: '#75787A'
                  }}>
                    <p style={{ fontSize: '16px', fontWeight: 500, fontFamily: 'Inter' }}>No tasks pending</p>
                    <p style={{ fontSize: '14px', marginTop: '8px', fontFamily: 'Inter' }}>You have no tasks assigned at the moment.</p>
                  </div>
                )}
                {!isLoading && (!groupedData || groupedData.clients.length === 0) && (search || clientFilter.length > 0 || projectFilter.length > 0 || taskTypeFilter.length > 0) && (
                  <div style={{
                    textAlign: 'center',
                    padding: '64px 16px',
                    color: '#75787A'
                  }}>
                    <p style={{ fontSize: '16px', fontWeight: 500, fontFamily: 'Inter' }}>No matching tasks found</p>
                    <p style={{ fontSize: '14px', marginTop: '8px', fontFamily: 'Inter' }}>Try adjusting your search or filters.</p>
                  </div>
                )}
                {!isLoading && groupedData && groupedData.clients.length > 0 && renderGroupedView()}
              </>
            )}
          </div>
          <div className="pagination-bar" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '16px',
            padding: '8px 0'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {viewMode === 'grouped' && groupedData ? (
                <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>
                  {groupedData.total_tasks} tasks across {groupedData.total_clients} clients
                </span>
              ) : (
                <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>
                  Showing {totalItems > 0 ? startItem : 0}–{endItem} of {totalItems} results
                </span>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>
                  {viewMode === 'grouped' ? 'Clients per page' : 'Results per page'}
                </span>
                <div style={{ position: 'relative' }}>
                  <select
                    value={viewMode === 'grouped' ? clientsPerPage : pageSize}
                    onChange={(e) => {
                      if (viewMode === 'grouped') {
                        setClientsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      } else {
                        handlePageSizeChange(Number(e.target.value));
                      }
                    }}
                    style={{
                      width: '50px',
                      height: '32px',
                      padding: '0 24px 0 9px',
                      fontFamily: 'Inter',
                      fontSize: '13px',
                      fontWeight: 400,
                      color: '#1B203C',
                      background: '#FCFCFC',
                      border: '1px solid #E1E6EA',
                      borderRadius: '8px',
                      appearance: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <img
                    src={`${BASE}/icons/image-fill.svg`}
                    alt="dropdown"
                    style={{
                      position: 'absolute',
                      right: '9px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '12px',
                      height: '12px',
                      pointerEvents: 'none'
                    }}
                  />
                </div>
              </div>
            </div>
            {viewMode === 'flat' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  style={{
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#FCFCFC',
                    border: '1px solid #E1E6EA',
                    borderRadius: '8px',
                    cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPage <= 1 ? 0.4 : 1
                  }}
                >
                  <img src={`${BASE}/icons/button-16.svg`} alt="previous" style={{ width: '16px', height: '16px' }} />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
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
                      border: currentPage === page ? 'none' : '1px solid #E1E6EA',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontFamily: 'Inter',
                      fontSize: '13px',
                      fontWeight: 500,
                      color: currentPage === page ? '#FCFCFC' : '#75787A'
                    }}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  style={{
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#FCFCFC',
                    border: '1px solid #E1E6EA',
                    borderRadius: '8px',
                    cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                    opacity: currentPage >= totalPages ? 0.4 : 1
                  }}
                >
                  <img src={`${BASE}/icons/button-17.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <footer style={{
        padding: '20px 32px 18px',
        display: 'flex',
        justifyContent: 'flex-end'
      }}>
        <span style={{
          fontFamily: 'Inter',
          fontSize: '12px',
          fontWeight: 400,
          lineHeight: '18px',
          color: '#75787A'
        }}>© 2026 Accenture. All rights reserved.</span>
      </footer>
      <style>{`
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}