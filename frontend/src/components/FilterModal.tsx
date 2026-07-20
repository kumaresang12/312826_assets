import { useState } from "react";
import type { Client, Project, FilterState, TaskStatus } from "../types";

interface FilterModalProps {
  clients: Client[];
  projects: Project[];
  filters: FilterState;
  onApply: (filters: FilterState) => void;
  onClose: () => void;
}

const STATUSES: TaskStatus[] = ["Review", "Approval", "Input Required"];

function FilterModal({
  clients,
  projects,
  filters,
  onApply,
  onClose,
}: FilterModalProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>({ ...filters });

  const handleClientToggle = (clientId: string) => {
    const newClientIds = localFilters.client_ids.includes(clientId)
      ? localFilters.client_ids.filter((id) => id !== clientId)
      : [...localFilters.client_ids, clientId];
    setLocalFilters({ ...localFilters, client_ids: newClientIds });
  };

  const handleProjectToggle = (projectId: string) => {
    const newProjectIds = localFilters.project_ids.includes(projectId)
      ? localFilters.project_ids.filter((id) => id !== projectId)
      : [...localFilters.project_ids, projectId];
    setLocalFilters({ ...localFilters, project_ids: newProjectIds });
  };

  const handleStatusToggle = (status: TaskStatus) => {
    const newStatuses = localFilters.statuses.includes(status)
      ? localFilters.statuses.filter((s) => s !== status)
      : [...localFilters.statuses, status];
    setLocalFilters({ ...localFilters, statuses: newStatuses });
  };

  const handleClear = () => {
    setLocalFilters({
      client_ids: [],
      project_ids: [],
      statuses: [],
      search: "",
    });
  };

  const handleApply = () => {
    onApply(localFilters);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Filter</h2>
        </div>

        <div className="modal-body">
          {/* Status Filter */}
          <div className="filter-column">
            <label className="filter-label">Status</label>
            <div className="checkbox-list">
              {STATUSES.map((status) => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`status-${status}`}
                    checked={localFilters.statuses.includes(status)}
                    onChange={() => handleStatusToggle(status)}
                  />
                  <label htmlFor={`status-${status}`}>{status}</label>
                </div>
              ))}
            </div>
          </div>

          {/* Client Filter */}
          <div className="filter-column">
            <label className="filter-label">Client</label>
            <div className="checkbox-list">
              {clients.map((client) => (
                <div key={client.id} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`client-${client.id}`}
                    checked={localFilters.client_ids.includes(client.id)}
                    onChange={() => handleClientToggle(client.id)}
                  />
                  <label htmlFor={`client-${client.id}`}>{client.name}</label>
                </div>
              ))}
            </div>
          </div>

          {/* Project Filter */}
          <div className="filter-column">
            <label className="filter-label">Project</label>
            <div className="checkbox-list">
              {projects.map((project) => (
                <div key={project.id} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`project-${project.id}`}
                    checked={localFilters.project_ids.includes(project.id)}
                    onChange={() => handleProjectToggle(project.id)}
                  />
                  <label htmlFor={`project-${project.id}`}>{project.name}</label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="clear-btn" onClick={handleClear}>
            Clear All
          </button>
          <button className="apply-btn" onClick={handleApply}>
            Apply Filter
          </button>
        </div>
      </div>
    </div>
  );
}

export default FilterModal;
