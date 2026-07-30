import { useState, useEffect, useCallback } from "react";
import { getWorklist, updateWorkItemStatus, BASE } from "../api-client";
import type { WorkItem, PaginationInfo, WorklistFilters } from "../types";
import SearchInput from "./SearchInput";
import WorklistTable from "./WorklistTable";
import Pagination from "./Pagination";

export default function Worklist() {
  const [items, setItems] = useState<WorkItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    resultsPerPage: 10,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<WorklistFilters>({
    page: 1,
    limit: 10,
  });

  const fetchWorklist = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getWorklist(filters);
      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error("Failed to fetch worklist:", error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        search: searchQuery || undefined,
        page: 1, // Reset to first page on search
      }));
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
  };

  const handleLimitChange = (limit: number) => {
    setFilters((prev) => ({ ...prev, limit, page: 1 }));
  };

  const handleStatusUpdate = async (itemId: string, newStatus: string) => {
    try {
      await updateWorkItemStatus(itemId, { status: newStatus });
      // Update local state
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, status: newStatus } : item
        )
      );
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  return (
    <div className="main-container">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="search-container">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search clients, projects or steps..."
          />
        </div>

        <button className="toolbar-btn" type="button" aria-label="Filter">
          <img
            src={`${BASE}/icons/svg-3.svg`}
            alt=""
            width="18"
            height="18"
            style={{ transform: "rotate(90deg)" }}
          />
        </button>

        <div className="view-toggle">
          <button className="view-toggle-btn active" type="button" aria-label="List view">
            <img
              src={`${BASE}/icons/svg-1.svg`}
              alt=""
              width="16"
              height="16"
            />
          </button>
          <div className="view-toggle-divider" />
          <button className="view-toggle-btn" type="button" aria-label="Grid view">
            <img
              src={`${BASE}/icons/svg-2.svg`}
              alt=""
              width="16"
              height="16"
            />
          </button>
        </div>
      </div>

      {/* Worklist Table */}
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : items.length === 0 ? (
        <div className="worklist-table-container">
          <div className="empty-state">
            <h3 className="empty-state-title">
              {searchQuery
                ? `No results found for "${searchQuery}"`
                : "No tasks assigned"}
            </h3>
            <p className="empty-state-text">
              {searchQuery
                ? "Try adjusting your search."
                : "Check back later or contact your team lead."}
            </p>
          </div>
        </div>
      ) : (
        <>
          <WorklistTable items={items} onStatusUpdate={handleStatusUpdate} />
          <Pagination
            pagination={pagination}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
          />
        </>
      )}

      {/* Footer */}
      <footer className="footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}
