import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { getClients, getProjects, getSteps, getStatuses } from "../api-client";
import type {
  ClientSummary,
  ProjectSummary,
  StepSummary,
  StatusOption,
  TaskStatus,
} from "../types";

interface FilterState {
  clientIds: string[];
  projectIds: string[];
  stepIds: string[];
  statuses: TaskStatus[];
}

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (filters: FilterState) => void;
}

export default function FilterPanel({
  isOpen,
  onClose,
  filters,
  onApply,
}: FilterPanelProps) {
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [steps, setSteps] = useState<StepSummary[]>([]);
  const [statuses, setStatuses] = useState<StatusOption[]>([]);

  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  useEffect(() => {
    if (isOpen) {
      setLocalFilters(filters);
      
      Promise.all([
        getClients(),
        getProjects(),
        getSteps(),
        getStatuses(),
      ]).then(([c, p, s, st]) => {
        setClients(c);
        setProjects(p);
        setSteps(s);
        setStatuses(st);
      }).catch(console.error);
    }
  }, [isOpen, filters]);

  const toggleFilter = (
    type: keyof FilterState,
    value: string
  ) => {
    setLocalFilters((prev) => {
      const current = prev[type] as string[];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [type]: updated };
    });
  };

  const clearAll = () => {
    setLocalFilters({
      clientIds: [],
      projectIds: [],
      stepIds: [],
      statuses: [],
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const totalFilters =
    localFilters.clientIds.length +
    localFilters.projectIds.length +
    localFilters.stepIds.length +
    localFilters.statuses.length;

  if (!isOpen) return null;

  return (
    <div className="filter-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-panel-header">
          <h2 className="filter-panel-title">Filter Worklist</h2>
          <button className="filter-panel-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="filter-panel-content">
          <div className="filter-columns">
            <div className="filter-column">
              <h3 className="filter-column-title">Client</h3>
              <div className="filter-options">
                <label className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.clientIds.length === 0}
                    onChange={() =>
                      setLocalFilters((prev) => ({ ...prev, clientIds: [] }))
                    }
                  />
                  <span className="filter-option-label">All</span>
                </label>
                {clients.map((client) => (
                  <label key={client.id} className="filter-option">
                    <input
                      type="checkbox"
                      checked={localFilters.clientIds.includes(client.id)}
                      onChange={() => toggleFilter("clientIds", client.id)}
                    />
                    <span className="filter-option-label">{client.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-column">
              <h3 className="filter-column-title">Project</h3>
              <div className="filter-options">
                <label className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.projectIds.length === 0}
                    onChange={() =>
                      setLocalFilters((prev) => ({ ...prev, projectIds: [] }))
                    }
                  />
                  <span className="filter-option-label">All</span>
                </label>
                {projects.map((project) => (
                  <label key={project.id} className="filter-option">
                    <input
                      type="checkbox"
                      checked={localFilters.projectIds.includes(project.id)}
                      onChange={() => toggleFilter("projectIds", project.id)}
                    />
                    <span className="filter-option-label">{project.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-column">
              <h3 className="filter-column-title">Step</h3>
              <div className="filter-options">
                <label className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.stepIds.length === 0}
                    onChange={() =>
                      setLocalFilters((prev) => ({ ...prev, stepIds: [] }))
                    }
                  />
                  <span className="filter-option-label">All</span>
                </label>
                {steps.map((step) => (
                  <label key={step.id} className="filter-option">
                    <input
                      type="checkbox"
                      checked={localFilters.stepIds.includes(step.id)}
                      onChange={() => toggleFilter("stepIds", step.id)}
                    />
                    <span className="filter-option-label">{step.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-column">
              <h3 className="filter-column-title">Task</h3>
              <div className="filter-options">
                <label className="filter-option">
                  <input type="checkbox" checked disabled />
                  <span className="filter-option-label">All Tasks</span>
                </label>
              </div>
            </div>

            <div className="filter-column">
              <h3 className="filter-column-title">Status</h3>
              <div className="filter-options">
                <label className="filter-option">
                  <input
                    type="checkbox"
                    checked={localFilters.statuses.length === 0}
                    onChange={() =>
                      setLocalFilters((prev) => ({ ...prev, statuses: [] }))
                    }
                  />
                  <span className="filter-option-label">All</span>
                </label>
                {statuses.map((status) => (
                  <label key={status.value} className="filter-option">
                    <input
                      type="checkbox"
                      checked={localFilters.statuses.includes(
                        status.value as TaskStatus
                      )}
                      onChange={() =>
                        toggleFilter("statuses", status.value)
                      }
                    />
                    <span className="filter-option-label">{status.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="filter-panel-footer">
          <button className="clear-filters-btn" onClick={clearAll}>
            Clear All
          </button>
          <button className="apply-filters-btn" onClick={handleApply}>
            Apply{totalFilters > 0 ? `(${totalFilters})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
