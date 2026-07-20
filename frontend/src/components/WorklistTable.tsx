import { useState } from "react";
import type { WorklistTask, TaskStatus } from "../types";
import { BASE } from "../api-client";

interface WorklistTableProps {
  tasks: WorklistTask[];
  onMarkCompleted: (taskId: string) => void;
}

const ITEMS_PER_PAGE = 10;

function WorklistTable({ tasks, onMarkCompleted }: WorklistTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(tasks.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedTasks = tasks.slice(startIndex, endIndex);

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case "Review":
        return "review";
      case "Approval":
        return "approval";
      case "Input Required":
        return "input";
      default:
        return "";
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-state-title">No Tasks Found</div>
          <div className="empty-state-description">
            Try adjusting your filters or search criteria.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th>
              <button>
                Client
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th>
              <button>
                Project
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th>
              <button>
                Step
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th>
              <button>
                Task
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th>
              <button>
                Status
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th style={{ width: "180px" }}>
              <button>
                Action
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {paginatedTasks.map((task) => (
            <tr key={task.id}>
              <td className="client-cell">{task.client_name}</td>
              <td className="project-cell">{task.project_name}</td>
              <td className="step-cell">{task.step_name}</td>
              <td>{task.task_type}</td>
              <td>
                <div className="status-cell">
                  <span className={`status-dot ${getStatusClass(task.status)}`} />
                  <span className="status-text">{task.status}</span>
                </div>
              </td>
              <td>
                <div className="action-cell">
                  {task.completed ? (
                    <button className="action-btn completed" disabled>
                      <img
                        src={`${BASE}/icons/svg-19.svg`}
                        alt=""
                        width="13"
                        height="13"
                      />
                      Completed
                    </button>
                  ) : (
                    <button
                      className="action-btn"
                      onClick={() => onMarkCompleted(task.id)}
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="pagination">
        <div className="pagination-info">
          <span className="pagination-text">
            Showing {startIndex + 1}-{Math.min(endIndex, tasks.length)} of {tasks.length} results
          </span>
          <div className="pagination-select-wrapper">
            <span className="pagination-text">Show</span>
            <button className="pagination-select">
              {ITEMS_PER_PAGE}
              <img
                src={`${BASE}/icons/svg-29.svg`}
                alt=""
                width="10"
                height="10"
              />
            </button>
          </div>
        </div>
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            &lt;
          </button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              className={`pagination-btn ${currentPage === page ? "active" : ""}`}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}
          {totalPages > 5 && (
            <span className="pagination-btn" style={{ cursor: "default" }}>...</span>
          )}
          <button
            className="pagination-btn"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            &gt;
          </button>
        </div>
      </div>
    </div>
  );
}

export default WorklistTable;
