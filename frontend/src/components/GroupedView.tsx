import { useState } from 'react';
import type { GroupedClient } from '../types';
import { BASE } from '../api-client';

interface GroupedViewProps {
  clients: GroupedClient[];
  onMarkComplete: (taskId: string) => void;
}

function getStatusDotClass(status: string): string {
  switch (status) {
    case 'Review':
      return 'review';
    case 'Approval':
      return 'approval';
    case 'Input Required':
      return 'input-required';
    default:
      return 'review';
  }
}

export default function GroupedView({ clients, onMarkComplete }: GroupedViewProps) {
  const [expandedClients, setExpandedClients] = useState<Set<string>>(
    new Set(clients.map(c => c.client_id))
  );
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set(clients.flatMap(c => c.projects.map(p => p.project_id)))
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

  return (
    <div className="grouped-container">
      {clients.map((client) => (
        <div key={client.client_id} className="client-group">
          <div 
            className={`client-header ${expandedClients.has(client.client_id) ? 'expanded' : ''}`}
            onClick={() => toggleClient(client.client_id)}
          >
            <img src={`${BASE}/icons/svg-51.svg`} width="16" height="16" alt="Expand" />
            <span className="client-name-title">{client.client_name}</span>
            <span className="client-meta">{client.project_count} projects · {client.task_count} tasks</span>
          </div>
          
          {expandedClients.has(client.client_id) && (
            <div className="client-projects">
              {client.projects.map((project) => (
                <div key={project.project_id} className="project-group">
                  <div 
                    className={`project-header ${expandedProjects.has(project.project_id) ? 'expanded' : ''}`}
                    onClick={() => toggleProject(project.project_id)}
                  >
                    <img src={`${BASE}/icons/svg-52.svg`} width="14" height="14" alt="Expand" />
                    <span className="project-name-title">{project.project_name}</span>
                    <span className="project-meta">{project.step_count} steps · {project.task_count} tasks</span>
                  </div>
                  
                  {expandedProjects.has(project.project_id) && (
                    <>
                      <div className="project-tasks-header">
                        <span>Step</span>
                        <span>Task</span>
                        <span>Status</span>
                      </div>
                      {project.tasks.map((task, idx) => (
                        <div key={`${task.task_id}-${idx}`} className="task-row">
                          <span className="task-step">{task.step_name}</span>
                          <div className="status-badge">
                            <span className={`status-dot ${getStatusDotClass(task.status)}`}></span>
                            {task.task_name}
                          </div>
                          <div>
                            {task.completed ? (
                              <button className="btn-completed">
                                Completed
                              </button>
                            ) : (
                              <button 
                                className="btn-mark-complete"
                                onClick={() => onMarkComplete(task.task_id)}
                              >
                                Mark as Completed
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
          )}
        </div>
      ))}
    </div>
  );
}
