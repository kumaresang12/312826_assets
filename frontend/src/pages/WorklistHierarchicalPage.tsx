import React, { useState, useEffect, useCallback } from 'react';
import { BASE, get_worklist, complete_task } from '../api-client';
import type { WorklistItem, WorklistListParams } from '../types';

interface ClientGroup {
  clientName: string;
  projects: ProjectGroup[];
  projectCount: number;
  taskCount: number;
}

interface ProjectGroup {
  projectName: string;
  steps: StepItem[];
  stepCount: number;
  taskCount: number;
}

interface StepItem {
  id: string;
  stepName: string;
  taskName: string;
  status: 'review' | 'approval' | 'input_required' | 'completed';
}

const MOCK_DATA: WorklistItem[] = [
  { id: '1', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Review', status: 'review' },
  { id: '2', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Profile and Insights', task_name: 'Approval', status: 'completed' },
  { id: '3', client_name: 'Blue Wave', project_name: 'Technology Reinvention', step_name: 'Strategy Development', task_name: 'Input Required', status: 'input_required' },
  { id: '4', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Feedback Phase / Analysis', task_name: 'Approval', status: 'completed' },
  { id: '5', client_name: 'Blue Wave', project_name: 'SAP S/4HANA Enhancement', step_name: 'Implementation Review', task_name: 'Review', status: 'review' },
  { id: '6', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Post-Implementation / Review', task_name: 'Input Required', status: 'input_required' },
  { id: '7', client_name: 'Apex Global', project_name: 'SAP S/4HANA Optimization', step_name: 'Performance Testing', task_name: 'Review', status: 'review' },
  { id: '8', client_name: 'Apex Global', project_name: 'SAP S/4HANA Future', step_name: 'Strategic Phase / Future Planning', task_name: 'Input Required', status: 'input_required' },
  { id: '9', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Maintenance Phase / Updates', task_name: 'Approval', status: 'approval' },
  { id: '10', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Maintenance', step_name: 'Security Patching', task_name: 'Input Required', status: 'input_required' },
  { id: '11', client_name: 'Meridian Corp', project_name: 'SAP S/4HANA Documentation', step_name: 'Final Phase / Documentation', task_name: 'Input Required', status: 'input_required' },
  { id: '12', client_name: 'NovaTech', project_name: 'SAP S/4HANA Security', step_name: 'Audit Phase / Compliance Check', task_name: 'Input Required', status: 'completed' },
  { id: '13', client_name: 'NovaTech', project_name: 'SAP S/4HANA Security', step_name: 'Vulnerability Assessment', task_name: 'Review', status: 'review' },
  { id: '14', client_name: 'Quantum Ltd', project_name: 'SAP S/4HANA Improvement', step_name: 'Maintenance Phase / User Feedback', task_name: 'Review', status: 'review' },
  { id: '15', client_name: 'Quantum Ltd', project_name: 'SAP S/4HANA Improvement', step_name: 'UX Enhancement', task_name: 'Approval', status: 'approval' },
];

function groupByClient(items: WorklistItem[]): ClientGroup[] {
  const clientMap = new Map<string, Map<string, StepItem[]>>();
  items.forEach(item => {
    if (!clientMap.has(item.client_name)) {
      clientMap.set(item.client_name, new Map());
    }
    const projectMap = clientMap.get(item.client_name)!;
    if (!projectMap.has(item.project_name)) {
      projectMap.set(item.project_name, []);
    }
    projectMap.get(item.project_name)!.push({
      id: item.id,
      stepName: item.step_name,
      taskName: item.task_name,
      status: item.status,
    });
  });
  const result: ClientGroup[] = [];
  clientMap.forEach((projectMap, clientName) => {
    const projects: ProjectGroup[] = [];
    let totalTasks = 0;
    projectMap.forEach((steps, projectName) => {
      projects.push({
        projectName,
        steps,
        stepCount: steps.length,
        taskCount: steps.length,
      });
      totalTasks += steps.length;
    });
    result.push({
      clientName,
      projects,
      projectCount: projects.length,
      taskCount: totalTasks,
    });
  });
  return result;
}

export default function WorklistHierarchicalPage() {
  const [items, setItems] = useState<WorklistItem[]>(MOCK_DATA);
  const [search, setSearch] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set(['Blue Wave', 'Apex Global', 'Meridian Corp', 'NovaTech', 'Quantum Ltd']));
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set(['2', '4', '12']));
  const [completing, setCompleting] = useState<string | null>(null);
  const [clientsPerPage, setClientsPerPage] = useState(10);
  const [pageSizeOpen, setPageSizeOpen] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const params: WorklistListParams = {};
        if (search) params.search = search;
        const data = await get_worklist(params);
        setItems(data.items);
      } catch {
        setItems(MOCK_DATA);
      }
    };
    loadData();
  }, [search]);

  useEffect(() => {
    const allProjects = new Set<string>();
    items.forEach(item => {
      allProjects.add(`${item.client_name}|${item.project_name}`);
    });
    setExpandedProjects(allProjects);
  }, [items]);

  const handleComplete = useCallback(async (id: string) => {
    setCompleting(id);
    try {
      await complete_task(id);
      setCompletedIds(prev => new Set(prev).add(id));
    } catch {
      setCompletedIds(prev => new Set(prev).add(id));
    } finally {
      setCompleting(null);
    }
  }, []);

  const toggleClient = (clientName: string) => {
    setExpandedClients(prev => {
      const next = new Set(prev);
      if (next.has(clientName)) {
        next.delete(clientName);
      } else {
        next.add(clientName);
      }
      return next;
    });
  };

  const toggleProject = (key: string) => {
    setExpandedProjects(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handlePageSizeChange = (size: number) => {
    setClientsPerPage(size);
    setPageSizeOpen(false);
  };

  const clientGroups = groupByClient(items);
  const totalTasks = items.length;
  const totalClients = clientGroups.length;

  const getTaskBadge = (taskName: string, status: string) => {
    const isCompleted = status === 'completed';
    if (isCompleted) {
      return { dot: 'review', label: taskName };
    }
    const statusMap: Record<string, string> = {
      review: 'review',
      approval: 'approval',
      input_required: 'input-required',
    };
    return { dot: statusMap[status] || 'review', label: taskName };
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrap">
          <img src={`${BASE}/icons/svg.svg`} alt="Search" className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="filter-btn">
          <img src={`${BASE}/icons/svg-59.svg`} alt="Filter" style={{ width: 18, height: 18 }} />
        </button>
        <div className="view-toggle">
          <button className="view-toggle-btn">
            <img src={`${BASE}/icons/svg-1.svg`} alt="List" style={{ width: 16, height: 16 }} />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn active">
            <img src={`${BASE}/icons/svg-2.svg`} alt="Hierarchy" style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>
      <div className="hierarchical-table-wrap">
        {clientGroups.map(client => (
          <div key={client.clientName} className="client-group">
            <div className="client-header" onClick={() => toggleClient(client.clientName)}>
              <img
                src={`${BASE}/icons/svg-3.svg`}
                alt="Expand"
                className={`chevron-icon ${expandedClients.has(client.clientName) ? 'expanded' : ''}`}
                style={{ width: 16, height: 16 }}
              />
              <span className="client-name">{client.clientName}</span>
              <span className="client-meta">{client.projectCount} projects · {client.taskCount} tasks</span>
            </div>
            {expandedClients.has(client.clientName) && (
              <div className="client-content">
                {client.projects.map(project => {
                  const projectKey = `${client.clientName}|${project.projectName}`;
                  return (
                    <div key={projectKey} className="project-group">
                      <div className="project-header" onClick={() => toggleProject(projectKey)}>
                        <img
                          src={`${BASE}/icons/svg-4.svg`}
                          alt="Expand"
                          className={`chevron-icon ${expandedProjects.has(projectKey) ? 'expanded' : ''}`}
                          style={{ width: 14, height: 14 }}
                        />
                        <span className="project-name">{project.projectName}</span>
                        <span className="project-meta">{project.stepCount} steps · {project.taskCount} tasks</span>
                      </div>
                      {expandedProjects.has(projectKey) && (
                        <div className="project-content">
                          <div className="step-header-row">
                            <span className="step-col-header">STEP</span>
                            <span className="task-col-header">TASK</span>
                            <span className="status-col-header">STATUS</span>
                          </div>
                          {project.steps.map(step => {
                            const isCompleted = completedIds.has(step.id);
                            const badge = getTaskBadge(step.taskName, isCompleted ? 'completed' : step.status);
                            return (
                              <div key={step.id} className="step-row">
                                <div className="step-cell">
                                  <span className="step-name">{step.stepName}</span>
                                </div>
                                <div className="task-cell">
                                  <span className={`status-dot ${badge.dot}`} />
                                  <span className="task-label">{badge.label}</span>
                                </div>
                                <div className="status-cell">
                                  {isCompleted ? (
                                    <button className="btn-completed-hierarchical">Completed</button>
                                  ) : (
                                    <button
                                      className="btn-mark-complete-hierarchical"
                                      onClick={() => handleComplete(step.id)}
                                      disabled={completing === step.id}
                                    >
                                      {completing === step.id ? 'Completing...' : 'Mark as Completed'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="hierarchical-footer">
        <div className="footer-info">
          <span className="footer-text">{totalTasks} tasks across {totalClients} clients</span>
          <div className="clients-per-page">
            <span className="footer-text">Clients per page</span>
            <div className="page-size-dropdown-wrap">
              <div className="page-size-dropdown" onClick={() => setPageSizeOpen(!pageSizeOpen)}>
                <span className="page-size-value">{clientsPerPage}</span>
                <img src={`${BASE}/icons/image.svg`} alt="Dropdown" style={{ width: 12, height: 12 }} />
              </div>
              {pageSizeOpen && (
                <div className="page-size-menu">
                  {[5, 10, 20, 50].map(size => (
                    <div
                      key={size}
                      className={`page-size-option ${clientsPerPage === size ? 'selected' : ''}`}
                      onClick={() => handlePageSizeChange(size)}
                    >
                      {size}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}