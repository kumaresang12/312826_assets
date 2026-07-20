import { useState, useEffect, useCallback } from 'react';
import { getTasks, getGroupedTasks, getFilterOptions, markTaskCompleted, BASE } from '../api-client';
import type { TasksResponse, GroupedTasksResponse, FilterOptions, FilterState } from '../types';
import TaskTable from './TaskTable';
import GroupedView from './GroupedView';
import FilterPanel from './FilterPanel';

type ViewMode = 'table' | 'grouped';

export default function WorklistPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    taskNames: [],
  });
  
  const [tasksResponse, setTasksResponse] = useState<TasksResponse | null>(null);
  const [groupedResponse, setGroupedResponse] = useState<GroupedTasksResponse | null>(null);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await getFilterOptions();
      setFilterOptions(options);
    } catch (error) {
      console.error('Failed to load filter options:', error);
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      if (viewMode === 'table') {
        const response = await getTasks({
          page,
          per_page: perPage,
          search: search || undefined,
          client_ids: filters.clientIds.length ? filters.clientIds : undefined,
          project_ids: filters.projectIds.length ? filters.projectIds : undefined,
          task_names: filters.taskNames.length ? filters.taskNames : undefined,
        });
        setTasksResponse(response);
      } else {
        const response = await getGroupedTasks({
          search: search || undefined,
          client_ids: filters.clientIds.length ? filters.clientIds : undefined,
          project_ids: filters.projectIds.length ? filters.projectIds : undefined,
          task_names: filters.taskNames.length ? filters.taskNames : undefined,
        });
        setGroupedResponse(response);
      }
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  }, [viewMode, page, perPage, search, filters]);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    setShowFilters(false);
    setPage(1);
  };

  const handleMarkComplete = async (taskId: string) => {
    try {
      const result = await markTaskCompleted({ task_id: taskId });
      if (result.success) {
        loadTasks();
      }
    } catch (error) {
      console.error('Failed to mark task as completed:', error);
    }
  };

  const activeFilterCount = filters.clientIds.length + filters.projectIds.length + filters.taskNames.length;

  return (
    <div className="content-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="controls-bar">
        <div className="search-input-container">
          <img className="search-icon" src={`${BASE}/icons/svg.svg`} width="16" height="16" alt="Search" />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        <button 
          className={`filter-btn ${showFilters || activeFilterCount > 0 ? 'active' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <img src={`${BASE}/icons/svg-3.svg`} width="18" height="18" alt="Filter" />
        </button>

        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <img src={`${BASE}/icons/svg-1.svg`} width="16" height="16" alt="Table view" />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
          >
            <img src={`${BASE}/icons/svg-2.svg`} width="16" height="16" alt="Grouped view" />
          </button>
        </div>
      </div>

      {showFilters && filterOptions && (
        <FilterPanel
          filterOptions={filterOptions}
          currentFilters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

      {loading ? (
        <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-primary)' }}>
          Loading...
        </div>
      ) : viewMode === 'table' && tasksResponse ? (
        <>
          <TaskTable 
            tasks={tasksResponse.tasks} 
            onMarkComplete={handleMarkComplete}
          />
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                Showing {((page - 1) * perPage) + 1}–{Math.min(page * perPage, tasksResponse.total)} of {tasksResponse.total} results
              </span>
              <div className="per-page-select">
                <span>Results per page</span>
                <select 
                  className="per-page-dropdown"
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <div className="pagination-buttons">
              <button 
                className="pagination-btn"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                <img src={`${BASE}/icons/svg-19.svg`} width="16" height="16" alt="Previous" />
              </button>
              {Array.from({ length: tasksResponse.total_pages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  className={`pagination-btn ${page === p ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button 
                className="pagination-btn"
                disabled={page === tasksResponse.total_pages}
                onClick={() => setPage(p => p + 1)}
              >
                <img src={`${BASE}/icons/svg-20.svg`} width="16" height="16" alt="Next" />
              </button>
            </div>
          </div>
        </>
      ) : viewMode === 'grouped' && groupedResponse ? (
        <>
          <GroupedView 
            clients={groupedResponse.clients}
            onMarkComplete={handleMarkComplete}
          />
          <div className="pagination-container">
            <div className="pagination-info">
              <span className="pagination-text">
                {groupedResponse.total_tasks} tasks across {groupedResponse.total_clients} clients
              </span>
              <div className="per-page-select">
                <span>Clients per page</span>
                <select className="per-page-dropdown" defaultValue={10}>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
