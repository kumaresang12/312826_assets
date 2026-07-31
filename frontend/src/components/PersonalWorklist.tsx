import { useState, useEffect, useCallback } from 'react';
import { Search, Filter, ChevronRight, ChevronDown, MoreHorizontal } from 'lucide-react';
import { getMyTasks, completeTask } from '../api-client';
import type { WorklistClient } from '../types';

interface ExpandedState {
  clients: Record<string, boolean>;
  projects: Record<string, boolean>;
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'review':
      return 'task-status-badge review';
    case 'approval':
      return 'task-status-badge approval';
    case 'input_required':
      return 'task-status-badge input-required';
    case 'completed':
      return 'task-status-badge completed';
    default:
      return 'task-status-badge';
  }
}

function formatStatus(status: string): string {
  switch (status) {
    case 'review':
      return 'Review';
    case 'approval':
      return 'Approval';
    case 'input_required':
      return 'Input Required';
    case 'completed':
      return 'Completed';
    default:
      return status;
  }
}

export default function PersonalWorklist() {
  const [clients, setClients] = useState<WorklistClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState<ExpandedState>({ clients: {}, projects: {} });
  const [completingTask, setCompletingTask] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyTasks(searchQuery || undefined);
      setClients(data);
      
      // Auto-expand all by default
      const clientExpanded: Record<string, boolean> = {};
      const projectExpanded: Record<string, boolean> = {};
      data.forEach((client) => {
        clientExpanded[client.id] = true;
        client.projects.forEach((project) => {
          projectExpanded[project.id] = true;
        });
      });
      setExpanded({ clients: clientExpanded, projects: projectExpanded });
    } catch (error) {
      console.error('Failed to load worklist:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, loadData]);

  const toggleClient = (clientId: string) => {
    setExpanded((prev) => ({
      ...prev,
      clients: { ...prev.clients, [clientId]: !prev.clients[clientId] },
    }));
  };

  const toggleProject = (projectId: string) => {
    setExpanded((prev) => ({
      ...prev,
      projects: { ...prev.projects, [projectId]: !prev.projects[projectId] },
    }));
  };

  const handleComplete = async (taskId: string) => {
    setCompletingTask(taskId);
    try {
      await completeTask(taskId);
      // Refresh data
      await loadData();
    } catch (error) {
      console.error('Failed to complete task:', error);
    } finally {
      setCompletingTask(null);
    }
  };

  const totalTasks = clients.reduce((sum, c) => sum + c.task_count, 0);

  return (
    <div className="main-content">
      {/* Header */}
      <div className="worklist-header">
        <h1 className="worklist-title">My Worklist</h1>
        <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
      </div>

      {/* Filters */}
      <div className="worklist-filters">
        <div className="search-input" style={{ width: '320px' }}>
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button className="btn btn-ghost">
          <Filter size={14} />
        </button>
      </div>

      {/* Content */}
      <div className="worklist-content">
        {loading ? (
          <div className="loading">Loading worklist...</div>
        ) : clients.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No tasks found</p>
            <p className="empty-state-text">
              {searchQuery ? 'Try a different search term' : 'You have no assigned tasks'}
            </p>
          </div>
        ) : (
          clients.map((client) => (
            <div key={client.id} className="client-card">
              {/* Client Header */}
              <div
                className={`client-header ${expanded.clients[client.id] ? 'expanded' : ''}`}
                onClick={() => toggleClient(client.id)}
              >
                {expanded.clients[client.id] ? (
                  <ChevronDown size={16} className="expand-icon" />
                ) : (
                  <ChevronRight size={16} className="expand-icon" />
                )}
                <span className="client-name">{client.name}</span>
                <span className="client-stats">
                  {client.project_count} projects · {client.task_count} tasks
                </span>
              </div>

              {/* Projects */}
              {expanded.clients[client.id] && (
                <div className="project-section">
                  {client.projects.map((project) => (
                    <div key={project.id}>
                      {/* Project Header */}
                      <div
                        className={`project-header ${expanded.projects[project.id] ? 'expanded' : ''}`}
                        onClick={() => toggleProject(project.id)}
                      >
                        {expanded.projects[project.id] ? (
                          <ChevronDown size={14} className="expand-icon" />
                        ) : (
                          <ChevronRight size={14} className="expand-icon" />
                        )}
                        <span className="project-name">{project.name}</span>
                        <span className="project-stats">
                          {project.tasks.length} steps · {project.tasks.length} tasks
                        </span>
                      </div>

                      {/* Tasks Table */}
                      {expanded.projects[project.id] && (
                        <table className="tasks-table">
                          <thead>
                            <tr>
                              <th>Step</th>
                              <th>Task</th>
                              <th>Status</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {project.tasks.map((task) => (
                              <tr key={task.id}>
                                <td>{task.step_name}</td>
                                <td>
                                  <span className={getStatusBadgeClass(task.status)}>
                                    {formatStatus(task.status)}
                                  </span>
                                </td>
                                <td>
                                  {task.status === 'completed' ? (
                                    <button className="complete-btn done">Completed</button>
                                  ) : (
                                    <button
                                      className="complete-btn active"
                                      onClick={() => handleComplete(task.id)}
                                      disabled={completingTask === task.id}
                                    >
                                      {completingTask === task.id ? 'Completing...' : 'Mark as Completed'}
                                    </button>
                                  )}
                                </td>
                                <td>
                                  <button className="btn btn-ghost" style={{ padding: '4px' }}>
                                    <MoreHorizontal size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="worklist-footer">
        <div className="worklist-footer-stats">
          {totalTasks} tasks across {clients.length} clients
        </div>
        <div className="worklist-footer-pagination">
          <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-500)' }}>
            Clients per page
          </span>
          <select style={{ padding: '4px 8px', border: '1px solid var(--color-gray-200)', borderRadius: 'var(--radius-md)' }}>
            <option>10</option>
            <option>25</option>
            <option>50</option>
          </select>
        </div>
      </div>
    </div>
  );
}
