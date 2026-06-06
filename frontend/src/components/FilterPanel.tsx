import { useState, useEffect } from 'react';
import type { TaskType, TaskStatus } from '../types';
import { get_filter_options } from '../api-client';

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: {
    client_name?: string[];
    project_name?: string[];
    task_type?: TaskType[];
    status?: TaskStatus;
  }) => void;
  currentFilters: {
    client_name?: string[];
    project_name?: string[];
    task_type?: TaskType[];
    status?: TaskStatus;
  };
}

function FilterPanel({ isOpen, onClose, onApply, currentFilters }: FilterPanelProps) {
  const [clients, setClients] = useState<string[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [taskTypes] = useState<TaskType[]>(['Review', 'Approval', 'Input Required']);
  const [selectedClients, setSelectedClients] = useState<string[]>(currentFilters.client_name || []);
  const [selectedProjects, setSelectedProjects] = useState<string[]>(currentFilters.project_name || []);
  const [selectedTaskTypes, setSelectedTaskTypes] = useState<TaskType[]>(currentFilters.task_type || []);
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus | undefined>(currentFilters.status);

  useEffect(() => {
    if (isOpen) {
      get_filter_options().then(options => {
        setClients(options.clients);
        setProjects(options.projects);
      }).catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedClients(currentFilters.client_name || []);
    setSelectedProjects(currentFilters.project_name || []);
    setSelectedTaskTypes(currentFilters.task_type || []);
    setSelectedStatus(currentFilters.status);
  }, [currentFilters]);

  const handleClientToggle = (client: string) => {
    setSelectedClients(prev =>
      prev.includes(client) ? prev.filter(c => c !== client) : [...prev, client]
    );
  };

  const handleProjectToggle = (project: string) => {
    setSelectedProjects(prev =>
      prev.includes(project) ? prev.filter(p => p !== project) : [...prev, project]
    );
  };

  const handleTaskTypeToggle = (taskType: TaskType) => {
    setSelectedTaskTypes(prev =>
      prev.includes(taskType) ? prev.filter(t => t !== taskType) : [...prev, taskType]
    );
  };

  const handleClearAll = () => {
    setSelectedClients([]);
    setSelectedProjects([]);
    setSelectedTaskTypes([]);
    setSelectedStatus(undefined);
  };

  const handleApply = () => {
    onApply({
      client_name: selectedClients.length > 0 ? selectedClients : undefined,
      project_name: selectedProjects.length > 0 ? selectedProjects : undefined,
      task_type: selectedTaskTypes.length > 0 ? selectedTaskTypes : undefined,
      status: selectedStatus
    });
    onClose();
  };

  const activeFilterCount = 
    selectedClients.length + 
    selectedProjects.length + 
    selectedTaskTypes.length + 
    (selectedStatus ? 1 : 0);

  if (!isOpen) return null;

  return (
    <>
      <div className="filter-overlay" onClick={onClose}></div>
      <div className="filter-panel">
        <div className="filter-panel-header">
          <h3 className="filter-panel-title">Filters</h3>
          <button className="filter-panel-close" onClick={onClose} aria-label="Close filters">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="#75787A" strokeWidth="1.5"/>
            </svg>
          </button>
        </div>
        <div className="filter-panel-body">
          <div className="filter-section">
            <div className="filter-section-label">Client</div>
            <div className="filter-section-options">
              {clients.map(client => (
                <label key={client} className="filter-checkbox-label">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={selectedClients.includes(client)}
                    onChange={() => handleClientToggle(client)}
                  />
                  <span className="filter-checkbox-text">{client}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-section">
            <div className="filter-section-label">Project</div>
            <div className="filter-section-options">
              {projects.map(project => (
                <label key={project} className="filter-checkbox-label">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={selectedProjects.includes(project)}
                    onChange={() => handleProjectToggle(project)}
                  />
                  <span className="filter-checkbox-text">{project}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="filter-section">
            <div className="filter-section-label">Task</div>
            <div className="filter-section-options">
              {taskTypes.map(taskType => (
                <label key={taskType} className="filter-checkbox-label">
                  <input
                    type="checkbox"
                    className="filter-checkbox"
                    checked={selectedTaskTypes.includes(taskType)}
                    onChange={() => handleTaskTypeToggle(taskType)}
                  />
                  <span className="filter-checkbox-text">{taskType}</span>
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
            Apply{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}

export default FilterPanel;