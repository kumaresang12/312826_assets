import type {
  ClientFilterOption,
  ProjectFilterOption,
  TaskStatus,
} from "../types";
import { BASE } from "../api-client";

interface FilterPanelProps {
  clients: ClientFilterOption[];
  projects: ProjectFilterOption[];
  statuses: string[];
  selectedClients: string[];
  selectedProjects: string[];
  selectedStatuses: TaskStatus[];
  onClientChange: (clientId: string) => void;
  onProjectChange: (projectId: string) => void;
  onStatusChange: (status: TaskStatus) => void;
  onClearAll: () => void;
  onApply: () => void;
  onClose: () => void;
}

export default function FilterPanel({
  clients,
  projects,
  statuses,
  selectedClients,
  selectedProjects,
  selectedStatuses,
  onClientChange,
  onProjectChange,
  onStatusChange,
  onClearAll,
  onApply,
  onClose,
}: FilterPanelProps) {
  const totalSelected =
    selectedClients.length + selectedProjects.length + selectedStatuses.length;
  const allClientsSelected =
    selectedClients.length === 0 || selectedClients.length === clients.length;
  const allProjectsSelected =
    selectedProjects.length === 0 || selectedProjects.length === projects.length;
  const allStatusesSelected =
    selectedStatuses.length === 0 || selectedStatuses.length === statuses.length;

  const formatStatusLabel = (status: string): string => {
    switch (status) {
      case "REVIEW":
        return "Review";
      case "COMPLETED":
        return "Completed";
      case "INPUT_REQUIRED":
        return "Input Required";
      case "APPROVAL":
        return "Approval";
      default:
        return status;
    }
  };

  const handleToggleAllClients = () => {
    if (allClientsSelected) {
      // Do nothing, already all selected
    } else {
      // Clear client selection (select all)
      clients.forEach((c) => {
        if (!selectedClients.includes(c.id)) {
          onClientChange(c.id);
        }
      });
    }
  };

  const handleToggleAllProjects = () => {
    if (allProjectsSelected) {
      // Do nothing
    } else {
      projects.forEach((p) => {
        if (!selectedProjects.includes(p.id)) {
          onProjectChange(p.id);
        }
      });
    }
  };

  const handleToggleAllStatuses = () => {
    if (allStatusesSelected) {
      // Do nothing
    } else {
      statuses.forEach((s) => {
        if (!selectedStatuses.includes(s as TaskStatus)) {
          onStatusChange(s as TaskStatus);
        }
      });
    }
  };

  return (
    <>
      <div className="filter-panel-overlay" onClick={onClose} />
      <div className="filter-panel">
        <div className="filter-panel-header">
          <h3 className="filter-panel-title">Filters</h3>
        </div>
        <div className="filter-panel-body">
          {/* Client Filter */}
          <div className="filter-section">
            <span className="filter-section-label">CLIENT</span>
            <div className="filter-options">
              <label className="filter-option" onClick={handleToggleAllClients}>
                <span
                  className={`filter-checkbox ${allClientsSelected ? "checked" : ""}`}
                >
                  {allClientsSelected && (
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  )}
                </span>
                <span className="filter-option-label">All</span>
              </label>
              {clients.map((client) => (
                <label
                  key={client.id}
                  className="filter-option"
                  onClick={() => onClientChange(client.id)}
                >
                  <span
                    className={`filter-checkbox ${selectedClients.includes(client.id) ? "checked" : ""}`}
                  >
                    {selectedClients.includes(client.id) && (
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    )}
                  </span>
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Project Filter */}
          <div className="filter-section">
            <span className="filter-section-label">PROJECT</span>
            <div className="filter-options">
              <label className="filter-option" onClick={handleToggleAllProjects}>
                <span
                  className={`filter-checkbox ${allProjectsSelected ? "checked" : ""}`}
                >
                  {allProjectsSelected && (
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  )}
                </span>
                <span className="filter-option-label">All</span>
              </label>
              {projects.slice(0, 4).map((project) => (
                <label
                  key={project.id}
                  className="filter-option"
                  onClick={() => onProjectChange(project.id)}
                >
                  <span
                    className={`filter-checkbox ${selectedProjects.includes(project.id) ? "checked" : ""}`}
                  >
                    {selectedProjects.includes(project.id) && (
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    )}
                  </span>
                  <span className="filter-option-label">{project.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Task Status Filter */}
          <div className="filter-section">
            <span className="filter-section-label">TASK</span>
            <div className="filter-options">
              <label className="filter-option" onClick={handleToggleAllStatuses}>
                <span
                  className={`filter-checkbox ${allStatusesSelected ? "checked" : ""}`}
                >
                  {allStatusesSelected && (
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  )}
                </span>
                <span className="filter-option-label">All</span>
              </label>
              {statuses
                .filter((s) => s !== "COMPLETED")
                .map((status) => (
                  <label
                    key={status}
                    className="filter-option"
                    onClick={() => onStatusChange(status as TaskStatus)}
                  >
                    <span
                      className={`filter-checkbox ${selectedStatuses.includes(status as TaskStatus) ? "checked" : ""}`}
                    >
                      {selectedStatuses.includes(status as TaskStatus) && (
                        <img
                          src={`${BASE}/icons/material.svg`}
                          alt=""
                          width="12"
                          height="12"
                        />
                      )}
                    </span>
                    <span className="filter-option-label">
                      {formatStatusLabel(status)}
                    </span>
                  </label>
                ))}
            </div>
          </div>
        </div>
        <div className="filter-panel-footer">
          <button className="clear-all-btn" onClick={onClearAll}>
            Clear All
          </button>
          <button className="apply-btn" onClick={onApply}>
            Apply{totalSelected > 0 ? `(${totalSelected})` : ""}
          </button>
        </div>
      </div>
    </>
  );
}
