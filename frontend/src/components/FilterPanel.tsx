import { Client, Project, TaskStatus } from "../types";
import { BASE } from "../api-client";

interface FilterPanelProps {
  clients: Client[];
  projects: Project[];
  selectedClientIds: string[];
  selectedProjectIds: string[];
  selectedStatuses: string[];
  onClientToggle: (clientId: string) => void;
  onProjectToggle: (projectId: string) => void;
  onStatusToggle: (status: string) => void;
  onClearAll: () => void;
  onApply: () => void;
  onClose: () => void;
}

const TASK_STATUSES: TaskStatus[] = ["Review", "Approval", "Input Required"];

export default function FilterPanel({
  clients,
  projects,
  selectedClientIds,
  selectedProjectIds,
  selectedStatuses,
  onClientToggle,
  onProjectToggle,
  onStatusToggle,
  onClearAll,
  onApply,
  onClose,
}: FilterPanelProps) {
  const totalFilters =
    selectedClientIds.length +
    selectedProjectIds.length +
    selectedStatuses.length;

  const allClientsSelected =
    selectedClientIds.length === 0 ||
    selectedClientIds.length === clients.length;
  const allProjectsSelected =
    selectedProjectIds.length === 0 ||
    selectedProjectIds.length === projects.length;
  const allStatusesSelected =
    selectedStatuses.length === 0 ||
    selectedStatuses.length === TASK_STATUSES.length;

  const handleClientAllToggle = () => {
    if (allClientsSelected && selectedClientIds.length > 0) {
      // If all selected, clear all
      selectedClientIds.forEach((id) => onClientToggle(id));
    }
  };

  const handleProjectAllToggle = () => {
    if (allProjectsSelected && selectedProjectIds.length > 0) {
      selectedProjectIds.forEach((id) => onProjectToggle(id));
    }
  };

  const handleStatusAllToggle = () => {
    if (allStatusesSelected && selectedStatuses.length > 0) {
      selectedStatuses.forEach((status) => onStatusToggle(status));
    }
  };

  return (
    <div className="filter-panel-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-panel-header">
          <h3 className="filter-panel-title">Filters</h3>
        </div>

        <div className="filter-panel-body">
          {/* Client Column */}
          <div className="filter-column">
            <div className="filter-column-title">Client</div>
            <div className="filter-options">
              <label className="filter-option" onClick={handleClientAllToggle}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allClientsSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {clients.map((client) => (
                <label
                  key={client.id}
                  className="filter-option"
                  onClick={() => onClientToggle(client.id)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedClientIds.includes(client.id)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    </div>
                  </div>
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Project Column */}
          <div className="filter-column">
            <div className="filter-column-title">Project</div>
            <div className="filter-options">
              <label className="filter-option" onClick={handleProjectAllToggle}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allProjectsSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {projects.map((project) => (
                <label
                  key={project.id}
                  className="filter-option"
                  onClick={() => onProjectToggle(project.id)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedProjectIds.includes(project.id)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    </div>
                  </div>
                  <span className="filter-option-label">{project.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Task Column */}
          <div className="filter-column">
            <div className="filter-column-title">Task</div>
            <div className="filter-options">
              <label className="filter-option" onClick={handleStatusAllToggle}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allStatusesSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img
                      src={`${BASE}/icons/material.svg`}
                      alt=""
                      width="12"
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {TASK_STATUSES.map((status) => (
                <label
                  key={status}
                  className="filter-option"
                  onClick={() => onStatusToggle(status)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedStatuses.includes(status)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt=""
                        width="12"
                        height="12"
                      />
                    </div>
                  </div>
                  <span className="filter-option-label">{status}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={onClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={onApply}>
            Apply{totalFilters > 0 ? `(${totalFilters})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
