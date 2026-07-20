import { useState } from 'react';
import { BASE } from '../api-client';
import type { GroupedClient, GroupedProject, TaskWithDetails, TaskStatus } from '../types';

interface WorklistGroupedProps {
  data: GroupedClient[];
  onMarkCompleted: (taskId: string) => void;
}

function getStatusClass(status: TaskStatus): string {
  switch (status) {
    case 'Review':
      return 'review';
    case 'Approval':
      return 'approval';
    case 'Input Required':
      return 'input-required';
    case 'Completed':
      return 'completed';
    default:
      return '';
  }
}

export default function WorklistGrouped({ data, onMarkCompleted }: WorklistGroupedProps) {
  const [expandedClients, setExpandedClients] = useState<Set<string>>(
    new Set(data.map(c => c.id))
  );
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set(data.flatMap(c => c.projects.map(p => p.id)))
  );

  const toggleClient = (clientId: string) => {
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

  const toggleProject = (projectId: string) => {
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

  const totalTasks = data.reduce((sum, client) => sum + client.task_count, 0);
  const totalClients = data.length;

  if (data.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-text">No tasks found</p>
      </div>
    );
  }

  return (
    <>
      <div className="grouped-container">
        {data.map((client: GroupedClient) => (
          <div key={client.id} className="grouped-client">
            <div
              className={`grouped-client-header ${!expandedClients.has(client.id) ? 'collapsed' : ''}`}
              onClick={() => toggleClient(client.id)}
            >
              <img src={`${BASE}/icons/svg-51.svg`} alt="" width={16} height={16} />
              <span className="grouped-client-name">{client.name}</span>
              <span className="grouped-client-count">
                {client.project_count} project{client.project_count !== 1 ? 's' : ''} · {client.task_count} task{client.task_count !== 1 ? 's' : ''}
              </span>
            </div>

            {expandedClients.has(client.id) && (
              <>
                {client.projects.map((project: GroupedProject) => (
                  <div key={project.id} className="grouped-project">
                    <div
                      className={`grouped-project-header ${!expandedProjects.has(project.id) ? 'collapsed' : ''}`}
                      onClick={() => toggleProject(project.id)}
                    >
                      <img src={`${BASE}/icons/svg-52.svg`} alt="" width={14} height={14} />
                      <span className="grouped-project-name">{project.name}</span>
                      <span className="grouped-project-count">
                        {project.step_count} step{project.step_count !== 1 ? 's' : ''} · {project.task_count} task{project.task_count !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {expandedProjects.has(project.id) && (
                      <div className="grouped-tasks">
                        <div className="grouped-task-header">
                          <span>Step</span>
                          <span>Task</span>
                          <span>Status</span>
                          <span></span>
                        </div>

                        {project.tasks.map((task: TaskWithDetails) => (
                          <div key={task.id} className="grouped-task-row">
                            <div className="data-table-cell">{task.step}</div>
                            <div className="data-table-cell">
                              <div className="task-status">
                                <span className={`task-status-dot ${getStatusClass(task.status)}`} />
                                <span className="task-status-text">{task.task_name}</span>
                              </div>
                            </div>
                            <div className="data-table-cell">
                              {task.status === 'Completed' ? (
                                <button className="action-btn completed">
                                  Completed
                                </button>
                              ) : (
                                <button
                                  className="action-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onMarkCompleted(task.id);
                                  }}
                                >
                                  Mark as Completed
                                </button>
                              )}
                            </div>
                            <div className="data-table-cell" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="pagination" style={{ justifyContent: 'flex-start' }}>
        <div className="pagination-info">
          <span className="pagination-text">
            {totalTasks} tasks across {totalClients} clients
          </span>
          <div className="pagination-select">
            <span className="pagination-text">Clients per page</span>
            <select defaultValue={10}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );
}
