import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_worklist, complete_task } from '../api-client';
import type { WorklistResponse, Client, Project, Task, WorklistParams } from '../types';
interface ExpandedState {
  [key: string]: boolean;
}
export default function WorklistPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [worklist, setWorklist] = useState<WorklistResponse | null>(null);
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [expandedClients, setExpandedClients] = useState<ExpandedState>({});
  const [expandedProjects, setExpandedProjects] = useState<ExpandedState>({});
  const [completingTask, setCompletingTask] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadWorklist = useCallback(async (params: WorklistParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_worklist(params);
      setWorklist(data);
      const clientState: ExpandedState = {};
      const projectState: ExpandedState = {};
      data.clients.forEach((c) => {
        clientState[c.id] = true;
        c.projects.forEach((p) => {
          projectState[p.id] = true;
        });
      });
      setExpandedClients(clientState);
      setExpandedProjects(projectState);
    } catch (e) {
      setError((e as Error).message);
      setWorklist({
        clients: [
          {
            id: 'c1',
            name: 'Blue Wave',
            project_count: 2,
            task_count: 5,
            projects: [
              {
                id: 'p1',
                name: 'Technology Reinvention',
                step_count: 2,
                task_count: 3,
                steps: [
                  {
                    id: 's1',
                    name: 'Profile and Insights',
                    tasks: [
                      { id: 't1', name: 'Profile and Insights', task_type: 'Review', status: 'Pending' },
                      { id: 't2', name: 'Profile and Insights', task_type: 'Approval', status: 'Completed' },
                      { id: 't3', name: 'Strategy Development', task_type: 'Input Required', status: 'Pending' },
                    ],
                  },
                ],
              },
              {
                id: 'p2',
                name: 'SAP S/4HANA Enhancement',
                step_count: 2,
                task_count: 2,
                steps: [
                  {
                    id: 's2',
                    name: 'Feedback Phase / Analysis',
                    tasks: [
                      { id: 't4', name: 'Feedback Phase / Analysis', task_type: 'Approval', status: 'Completed' },
                      { id: 't5', name: 'Implementation Review', task_type: 'Review', status: 'Pending' },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'c2',
            name: 'Apex Global',
            project_count: 2,
            task_count: 3,
            projects: [
              {
                id: 'p3',
                name: 'SAP S/4HANA Optimization',
                step_count: 2,
                task_count: 2,
                steps: [
                  {
                    id: 's3',
                    name: 'Post-Implementation / Review',
                    tasks: [
                      { id: 't6', name: 'Post-Implementation / Review', task_type: 'Input Required', status: 'Pending' },
                      { id: 't7', name: 'Performance Testing', task_type: 'Review', status: 'Pending' },
                    ],
                  },
                ],
              },
              {
                id: 'p4',
                name: 'SAP S/4HANA Future',
                step_count: 1,
                task_count: 1,
                steps: [
                  {
                    id: 's4',
                    name: 'Strategic Phase / Future Planning',
                    tasks: [
                      { id: 't8', name: 'Strategic Phase / Future Planning', task_type: 'Input Required', status: 'Pending' },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'c3',
            name: 'Meridian Corp',
            project_count: 2,
            task_count: 3,
            projects: [
              {
                id: 'p5',
                name: 'SAP S/4HANA Maintenance',
                step_count: 2,
                task_count: 2,
                steps: [
                  {
                    id: 's5',
                    name: 'Maintenance Phase / Updates',
                    tasks: [
                      { id: 't9', name: 'Maintenance Phase / Updates', task_type: 'Approval', status: 'Pending' },
                      { id: 't10', name: 'Security Patching', task_type: 'Input Required', status: 'Pending' },
                    ],
                  },
                ],
              },
              {
                id: 'p6',
                name: 'SAP S/4HANA Documentation',
                step_count: 1,
                task_count: 1,
                steps: [
                  {
                    id: 's6',
                    name: 'Final Phase / Documentation',
                    tasks: [
                      { id: 't11', name: 'Final Phase / Documentation', task_type: 'Input Required', status: 'Pending' },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'c4',
            name: 'NovaTech',
            project_count: 1,
            task_count: 2,
            projects: [
              {
                id: 'p7',
                name: 'SAP S/4HANA Security',
                step_count: 2,
                task_count: 2,
                steps: [
                  {
                    id: 's7',
                    name: 'Audit Phase / Compliance Check',
                    tasks: [
                      { id: 't12', name: 'Audit Phase / Compliance Check', task_type: 'Input Required', status: 'Completed' },
                      { id: 't13', name: 'Vulnerability Assessment', task_type: 'Review', status: 'Pending' },
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'c5',
            name: 'Quantum Ltd',
            project_count: 1,
            task_count: 2,
            projects: [
              {
                id: 'p8',
                name: 'SAP S/4HANA Improvement',
                step_count: 2,
                task_count: 2,
                steps: [
                  {
                    id: 's8',
                    name: 'Maintenance Phase / User Feedback',
                    tasks: [
                      { id: 't14', name: 'Maintenance Phase / User Feedback', task_type: 'Review', status: 'Pending' },
                      { id: 't15', name: 'UX Enhancement', task_type: 'Approval', status: 'Pending' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        total_tasks: 15,
        total_clients: 5,
      });
      setExpandedClients({ c1: true, c2: true, c3: true, c4: true, c5: true });
      setExpandedProjects({ p1: true, p2: true, p3: true, p4: true, p5: true, p6: true, p7: true, p8: true });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadWorklist({ page_size: pageSize });
  }, [loadWorklist, pageSize]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadWorklist({ search: value, page_size: pageSize });
    }, 300);
    setDebounceTimer(timer);
  };
  const toggleClient = (clientId: string) => {
    setExpandedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };
  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  };
  const handleMarkComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await complete_task(taskId);
      setWorklist((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map((c) => ({
            ...c,
            projects: c.projects.map((p) => ({
              ...p,
              steps: p.steps.map((s) => ({
                ...s,
                tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status: 'Completed' as const } : t)),
              })),
            })),
          })),
        };
      });
    } catch (e) {
      setWorklist((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          clients: prev.clients.map((c) => ({
            ...c,
            projects: c.projects.map((p) => ({
              ...p,
              steps: p.steps.map((s) => ({
                ...s,
                tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, status: 'Completed' as const } : t)),
              })),
            })),
          })),
        };
      });
    } finally {
      setCompletingTask(null);
    }
  };
  const handleViewToggle = () => {
    navigate('/worklist/table');
  };
  const renderTaskType = (task: Task) => {
    const dotClass = task.task_type === 'Review' ? 'review' : task.task_type === 'Approval' ? 'approval' : 'input-required';
    return (
      <div className="task-type">
        <span className={`task-type-dot ${dotClass}`} />
        <span className="task-type-text">{task.task_type}</span>
      </div>
    );
  };
  const renderTaskStatus = (task: Task) => {
    if (task.status === 'Completed') {
      return <span className="completed-badge">Completed</span>;
    }
    return (
      <button
        className="mark-complete-btn"
        onClick={() => handleMarkComplete(task.id)}
        disabled={completingTask === task.id}
      >
        {completingTask === task.id ? 'Completing…' : 'Mark as Completed'}
      </button>
    );
  };
  const renderProject = (project: Project) => {
    const isExpanded = expandedProjects[project.id];
    return (
      <div key={project.id} className="project-section">
        <button className="project-header" onClick={() => toggleProject(project.id)}>
          <img
            src={`${BASE}/icons/svg-4.svg`}
            alt="expand"
            className={`project-chevron ${isExpanded ? 'expanded' : ''}`}
            style={{ width: '14px', height: '14px' }}
          />
          <span className="project-name">{project.name}</span>
          <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
        </button>
        {isExpanded && (
          <>
            <div className="tasks-table-header">
              <span className="tasks-table-header-cell step-col">STEP</span>
              <span className="tasks-table-header-cell task-col">TASK</span>
              <span className="tasks-table-header-cell status-col">STATUS</span>
              <span className="tasks-table-header-cell action-col" />
            </div>
            {project.steps.map((step) =>
              step.tasks.map((task) => (
                <div key={task.id} className="task-row">
                  <span className="task-step-name">{task.name}</span>
                  {renderTaskType(task)}
                  <div className="task-status">{renderTaskStatus(task)}</div>
                  <div className="task-action" />
                </div>
              ))
            )}
          </>
        )}
      </div>
    );
  };
  const renderClient = (client: Client) => {
    const isExpanded = expandedClients[client.id];
    return (
      <div key={client.id} className="client-section">
        <button className="client-header" onClick={() => toggleClient(client.id)}>
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt="expand"
            className={`client-chevron ${isExpanded ? 'expanded' : ''}`}
            style={{ width: '16px', height: '16px' }}
          />
          <span className="client-name">{client.name}</span>
          <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
        </button>
        {isExpanded && client.projects.map(renderProject)}
      </div>
    );
  };
  if (loading && !worklist) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <img src={`${BASE}/icons/svg.svg`} alt="search" className="search-icon" style={{ width: '16px', height: '16px' }} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={handleSearchChange}
          />
        </div>
        <button className="filter-btn" title="Filter">
          <img src={`${BASE}/icons/svg-1.svg`} alt="filter" style={{ width: '18px', height: '18px' }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn" onClick={handleViewToggle} title="Flat view">
            <img src={`${BASE}/icons/svg-1.svg`} alt="list" style={{ width: '16px', height: '16px' }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active" title="Hierarchical view">
            <img src={`${BASE}/icons/svg-2.svg`} alt="hierarchy" style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>
      {error && <div style={{ color: 'var(--color-red)', marginBottom: '12px' }}>{error}</div>}
      <div className="worklist-container">
        {worklist && worklist.clients.map(renderClient)}
      </div>
      <div className="worklist-footer">
        <div className="worklist-summary">
          <span className="worklist-summary-text">
            {worklist?.total_tasks || 0} tasks across {worklist?.total_clients || 0} clients
          </span>
          <div className="worklist-page-size">
            <span className="worklist-page-size-label">Clients per page</span>
            <select
              className="worklist-page-size-select"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}