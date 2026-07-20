import { useState } from "react";
import { BASE } from "../api-client";
import type { Client, Project, TaskFilters, TaskStatus } from "../types";

interface FilterModalProps {
  clients: Client[];
  projects: Project[];
  currentFilters: TaskFilters;
  onApply: (filters: TaskFilters) => void;
  onClose: () => void;
}

const TASK_STATUSES: TaskStatus[] = ["Review", "Approval", "Input Required"];

function FilterModal({ clients, projects, currentFilters, onApply, onClose }: FilterModalProps) {
  const [selectedClients, setSelectedClients] = useState<string[]>(
    currentFilters.client_id ? [currentFilters.client_id] : []
  );
  const [selectedProjects, setSelectedProjects] = useState<string[]>(
    currentFilters.project_id ? [currentFilters.project_id] : []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>(
    currentFilters.status ? [currentFilters.status] : []
  );

  const allClientsSelected = selectedClients.length === 0;
  const allProjectsSelected = selectedProjects.length === 0;
  const allStatusesSelected = selectedStatuses.length === 0;

  const toggleClient = (clientId: string) => {
    if (selectedClients.includes(clientId)) {
      setSelectedClients(selectedClients.filter(id => id !== clientId));
    } else {
      setSelectedClients([...selectedClients, clientId]);
    }
  };

  const toggleProject = (projectId: string) => {
    if (selectedProjects.includes(projectId)) {
      setSelectedProjects(selectedProjects.filter(id => id !== projectId));
    } else {
      setSelectedProjects([...selectedProjects, projectId]);
    }
  };

  const toggleStatus = (status: TaskStatus) => {
    if (selectedStatuses.includes(status)) {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status));
    } else {
      setSelectedStatuses([...selectedStatuses, status]);
    }
  };

  const toggleAllClients = () => {
    if (allClientsSelected) {
      // Don't do anything, already showing all
    } else {
      setSelectedClients([]);
    }
  };

  const toggleAllProjects = () => {
    if (allProjectsSelected) {
      // Don't do anything, already showing all
    } else {
      setSelectedProjects([]);
    }
  };

  const toggleAllStatuses = () => {
    if (allStatusesSelected) {
      // Don't do anything, already showing all
    } else {
      setSelectedStatuses([]);
    }
  };

  const handleClearAll = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedStatuses([]);
  };

  const handleApply = () => {
    const filters: TaskFilters = {};
    if (selectedClients.length === 1) {
      filters.client_id = selectedClients[0];
    }
    if (selectedProjects.length === 1) {
      filters.project_id = selectedProjects[0];
    }
    if (selectedStatuses.length === 1) {
      filters.status = selectedStatuses[0];
    }
    onApply(filters);
  };

  const activeCount = 
    (selectedClients.length > 0 ? 1 : 0) + 
    (selectedProjects.length > 0 ? 1 : 0) + 
    (selectedStatuses.length > 0 ? 1 : 0);

  return (
    <div className="filter-modal-overlay" onClick={onClose}>
      <div className="filter-modal" onClick={e => e.stopPropagation()}>
        <div className="filter-modal-header">
          <h3 className="filter-modal-title">Filters</h3>
        </div>
        
        <div className="filter-modal-body">
          {/* Client Column */}
          <div className="filter-column">
            <div className="filter-column-title">Client</div>
            <div className="filter-options">
              <label className="filter-option">
                <div className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={allClientsSelected}
                    onChange={toggleAllClients}
                  />
                  <div className="filter-checkbox-box">
                    <img 
                      src={`${BASE}/icons/material.svg`} 
                      alt="Check" 
                      width="12" 
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {clients.map(client => (
                <label key={client.id} className="filter-option">
                  <div className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={selectedClients.includes(client.id)}
                      onChange={() => toggleClient(client.id)}
                    />
                    <div className="filter-checkbox-box">
                      <img 
                        src={`${BASE}/icons/material.svg`} 
                        alt="Check" 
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
              <label className="filter-option">
                <div className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={allProjectsSelected}
                    onChange={toggleAllProjects}
                  />
                  <div className="filter-checkbox-box">
                    <img 
                      src={`${BASE}/icons/material.svg`} 
                      alt="Check" 
                      width="12" 
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {projects.slice(0, 5).map(project => (
                <label key={project.id} className="filter-option">
                  <div className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={selectedProjects.includes(project.id)}
                      onChange={() => toggleProject(project.id)}
                    />
                    <div className="filter-checkbox-box">
                      <img 
                        src={`${BASE}/icons/material.svg`} 
                        alt="Check" 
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

          {/* Task Status Column */}
          <div className="filter-column">
            <div className="filter-column-title">Task</div>
            <div className="filter-options">
              <label className="filter-option">
                <div className="filter-checkbox">
                  <input 
                    type="checkbox" 
                    checked={allStatusesSelected}
                    onChange={toggleAllStatuses}
                  />
                  <div className="filter-checkbox-box">
                    <img 
                      src={`${BASE}/icons/material.svg`} 
                      alt="Check" 
                      width="12" 
                      height="12"
                    />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {TASK_STATUSES.map(status => (
                <label key={status} className="filter-option">
                  <div className="filter-checkbox">
                    <input 
                      type="checkbox" 
                      checked={selectedStatuses.includes(status)}
                      onChange={() => toggleStatus(status)}
                    />
                    <div className="filter-checkbox-box">
                      <img 
                        src={`${BASE}/icons/material.svg`} 
                        alt="Check" 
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

        <div className="filter-modal-footer">
          <button className="filter-clear-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{activeCount > 0 ? `(${activeCount})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}

export default FilterModal;
