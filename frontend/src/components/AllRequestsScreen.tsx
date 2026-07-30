import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  Filter,
  X,
  ChevronDown,
  ChevronUp,
  MoreVertical,
  Eye,
  Edit2,
  RefreshCw,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
} from "lucide-react";
import {
  getRequests,
  getCategories,
  getAgents,
  bulkUpdateStatus,
  bulkAssign,
  bulkUpdatePriority,
} from "../api-client";
import type {
  User,
  ServiceRequest,
  RequestFilters,
  RequestStatus,
  Priority,
  Category,
  PaginatedResponse,
} from "../types";

interface AllRequestsScreenProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function AllRequestsScreen({ user }: AllRequestsScreenProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Data state
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [selectedStatuses, setSelectedStatuses] = useState<RequestStatus[]>(
    (searchParams.get("status")?.split(",").filter(Boolean) as RequestStatus[]) || []
  );
  const [selectedPriorities, setSelectedPriorities] = useState<Priority[]>(
    (searchParams.get("priority")?.split(",").filter(Boolean) as Priority[]) || []
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    searchParams.get("category_id") || ""
  );
  const [selectedAssigneeId, setSelectedAssigneeId] = useState(
    searchParams.get("assignee") || ""
  );
  const [dateFrom, setDateFrom] = useState(searchParams.get("created_from") || "");
  const [dateTo, setDateTo] = useState(searchParams.get("created_to") || "");
  const [showFilters, setShowFilters] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(
    parseInt(searchParams.get("page") || "1", 10)
  );
  const [pageSize, setPageSize] = useState(
    parseInt(searchParams.get("page_size") || "25", 10)
  );

  // Sort state
  const [sortBy, setSortBy] = useState(searchParams.get("sort_by") || "created_at");
  const [sortDesc, setSortDesc] = useState(
    searchParams.get("sort_desc") !== "false"
  );

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Dropdown states
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);
  const [bulkStatusOpen, setBulkStatusOpen] = useState(false);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkPriorityOpen, setBulkPriorityOpen] = useState(false);

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch categories and agents
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [cats, ags] = await Promise.all([
          getCategories(),
          user.role !== "employee" ? getAgents() : Promise.resolve([]),
        ]);
        setCategories(cats);
        setAgents(ags);
      } catch (error) {
        console.error("Failed to fetch metadata:", error);
      }
    };
    fetchMeta();
  }, [user.role]);

  // Fetch requests
  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const filters: RequestFilters = {
        page: currentPage,
        page_size: pageSize,
        sort_by: sortBy,
        sort_desc: sortDesc,
        search: debouncedSearch || undefined,
        status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        priority: selectedPriorities.length > 0 ? selectedPriorities : undefined,
        category_id: selectedCategoryId || undefined,
        assignee_id: selectedAssigneeId || undefined,
        created_from: dateFrom || undefined,
        created_to: dateTo || undefined,
      };

      const response: PaginatedResponse<ServiceRequest> = await getRequests(
        filters,
        user.id,
        user.role
      );

      setRequests(response.items);
      setTotalCount(response.total);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error("Failed to fetch requests:", error);
    } finally {
      setIsLoading(false);
    }
  }, [
    currentPage,
    pageSize,
    sortBy,
    sortDesc,
    debouncedSearch,
    selectedStatuses,
    selectedPriorities,
    selectedCategoryId,
    selectedAssigneeId,
    dateFrom,
    dateTo,
    user.id,
    user.role,
  ]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Update URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (selectedStatuses.length) params.set("status", selectedStatuses.join(","));
    if (selectedPriorities.length) params.set("priority", selectedPriorities.join(","));
    if (selectedCategoryId) params.set("category_id", selectedCategoryId);
    if (selectedAssigneeId) params.set("assignee", selectedAssigneeId);
    if (dateFrom) params.set("created_from", dateFrom);
    if (dateTo) params.set("created_to", dateTo);
    if (currentPage > 1) params.set("page", String(currentPage));
    if (pageSize !== 25) params.set("page_size", String(pageSize));
    if (sortBy !== "created_at") params.set("sort_by", sortBy);
    if (!sortDesc) params.set("sort_desc", "false");

    setSearchParams(params, { replace: true });
  }, [
    debouncedSearch,
    selectedStatuses,
    selectedPriorities,
    selectedCategoryId,
    selectedAssigneeId,
    dateFrom,
    dateTo,
    currentPage,
    pageSize,
    sortBy,
    sortDesc,
    setSearchParams,
  ]);

  // Selection handlers
  const handleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Sort handler
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDesc(!sortDesc);
    } else {
      setSortBy(column);
      setSortDesc(true);
    }
    setCurrentPage(1);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedStatuses([]);
    setSelectedPriorities([]);
    setSelectedCategoryId("");
    setSelectedAssigneeId("");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  };

  // Remove single filter chip
  const removeFilter = (type: string, value?: string) => {
    switch (type) {
      case "status":
        setSelectedStatuses((prev) => prev.filter((s) => s !== value));
        break;
      case "priority":
        setSelectedPriorities((prev) => prev.filter((p) => p !== value));
        break;
      case "category":
        setSelectedCategoryId("");
        break;
      case "assignee":
        setSelectedAssigneeId("");
        break;
      case "dateFrom":
        setDateFrom("");
        break;
      case "dateTo":
        setDateTo("");
        break;
      case "search":
        setSearchQuery("");
        break;
    }
    setCurrentPage(1);
  };

  // Bulk action handlers
  const handleBulkStatusUpdate = async (status: RequestStatus) => {
    if (selectedIds.size === 0) return;

    try {
      await bulkUpdateStatus(
        { request_ids: Array.from(selectedIds), status },
        user.id
      );
      setSelectedIds(new Set());
      setBulkStatusOpen(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk status update failed:", error);
      alert("Failed to update status for some requests");
    }
  };

  const handleBulkAssign = async (assigneeId: string) => {
    if (selectedIds.size === 0) return;

    try {
      await bulkAssign(
        { request_ids: Array.from(selectedIds), assignee_id: assigneeId },
        user.id
      );
      setSelectedIds(new Set());
      setBulkAssignOpen(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk assign failed:", error);
      alert("Failed to assign some requests");
    }
  };

  const handleBulkPriorityUpdate = async (priority: Priority) => {
    if (selectedIds.size === 0) return;

    try {
      await bulkUpdatePriority(
        { request_ids: Array.from(selectedIds), priority },
        user.id
      );
      setSelectedIds(new Set());
      setBulkPriorityOpen(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk priority update failed:", error);
      alert("Failed to update priority for some requests");
    }
  };

  // Format relative time
  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  // Check if any filters are active
  const hasActiveFilters =
    selectedStatuses.length > 0 ||
    selectedPriorities.length > 0 ||
    selectedCategoryId ||
    selectedAssigneeId ||
    dateFrom ||
    dateTo ||
    debouncedSearch;

  // Pagination helpers
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalCount);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage > 3) {
        pages.push("...");
      }

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("...");
      }

      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div>
      {/* Search and Filters Bar */}
      <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
        <div
          style={{
            padding: "var(--spacing-4)",
            display: "flex",
            gap: "var(--spacing-3)",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          {/* Search Input */}
          <div className="topbar-search" style={{ flex: 1, minWidth: 200 }}>
            <Search />
            <input
              type="text"
              placeholder="Search by ticket ID, title, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          {/* Filter Toggle */}
          <button
            className={`btn ${showFilters ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} />
            Filters
            {hasActiveFilters && (
              <span
                style={{
                  marginLeft: "var(--spacing-1)",
                  background: showFilters ? "white" : "var(--color-primary-600)",
                  color: showFilters ? "var(--color-primary-600)" : "white",
                  borderRadius: "var(--radius-full)",
                  padding: "0 6px",
                  fontSize: "var(--font-size-xs)",
                }}
              >
                {selectedStatuses.length +
                  selectedPriorities.length +
                  (selectedCategoryId ? 1 : 0) +
                  (selectedAssigneeId ? 1 : 0) +
                  (dateFrom ? 1 : 0) +
                  (dateTo ? 1 : 0)}
              </span>
            )}
          </button>

          {/* Refresh */}
          <button
            className="btn btn-ghost btn-icon"
            onClick={fetchRequests}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>

          {/* New Request */}
          <Link to="/new-request" className="btn btn-primary">
            New Request
          </Link>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="filter-panel">
            {/* Status Multi-select */}
            <div className="filter-group">
              <label className="filter-label">Status:</label>
              <select
                className="form-select"
                style={{ width: 150 }}
                value=""
                onChange={(e) => {
                  if (e.target.value && !selectedStatuses.includes(e.target.value as RequestStatus)) {
                    setSelectedStatuses([...selectedStatuses, e.target.value as RequestStatus]);
                    setCurrentPage(1);
                  }
                }}
              >
                <option value="">Add status...</option>
                {STATUS_OPTIONS.filter((s) => !selectedStatuses.includes(s.value)).map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority Multi-select */}
            <div className="filter-group">
              <label className="filter-label">Priority:</label>
              <select
                className="form-select"
                style={{ width: 150 }}
                value=""
                onChange={(e) => {
                  if (e.target.value && !selectedPriorities.includes(e.target.value as Priority)) {
                    setSelectedPriorities([...selectedPriorities, e.target.value as Priority]);
                    setCurrentPage(1);
                  }
                }}
              >
                <option value="">Add priority...</option>
                {PRIORITY_OPTIONS.filter((p) => !selectedPriorities.includes(p.value)).map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div className="filter-group">
              <label className="filter-label">Category:</label>
              <select
                className="form-select"
                style={{ width: 150 }}
                value={selectedCategoryId}
                onChange={(e) => {
                  setSelectedCategoryId(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee (Agent/Admin only) */}
            {user.role !== "employee" && (
              <div className="filter-group">
                <label className="filter-label">Assignee:</label>
                <select
                  className="form-select"
                  style={{ width: 150 }}
                  value={selectedAssigneeId}
                  onChange={(e) => {
                    setSelectedAssigneeId(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All assignees</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Date Range */}
            <div className="filter-group">
              <label className="filter-label">Created:</label>
              <input
                type="date"
                className="form-input"
                style={{ width: 140 }}
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="From"
              />
              <span style={{ color: "var(--text-tertiary)" }}>to</span>
              <input
                type="date"
                className="form-input"
                style={{ width: 140 }}
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="To"
              />
            </div>

            {hasActiveFilters && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={clearAllFilters}
                style={{ marginLeft: "auto" }}
              >
                Clear All
              </button>
            )}
          </div>
        )}

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="filter-chips">
            {debouncedSearch && (
              <span className="filter-chip">
                Search: "{debouncedSearch}"
                <button onClick={() => removeFilter("search")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {selectedStatuses.map((status) => (
              <span key={status} className="filter-chip">
                {STATUS_OPTIONS.find((s) => s.value === status)?.label}
                <button onClick={() => removeFilter("status", status)}>
                  <X size={14} />
                </button>
              </span>
            ))}
            {selectedPriorities.map((priority) => (
              <span key={priority} className="filter-chip">
                {PRIORITY_OPTIONS.find((p) => p.value === priority)?.label}
                <button onClick={() => removeFilter("priority", priority)}>
                  <X size={14} />
                </button>
              </span>
            ))}
            {selectedCategoryId && (
              <span className="filter-chip">
                {categories.find((c) => c.id === selectedCategoryId)?.name}
                <button onClick={() => removeFilter("category")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {selectedAssigneeId && (
              <span className="filter-chip">
                {agents.find((a) => a.id === selectedAssigneeId)?.name}
                <button onClick={() => removeFilter("assignee")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {dateFrom && (
              <span className="filter-chip">
                From: {dateFrom}
                <button onClick={() => removeFilter("dateFrom")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {dateTo && (
              <span className="filter-chip">
                To: {dateTo}
                <button onClick={() => removeFilter("dateTo")}>
                  <X size={14} />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && user.role !== "employee" && (
        <div className="card bulk-actions-bar" style={{ marginBottom: "var(--spacing-4)" }}>
          <span className="bulk-actions-count">
            {selectedIds.size} request{selectedIds.size !== 1 ? "s" : ""} selected
          </span>
          <div className="bulk-actions">
            {/* Bulk Status */}
            <div className="dropdown" style={{ position: "relative" }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkStatusOpen(!bulkStatusOpen)}
              >
                Change Status <ChevronDown size={14} />
              </button>
              {bulkStatusOpen && (
                <div className="dropdown-menu" style={{ minWidth: 150 }}>
                  {STATUS_OPTIONS.map((s) => (
                    <div
                      key={s.value}
                      className="dropdown-item"
                      onClick={() => handleBulkStatusUpdate(s.value)}
                    >
                      {s.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bulk Assign */}
            <div className="dropdown" style={{ position: "relative" }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkAssignOpen(!bulkAssignOpen)}
              >
                Assign To <ChevronDown size={14} />
              </button>
              {bulkAssignOpen && (
                <div className="dropdown-menu" style={{ minWidth: 150 }}>
                  {agents.map((a) => (
                    <div
                      key={a.id}
                      className="dropdown-item"
                      onClick={() => handleBulkAssign(a.id)}
                    >
                      {a.name}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bulk Priority */}
            <div className="dropdown" style={{ position: "relative" }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setBulkPriorityOpen(!bulkPriorityOpen)}
              >
                Change Priority <ChevronDown size={14} />
              </button>
              {bulkPriorityOpen && (
                <div className="dropdown-menu" style={{ minWidth: 150 }}>
                  {PRIORITY_OPTIONS.map((p) => (
                    <div
                      key={p.value}
                      className="dropdown-item"
                      onClick={() => handleBulkPriorityUpdate(p.value)}
                    >
                      {p.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button className="btn btn-ghost btn-sm">
              <Download size={16} />
              Export
            </button>

            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Requests Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                {user.role !== "employee" && (
                  <th className="checkbox-cell">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === requests.length && requests.length > 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                )}
                <th
                  className="sortable"
                  onClick={() => handleSort("ticket_id")}
                >
                  Ticket ID
                  {sortBy === "ticket_id" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort("title")}>
                  Title
                  {sortBy === "title" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th
                  className="sortable"
                  onClick={() => handleSort("category_name")}
                >
                  Category
                  {sortBy === "category_name" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort("status")}>
                  Status
                  {sortBy === "status" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th
                  className="sortable"
                  onClick={() => handleSort("priority")}
                >
                  Priority
                  {sortBy === "priority" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th
                  className="sortable"
                  onClick={() => handleSort("created_at")}
                >
                  Created
                  {sortBy === "created_at" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th
                  className="sortable"
                  onClick={() => handleSort("assignee_name")}
                >
                  Assignee
                  {sortBy === "assignee_name" && (
                    <span className="sort-icon">
                      {sortDesc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="actions-cell"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {user.role !== "employee" && (
                      <td className="checkbox-cell">
                        <div className="skeleton" style={{ width: 18, height: 18 }} />
                      </td>
                    )}
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text medium" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td></td>
                  </tr>
                ))
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={user.role !== "employee" ? 9 : 8}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <ClipboardList />
                      </div>
                      <h3 className="empty-state-title">No requests found</h3>
                      <p className="empty-state-text">
                        {hasActiveFilters
                          ? "Try adjusting your filters or search query"
                          : "Submit a new request to get started"}
                      </p>
                      {!hasActiveFilters && (
                        <Link
                          to="/new-request"
                          className="btn btn-primary"
                          style={{ marginTop: "var(--spacing-4)" }}
                        >
                          New Request
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                requests.map((request) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    {user.role !== "employee" && (
                      <td
                        className="checkbox-cell"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => handleSelectOne(request.id)}
                        />
                      </td>
                    )}
                    <td>
                      <span
                        style={{
                          color: "var(--color-primary-600)",
                          fontWeight: "var(--font-weight-medium)",
                        }}
                      >
                        {request.ticket_id}
                      </span>
                    </td>
                    <td>
                      <span
                        className="text-truncate"
                        style={{ maxWidth: 200, display: "block" }}
                        title={request.title}
                      >
                        {request.title}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          padding: "var(--spacing-1) var(--spacing-2)",
                          background: "var(--bg-secondary)",
                          borderRadius: "var(--radius-md)",
                          fontSize: "var(--font-size-xs)",
                        }}
                      >
                        {request.category_name}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge badge-${request.status.replace("_", "-")}`}
                      >
                        {STATUS_OPTIONS.find((s) => s.value === request.status)?.label}
                      </span>
                    </td>
                    <td>
                      <div className="priority-indicator">
                        <span className={`priority-dot ${request.priority}`} />
                        {PRIORITY_OPTIONS.find((p) => p.value === request.priority)?.label}
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      <span title={new Date(request.created_at).toLocaleString()}>
                        {formatRelativeTime(request.created_at)}
                      </span>
                    </td>
                    <td>
                      {request.assignee_name ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "var(--spacing-2)",
                          }}
                        >
                          <div className="user-avatar" style={{ width: 24, height: 24, fontSize: "var(--font-size-xs)" }}>
                            {request.assignee_name.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontSize: "var(--font-size-sm)" }}>
                            {request.assignee_name}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: "var(--text-tertiary)" }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td
                      className="actions-cell"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="dropdown" style={{ position: "relative" }}>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() =>
                            setActionMenuOpen(
                              actionMenuOpen === request.id ? null : request.id
                            )
                          }
                        >
                          <MoreVertical size={16} />
                        </button>
                        {actionMenuOpen === request.id && (
                          <div
                            className="dropdown-menu"
                            style={{ right: 0, left: "auto" }}
                          >
                            <div
                              className="dropdown-item"
                              onClick={() => {
                                navigate(`/requests/${request.id}`);
                                setActionMenuOpen(null);
                              }}
                            >
                              <Eye size={14} />
                              View Details
                            </div>
                            {user.role !== "employee" && (
                              <div
                                className="dropdown-item"
                                onClick={() => {
                                  navigate(`/requests/${request.id}?edit=true`);
                                  setActionMenuOpen(null);
                                }}
                              >
                                <Edit2 size={14} />
                                Edit
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && requests.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              <span>Showing {startItem}-{endItem} of {totalCount} requests</span>
              <select
                className="form-select"
                style={{ width: 80, marginLeft: "var(--spacing-3)", padding: "var(--spacing-1) var(--spacing-2)" }}
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                title="First page"
              >
                <ChevronsLeft size={16} />
              </button>
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                title="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              {getPageNumbers().map((page, index) =>
                typeof page === "number" ? (
                  <button
                    key={index}
                    className={`pagination-btn ${currentPage === page ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ) : (
                  <span
                    key={index}
                    style={{
                      padding: "0 var(--spacing-2)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    {page}
                  </span>
                )
              )}

              <button
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                title="Next page"
              >
                <ChevronRight size={16} />
              </button>
              <button
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
                title="Last page"
              >
                <ChevronsRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
