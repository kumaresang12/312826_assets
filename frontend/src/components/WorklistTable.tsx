import { useState } from "react";
import type { WorklistItem, TaskStatus } from "../types";
import { BASE, updateTaskStatus } from "../api-client";

interface WorklistTableProps {
  items: WorklistItem[];
  loading: boolean;
  onStatusUpdated: () => void;
}

type SortField = "client" | "project" | "step" | "task" | "status";
type SortOrder = "asc" | "desc";

function getStatusClass(status: TaskStatus): string {
  switch (status) {
    case "Review":
      return "review";
    case "Approval":
      return "approval";
    case "Input Required":
      return "input-required";
    case "Completed":
      return "completed";
    default:
      return "";
  }
}

export default function WorklistTable({
  items,
  loading,
  onStatusUpdated,
}: WorklistTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleMarkCompleted = async (taskId: string) => {
    setUpdatingTaskId(taskId);
    try {
      await updateTaskStatus(taskId, { status: "Completed" });
      onStatusUpdated();
    } catch (error) {
      console.error("Failed to update task status:", error);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const sortedItems = [...items].sort((a, b) => {
    if (!sortField) return 0;

    let aVal = "";
    let bVal = "";

    switch (sortField) {
      case "client":
        aVal = a.client.name;
        bVal = b.client.name;
        break;
      case "project":
        aVal = a.project.name;
        bVal = b.project.name;
        break;
      case "step":
        aVal = a.step.phase;
        bVal = b.step.phase;
        break;
      case "task":
        aVal = a.task.name;
        bVal = b.task.name;
        break;
      case "status":
        aVal = a.status;
        bVal = b.status;
        break;
    }

    const comparison = aVal.localeCompare(bVal);
    return sortOrder === "asc" ? comparison : -comparison;
  });

  if (loading) {
    return (
      <div className="data-table-container">
        <div className="loading-container">
          <div className="loading-spinner" />
          <p style={{ marginTop: 16 }}>Loading worklist...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="data-table-container">
        <div className="empty-state">
          <p className="empty-state-title">No tasks assigned</p>
          <p className="empty-state-text">
            Check back later or contact your manager.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            <th>
              <button
                className="table-header-btn"
                onClick={() => handleSort("client")}
              >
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
              <button
                className="table-header-btn"
                onClick={() => handleSort("project")}
              >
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
              <button
                className="table-header-btn"
                onClick={() => handleSort("step")}
              >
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
              <button
                className="table-header-btn"
                onClick={() => handleSort("task")}
              >
                Task
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  width="12"
                  height="12"
                />
              </button>
            </th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {sortedItems.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="cell-client">{item.client.name}</span>
              </td>
              <td>
                <span className="cell-text">{item.project.name}</span>
              </td>
              <td>
                <span className="cell-text">{item.step.phase}</span>
              </td>
              <td>
                <span className="status-badge">
                  <span
                    className={`status-indicator ${getStatusClass(item.status)}`}
                  />
                  <span className="status-text">{item.status}</span>
                </span>
              </td>
              <td>
                <div className="action-cell">
                  {item.status === "Completed" ? (
                    <button className="action-btn completed">
                      Completed
                      <img
                        src={`${BASE}/icons/svg-8.svg`}
                        alt=""
                        width="13"
                        height="13"
                      />
                    </button>
                  ) : (
                    <button
                      className="action-btn"
                      onClick={() => handleMarkCompleted(item.id)}
                      disabled={updatingTaskId === item.id}
                    >
                      {updatingTaskId === item.id
                        ? "Updating..."
                        : "Mark as Completed"}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
