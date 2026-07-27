/**
 * Filter panel component for filtering worklist by client, project, and task status.
 */

import { useState, useEffect } from "react";
import type { ClientFilterItem, ProjectFilterItem, TaskStatus } from "../types";
import { getClients, getProjects, BASE } from "../api-client";

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedClientIds: string[];
  selectedProjectIds: string[];
  selectedStatuses: TaskStatus[];
  onApply: (
    clientIds: string[],
    projectIds: string[],
    statuses: TaskStatus[]
  ) => void;
}

const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "REVIEW", label: "Review" },
  { value: "APPROVAL", label: "Approval" },
  { value: "INPUT_REQUIRED", label: "Input Required" },
];

export default function FilterPanel({
  isOpen,
  onClose,
  selectedClientIds,
  selectedProjectIds,
  selectedStatuses,
  onApply,
}: FilterPanelProps) {
  const [clients, setClients] = useState<ClientFilterItem[]>([]);
  const [projects, setProjects] = useState<ProjectFilterItem[]>([]);
  const [tempClientIds, setTempClientIds] = useState<string[]>(selectedClientIds);
  const [tempProjectIds, setTempProjectIds] = useState<string[]>(selectedProjectIds);
  const [tempStatuses, setTempStatuses] = useState<TaskStatus[]>(selectedStatuses);
  const [allClientsSelected, setAllClientsSelected] = useState(selectedClientIds.length === 0);
  const [allProjectsSelected, setAllProjectsSelected] = useState(selectedProjectIds.length === 0);
  const [allStatusesSelected, setAllStatusesSelected] = useState(selectedStatuses.length === 0);

  // Fetch clients on mount
  useEffect(() => {
    async function fetchClients() {
      try {
        const response = await getClients();
        setClients(response.clients);
      } catch (error) {
        console.error("Failed to fetch clients:", error);
      }
    }
    if (isOpen) {
      fetchClients();
    }
  }, [isOpen]);

  // Fetch projects when clients change
  useEffect(() => {
    async function fetchProjects() {
      try {
        const response = await getProjects(
          tempClientIds.length > 0 ? tempClientIds : undefined
        );
        setProjects(response.projects);
      } catch (error) {
        console.error("Failed to fetch projects:", error);
      }
    }
    if (isOpen) {
      fetchProjects();
    }
  }, [isOpen, tempClientIds]);

  // Reset temp values when panel opens
  useEffect(() => {
    if (isOpen) {
      setTempClientIds(selectedClientIds);
      setTempProjectIds(selectedProjectIds);
      setTempStatuses(selectedStatuses);
      setAllClientsSelected(selectedClientIds.length === 0);
      setAllProjectsSelected(selectedProjectIds.length === 0);
      setAllStatusesSelected(selectedStatuses.length === 0);
    }
  }, [isOpen, selectedClientIds, selectedProjectIds, selectedStatuses]);

  if (!isOpen) return null;

  const handleClientToggle = (clientId: string) => {
    if (allClientsSelected) {
      setAllClientsSelected(false);
      setTempClientIds([clientId]);
    } else {
      const newIds = tempClientIds.includes(clientId)
        ? tempClientIds.filter((id) => id !== clientId)
        : [...tempClientIds, clientId];
      setTempClientIds(newIds);
      if (newIds.length === 0) {
        setAllClientsSelected(true);
      }
    }
  };

  const handleAllClientsToggle = () => {
    setAllClientsSelected(true);
    setTempClientIds([]);
  };

  const handleProjectToggle = (projectId: string) => {
    if (allProjectsSelected) {
      setAllProjectsSelected(false);
      setTempProjectIds([projectId]);
    } else {
      const newIds = tempProjectIds.includes(projectId)
        ? tempProjectIds.filter((id) => id !== projectId)
        : [...tempProjectIds, projectId];
      setTempProjectIds(newIds);
      if (newIds.length === 0) {
        setAllProjectsSelected(true);
      }
    }
  };

  const handleAllProjectsToggle = () => {
    setAllProjectsSelected(true);
    setTempProjectIds([]);
  };

  const handleStatusToggle = (status: TaskStatus) => {
    if (allStatusesSelected) {
      setAllStatusesSelected(false);
      setTempStatuses([status]);
    } else {
      const newStatuses = tempStatuses.includes(status)
        ? tempStatuses.filter((s) => s !== status)
        : [...tempStatuses, status];
      setTempStatuses(newStatuses);
      if (newStatuses.length === 0) {
        setAllStatusesSelected(true);
      }
    }
  };

  const handleAllStatusesToggle = () => {
    setAllStatusesSelected(true);
    setTempStatuses([]);
  };

  const handleClearAll = () => {
    setTempClientIds([]);
    setTempProjectIds([]);
    setTempStatuses([]);
    setAllClientsSelected(true);
    setAllProjectsSelected(true);
    setAllStatusesSelected(true);
  };

  const handleApply = () => {
    onApply(
      allClientsSelected ? [] : tempClientIds,
      allProjectsSelected ? [] : tempProjectIds,
      allStatusesSelected ? [] : tempStatuses
    );
    onClose();
  };

  const filterCount =
    (allClientsSelected ? 0 : tempClientIds.length) +
    (allProjectsSelected ? 0 : tempProjectIds.length) +
    (allStatusesSelected ? 0 : tempStatuses.length);

  return (
    <div className="filter-panel-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-panel-header">
          <h3 className="filter-panel-title">Filters</h3>
        </div>

        <div className="filter-panel-content">
          {/* Client Column */}
          <div className="filter-column">
            <span className="filter-label">Client</span>
            <div className="filter-options">
              <label
                className={`filter-option ${allClientsSelected ? "selected" : ""}`}
                onClick={handleAllClientsToggle}
              >
                <div className="filter-checkbox">
                  <div className="filter-checkbox-inner">
                    {allClientsSelected && (
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt="Check"
                        width="12"
                        height="12"
                        className="filter-checkbox-check"
                      />
                    )}
                  </div>
                </div>
                <span className="filter-option-text">All</span>
              </label>
              {clients.map((client) => (
                <label
                  key={client.id}
                  className={`filter-option ${
                    !allClientsSelected && tempClientIds.includes(client.id)
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => handleClientToggle(client.id)}
                >
                  <div className="filter-checkbox">
                    <div className="filter-checkbox-inner">
                      {!allClientsSelected && tempClientIds.includes(client.id) && (
                        <img
                          src={`${BASE}/icons/material.svg`}
                          alt="Check"
                          width="12"
                          height="12"
                          className="filter-checkbox-check"
                        />
                      )}
                    </div>
                  </div>
                  <span className="filter-option-text">{client.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Project Column */}
          <div className="filter-column">
            <span className="filter-label">Project</span>
            <div className="filter-options">
              <label
                className={`filter-option ${allProjectsSelected ? "selected" : ""}`}
                onClick={handleAllProjectsToggle}
              >
                <div className="filter-checkbox">
                  <div className="filter-checkbox-inner">
                    {allProjectsSelected && (
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt="Check"
                        width="12"
                        height="12"
                        className="filter-checkbox-check"
                      />
                    )}
                  </div>
                </div>
                <span className="filter-option-text">All</span>
              </label>
              {projects.slice(0, 4).map((project) => (
                <label
                  key={project.id}
                  className={`filter-option ${
                    !allProjectsSelected && tempProjectIds.includes(project.id)
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => handleProjectToggle(project.id)}
                >
                  <div className="filter-checkbox">
                    <div className="filter-checkbox-inner">
                      {!allProjectsSelected && tempProjectIds.includes(project.id) && (
                        <img
                          src={`${BASE}/icons/material.svg`}
                          alt="Check"
                          width="12"
                          height="12"
                          className="filter-checkbox-check"
                        />
                      )}
                    </div>
                  </div>
                  <span className="filter-option-text">{project.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Task Status Column */}
          <div className="filter-column">
            <span className="filter-label">Task</span>
            <div className="filter-options">
              <label
                className={`filter-option ${allStatusesSelected ? "selected" : ""}`}
                onClick={handleAllStatusesToggle}
              >
                <div className="filter-checkbox">
                  <div className="filter-checkbox-inner">
                    {allStatusesSelected && (
                      <img
                        src={`${BASE}/icons/material.svg`}
                        alt="Check"
                        width="12"
                        height="12"
                        className="filter-checkbox-check"
                      />
                    )}
                  </div>
                </div>
                <span className="filter-option-text">All</span>
              </label>
              {TASK_STATUSES.map((status) => (
                <label
                  key={status.value}
                  className={`filter-option ${
                    !allStatusesSelected && tempStatuses.includes(status.value)
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => handleStatusToggle(status.value)}
                >
                  <div className="filter-checkbox">
                    <div className="filter-checkbox-inner">
                      {!allStatusesSelected && tempStatuses.includes(status.value) && (
                        <img
                          src={`${BASE}/icons/material.svg`}
                          alt="Check"
                          width="12"
                          height="12"
                          className="filter-checkbox-check"
                        />
                      )}
                    </div>
                  </div>
                  <span className="filter-option-text">{status.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{filterCount > 0 ? `(${filterCount})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
