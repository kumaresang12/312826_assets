import React, { useEffect, useState } from 'react';
import { get_worklist_tasks, BASE } from '../api-client';
import type { TaskListResponse, TaskListParams } from '../types';

type ViewMode = 'empty' | 'loading' | 'error' | 'data' | 'no-results';

const WorklistPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskListResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeViewToggle, setActiveViewToggle] = useState<'list' | 'grid'>('list');

  const loadTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: TaskListParams = {};
      if (searchQuery) {
        params.search = searchQuery;
      }
      const data = await get_worklist_tasks(params);
      setTasks(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [searchQuery]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleRetry = () => {
    loadTasks();
  };

  const getCurrentView = (): ViewMode => {
    if (loading) return 'loading';
    if (error) return 'error';
    if (!tasks || tasks.items.length === 0) {
      if (searchQuery.trim()) return 'no-results';
      return 'empty';
    }
    return 'data';
  };

  const currentView = getCurrentView();

  return (
    <div className="worklist-page">
      <div className="worklist-container">
        <div className="worklist-header">
          <div className="worklist-heading">
            <h1 className="worklist-title">My Worklist</h1>
          </div>
          <div className="worklist-subtitle-container">
            <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
          </div>
        </div>
        <div className="worklist-toolbar">
          <div className="search-container">
            <div className="search-input-wrapper">
              <img
                src={`${BASE}/icons/svg-87.svg`}
                alt="Search"
                className="search-icon"
                style={{ width: 16, height: 16 }}
              />
              <input
                type="text"
                className="search-input"
                placeholder="Search clients, projects or steps..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
            </div>
          </div>
          <div className="filter-button-container">
            <button className="filter-button" aria-label="Filter">
              <div className="filter-icon-wrapper" />
            </button>
          </div>
          <div className="view-toggle-container">
            <button
              className={`view-toggle-btn ${activeViewToggle === 'list' ? 'active' : ''}`}
              onClick={() => setActiveViewToggle('list')}
              aria-label="List view"
            >
              <img
                src={`${BASE}/icons/svg-88.svg`}
                alt="List"
                style={{ width: 16, height: 16 }}
              />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${activeViewToggle === 'grid' ? 'active' : ''}`}
              onClick={() => setActiveViewToggle('grid')}
              aria-label="Grid view"
            >
              <img
                src={`${BASE}/icons/svg-89.svg`}
                alt="Grid"
                style={{ width: 16, height: 16 }}
              />
            </button>
          </div>
        </div>
        <div className="worklist-content">
          {currentView === 'loading' && <LoadingView />}
          {currentView === 'empty' && <EmptyStateView />}
          {currentView === 'error' && <ErrorStateView onRetry={handleRetry} />}
          {currentView === 'no-results' && <NoResultsState searchTerm={searchQuery} />}
          {currentView === 'data' && tasks && <DataView tasks={tasks} />}
        </div>
      </div>
      <div className="worklist-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
};

const LoadingView: React.FC = () => {
  return (
    <div className="loading-state">
      <img
        src={`${BASE}/icons/loader-anim.svg`}
        alt="Loading"
        className="loading-spinner"
        style={{ width: 54, height: 54 }}
      />
    </div>
  );
};

const EmptyStateView: React.FC = () => {
  return (
    <div className="empty-state-container">
      <div className="empty-state-badge">
        <span className="empty-state-text">No tasks assigned yet</span>
      </div>
    </div>
  );
};

const ErrorStateView: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  return (
    <div className="error-state-container">
      <img
        src={`${BASE}/icons/alert-octagon.svg`}
        alt="Error"
        className="error-icon"
        style={{ width: 54, height: 54 }}
      />
      <div className="error-content">
        <h2 className="error-heading">Error</h2>
        <p className="error-message">Unable to load tasks. Please try again.</p>
      </div>
      <button className="retry-button" onClick={onRetry}>
        Try Again
      </button>
    </div>
  );
};

const NoResultsState: React.FC<{ searchTerm: string }> = ({ searchTerm }) => {
  return (
    <div className="no-results-container">
      <img
        src={`${BASE}/icons/alert-octagon.svg`}
        alt="No results"
        className="no-results-icon"
        style={{ width: 54, height: 54 }}
      />
      <div className="no-results-content">
        <h2 className="no-results-heading">No results found!</h2>
        <p className="no-results-message">We couldn't find any results for '{searchTerm}'</p>
      </div>
    </div>
  );
};

const DataView: React.FC<{ tasks: TaskListResponse }> = ({ tasks }) => {
  return (
    <div className="data-state">
      <p>Tasks loaded: {tasks.items.length}</p>
    </div>
  );
};

export default WorklistPage;