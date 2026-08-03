import { useState, useEffect, useCallback } from "react";
import { Filter } from "lucide-react";
import { getWorklist } from "../api-client";
import { SearchInput } from "./SearchInput";
import { WorklistTable } from "./WorklistTable";
import { Pagination } from "./Pagination";
import { FilterPanel } from "./FilterPanel";
import type {
  TaskWithDetails,
  PaginationInfo,
  SortColumn,
  SortOrder,
} from "../types";

export function WorklistPage() {
  const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    current_page: 1,
    page_size: 10,
    total_items: 0,
    total_pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<SortColumn | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const loadWorklist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWorklist({
        page: pagination.current_page,
        pageSize: pagination.page_size,
        search: search || undefined,
        clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
      });
      setTasks(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load worklist");
    } finally {
      setLoading(false);
    }
  }, [pagination.current_page, pagination.page_size, search, selectedClientIds, sortBy, sortOrder]);

  useEffect(() => {
    loadWorklist();
  }, [loadWorklist]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, current_page: page }));
  }, []);

  const handlePageSizeChange = useCallback((pageSize: number) => {
    setPagination((prev) => ({ ...prev, page_size: pageSize, current_page: 1 }));
  }, []);

  const handleSort = useCallback((column: SortColumn) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  }, [sortBy]);

  const handleApplyFilters = useCallback((clientIds: string[]) => {
    setSelectedClientIds(clientIds);
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  }, []);

  const filterCount = selectedClientIds.length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <div className="search-filter-bar">
        <SearchInput value={search} onChange={handleSearchChange} />
        <button
          className={`filter-button ${filterCount > 0 ? "active" : ""}`}
          onClick={() => setIsFilterOpen(true)}
          aria-label="Open filters"
        >
          <Filter className="icon" size={16} />
          Filters
          {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
        </button>
      </div>

      <WorklistTable
        tasks={tasks}
        loading={loading}
        error={error}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        onRetry={loadWorklist}
        onTaskUpdate={loadWorklist}
      />

      {!loading && !error && tasks.length > 0 && (
        <Pagination
          pagination={pagination}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}

      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        selectedClientIds={selectedClientIds}
        onApply={handleApplyFilters}
      />
    </>
  );
}
