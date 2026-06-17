import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE } from '../api-client';
import type {
  TaskResponse,
  TaskListResponse,
  ClientResponse,
  ClientListResponse,
  ProjectResponse,
  ProjectListResponse,
  TaskListParams,
  TaskStatusUpdateRequest,
  GroupedTaskListResponse,
  ClientGroupResponse,
  ProjectGroupResponse,
  GroupedTaskItemResponse
} from '../types';

async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function get_tasks_grouped(params: TaskListParams = {}): Promise<GroupedTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  q.set('view', 'grouped');
  const res = await fetch(`${BASE}/api/v1/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function get_clients(): Promise<ClientListResponse> {
  const res = await fetch(`${BASE}/api/v1/clients`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function get_projects(): Promise<ProjectListResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function update_task_status(taskId: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

interface GroupedTaskRowProps {
  task: GroupedTaskItemResponse;
  projectId: string;
  onStatusToggle: (taskId: string, currentStatus: string) => void;
  updatingTaskId: string | null;
}

function GroupedTaskRow({ task, projectId, onStatusToggle, updatingTaskId }: GroupedTaskRowProps) {
  const navigate = useNavigate();
  const getTaskTypeColor = (taskType: string): string => {
    switch (taskType) {
      case 'Review': return '#59C0B7';
      case 'Approval': return '#8C47D1';
      case 'Input Required': return '#DD3C3C';
      default: return '#75787A';
    }
  };
  return (
    <div className="grouped-task-row" style={{ display: 'flex', gap: '12px', padding: '8px 16px 8px 72px', alignItems: 'center' }}>
      <div style={{ flex: '0 0 767px', display: 'flex', alignItems: 'center' }}>
        <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', lineHeight: '20px' }}>{task.step_name}</span>
      </div>
      <div style={{ flex: '0 0 120px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: getTaskTypeColor(task.task_type) }} />
        <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', lineHeight: '20px' }}>{task.task_type}</span>
      </div>
      <div style={{ flex: '0 0 140px' }}>
        {task.status === 'completed' ? (
          <button
            onClick={() => onStatusToggle(task.id, task.status)}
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
            <span style={{ fontSize: '12px', fontWeight: 500, color: '#59C0B7', lineHeight: '18px' }}>
              {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
            </span>
          </button>
        ) : (
          <button
            onClick={() => onStatusToggle(task.id, task.status)}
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
            <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', lineHeight: '18px' }}>
              {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
            </span>
          </button>
        )}
      </div>
      <button
        onClick={() => navigate(`/projects/${projectId}`)}
        style={{
          width: '32px',
          height: '32px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0
        }}
      >
        <img src={`${BASE}/icons/button-17.svg`} alt="navigate" style={{ width: '16px', height: '16px' }} />
      </button>
    </div>
  );
}

interface ProjectAccordionProps {
  project: ProjectGroupResponse;
  isExpanded: boolean;
  onToggle: () => void;
  onStatusToggle: (taskId: string, currentStatus: string) => void;
  updatingTaskId: string | null;
}

function ProjectAccordion({ project, isExpanded, onToggle, onStatusToggle, updatingTaskId }: ProjectAccordionProps) {
  return (
    <div className="project-accordion" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <button
        onClick={onToggle}
        className="project-header"
        style={{
          display: 'flex',
          gap: '12px',
          padding: '8px 16px 8px 44px',
          alignItems: 'center',
          width: '100%',
          background: 'rgba(243, 245, 247, 0.2)',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left'
        }}
      >
        <img
          src={`${BASE}/icons/button-36.svg`}
          alt="expand"
          style={{ width: '14px', height: '14px', transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}
        />
        <span style={{ fontSize: '13px', fontWeight: 500, color: '#1B203C', lineHeight: '20px' }}>{project.project_name}</span>
        <span className="project-meta" style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', lineHeight: '18px', marginLeft: '4px' }}>
          {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
        </span>
      </button>
      {isExpanded && (
        <div className="grouped-task-table" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          <div style={{ display: 'flex', gap: '12px', padding: '6px 16px 6px 72px', justifyContent: 'center', width: '100%', background: 'rgba(252, 252, 252, 0.5)' }}>
            <div style={{ flex: '0 0 767px' }}>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', lineHeight: '18px', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Step</span>
            </div>
            <div style={{ flex: '0 0 120px' }}>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', lineHeight: '18px', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Task</span>
            </div>
            <div style={{ flex: '0 0 140px' }}>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', lineHeight: '18px', letterSpacing: '0.6px', textTransform: 'uppercase' }}>Status</span>
            </div>
            <div style={{ width: '110px' }} />
          </div>
          {project.tasks.map((task) => (
            <GroupedTaskRow
              key={task.id}
              task={task}
              projectId={project.project_id}
              onStatusToggle={onStatusToggle}
              updatingTaskId={updatingTaskId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ClientAccordionProps {
  client: ClientGroupResponse;
  isExpanded: boolean;
  onToggle: () => void;
  expandedProjects: Set<string>;
  onToggleProject: (projectId: string) => void;
  onStatusToggle: (taskId: string, currentStatus: string) => void;
  updatingTaskId: string | null;
}

function ClientAccordion({ client, isExpanded, onToggle, expandedProjects, onToggleProject, onStatusToggle, updatingTaskId }: ClientAccordionProps) {
  return (
    <div className="client-accordion" style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <button
        onClick={onToggle}
        className="client-header"
        style={{
          display: 'flex',
          gap: '12px',
          padding: '10px 16px',
          alignItems: 'center',
          width: '100%',
          background: 'rgba(243, 245, 247, 0.4)',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left'
        }}
      >
        <img
          src={`${BASE}/icons/button-35.svg`}
          alt="expand"
          style={{ width: '16px', height: '16px', transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}
        />
        <span style={{ fontSize: '14px', fontWeight: 600, color: '#1B203C', lineHeight: '21px' }}>{client.client_name}</span>
        <span className="client-meta" style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', lineHeight: '18px', marginLeft: '4px' }}>
          {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
        </span>
      </button>
      {isExpanded && (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          {client.projects.map((project) => (
            <ProjectAccordion
              key={project.project_id}
              project={project}
              isExpanded={expandedProjects.has(project.project_id)}
              onToggle={() => onToggleProject(project.project_id)}
              onStatusToggle={onStatusToggle}
              updatingTaskId={updatingTaskId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function WorklistPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('assigned_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [clientFilter, setClientFilter] = useState<string[]>([]);
  const [projectFilter, setProjectFilter] = useState<string[]>([]);
  const [taskTypeFilter, setTaskTypeFilter] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'flat' | 'grouped'>('flat');
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [groupedData, setGroupedData] = useState<GroupedTaskListResponse | null>(null);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [clientsPerPage, setClientsPerPage] = useState<number>(10);

  const toggleClientExpanded = (clientId: string) => {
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

  const toggleProjectExpanded = (projectId: string) => {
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

  const fetchGroupedTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: TaskListParams = {
        page: currentPage,
        page_size: clientsPerPage,
        sort_by: sortBy,
        order: sortOrder
      };
      if (search) params.search = search;
      if (clientFilter.length > 0) params.client_id = clientFilter;
      if (projectFilter.length > 0) params.project_id = projectFilter;
      if (taskTypeFilter.length > 0) params.task_type = taskTypeFilter;
      const response = await get_tasks_grouped(params);
      setGroupedData(response);
      setTotalItems(response.total_tasks);
      setTotalPages(response.pagination.total_pages);
      const allClientIds = response.clients.map(c => c.client_id);
      const allProjectIds = response.clients.flatMap(c => c.projects.map(p => p.project_id));
      setExpandedClients(new Set(allClientIds));
      setExpandedProjects(new Set(allProjectIds));
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, clientsPerPage, sortBy, sortOrder, search, clientFilter, projectFilter, taskTypeFilter]);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: TaskListParams = {
        page: currentPage,
        page_size: pageSize,
        sort_by: sortBy,
        order: sortOrder,
        view: viewMode
      };
      if (search) params.search = search;
      if (clientFilter.length > 0) params.client_id = clientFilter;
      if (projectFilter.length > 0) params.project_id = projectFilter;
      if (taskTypeFilter.length > 0) params.task_type = taskTypeFilter;
      const response = await get_tasks(params);
      setTasks(response.items);
      setTotalItems(response.pagination.total_items);
      setTotalPages(response.pagination.total_pages);
    } catch (e) {
      setError((e as Error).message || 'Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, sortBy, sortOrder, viewMode, search, clientFilter, projectFilter, taskTypeFilter]);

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
  }, [viewMode, fetchTasks, fetchGroupedTasks]);

  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setSearch(value);
      setCurrentPage(1);
    }, 300);
    setDebounceTimer(timer);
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

  const handleStatusToggle = async (task: TaskResponse) => {
    setUpdatingTaskId(task.id);
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      const updated = await update_task_status(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleGroupedStatusToggle = async (taskId: string, currentStatus: string) => {
    setUpdatingTaskId(taskId);
    try {
      const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
      await update_task_status(taskId, { status: newStatus });
      fetchGroupedTasks();
    } catch (e) {
      setError((e as Error).message || 'Failed to update task status');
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
  };

  const handleFilterClear = () => {
    setClientFilter([]);
    setProjectFilter([]);
    setTaskTypeFilter([]);
    setCurrentPage(1);
    setIsFilterOpen(false);
  };

  const getTaskTypeColor = (taskType: string): string => {
    switch (taskType) {
      case 'Review': return '#59C0B7';
      case 'Approval': return '#8C47D1';
      case 'Input Required': return '#DD3C3C';
      default: return '#75787A';
    }
  };

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalItems);
  const totalClientsCount = groupedData?.clients.length ?? 0;

  return (
    <Layout>
      <div style={{ padding: '64px 0 0 0', minHeight: '100%', background: '#FCFCFC' }}>
        <div style={{ padding: '0 8px', maxWidth: '1298px', margin: '0 auto' }}>
          <div className="page-header" style={{ marginBottom: '16px', paddingTop: '15px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 500, color: '#1B203C', lineHeight: '32px', marginBottom: '2px' }}>My Worklist</h1>
            <p className="page-subtitle" style={{ fontSize: '14px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>Tasks assigned to you across all projects</p>
          </div>
          <div className="search-filter-bar" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
            <div className="search-input-wrapper" style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search clients, projects or steps..."
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '13px 16px 13px 40px',
                  background: '#FCFCFC',
                  border: '1px solid #E1E6EA',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: 400,
                  color: '#1B203C',
                  outline: 'none'
                }}
              />
              <img src={`${BASE}/icons/container-8.svg`} alt="search" style={{ position: 'absolute', left: '14px', top: '14px', width: '16px', height: '16px' }} />
            </div>
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              style={{
                width: '44px',
                height: '44px',
                background: '#FCFCFC',
                border: '1px solid #E1E6EA',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M2 4H16M4 9H14M6 14H12" stroke="#75787A" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
            <div className="view-toggle" style={{ display: 'flex', background: '#FCFCFC', border: '1px solid #E1E6EA', borderRadius: '8px', overflow: 'hidden' }}>
              <button
                onClick={() => setViewMode('flat')}
                style={{
                  width: '40px',
                  height: '42px',
                  background: viewMode === 'flat' ? 'rgba(27, 32, 60, 0.1)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <img src={`${BASE}/icons/button-33.svg`} alt="flat" style={{ width: '16px', height: '16px' }} />
              </button>
              <div style={{ width: '1px', height: '20px', background: '#E1E6EA', alignSelf: 'center' }} />
              <button
                onClick={() => setViewMode('grouped')}
                style={{
                  width: '40px',
                  height: '42px',
                  background: viewMode === 'grouped' ? 'rgba(27, 32, 60, 0.1)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <img src={`${BASE}/icons/button-34.svg`} alt="grouped" style={{ width: '16px', height: '16px' }} />
              </button>
            </div>
          </div>
          {isFilterOpen && (
            <div style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', padding: '16px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: '8px', display: 'block' }}>Client</label>
                  <select
                    multiple
                    value={clientFilter}
                    onChange={(e) => setClientFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', height: '80px', border: '1px solid #E1E6EA', borderRadius: '8px', padding: '8px' }}
                  >
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: '8px', display: 'block' }}>Project</label>
                  <select
                    multiple
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', height: '80px', border: '1px solid #E1E6EA', borderRadius: '8px', padding: '8px' }}
                  >
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', marginBottom: '8px', display: 'block' }}>Task Type</label>
                  <select
                    multiple
                    value={taskTypeFilter}
                    onChange={(e) => setTaskTypeFilter(Array.from(e.target.selectedOptions, o => o.value))}
                    style={{ width: '100%', height: '80px', border: '1px solid #E1E6EA', borderRadius: '8px', padding: '8px' }}
                  >
                    <option value="Review">Review</option>
                    <option value="Approval">Approval</option>
                    <option value="Input Required">Input Required</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '16px', justifyContent: 'flex-end' }}>
                <button onClick={handleFilterClear} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #E1E6EA', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', color: '#75787A' }}>Clear</button>
                <button onClick={handleFilterApply} style={{ padding: '8px 16px', background: '#1B203C', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', color: '#FFFFFF' }}>Apply Filters</button>
              </div>
            </div>
          )}
          {error && (
            <div className="error-banner" role="alert" style={{ padding: 'var(--space-3) var(--space-4)', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '6px', color: '#DC2626', marginBottom: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{error}</span>
              <button onClick={viewMode === 'grouped' ? fetchGroupedTasks : fetchTasks} style={{ background: '#DC2626', color: '#FFFFFF', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>Retry</button>
            </div>
          )}
          {viewMode === 'grouped' ? (
            <div className="grouped-view">
              <div className="data-table-wrapper" style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', overflow: 'hidden' }}>
                {isLoading && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: '16px' }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} style={{ height: '48px', borderRadius: '4px', background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'skeleton-pulse 1.5s infinite' }} />
                    ))}
                  </div>
                )}
                {!isLoading && (!groupedData || groupedData.clients.length === 0) && !search && (
                  <div style={{ textAlign: 'center', padding: 'var(--space-16) var(--space-4)', color: '#75787A' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 500 }}>No tasks pending</p>
                    <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>You don't have any tasks assigned to you.</p>
                  </div>
                )}
                {!isLoading && (!groupedData || groupedData.clients.length === 0) && search && (
                  <div style={{ textAlign: 'center', padding: 'var(--space-16) var(--space-4)', color: '#75787A' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 500 }}>No matching tasks found</p>
                    <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>Try adjusting your search or filters.</p>
                  </div>
                )}
                {!isLoading && groupedData && groupedData.clients.length > 0 && groupedData.clients.map((client) => (
                  <ClientAccordion
                    key={client.client_id}
                    client={client}
                    isExpanded={expandedClients.has(client.client_id)}
                    onToggle={() => toggleClientExpanded(client.client_id)}
                    expandedProjects={expandedProjects}
                    onToggleProject={toggleProjectExpanded}
                    onStatusToggle={handleGroupedStatusToggle}
                    updatingTaskId={updatingTaskId}
                  />
                ))}
              </div>
              {!isLoading && groupedData && groupedData.clients.length > 0 && (
                <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                  <div className="pagination-info" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>
                      {groupedData.total_tasks} tasks across {totalClientsCount} clients
                    </span>
                    <div className="page-size-selector" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>Clients per page</span>
                      <select
                        value={clientsPerPage}
                        onChange={(e) => { setClientsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                        style={{
                          width: '50px',
                          height: '32px',
                          background: '#FCFCFC',
                          border: '1px solid #E1E6EA',
                          borderRadius: '8px',
                          padding: '0 8px',
                          fontSize: '13px',
                          color: '#1B203C',
                          cursor: 'pointer'
                        }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="data-table-wrapper" style={{ background: '#FFFFFF', border: '1px solid #E1E6EA', borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', gap: '16px', padding: '10px 16px', background: 'rgba(243, 245, 247, 0.3)', borderBottom: '1px solid #E1E6EA' }}>
                  <button onClick={() => handleSort('client_name')} style={{ flex: '0 0 265px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', lineHeight: '18px' }}>Client</span>
                    <img src={`${BASE}/icons/button-35.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button onClick={() => handleSort('project_name')} style={{ flex: '0 0 265px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', lineHeight: '18px' }}>Project</span>
                    <img src={`${BASE}/icons/button-35.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button onClick={() => handleSort('step_name')} style={{ flex: '0 0 221px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', lineHeight: '18px' }}>Step</span>
                    <img src={`${BASE}/icons/button-35.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <button onClick={() => handleSort('task_type')} style={{ flex: '0 0 220px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', lineHeight: '18px' }}>Task</span>
                    <img src={`${BASE}/icons/button-35.svg`} alt="sort" style={{ width: '12px', height: '12px' }} />
                  </button>
                  <div style={{ flex: '0 0 160px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#1B203C', lineHeight: '18px' }}>Status</span>
                  </div>
                  <div style={{ width: '40px' }} />
                </div>
                {isLoading && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', padding: '16px' }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} style={{ height: '48px', borderRadius: '4px', background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'skeleton-pulse 1.5s infinite' }} />
                    ))}
                  </div>
                )}
                {!isLoading && tasks.length === 0 && !search && (
                  <div style={{ textAlign: 'center', padding: 'var(--space-16) var(--space-4)', color: '#75787A' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 500 }}>No tasks pending</p>
                    <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>You don't have any tasks assigned to you.</p>
                  </div>
                )}
                {!isLoading && tasks.length === 0 && search && (
                  <div style={{ textAlign: 'center', padding: 'var(--space-16) var(--space-4)', color: '#75787A' }}>
                    <p style={{ fontSize: '1rem', fontWeight: 500 }}>No matching tasks found</p>
                    <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>Try adjusting your search or filters.</p>
                  </div>
                )}
                {!isLoading && tasks.length > 0 && tasks.map((task) => (
                  <div key={task.id} className="task-row" style={{ display: 'flex', gap: '16px', padding: '16px', borderBottom: '1px solid #E1E6EA', alignItems: 'center' }}>
                    <div style={{ flex: '0 0 264px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 500, color: '#1B203C', lineHeight: '20px' }}>{task.client_name}</span>
                    </div>
                    <div style={{ flex: '0 0 264px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>{task.project_name}</span>
                    </div>
                    <div style={{ flex: '0 0 220px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>{task.step_name}</span>
                    </div>
                    <div style={{ flex: '0 0 220px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: getTaskTypeColor(task.task_type) }} />
                      <span style={{ fontSize: '13px', fontWeight: 400, color: '#1B203C', lineHeight: '20px' }}>{task.task_type}</span>
                    </div>
                    <div style={{ flex: '0 0 160px' }}>
                      {task.status === 'completed' ? (
                        <button
                          onClick={() => handleStatusToggle(task)}
                          disabled={updatingTaskId === task.id}
                          className="status-button"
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
                          <span style={{ fontSize: '12px', fontWeight: 500, color: '#59C0B7', lineHeight: '18px' }}>
                            {updatingTaskId === task.id ? 'Updating...' : 'Completed'}
                          </span>
                          {updatingTaskId !== task.id && <img src={`${BASE}/icons/container-6.svg`} alt="check" style={{ width: '13px', height: '13px' }} />}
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
                            opacity: updatingTaskId === task.id ? 0.6 : 1
                          }}
                        >
                          <span style={{ fontSize: '12px', fontWeight: 500, color: '#75787A', lineHeight: '18px' }}>
                            {updatingTaskId === task.id ? 'Updating...' : 'Mark as Completed'}
                          </span>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => navigate(`/projects/${task.project_id}`)}
                      style={{
                        width: '32px',
                        height: '32px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0
                      }}
                    >
                      <img src={`${BASE}/icons/button-19.svg`} alt="navigate" style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                ))}
              </div>
              {!isLoading && tasks.length > 0 && (
                <div className="pagination-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                  <div className="pagination-info" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>
                      Showing {startIndex}–{endIndex} of {totalItems} results
                    </span>
                    <div className="page-size-selector" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 400, color: '#75787A', lineHeight: '20px' }}>Results per page</span>
                      <select
                        value={pageSize}
                        onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                        style={{
                          width: '50px',
                          height: '32px',
                          background: '#FCFCFC',
                          border: '1px solid #E1E6EA',
                          borderRadius: '8px',
                          padding: '0 8px',
                          fontSize: '13px',
                          color: '#1B203C',
                          cursor: 'pointer'
                        }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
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
                        background: '#FCFCFC',
                        border: '1px solid #E1E6EA',
                        borderRadius: '8px',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                        opacity: currentPage === 1 ? 0.4 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img src={`${BASE}/icons/button-19.svg`} alt="prev" style={{ width: '16px', height: '16px', transform: 'rotate(180deg)' }} />
                    </button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        style={{
                          width: '36px',
                          height: '36px',
                          background: currentPage === page ? '#1B203C' : '#FCFCFC',
                          border: currentPage === page ? 'none' : '1px solid #E1E6EA',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          fontWeight: 500,
                          color: currentPage === page ? '#FCFCFC' : '#75787A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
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
                        background: '#FCFCFC',
                        border: '1px solid #E1E6EA',
                        borderRadius: '8px',
                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                        opacity: currentPage === totalPages ? 0.4 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <img src={`${BASE}/icons/button-19.svg`} alt="next" style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          <div style={{ padding: '20px 32px 18px', textAlign: 'right' }}>
            <span style={{ fontSize: '12px', fontWeight: 400, color: '#75787A', lineHeight: '18px' }}>© 2026 Accenture. All rights reserved.</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}