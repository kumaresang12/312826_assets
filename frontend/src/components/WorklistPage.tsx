import { useState, useEffect, useCallback } from 'react';
import Layout from './Layout';
import WorklistTable from './WorklistTable';
import WorklistGrouped from './WorklistGrouped';
import FilterModal from './FilterModal';
import { BASE, getTasks, getGroupedTasks, updateTask } from '../api-client';
import type { PaginatedTasks, GroupedClient, TaskStatus, TaskFilters, GroupedTaskFilters } from '../types';

type ViewMode = 'table' | 'grouped';

interface AppliedFilters {
  clientIds: string[];
  projectIds: string[];
  statuses: TaskStatus[];
}

export default function WorklistPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<AppliedFilters>({
    clientIds: [],
    projectIds: [],
    statuses: [],
  });

  // Table view state
  const [tableData, setTableData] = useState<PaginatedTasks | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Grouped view state
  const [groupedData, setGroupedData] = useState<GroupedClient[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch table data
  const fetchTableData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: TaskFilters = {
        page,
        per_page: perPage,
      };

      if (search) filters.search = search;
      if (appliedFilters.clientIds.length === 1) filters.client_id = appliedFilters.clientIds[0];
      if (appliedFilters.projectIds.length === 1) filters.project_id = appliedFilters.projectIds[0];
      if (appliedFilters.statuses.length === 1) filters.status = appliedFilters.statuses[0];

      const data = await getTasks(filters);
      setTableData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, search, appliedFilters]);

  // Fetch grouped data
  const fetchGroupedData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const filters: GroupedTaskFilters = {};
      if (search) filters.search = search;
      if (appliedFilters.clientIds.length) filters.client_ids = appliedFilters.clientIds;
      if (appliedFilters.projectIds.length) filters.project_ids = appliedFilters.projectIds;
      if (appliedFilters.statuses.length) filters.statuses = appliedFilters.statuses;

      const data = await getGroupedTasks(filters);
      setGroupedData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [search, appliedFilters]);

  // Fetch data based on view mode
  useEffect(() => {
    if (viewMode === 'table') {
      fetchTableData();
    } else {
      fetchGroupedData();
    }
  }, [viewMode, fetchTableData, fetchGroupedData]);

  // Handle search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (viewMode === 'table') {
        setPage(1);
        fetchTableData();
      } else {
        fetchGroupedData();
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  const handleMarkCompleted = async (taskId: string) => {
    try {
      await updateTask(taskId, { status: 'Completed' as TaskStatus });
      if (viewMode === 'table') {
        fetchTableData();
      } else {
        fetchGroupedData();
      }
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const handleApplyFilters = (filters: AppliedFilters) => {
    setAppliedFilters(filters);
    setShowFilters(false);
    setPage(1);
  };

  const filterCount = appliedFilters.clientIds.length + appliedFilters.projectIds.length + appliedFilters.statuses.length;

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <img src={`${BASE}/icons/svg.svg`} alt="Search" width={16} height={16} />
          <input
            type="text"
            placeholder="Search clients, projects or steps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className={`filter-btn ${showFilters || filterCount > 0 ? 'active' : ''}`}
          onClick={() => setShowFilters(true)}
        >
          <img src={`${BASE}/icons/svg-3.svg`} alt="Filter" width={18} height={18} />
        </button>

        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Table View"
          >
            <img src={`${BASE}/icons/svg-1.svg`} alt="Table" width={16} height={16} />
          </button>
          <div className="view-toggle-divider" />
          <button
            className={`view-toggle-btn ${viewMode === 'grouped' ? 'active' : ''}`}
            onClick={() => setViewMode('grouped')}
            title="Grouped View"
          >
            <img src={`${BASE}/icons/svg-2.svg`} alt="Grouped" width={16} height={16} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading tasks...</div>
      ) : error ? (
        <div className="empty-state">
          <p className="empty-state-text">{error}</p>
        </div>
      ) : viewMode === 'table' && tableData ? (
        <WorklistTable
          data={tableData}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={(value) => {
            setPerPage(value);
            setPage(1);
          }}
          onMarkCompleted={handleMarkCompleted}
        />
      ) : viewMode === 'grouped' ? (
        <WorklistGrouped
          data={groupedData}
          onMarkCompleted={handleMarkCompleted}
        />
      ) : null}

      {showFilters && (
        <FilterModal
          initialFilters={appliedFilters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      )}
    </Layout>
  );
}
