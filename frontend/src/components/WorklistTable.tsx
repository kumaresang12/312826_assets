import { useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Inbox, AlertCircle } from "lucide-react";
import { updateTaskStatus } from "../api-client";
import type { TaskWithDetails, SortColumn, SortOrder, TaskStatus } from "../types";

interface WorklistTableProps {
  tasks: TaskWithDetails[];
  loading: boolean;
  error: string | null;
  sortBy: SortColumn | null;
  sortOrder: SortOrder;
  onSort: (column: SortColumn) => void;
  onRetry: () => void;
  onTaskUpdate: () => void;
}

const STATUS_DISPLAY: Record<TaskStatus, string> = {
  pending: "Mark as Completed",
  in_progress: "In Progress",
  input_required: "Input Required",
  completed: "Completed",
};

export function WorklistTable({
  tasks,
  loading,
  error,
  sortBy,
  sortOrder,
  onSort,
  onRetry,
  onTaskUpdate,
}: WorklistTableProps) {
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const handleMarkCompleted = async (taskId: string) => {
    if (updatingTaskId) return;
    
    setUpdatingTaskId(taskId);
    try {
      await updateTaskStatus(taskId, { status: "completed" });
      onTaskUpdate();
    } catch (err) {
      console.error("Failed to update task status:", err);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const renderSortIcon = (column: SortColumn) => {
    if (sortBy !== column) {
      return <ArrowUpDown className="sort-icon" size={14} />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="sort-icon" size={14} />
    ) : (
      <ArrowDown className="sort-icon" size={14} />
    );
  };

  const renderStatus = (task: TaskWithDetails) => {
    const { status, id } = task;

    if (status === "pending" || status === "in_progress") {
      return (
        <button
          className="mark-completed-link"
          onClick={() => handleMarkCompleted(id)}
          disabled={updatingTaskId === id}
        >
          {updatingTaskId === id ? "Updating..." : STATUS_DISPLAY[status]}
        </button>
      );
    }

    return (
      <span className={`status-badge ${status}`}>
        {STATUS_DISPLAY[status]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="worklist-table-container">
        <div className="loading-state">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="worklist-table-container">
        <div className="error-state">
          <AlertCircle className="error-state-icon" size={48} />
          <h3 className="error-state-title">Failed to load tasks</h3>
          <p className="error-state-description">{error}</p>
          <button className="retry-btn" onClick={onRetry}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="worklist-table-container">
        <div className="empty-state">
          <Inbox className="empty-state-icon" size={48} />
          <h3 className="empty-state-title">No tasks found</h3>
          <p className="empty-state-description">
            No tasks match your current filters. Try adjusting your search or filter criteria.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="worklist-table-container">
      <table className="worklist-table">
        <thead>
          <tr>
            <th
              className={sortBy === "client" ? "sorted" : ""}
              onClick={() => onSort("client")}
            >
              <div className="th-content">
                Client
                {renderSortIcon("client")}
              </div>
            </th>
            <th
              className={sortBy === "project" ? "sorted" : ""}
              onClick={() => onSort("project")}
            >
              <div className="th-content">
                Project
                {renderSortIcon("project")}
              </div>
            </th>
            <th
              className={sortBy === "step" ? "sorted" : ""}
              onClick={() => onSort("step")}
            >
              <div className="th-content">
                Step
                {renderSortIcon("step")}
              </div>
            </th>
            <th
              className={sortBy === "task" ? "sorted" : ""}
              onClick={() => onSort("task")}
            >
              <div className="th-content">
                Task
                {renderSortIcon("task")}
              </div>
            </th>
            <th
              className={sortBy === "status" ? "sorted" : ""}
              onClick={() => onSort("status")}
            >
              <div className="th-content">
                Status
                {renderSortIcon("status")}
              </div>
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td className="cell-client" title={task.client.name}>
                {task.client.name}
              </td>
              <td className="cell-project" title={task.project.name}>
                {task.project.name}
              </td>
              <td className="cell-step" title={task.step.name}>
                {task.step.name}
              </td>
              <td>{task.task_name}</td>
              <td>{renderStatus(task)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
