import { useState, useEffect } from 'react';
import { BASE, getFilterOptions } from '../api-client';
import type { FilterOptions, TaskStatus } from '../types';

interface AppliedFilters {
  clientIds: string[];
  projectIds: string[];
  statuses: TaskStatus[];
}

interface FilterModalProps {
  initialFilters: AppliedFilters;
  onApply: (filters: AppliedFilters) => void;
  onClose: () => void;
}

export default function FilterModal({ initialFilters, onApply, onClose }: FilterModalProps) {
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(
    new Set(initialFilters.clientIds)
  );
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(
    new Set(initialFilters.projectIds)
  );
  const [selectedStatuses, setSelectedStatuses] = useState<Set<TaskStatus>>(
    new Set(initialFilters.statuses)
  );

  useEffect(() => {
    getFilterOptions().then(setFilterOptions).catch(console.error);
  }, []);

  const toggleClient = (id: string) => {
    setSelectedClients(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleProject = (id: string) => {
    setSelectedProjects(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleStatus = (status: TaskStatus) => {
    setSelectedStatuses(prev => {
      const next = new Set(prev);
      if (next.has(status)) {
        next.delete(status);
      } else {
        next.add(status);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    setSelectedClients(new Set());
    setSelectedProjects(new Set());
    setSelectedStatuses(new Set());
  };

  const handleApply = () => {
    onApply({
      clientIds: Array.from(selectedClients),
      projectIds: Array.from(selectedProjects),
      statuses: Array.from(selectedStatuses),
    });
  };

  const totalSelected = selectedClients.size + selectedProjects.size + selectedStatuses.size;

  const allClientsSelected = filterOptions
    ? selectedClients.size === filterOptions.clients.length
    : false;
  const allProjectsSelected = filterOptions
    ? selectedProjects.size === filterOptions.projects.length
    : false;
  const allStatusesSelected = filterOptions
    ? selectedStatuses.size === filterOptions.statuses.length
    : false;

  const toggleAllClients = () => {
    if (!filterOptions) return;
    if (allClientsSelected) {
      setSelectedClients(new Set());
    } else {
      setSelectedClients(new Set(filterOptions.clients.map(c => c.id)));
    }
  };

  const toggleAllProjects = () => {
    if (!filterOptions) return;
    if (allProjectsSelected) {
      setSelectedProjects(new Set());
    } else {
      setSelectedProjects(new Set(filterOptions.projects.map(p => p.id)));
    }
  };

  const toggleAllStatuses = () => {
    if (!filterOptions) return;
    if (allStatusesSelected) {
      setSelectedStatuses(new Set());
    } else {
      setSelectedStatuses(new Set(filterOptions.statuses as TaskStatus[]));
    }
  };

  return (
    <div className="filter-modal-overlay" onClick={onClose}>
      <div className="filter-modal" onClick={e => e.stopPropagation()}>
        <div className="filter-modal-header">
          <h3 className="filter-modal-title">Filters</h3>
        </div>

        <div className="filter-modal-body">
          {/* Client Filter */}
          <div className="filter-section">
            <div className="filter-section-title">Client</div>
            <div className="filter-options">
              <label className="filter-option" onClick={toggleAllClients}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allClientsSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {filterOptions?.clients.map(client => (
                <label
                  key={client.id}
                  className="filter-option"
                  onClick={() => toggleClient(client.id)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedClients.has(client.id)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
                    </div>
                  </div>
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Project Filter */}
          <div className="filter-section">
            <div className="filter-section-title">Project</div>
            <div className="filter-options">
              <label className="filter-option" onClick={toggleAllProjects}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allProjectsSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {filterOptions?.projects.slice(0, 5).map(project => (
                <label
                  key={project.id}
                  className="filter-option"
                  onClick={() => toggleProject(project.id)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedProjects.has(project.id)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
                    </div>
                  </div>
                  <span className="filter-option-label">{project.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Task/Status Filter */}
          <div className="filter-section">
            <div className="filter-section-title">Task</div>
            <div className="filter-options">
              <label className="filter-option" onClick={toggleAllStatuses}>
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={allStatusesSelected}
                    readOnly
                  />
                  <div className="filter-checkbox-box">
                    <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
                  </div>
                </div>
                <span className="filter-option-label">All</span>
              </label>

              {['Review', 'Approval', 'Input Required'].map(status => (
                <label
                  key={status}
                  className="filter-option"
                  onClick={() => toggleStatus(status as TaskStatus)}
                >
                  <div className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedStatuses.has(status as TaskStatus)}
                      readOnly
                    />
                    <div className="filter-checkbox-box">
                      <img src={`${BASE}/icons/material.svg`} alt="" width={12} height={12} />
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
            Apply{totalSelected > 0 ? `(${totalSelected})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
