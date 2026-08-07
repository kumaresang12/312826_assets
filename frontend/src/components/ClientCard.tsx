import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Client, Project, Task } from '../types';
import StatusBadge from './StatusBadge';
import MarkCompleteButton from './MarkCompleteButton';

interface ClientCardProps {
  client: Client;
  onTaskStatusChange: (taskId: string, newStatus: 'Completed') => void;
  defaultExpanded?: boolean;
}

export default function ClientCard({
  client,
  onTaskStatusChange,
  defaultExpanded = true,
}: ClientCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set(client.projects.map((p) => p.id))
  );

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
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
    <div className="client-card">
      <div className="client-header" onClick={() => setIsExpanded(!isExpanded)}>
        <ChevronRight
          size={20}
          className={`client-expand-icon ${isExpanded ? 'expanded' : ''}`}
        />
        <div className="client-info">
          <div className="client-name">{client.name}</div>
          <div className="client-meta">
            {client.projectCount} project{client.projectCount !== 1 ? 's' : ''} · {client.taskCount}{' '}
            task{client.taskCount !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="client-body">
          {client.projects.map((project) => (
            <ProjectSection
              key={project.id}
              project={project}
              isExpanded={expandedProjects.has(project.id)}
              onToggle={() => toggleProject(project.id)}
              onTaskStatusChange={onTaskStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ProjectSectionProps {
  project: Project;
  isExpanded: boolean;
  onToggle: () => void;
  onTaskStatusChange: (taskId: string, newStatus: 'Completed') => void;
}

function ProjectSection({
  project,
  isExpanded,
  onToggle,
  onTaskStatusChange,
}: ProjectSectionProps) {
  return (
    <div className="project-section">
      <div className="project-header" onClick={onToggle}>
        <ChevronRight
          size={16}
          className={`project-expand-icon ${isExpanded ? 'expanded' : ''}`}
        />
        <div className="project-info">
          <div className="project-name">{project.name}</div>
          <div className="project-meta">
            {project.stepCount} step{project.stepCount !== 1 ? 's' : ''} · {project.taskCount} task
            {project.taskCount !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {isExpanded && project.tasks.length > 0 && (
        <TaskTable tasks={project.tasks} onTaskStatusChange={onTaskStatusChange} />
      )}
    </div>
  );
}

interface TaskTableProps {
  tasks: Task[];
  onTaskStatusChange: (taskId: string, newStatus: 'Completed') => void;
}

function TaskTable({ tasks, onTaskStatusChange }: TaskTableProps) {
  return (
    <table className="task-table">
      <thead>
        <tr>
          <th>Step</th>
          <th>Task</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task.id}>
            <td className="task-step">{task.stepName}</td>
            <td className="task-name">{task.taskName}</td>
            <td>
              <StatusBadge status={task.status} />
            </td>
            <td>
              <MarkCompleteButton task={task} onStatusChange={onTaskStatusChange} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
