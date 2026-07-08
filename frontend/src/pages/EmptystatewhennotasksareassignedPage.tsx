import React, { useEffect, useState } from 'react';
import { get_worklist_tasks, BASE } from '../api-client';
import type { TaskListResponse, TaskListParams } from '../types';

type ViewMode = 'empty' | 'loading' | 'error' | 'data' | 'no-results';

const WorklistPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskListResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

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

  const handleRetry = () => {
    loadTasks();
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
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
      <div className="worklist-header-container">
        <div className="worklist-heading-section">
          <h1 className="worklist-title">My Worklist</h1>
          <p className="worklist-subtitle">Tasks assigned to you across all projects</p>
        </div>
        <div className="worklist-toolbar">
          <div className="search-input-container">
            <img src={`${BASE}/icons/svg-87.svg`} alt="Search" className="search-icon" style={{ width: 16, height: 16 }} />
            <input
              type="text"
              className="search-input"
              placeholder="Search clients, projects or steps..."
              value={searchQuery}
              onChange={handleSearchChange}
            />
          </div>
          <button className="filter-button" aria-label="Filter">
            <div className="filter-icon-wrapper">
              <img src={`${BASE}/icons/svg-57.svg`} alt="Filter" style={{ width: 18, height: 18, opacity: 0.7 }} />
            </div>
          </button>
          <div className="view-toggle-container">
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              aria-label="List view"
            >
              <img src={`${BASE}/icons/svg-88.svg`} alt="List" style={{ width: 16, height: 16 }} />
            </button>
            <div className="view-toggle-divider" />
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <img src={`${BASE}/icons/svg-89.svg`} alt="Grid" style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
      </div>
      <div className="worklist-content-area">
        {currentView === 'loading' && <LoadingView />}
        {currentView === 'empty' && <EmptyStateView />}
        {currentView === 'error' && <ErrorStateView onRetry={handleRetry} />}
        {currentView === 'no-results' && <NoResultsState searchTerm={searchQuery} />}
        {currentView === 'data' && tasks && <DataView tasks={tasks} />}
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
      <img src={`${BASE}/icons/loader-anim.svg`} alt="Loading" className="loading-spinner" style={{ width: 54, height: 54 }} />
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
      <div className="error-icon-container">
        <svg width="54" height="54" viewBox="0 0 54 54" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M27 17.25V27M27 36.75H27.0225M47.25 27C47.25 38.1838 38.1838 47.25 27 47.25C15.8162 47.25 6.75 38.1838 6.75 27C6.75 15.8162 15.8162 6.75 27 6.75C38.1838 6.75 47.25 15.8162 47.25 27Z" stroke="#74777A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10.125 10.125L43.875 43.875" stroke="#74777A" strokeWidth="3" strokeLinecap="round"/>
        </svg>
      </div>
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
      <div className="no-results-icon-container">
        <svg width="54" height="54" viewBox="0 0 54 54" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M27 17.25V27M27 36.75H27.0225M47.25 27C47.25 38.1838 38.1838 47.25 27 47.25C15.8162 47.25 6.75 38.1838 6.75 27C6.75 15.8162 15.8162 6.75 27 6.75C38.1838 6.75 47.25 15.8162 47.25 27Z" stroke="#74777A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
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