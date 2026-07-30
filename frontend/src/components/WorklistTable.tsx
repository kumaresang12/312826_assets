import { BASE } from "../api-client";
import type { WorkItem } from "../types";
import StatusBadge from "./StatusBadge";

interface WorklistTableProps {
  items: WorkItem[];
  onStatusUpdate: (itemId: string, newStatus: string) => void;
}

export default function WorklistTable({
  items,
  onStatusUpdate,
}: WorklistTableProps) {
  const getStatusClass = (status: string): string => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes("review")) return "review";
    if (statusLower.includes("approval")) return "approval";
    if (statusLower.includes("input") || statusLower.includes("required"))
      return "input-required";
    if (statusLower.includes("completed")) return "completed";
    return "review";
  };

  const handleMarkComplete = (item: WorkItem) => {
    onStatusUpdate(item.id, "Completed");
  };

  return (
    <div className="worklist-table-container">
      <table className="worklist-table">
        <thead>
          <tr>
            <th style={{ width: "20%" }}>
              <div className="column-header">
                <span>Client</span>
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  className="sort-icon"
                  width="12"
                  height="12"
                />
              </div>
            </th>
            <th style={{ width: "20%" }}>
              <div className="column-header">
                <span>Project</span>
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  className="sort-icon"
                  width="12"
                  height="12"
                />
              </div>
            </th>
            <th style={{ width: "17%" }}>
              <div className="column-header">
                <span>Step</span>
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  className="sort-icon"
                  width="12"
                  height="12"
                />
              </div>
            </th>
            <th style={{ width: "17%" }}>
              <div className="column-header">
                <span>Task</span>
                <img
                  src={`${BASE}/icons/svg-3.svg`}
                  alt=""
                  className="sort-icon"
                  width="12"
                  height="12"
                />
              </div>
            </th>
            <th style={{ width: "13%" }}>Status</th>
            <th style={{ width: "13%" }}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="client-name">{item.client}</span>
              </td>
              <td>
                <span className="project-name">{item.project}</span>
              </td>
              <td>
                <span className="step-name">{item.step}</span>
              </td>
              <td>
                <StatusBadge status={item.task} statusClass={getStatusClass(item.task)} />
              </td>
              <td className="action-cell">
                {item.status === "Completed" ? (
                  <span className="action-btn completed">
                    Completed
                    <img
                      src={`${BASE}/icons/svg-8.svg`}
                      alt=""
                      width="13"
                      height="13"
                    />
                  </span>
                ) : (
                  <button
                    className="action-btn mark-complete"
                    type="button"
                    onClick={() => handleMarkComplete(item)}
                  >
                    Mark as Completed
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
