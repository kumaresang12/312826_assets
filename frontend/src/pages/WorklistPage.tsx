import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { TaskResponse, ClientResponse, ProjectResponse, GroupedTaskListResponse, GroupedClient, GroupedProject } from '../types';
import { get_tasks, get_clients, get_projects, update_task_status, get_tasks_grouped, BASE } from '../api-client';
import Layout from '../components/Layout';

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [clientFilter, setClientFilter] = useState<string[]>([]);
  const [projectFilter, setProjectFilter] = useState<string[]>([]);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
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
      const response = await get_tasks({
        search: search || undefined,
        client_id: clientFilter.length > 0 ? clientFilter : undefined,
        project_id: projectFilter.length > 0 ? projectFilter : undefined,
        task_type: taskTypeFilter.length > 0 ? taskTypeFilter as ('Review' | 'Approval' | 'Input Required')[] : undefined,
        sort_by: sortBy as 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at',
        order,
        page: currentPage,
        page_size: pageSize,
        view: viewMode
      });
      setTasks(response.items);
      setTotalPages(response.pagination.total_pages);
      setTotalItems(response.pagination.total_items);
    } catch (e) {
      setError('Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [search, clientFilter, projectFilter, taskTypeFilter, sortBy, order, currentPage, pageSize, viewMode]);

  const fetchGroupedTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await get_tasks_grouped({
        search: search || undefined,
        client_id: clientFilter.length > 0 ? clientFilter : undefined,
        project_id: projectFilter.length > 0 ? projectFilter : undefined,
        task_type: taskTypeFilter.length > 0 ? taskTypeFilter as ('Review' | 'Approval' | 'Input Required')[] : undefined,
        clients_per_page: clientsPerPage,
        page: currentPage
      });
      setGroupedData(response);
      const allClientIds = new Set(response.clients.map(c => c.client_id));
      const allProjectIds = new Set(response.clients.flatMap(c => c.projects.map(p => p.project_id)));
      setExpandedClients(allClientIds);
      setExpandedProjects(allProjectIds);
    } catch (e) {
      setError('Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [search, clientFilter, projectFilter, taskTypeFilter, clientsPerPage, currentPage]);

  const fetchFilterOptions = useCallback(async () => {
    try {
      const [clientsRes, projectsRes] = await Promise.all([
        get_clients(),
        get_projects()
      ]);
      setClients(clientsRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      console.error('Failed to load filter options');
    }
  }, []);

  useEffect(() => {
    fetchFilterOptions();
  }, [fetchFilterOptions]);

  useEffect(() => {
    if (viewMode === 'flat') {
      fetchTasks();
    } else {
      fetchGroupedTasks();
    }
  }, [viewMode, clientFilter, projectFilter, taskTypeFilter, sortBy, order, currentPage, pageSize, clientsPerPage, fetchTasks, fetchGroupedTasks]);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setCurrentPage(1);
      if (viewMode === 'flat') {
        fetchTasks();
      } else {
        fetchGroupedTasks();
      }
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (e) {
      setError('Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleGroupedStatusToggle = async (taskId: string, currentStatus: 'pending' | 'completed') => {
    setUpdatingTaskId(taskId);
    try {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
      await update_task_status(taskId, { status: newStatus });
      if (groupedData) {
        const updatedClients = groupedData.clients.map(client => ({
          ...client,
          projects: client.projects.map(project => ({
            ...project,
            tasks: project.tasks.map(task =>
              task.id === taskId ? { ...task, status: newStatus } : task
            )
          }))
        }));
        setGroupedData({ ...groupedData, clients: updatedClients as GroupedClient[] });
      }
    } catch (e) {
      setError('Failed to update task status.');
    } finally {
      setUpdatingTaskId(null);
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
    setClientFilter([]);
    setProjectFilter([]);
    setTaskTypeFilter([]);
    setCurrentPage(1);
    setIsFilterOpen(false);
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

  const getTaskTypeBadgeColor = (taskType: string): string => {
    switch (taskType) {
      case 'Review': return '#59C0B7';
      case 'Approval': return '#8C47D1';
      case 'Input Required': return '#DD3C3C';
      default: return '#75787A';
    }
  };

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const renderGroupedView = () => {
    if (!groupedData) return null;

    return (
      <div className="grouped-view" style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', overflow: 'hidden' }}>
        {groupedData.clients.map((client: GroupedClient) => (
          <div key={client.client_id} className="client-accordion">
            <div
              className="accordion-header"
              onClick={() => toggleClientExpand(client.client_id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 16px',
                background: 'rgba(243, 245, 247, 0.40)',
                cursor: 'pointer'
              }}
            >
              <img
                src={`${BASE}/icons/button-35.svg`}
                alt="Toggle"
                style={{
                  width: '16px',
                  height: '16px',
                  transform: expandedClients.has(client.client_id) ? 'rotate(0deg)' : 'rotate(-90deg)',
                  transition: 'transform 0.2s'
                }}
              />
              <span style={{ fontFamily: 'Inter', fontSize: '14px', fontWeight: 600, lineHeight: '21px', color: '#1B203C' }}>
                {client.client_name}
              </span>
              <span className="summary-count" style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 400, lineHeight: '18px', color: '#75787A', marginLeft: '4px' }}>
                {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
              </span>
            </div>
            {expandedClients.has(client.client_id) && (
              <div className="accordion-content">
                {client.projects.map((project: GroupedProject) => (
                  <div key={project.project_id} className="project-accordion">
                    <div
                      className="accordion-header"
                      onClick={() => toggleProjectExpand(project.project_id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '8px 16px 8px 44px',
                        background: 'rgba(243, 245, 247, 0.20)',
                        cursor: 'pointer'
                      }}
                    >
                      <img
                        src={`${BASE}/icons/button-36.svg`}
                        alt="Toggle"
                        style={{
                          width: '14px',
                          height: '14px',
                          transform: expandedProjects.has(project.project_id) ? 'rotate(0deg)' : 'rotate(-90deg)',
                          transition: 'transform 0.2s'
                        }}
                      />
                      <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 500, lineHeight: '20px', color: '#1B203C' }}>
                        {project.project_name}
                      </span>
                      <span className="summary-count" style={{ fontFamily: 'Inter', fontSize: '12px', fontWeight: 400, lineHeight: '18px', color: '#75787A', marginLeft: '4px' }}>
                        {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {expandedProjects.has(project.project_id) && (
                      <div className="nested-table">
                        <div style={{ display: 'flex', padding: '6px 16px 6px 72px', background: 'rgba(252, 252, 252, 0.50)' }}>
                          <div style={{ flex: '1 1 767px', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, lineHeight: '18px', letterSpacing: '0.6px', color: '#75787A', textTransform: 'uppercase' }}>Step</div>
                          <div style={{ width: '120px', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, lineHeight: '18px', letterSpacing: '0.6px', color: '#75787A', textTransform: 'uppercase' }}>Task</div>
                          <div style={{ width: '140px', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, lineHeight: '18px', letterSpacing: '0.6px', color: '#75787A', textTransform: 'uppercase' }}>Status</div>
                          <div style={{ width: '110px' }}></div>
                        </div>
                        {project.tasks.map(task => (
                          <div
                            key={task.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              padding: '8px 16px 8px 72px',
                              gap: '12px'
                            }}
                          >
                            <div style={{ flex: '1 1 767px' }}>
                              <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#1B203C' }}>
                                {task.step_name}
                              </span>
                            </div>
                            <div style={{ width: '120px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: getTaskTypeBadgeColor(task.task_type) }} />
                              <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#1B203C' }}>
                                {task.task_type}
                              </span>
                            </div>
                            <div style={{ width: '140px' }}>
                              {task.status === 'completed' ? (
                                <button
                                  onClick={() => handleGroupedStatusToggle(task.id, task.status)}
                                  disabled={updatingTaskId === task.id}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    background: 'rgba(89, 192, 183, 0.12)',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontFamily: 'Inter',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    lineHeight: '18px',
                                    color: '#59C0B7'
                                  }}
                                >
                                  {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleGroupedStatusToggle(task.id, task.status)}
                                  disabled={updatingTaskId === task.id}
                                  style={{
                                    padding: '4px 10px',
                                    background: 'transparent',
                                    border: '1px solid #E1E6EA',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontFamily: 'Inter',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    lineHeight: '18px',
                                    color: '#75787A'
                                  }}
                                >
                                  {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                                </button>
                              )}
                            </div>
                            <div style={{ width: '110px' }}></div>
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
    <Layout>
      <div className="page-content" style={{ padding: 0 }}>
        <div style={{ padding: '0 var(--space-2)' }}>
          <div className="page-header" style={{ marginBottom: 'var(--space-4)' }}>
            <h1 style={{ fontFamily: 'Inter', fontSize: '24px', fontWeight: 500, lineHeight: '32px', color: '#1B203C', marginBottom: '2px' }}>My Worklist</h1>
            <p className="page-subtitle" style={{ fontFamily: 'Inter', fontSize: '14px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>Tasks assigned to you across all projects</p>
          </div>
          <div className="toolbar" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
            <div className="search-container" style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '13px 16px 13px 40px',
                  fontFamily: 'Inter',
                  fontSize: '14px',
                  fontWeight: 400,
                  color: '#1B203C',
                  background: '#FCFCFC',
                  border: '1px solid #E1E6EA',
                  borderRadius: '8px',
                  outline: 'none'
                }}
              />
              <img src={`${BASE}/icons/container-8.svg`} alt="Search" style={{ position: 'absolute', left: '14px', top: '14px', width: '16px', height: '16px' }} />
            </div>
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              style={{
                width: '44px',
                height: '44px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                background: '#FCFCFC',
                border: '1px solid #E1E6EA',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M2 4H16M4 9H14M6 14H12" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <div className="view-toggle" style={{ display: 'flex', alignItems: 'center', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: '8px', overflow: 'hidden' }}>
              <button
                onClick={() => setViewMode('flat')}
                style={{
                  width: '40px',
                  height: '42px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  background: viewMode === 'flat' ? 'rgba(27, 32, 60, 0.10)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <img src={`${BASE}/icons/button-33.svg`} alt="List view" style={{ width: '16px', height: '16px' }} />
              </button>
              <div style={{ width: '1px', height: '20px', background: '#E1E6EA' }} />
              <button
                onClick={() => setViewMode('grouped')}
                style={{
                  width: '40px',
                  height: '42px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  background: viewMode === 'grouped' ? 'rgba(27, 32, 60, 0.10)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <img src={`${BASE}/icons/button-34.svg`} alt="Grouped view" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          </div>
          {isFilterOpen && (
            <div style={{ background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: '8px', padding: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ display: 'block', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-2)' }}>Client</label>
                  <select
                    multiple
                    value={clientFilter}
                    onChange={(e) => setClientFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', minHeight: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '8px', fontFamily: 'Inter', fontSize: '13px' }}
                  >
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ display: 'block', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-2)' }}>Project</label>
                  <select
                    multiple
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', minHeight: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '8px', fontFamily: 'Inter', fontSize: '13px' }}
                  >
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ display: 'block', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: 'var(--space-2)' }}>Task Type</label>
                  <select
                    multiple
                    value={taskTypeFilter}
                    onChange={(e) => setTaskTypeFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', minHeight: '80px', padding: 'var(--space-2)', border: '1px solid #E1E6EA', borderRadius: '8px', fontFamily: 'Inter', fontSize: '13px' }}
                  >
                    <option value="Review">Review</option>
                    <option value="Approval">Approval</option>
                    <option value="Input Required">Input Required</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
                <button onClick={handleFilterClear} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #E1E6EA', borderRadius: '8px', fontFamily: 'Inter', fontSize: '13px', color: '#75787A', cursor: 'pointer' }}>Clear</button>
                <button onClick={handleFilterApply} style={{ padding: '8px 16px', background: '#1B203C', border: 'none', borderRadius: '8px', fontFamily: 'Inter', fontSize: '13px', color: '#FCFCFC', cursor: 'pointer' }}>Apply</button>
              </div>
            </div>
          )}
          {error && (
            <div className="error-banner" role="alert" style={{ padding: 'var(--space-3) var(--space-4)', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '6px', color: '#DC2626', marginBottom: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{error}</span>
              <button onClick={() => viewMode === 'flat' ? fetchTasks() : fetchGroupedTasks()} style={{ background: '#DC2626', color: '#fff', border: 'none', borderRadius: '4px', padding: '4px 12px', cursor: 'pointer', fontFamily: 'Inter', fontSize: '12px' }}>Retry</button>
            </div>
          )}
          {viewMode === 'flat' ? (
            <div className="data-table-wrapper" style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(243, 245, 247, 0.30)' }}>
                    {[
                      { key: 'client_name', label: 'Client', width: '265px' },
                      { key: 'project_name', label: 'Project', width: '265px' },
                      { key: 'step_name', label: 'Step', width: '221px' },
                      { key: 'task_type', label: 'Task', width: '220px' }
                    ].map(col => (
                      <th
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        style={{ width: col.width, padding: '10px 16px', textAlign: 'left', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, lineHeight: '18px', color: '#1B203C', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {col.label}
                          <img src={`${BASE}/icons/button-2.svg`} alt="Sort" style={{ width: '12px', height: '12px', opacity: sortBy === col.key ? 1 : 0.5, transform: sortBy === col.key && order === 'desc' ? 'rotate(180deg)' : 'none' }} />
                        </span>
                      </th>
                    ))}
                    <th style={{ width: '160px', padding: '10px 16px', textAlign: 'left', fontFamily: 'Inter', fontSize: '12px', fontWeight: 500, lineHeight: '18px', color: '#1B203C' }}>Status</th>
                    <th style={{ width: '40px', padding: '10px 16px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && (
                    <>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          <td colSpan={6} style={{ padding: '16px' }}>
                            <div style={{ height: '20px', borderRadius: '4px', background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'skeleton-pulse 1.5s infinite' }} />
                          </td>
                        </tr>
                      ))}
                    </>
                  )}
                  {!isLoading && tasks.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-16) var(--space-4)', color: '#75787A' }}>
                        <p style={{ fontSize: '1rem', fontWeight: 500 }}>{search ? 'No matching tasks found' : 'No tasks pending'}</p>
                        <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                          {search ? 'Try adjusting your search or filters.' : 'You have no tasks assigned at the moment.'}
                        </p>
                      </td>
                    </tr>
                  )}
                  {!isLoading && tasks.map(task => (
                    <tr key={task.id} style={{ borderTop: '1px solid #E1E6EA' }}>
                      <td style={{ padding: '16px', fontFamily: 'Inter', fontSize: '13px', fontWeight: 500, lineHeight: '20px', color: '#1B203C' }}>{task.client_name}</td>
                      <td style={{ padding: '16px', fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>{task.project_name}</td>
                      <td style={{ padding: '16px', fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>{task.step_name}</td>
                      <td style={{ padding: '16px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: getTaskTypeBadgeColor(task.task_type) }} />
                          <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#1B203C' }}>{task.task_type}</span>
                        </span>
                      </td>
                      <td style={{ padding: '16px' }}>
                        {task.status === 'completed' ? (
                          <button
                            onClick={() => handleStatusToggle(task)}
                            disabled={updatingTaskId === task.id}
                            className="status-button status-completed"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              background: 'rgba(89, 192, 183, 0.12)',
                              border: 'none',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontFamily: 'Inter',
                              fontSize: '12px',
                              fontWeight: 500,
                              lineHeight: '18px',
                              color: '#59C0B7'
                            }}
                          >
                            {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                            <img src={`${BASE}/icons/container-1.svg`} alt="Check" style={{ width: '13px', height: '13px' }} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusToggle(task)}
                            disabled={updatingTaskId === task.id}
                            className="status-button"
                            style={{
                              padding: '4px 10px',
                              background: 'transparent',
                              border: '1px solid #E1E6EA',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontFamily: 'Inter',
                              fontSize: '12px',
                              fontWeight: 500,
                              lineHeight: '18px',
                              color: '#75787A'
                            }}
                          >
                            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                          </button>
                        )}
                      </td>
                      <td style={{ padding: '16px' }}>
                        <button
                          onClick={() => navigate(`/projects/${task.project_id}`)}
                          style={{ width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'transparent', border: 'none', borderRadius: '8px', cursor: 'pointer', opacity: 0 }}
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M6 12L10 8L6 4" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            isLoading ? (
              <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', padding: 'var(--space-8)', textAlign: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} style={{ width: '100%', height: '42px', borderRadius: '4px', background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'skeleton-pulse 1.5s infinite' }} />
                  ))}
                </div>
              </div>
            ) : groupedData && groupedData.clients.length === 0 ? (
              <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', padding: 'var(--space-16) var(--space-4)', textAlign: 'center', color: '#75787A' }}>
                <p style={{ fontSize: '1rem', fontWeight: 500 }}>{search ? 'No matching tasks found' : 'No tasks pending'}</p>
                <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
                  {search ? 'Try adjusting your search or filters.' : 'You have no tasks assigned at the moment.'}
                </p>
              </div>
            ) : (
              renderGroupedView()
            )
          )}
          {!isLoading && viewMode === 'flat' && tasks.length > 0 && (
            <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>
                  Showing {startItem}–{endItem} of {totalItems} results
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>Results per page</span>
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                    style={{
                      width: '50px',
                      height: '32px',
                      padding: '6px 9px',
                      background: '#FCFCFC',
                      border: '1px solid #E1E6EA',
                      borderRadius: '8px',
                      fontFamily: 'Inter',
                      fontSize: '13px',
                      fontWeight: 400,
                      color: '#1B203C',
                      cursor: 'pointer'
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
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
                    justifyContent: 'center',
                    alignItems: 'center',
                    background: '#FCFCFC',
                    border: '1px solid #E1E6EA',
                    borderRadius: '8px',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                    opacity: currentPage === 1 ? 0.4 : 1
                  }}
                >
                  <img src={`${BASE}/icons/button-16.svg`} alt="Previous" style={{ width: '16px', height: '16px' }} />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    style={{
                      width: '36px',
                      height: '36px',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      background: currentPage === page ? '#1B203C' : '#FCFCFC',
                      border: currentPage === page ? 'none' : '1px solid #E1E6EA',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontFamily: 'Inter',
                      fontSize: '13px',
                      fontWeight: 500,
                      lineHeight: '20px',
                      color: currentPage === page ? '#FCFCFC' : '#75787A'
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
                    justifyContent: 'center',
                    alignItems: 'center',
                    background: '#FCFCFC',
                    border: '1px solid #E1E6EA',
                    borderRadius: '8px',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                    opacity: currentPage === totalPages ? 0.4 : 1
                  }}
                >
                  <img src={`${BASE}/icons/button-17.svg`} alt="Next" style={{ width: '16px', height: '16px' }} />
                </button>
              </div>
            </div>
          )}
          {!isLoading && viewMode === 'grouped' && groupedData && groupedData.clients.length > 0 && (
            <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>
                  {groupedData.total_tasks} task{groupedData.total_tasks !== 1 ? 's' : ''} across {groupedData.total_clients} client{groupedData.total_clients !== 1 ? 's' : ''}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontFamily: 'Inter', fontSize: '13px', fontWeight: 400, lineHeight: '20px', color: '#75787A' }}>Clients per page</span>
                  <select
                    value={clientsPerPage}
                    onChange={(e) => { setClientsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    style={{
                      width: '50px',
                      height: '32px',
                      padding: '6px 9px',
                      background: '#FCFCFC',
                      border: '1px solid #E1E6EA',
                      borderRadius: '8px',
                      fontFamily: 'Inter',
                      fontSize: '13px',
                      fontWeight: 400,
                      color: '#1B203C',
                      cursor: 'pointer'
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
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