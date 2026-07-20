import type { TaskDetail } from '../types';
import { BASE } from '../api-client';

interface TaskTableProps {
  tasks: TaskDetail[];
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

export default function TaskTable({ tasks, onMarkComplete }: TaskTableProps) {
  return (
    <div className="worklist-table">
      <div className="table-header">
        <div className="table-header-cell">
          Client
          <img src={`${BASE}/icons/svg-3.svg`} width="12" height="12" alt="Sort" />
        </div>
        <div className="table-header-cell">
          Project
          <img src={`${BASE}/icons/svg-3.svg`} width="12" height="12" alt="Sort" />
        </div>
        <div className="table-header-cell">
          Step
          <img src={`${BASE}/icons/svg-3.svg`} width="12" height="12" alt="Sort" />
        </div>
        <div className="table-header-cell">
          Task
          <img src={`${BASE}/icons/svg-3.svg`} width="12" height="12" alt="Sort" />
        </div>
        <div className="table-header-cell">Status</div>
        <div className="table-header-cell"></div>
      </div>
      
      {tasks.map((task) => (
        <div key={task.id} className="table-row">
          <div className="table-cell client-name">{task.client_name}</div>
          <div className="table-cell">{task.project_name}</div>
          <div className="table-cell">{task.step_name}</div>
          <div className="table-cell">
            <div className="status-badge">
              <span className={`status-dot ${getStatusDotClass(task.status)}`}></span>
              {task.name}
            </div>
          </div>
          <div className="table-cell">
            {task.completed ? (
              <button className="btn-completed">
                Completed
                <img src={`${BASE}/icons/svg-8.svg`} width="13" height="13" alt="Check" />
              </button>
            ) : (
              <button 
                className="btn-mark-complete"
                onClick={() => onMarkComplete(task.id)}
              >
                Mark as Completed
              </button>
            )}
          </div>
          <div className="table-cell"></div>
        </div>
      ))}
    </div>
  );
}
