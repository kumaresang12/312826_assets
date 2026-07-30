/**
 * WorklistTable component displaying task list
 */

import { BASE, updateTaskStatus } from "../api-client";
import type { TaskStatus, WorklistTask } from "../types";

interface WorklistTableProps {
  tasks: WorklistTask[];
  onTaskUpdate: () => void;
}

const statusColors: Record<TaskStatus, string> = {
  "Review": "review",
  "Approval": "approval",
  "Input Required": "input-required",
  "Completed": "completed",
};

export default function WorklistTable({ tasks, onTaskUpdate }: WorklistTableProps) {
  const handleMarkCompleted = async (taskId: string) => {
    try {
      await updateTaskStatus(taskId, { status: "Completed" });
      onTaskUpdate();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <p className="empty-state-text">No tasks assigned to you</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr className="table-header">
            <th className="table-header-cell" style={{ width: "20%" }}>
              <div className="table-header-cell-sortable">
                Client
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width={12}
                  height={12}
                  className="sort-icon"
                />
              </div>
            </th>
            <th className="table-header-cell" style={{ width: "20%" }}>
              <div className="table-header-cell-sortable">
                Project
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width={12}
                  height={12}
                  className="sort-icon"
                />
              </div>
            </th>
            <th className="table-header-cell" style={{ width: "17%" }}>
              <div className="table-header-cell-sortable">
                Step
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width={12}
                  height={12}
                  className="sort-icon"
                />
              </div>
            </th>
            <th className="table-header-cell" style={{ width: "17%" }}>
              <div className="table-header-cell-sortable">
                Task
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width={12}
                  height={12}
                  className="sort-icon"
                />
              </div>
            </th>
            <th className="table-header-cell" style={{ width: "13%" }}>
              Status
            </th>
            <th className="table-header-cell" style={{ width: "13%" }} />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} className="table-row">
              <td className="table-cell cell-client">{task.client_name}</td>
              <td className="table-cell cell-text">{task.project_name}</td>
              <td className="table-cell cell-text">{task.step_name}</td>
              <td className="table-cell">
                <div className="status-indicator">
                  <span
                    className={`status-dot ${statusColors[task.status]}`}
                  />
                  <span className="status-text">{task.task_name}</span>
                </div>
              </td>
              <td className="table-cell">
                <div className="action-cell">
                  {task.status === "Completed" ? (
                    <div className="completed-badge">
                      <span className="completed-badge-text">Completed</span>
                      <img
                        src={`${BASE}/icons/svg-8.svg`}
                        alt=""
                        width={13}
                        height={13}
                        className="completed-badge-icon"
                      />
                    </div>
                  ) : (
                    <button
                      className="mark-completed-btn"
                      onClick={() => handleMarkCompleted(task.id)}
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              </td>
              <td className="table-cell">
                <button className="row-action-btn" aria-label="More actions">
                  <img
                    src={`${BASE}/icons/svg-20.svg`}
                    alt=""
                    width={16}
                    height={16}
                    style={{ filter: "brightness(0) invert(1)" }}
                  />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
