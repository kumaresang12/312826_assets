import { useState, useEffect, useCallback } from 'react';
import { Filter, AlertCircle, ClipboardList } from 'lucide-react';
import { getWorklist } from '../api-client';
import type { Client, Pagination as PaginationType, WorklistFilters } from '../types';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import ClientCard from './ClientCard';
import Pagination from './Pagination';

interface WorklistState {
  clients: Client[];
  pagination: PaginationType;
  totalTasks: number;
  totalClients: number;
  isLoading: boolean;
  error: string | null;
}

export default function WorklistPage() {
  const [filters, setFilters] = useState<WorklistFilters>({
    search: '',
    clientIds: [],
    page: 1,
    pageSize: 10,
  });

  const [state, setState] = useState<WorklistState>({
    clients: [],
    pagination: { page: 1, pageSize: 10, totalPages: 1, totalResults: 0 },
    totalTasks: 0,
    totalClients: 0,
    isLoading: true,
    error: null,
  });

  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const fetchWorklist = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await getWorklist(filters);
      setState({
        clients: response.data.clients,
        pagination: response.pagination,
        totalTasks: response.data.totalTasks,
        totalClients: response.data.totalClients,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      console.error('Failed to fetch worklist:', err);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Failed to load worklist. Please try again.',
      }));
    }
  }, [filters]);

  useEffect(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  const handleSearchChange = (search: string) => {
    setFilters((prev) => ({ ...prev, search, page: 1 }));
  };

  const handleFilterApply = (clientIds: string[]) => {
    setFilters((prev) => ({ ...prev, clientIds, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setFilters((prev) => ({ ...prev, pageSize, page: 1 }));
  };

  const handleTaskStatusChange = (taskId: string, newStatus: 'Completed') => {
    // Optimistic update
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((client) => ({
        ...client,
        projects: client.projects.map((project) => ({
          ...project,
          tasks: project.tasks.map((task) =>
            task.id === taskId
              ? { ...task, status: newStatus, canComplete: false }
              : task
          ),
        })),
      })),
    }));
  };

  const activeFilterCount = filters.clientIds.length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="worklist-toolbar">
        <SearchBar value={filters.search} onChange={handleSearchChange} />

        <button
          className={`worklist-filter-btn ${activeFilterCount > 0 ? 'active' : ''}`}
          onClick={() => setIsFilterOpen(true)}
        >
          <Filter size={18} />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="worklist-filter-badge">{activeFilterCount}</span>
          )}
        </button>

        <div className="worklist-summary">
          {state.totalTasks} tasks across {state.totalClients} clients
        </div>
      </div>

      {state.isLoading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span className="loading-text">Loading worklist...</span>
        </div>
      ) : state.error ? (
        <div className="error-container">
          <AlertCircle size={48} className="error-icon" />
          <h2 className="error-title">Something went wrong</h2>
          <p className="error-text">{state.error}</p>
          <button className="error-retry-btn" onClick={fetchWorklist}>
            Try Again
          </button>
        </div>
      ) : state.clients.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={64} className="empty-state-icon" />
          <h2 className="empty-state-title">
            {filters.search || filters.clientIds.length > 0
              ? 'No results found'
              : 'No tasks assigned'}
          </h2>
          <p className="empty-state-text">
            {filters.search
              ? `No results found for "${filters.search}". Try adjusting your search.`
              : filters.clientIds.length > 0
              ? 'No tasks match the selected filters. Try adjusting your filters.'
              : 'No tasks assigned. Check back later or contact your manager.'}
          </p>
        </div>
      ) : (
        <>
          <div className="worklist-content">
            {state.clients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onTaskStatusChange={handleTaskStatusChange}
              />
            ))}
          </div>

          {state.pagination.totalPages > 0 && (
            <Pagination
              pagination={state.pagination}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </>
      )}

      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        selectedClientIds={filters.clientIds}
        onApply={handleFilterApply}
      />
    </>
  );
}
