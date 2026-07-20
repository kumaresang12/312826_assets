import { useState } from 'react';
import type { FilterOptions, FilterState } from '../types';
import { BASE } from '../api-client';

interface FilterPanelProps {
  filterOptions: FilterOptions;
  currentFilters: FilterState;
  onApply: (filters: FilterState) => void;
  onClose: () => void;
}

export default function FilterPanel({ 
  filterOptions, 
  currentFilters, 
  onApply, 
  onClose 
}: FilterPanelProps) {
  const [localFilters, setLocalFilters] = useState<FilterState>(currentFilters);

  const isAllClientsSelected = localFilters.clientIds.length === 0;
  const isAllProjectsSelected = localFilters.projectIds.length === 0;
  const isAllTasksSelected = localFilters.taskNames.length === 0;

  const toggleClient = (clientId: string) => {
    setLocalFilters(prev => {
      const ids = prev.clientIds.includes(clientId)
        ? prev.clientIds.filter(id => id !== clientId)
        : [...prev.clientIds, clientId];
      return { ...prev, clientIds: ids };
    });
  };

  const toggleProject = (projectId: string) => {
    setLocalFilters(prev => {
      const ids = prev.projectIds.includes(projectId)
        ? prev.projectIds.filter(id => id !== projectId)
        : [...prev.projectIds, projectId];
      return { ...prev, projectIds: ids };
    });
  };

  const toggleTaskName = (taskName: string) => {
    setLocalFilters(prev => {
      const names = prev.taskNames.includes(taskName)
        ? prev.taskNames.filter(n => n !== taskName)
        : [...prev.taskNames, taskName];
      return { ...prev, taskNames: names };
    });
  };

  const clearAll = () => {
    setLocalFilters({ clientIds: [], projectIds: [], taskNames: [] });
  };

  const handleApply = () => {
    onApply(localFilters);
  };

  const activeCount = localFilters.clientIds.length + localFilters.projectIds.length + localFilters.taskNames.length;

  return (
    <>
      <div className="filter-panel-overlay" onClick={onClose} />
      <div className="filter-panel">
        <div className="filter-panel-header">
          <h3 className="filter-panel-title">Filters</h3>
        </div>
        
        <div className="filter-panel-body">
          <div className="filter-column">
            <span className="filter-column-title">Client</span>
            
            <label className="filter-option">
              <div className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={isAllClientsSelected}
                  onChange={() => setLocalFilters(prev => ({ ...prev, clientIds: [] }))}
                />
                <span className="checkbox-box">
                  <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                </span>
              </div>
              <span className="filter-option-label">All</span>
            </label>
            
            {filterOptions.clients.map(client => (
              <label key={client.id} className="filter-option">
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={localFilters.clientIds.includes(client.id)}
                    onChange={() => toggleClient(client.id)}
                  />
                  <span className="checkbox-box">
                    <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                  </span>
                </div>
                <span className="filter-option-label">{client.name}</span>
              </label>
            ))}
          </div>
          
          <div className="filter-column">
            <span className="filter-column-title">Project</span>
            
            <label className="filter-option">
              <div className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={isAllProjectsSelected}
                  onChange={() => setLocalFilters(prev => ({ ...prev, projectIds: [] }))}
                />
                <span className="checkbox-box">
                  <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                </span>
              </div>
              <span className="filter-option-label">All</span>
            </label>
            
            {filterOptions.projects.map(project => (
              <label key={project.id} className="filter-option">
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={localFilters.projectIds.includes(project.id)}
                    onChange={() => toggleProject(project.id)}
                  />
                  <span className="checkbox-box">
                    <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                  </span>
                </div>
                <span className="filter-option-label">{project.name}</span>
              </label>
            ))}
          </div>
          
          <div className="filter-column">
            <span className="filter-column-title">Task</span>
            
            <label className="filter-option">
              <div className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={isAllTasksSelected}
                  onChange={() => setLocalFilters(prev => ({ ...prev, taskNames: [] }))}
                />
                <span className="checkbox-box">
                  <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                </span>
              </div>
              <span className="filter-option-label">All</span>
            </label>
            
            {filterOptions.tasks.map(taskName => (
              <label key={taskName} className="filter-option">
                <div className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={localFilters.taskNames.includes(taskName)}
                    onChange={() => toggleTaskName(taskName)}
                  />
                  <span className="checkbox-box">
                    <img className="checkmark" src={`${BASE}/icons/material.svg`} width="12" height="12" alt="" />
                  </span>
                </div>
                <span className="filter-option-label">{taskName}</span>
              </label>
            ))}
          </div>
        </div>
        
        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={clearAll}>Clear All</button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{activeCount > 0 ? `(${activeCount})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}
