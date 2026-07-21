import { Task, TaskStatus } from "../types";
import { BASE } from "../api-client";

interface WorklistTableProps {
  tasks: Task[];
  onMarkComplete: (taskId: string) => void;
  sortColumn: string | null;
  sortDirection: "asc" | "desc";
  onSort: (column: string) => void;
}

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
  tasks,
  onMarkComplete,
  sortColumn,
  sortDirection,
  onSort,
}: WorklistTableProps) {
  const renderSortIcon = (column: string) => {
    return (
      <img
        src={`${BASE}/icons/svg-3.svg`}
        alt=""
        width="12"
        height="12"
        style={{
          transform:
            sortColumn === column && sortDirection === "desc"
              ? "rotate(180deg)"
              : "none",
          opacity: sortColumn === column ? 1 : 0.5,
        }}
      />
    );
  };

  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: "20%" }}>
              <button className="table-header-btn" onClick={() => onSort("client")}>
                Client
                {renderSortIcon("client")}
              </button>
            </th>
            <th style={{ width: "20%" }}>
              <button className="table-header-btn" onClick={() => onSort("project")}>
                Project
                {renderSortIcon("project")}
              </button>
            </th>
            <th style={{ width: "17%" }}>
              <button className="table-header-btn" onClick={() => onSort("step")}>
                Step
                {renderSortIcon("step")}
              </button>
            </th>
            <th style={{ width: "17%" }}>
              <button className="table-header-btn" onClick={() => onSort("status")}>
                Task
                {renderSortIcon("status")}
              </button>
            </th>
            <th style={{ width: "12%" }}>Status</th>
            <th style={{ width: "14%" }}></th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td className="cell-client">{task.client_name}</td>
              <td className="cell-project">{task.project_name}</td>
              <td className="cell-step">{task.step}</td>
              <td>
                <div className="cell-status">
                  <span className={`status-dot ${getStatusClass(task.status)}`} />
                  <span className="status-text">{task.status}</span>
                </div>
              </td>
              <td>
                <div className="cell-action">
                  {task.status === "Completed" ? (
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
                      className="action-btn mark-complete"
                      onClick={() => onMarkComplete(task.id)}
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              </td>
              <td></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
