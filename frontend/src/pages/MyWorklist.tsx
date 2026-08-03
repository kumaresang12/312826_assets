/**
 * MyWorklist Page
 * Main worklist view with search, filters, table, and pagination
 */

import { useEffect, useState, useCallback } from 'react';
import { Filter, AlertCircle, RefreshCw } from 'lucide-react';
import { getWorklist, updateTaskStatus } from '../api-client';
import type { TaskWithDetails, PaginationMeta, TaskStatus, WorklistParams } from '../types';
import { WorklistTable } from '../components/WorklistTable';
import { FilterPanel, FilterState } from '../components/FilterPanel';
import { Pagination } from '../components/Pagination';
import { SearchInput } from '../components/SearchInput';

const STORAGE_KEY = 'aire-worklist-filters';

// Load filters from session storage
function loadStoredFilters(): FilterState {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load stored filters:', e);
  }
  return { client_ids: [], project_ids: [], statuses: [] };
}

// Save filters to session storage
function saveFilters(filters: FilterState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  } catch (e) {
    console.error('Failed to save filters:', e);
  }
}

export function MyWorklist() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  });
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterState>(loadStoredFilters);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Calculate active filter count
  const activeFilterCount =
    filters.client_ids.length +
    filters.project_ids.length +
    filters.statuses.length;

  // Fetch worklist data
  const fetchWorklist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: WorklistParams = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (search) {
        params.search = search;
      }
      if (filters.client_ids.length > 0) {
        params.client_ids = filters.client_ids;
      }
      if (filters.project_ids.length > 0) {
        params.project_ids = filters.project_ids;
      }
      if (filters.statuses.length > 0) {
        params.statuses = filters.statuses;
      }

      const response = await getWorklist(params);
      setTasks(response.data);
      setPagination(response.pagination);
    } catch (e) {
      console.error('Failed to fetch worklist:', e);
      setError('Unable to load tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, filters]);

  // Initial load and refetch on param changes
  useEffect(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  // Handle search change
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  // Handle page change
  const handlePageChange = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  }, []);

  // Handle limit change
  const handleLimitChange = useCallback((limit: number) => {
    setPagination((prev) => ({ ...prev, limit, page: 1 }));
  }, []);

  // Handle filter apply
  const handleFilterApply = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    saveFilters(newFilters);
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  // Handle task click (navigate to detail)
  const handleTaskClick = useCallback((task: TaskWithDetails) => {
    // For now, just log - would navigate to detail page
    console.log('Task clicked:', task.id);
  }, []);

  // Handle status click (mark as completed)
  const handleStatusClick = useCallback(async (task: TaskWithDetails) => {
    try {
      await updateTaskStatus(task.id, { status: 'completed' as TaskStatus });
      // Refresh the list
      fetchWorklist();
    } catch (e) {
      console.error('Failed to update task status:', e);
      setError('Failed to update task status. Please try again.');
    }
  }, [fetchWorklist]);

  // Handle retry
  const handleRetry = useCallback(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  // Clear all filters
  const handleClearFilters = useCallback(() => {
    const emptyFilters: FilterState = { client_ids: [], project_ids: [], statuses: [] };
    setFilters(emptyFilters);
    saveFilters(emptyFilters);
    setSearch('');
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, []);

  return (
    <div className="my-worklist">
      {/* Page Header */}
      <header className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle className="error-banner-icon" />
          <span className="error-banner-text">{error}</span>
          <button
            type="button"
            className="error-banner-action"
            onClick={handleRetry}
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="worklist-toolbar">
        <div className="toolbar-left">
          <SearchInput value={search} onChange={handleSearchChange} />
        </div>
        <div className="toolbar-right">
          <button
            type="button"
            className={`filter-button ${activeFilterCount > 0 ? 'active' : ''}`}
            onClick={() => setIsFilterOpen(true)}
            aria-expanded={isFilterOpen}
            aria-haspopup="dialog"
          >
            <Filter className="filter-icon" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="filter-count">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Table */}
      <WorklistTable
        tasks={tasks}
        loading={loading}
        onTaskClick={handleTaskClick}
        onStatusClick={handleStatusClick}
      />

      {/* Pagination */}
      {!loading && tasks.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      )}

      {/* Empty state with filters/search active */}
      {!loading && tasks.length === 0 && (activeFilterCount > 0 || search) && (
        <div className="worklist-table-container" style={{ marginTop: '-1px' }}>
          <div className="empty-state">
            <h3 className="empty-state-title">
              {search
                ? `No results found for "${search}"`
                : 'No tasks match your filters'}
            </h3>
            <p className="empty-state-text">
              Try adjusting your search or filter criteria to find what you're looking for.
            </p>
            <button
              type="button"
              className="empty-state-action"
              onClick={handleClearFilters}
            >
              Clear All Filters
            </button>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        currentFilters={filters}
        onApply={handleFilterApply}
      />
    </div>
  );
}
