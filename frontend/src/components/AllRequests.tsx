import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  MoreHorizontal,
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
  Category,
  RequestFilters,
  RequestStatus,
  Priority,
  PaginatedResponse,
} from "../types";

interface AllRequestsProps {
  user: User;
}

const statusOptions: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const priorityOptions: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const pageSizeOptions = [10, 25, 50, 100];

export default function AllRequests({ user }: AllRequestsProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState<PaginatedResponse<ServiceRequest> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [filters, setFilters] = useState<RequestFilters>({
    status: searchParams.get("status")?.split(",").filter(Boolean) as RequestStatus[] || [],
    priority: searchParams.get("priority")?.split(",").filter(Boolean) as Priority[] || [],
    category_id: searchParams.get("category") || undefined,
    assignee_id: searchParams.get("assignee") || undefined,
    page: parseInt(searchParams.get("page") || "1"),
    page_size: parseInt(searchParams.get("pageSize") || "25"),
    sort_by: searchParams.get("sortBy") || "created_at",
    sort_desc: searchParams.get("sortDesc") !== "false",
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Fetch data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getRequests(
        {
          ...filters,
          search: searchTerm || undefined,
        },
        user.id,
        user.role
      );
      setData(result);
    } catch (error) {
      console.error("Failed to fetch requests:", error);
    } finally {
      setIsLoading(false);
    }
  }, [filters, searchTerm, user.id, user.role]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Load categories and agents
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [cats, agentsData] = await Promise.all([
          getCategories(),
          getAgents(),
        ]);
        setCategories(cats);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to load filter options:", error);
      }
    };
    loadOptions();
  }, []);

  // Update URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchTerm) params.set("search", searchTerm);
    if (filters.status?.length) params.set("status", filters.status.join(","));
    if (filters.priority?.length) params.set("priority", filters.priority.join(","));
    if (filters.category_id) params.set("category", filters.category_id);
    if (filters.assignee_id) params.set("assignee", filters.assignee_id);
    if (filters.page !== 1) params.set("page", String(filters.page));
    if (filters.page_size !== 25) params.set("pageSize", String(filters.page_size));
    if (filters.sort_by !== "created_at") params.set("sortBy", filters.sort_by || "");
    if (!filters.sort_desc) params.set("sortDesc", "false");
    setSearchParams(params, { replace: true });
  }, [filters, searchTerm, setSearchParams]);

  const handleSort = (column: string) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: column,
      sort_desc: prev.sort_by === column ? !prev.sort_desc : true,
    }));
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
    setSelectedIds(new Set());
  };

  const handleSelectAll = () => {
    if (!data) return;
    if (selectedIds.size === data.items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.items.map((r) => r.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkStatus = async (status: RequestStatus) => {
    if (selectedIds.size === 0) return;
    setBulkActionLoading(true);
    try {
      await bulkUpdateStatus(
        { request_ids: Array.from(selectedIds), status },
        user.id
      );
      fetchData();
      setSelectedIds(new Set());
      setShowBulkActions(false);
    } catch (error) {
      console.error("Bulk status update failed:", error);
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkAssign = async (assigneeId: string) => {
    if (selectedIds.size === 0) return;
    setBulkActionLoading(true);
    try {
      await bulkAssign(
        { request_ids: Array.from(selectedIds), assignee_id: assigneeId },
        user.id
      );
      fetchData();
      setSelectedIds(new Set());
      setShowBulkActions(false);
    } catch (error) {
      console.error("Bulk assign failed:", error);
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkPriority = async (priority: Priority) => {
    if (selectedIds.size === 0) return;
    setBulkActionLoading(true);
    try {
      await bulkUpdatePriority(
        { request_ids: Array.from(selectedIds), priority },
        user.id
      );
      fetchData();
      setSelectedIds(new Set());
      setShowBulkActions(false);
    } catch (error) {
      console.error("Bulk priority update failed:", error);
    } finally {
      setBulkActionLoading(false);
    }
  };

  const clearFilter = (type: string, value?: string) => {
    setFilters((prev) => {
      const newFilters = { ...prev, page: 1 };
      if (type === "status" && value) {
        newFilters.status = prev.status?.filter((s) => s !== value);
      } else if (type === "priority" && value) {
        newFilters.priority = prev.priority?.filter((p) => p !== value);
      } else if (type === "category") {
        newFilters.category_id = undefined;
      } else if (type === "assignee") {
        newFilters.assignee_id = undefined;
      } else if (type === "search") {
        setSearchTerm("");
      }
      return newFilters;
    });
  };

  const clearAllFilters = () => {
    setSearchTerm("");
    setFilters({
      status: [],
      priority: [],
      page: 1,
      page_size: 25,
      sort_by: "created_at",
      sort_desc: true,
    });
  };

  const hasActiveFilters =
    searchTerm ||
    (filters.status?.length || 0) > 0 ||
    (filters.priority?.length || 0) > 0 ||
    filters.category_id ||
    filters.assignee_id;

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

  const statusLabels: Record<string, string> = {
    new: "New",
    open: "Open",
    in_progress: "In Progress",
    pending: "Pending",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
  };

  const priorityLabels: Record<string, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  };

  return (
    <div>
      {/* Search and Filter Bar */}
      <div className="card mb-6">
        <div className="filter-panel">
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={18}
              style={{
                position: "absolute",
                left: "var(--spacing-3)",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-tertiary)",
              }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Search by ticket ID, title, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: "var(--spacing-10)" }}
            />
          </div>

          <button
            className={`btn ${showFilters ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={18} />
            Filters
            {hasActiveFilters && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  background: showFilters ? "white" : "var(--color-primary-500)",
                  borderRadius: "50%",
                }}
              />
            )}
          </button>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div
            style={{
              padding: "var(--spacing-4)",
              borderBottom: "1px solid var(--border-light)",
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "var(--spacing-4)",
            }}
          >
            <div>
              <label className="form-label">Status</label>
              <select
                className="form-select"
                multiple
                value={filters.status || []}
                onChange={(e) => {
                  const values = Array.from(
                    e.target.selectedOptions,
                    (opt) => opt.value as RequestStatus
                  );
                  setFilters({ ...filters, status: values, page: 1 });
                }}
                style={{ minHeight: 100 }}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                multiple
                value={filters.priority || []}
                onChange={(e) => {
                  const values = Array.from(
                    e.target.selectedOptions,
                    (opt) => opt.value as Priority
                  );
                  setFilters({ ...filters, priority: values, page: 1 });
                }}
                style={{ minHeight: 100 }}
              >
                {priorityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={filters.category_id || ""}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    category_id: e.target.value || undefined,
                    page: 1,
                  })
                }
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {(user.role === "agent" || user.role === "admin") && (
              <div>
                <label className="form-label">Assignee</label>
                <select
                  className="form-select"
                  value={filters.assignee_id || ""}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      assignee_id: e.target.value || undefined,
                      page: 1,
                    })
                  }
                >
                  <option value="">All Assignees</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="filter-chips">
            {searchTerm && (
              <span className="filter-chip">
                Search: {searchTerm}
                <button onClick={() => clearFilter("search")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {filters.status?.map((s) => (
              <span key={s} className="filter-chip">
                Status: {statusLabels[s]}
                <button onClick={() => clearFilter("status", s)}>
                  <X size={14} />
                </button>
              </span>
            ))}
            {filters.priority?.map((p) => (
              <span key={p} className="filter-chip">
                Priority: {priorityLabels[p]}
                <button onClick={() => clearFilter("priority", p)}>
                  <X size={14} />
                </button>
              </span>
            ))}
            {filters.category_id && (
              <span className="filter-chip">
                Category: {categories.find((c) => c.id === filters.category_id)?.name}
                <button onClick={() => clearFilter("category")}>
                  <X size={14} />
                </button>
              </span>
            )}
            {filters.assignee_id && (
              <span className="filter-chip">
                Assignee: {agents.find((a) => a.id === filters.assignee_id)?.name}
                <button onClick={() => clearFilter("assignee")}>
                  <X size={14} />
                </button>
              </span>
            )}
            <button
              className="btn btn-ghost btn-sm"
              onClick={clearAllFilters}
              style={{ marginLeft: "auto" }}
            >
              Clear All
            </button>
          </div>
        )}

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (user.role === "agent" || user.role === "admin") && (
          <div className="bulk-actions-bar">
            <span className="bulk-actions-count">
              {selectedIds.size} item{selectedIds.size !== 1 && "s"} selected
            </span>
            <div className="bulk-actions">
              <div className="dropdown">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBulkActions(!showBulkActions)}
                  disabled={bulkActionLoading}
                >
                  Change Status
                  <ChevronDown size={16} />
                </button>
                {showBulkActions && (
                  <div className="dropdown-menu" style={{ left: 0, right: "auto" }}>
                    {statusOptions.map((opt) => (
                      <div
                        key={opt.value}
                        className="dropdown-item"
                        onClick={() => handleBulkStatus(opt.value)}
                      >
                        {opt.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <select
                className="form-select"
                style={{ width: "auto", padding: "var(--spacing-2) var(--spacing-3)" }}
                onChange={(e) => e.target.value && handleBulkAssign(e.target.value)}
                disabled={bulkActionLoading}
                defaultValue=""
              >
                <option value="" disabled>
                  Assign To...
                </option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>

              <select
                className="form-select"
                style={{ width: "auto", padding: "var(--spacing-2) var(--spacing-3)" }}
                onChange={(e) => e.target.value && handleBulkPriority(e.target.value as Priority)}
                disabled={bulkActionLoading}
                defaultValue=""
              >
                <option value="" disabled>
                  Set Priority...
                </option>
                {priorityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                {(user.role === "agent" || user.role === "admin") && (
                  <th className="checkbox-cell">
                    <input
                      type="checkbox"
                      checked={data?.items.length ? selectedIds.size === data.items.length : false}
                      onChange={handleSelectAll}
                    />
                  </th>
                )}
                <th className="sortable" onClick={() => handleSort("ticket_id")}>
                  Ticket ID
                  {filters.sort_by === "ticket_id" && (
                    <span className="sort-icon">
                      {filters.sort_desc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort("title")}>
                  Title
                  {filters.sort_by === "title" && (
                    <span className="sort-icon">
                      {filters.sort_desc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th>Category</th>
                <th className="sortable" onClick={() => handleSort("status")}>
                  Status
                  {filters.sort_by === "status" && (
                    <span className="sort-icon">
                      {filters.sort_desc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort("priority")}>
                  Priority
                  {filters.sort_by === "priority" && (
                    <span className="sort-icon">
                      {filters.sort_desc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th className="sortable" onClick={() => handleSort("created_at")}>
                  Created
                  {filters.sort_by === "created_at" && (
                    <span className="sort-icon">
                      {filters.sort_desc ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                    </span>
                  )}
                </th>
                <th>Assignee</th>
                <th className="actions-cell"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={user.role === "employee" ? 8 : 9}>
                      <div className="skeleton skeleton-text" />
                    </td>
                  </tr>
                ))
              ) : data?.items.length === 0 ? (
                <tr>
                  <td colSpan={user.role === "employee" ? 8 : 9}>
                    <div className="empty-state" style={{ padding: "var(--spacing-12)" }}>
                      <div className="empty-state-icon">
                        <ClipboardList />
                      </div>
                      <h3 className="empty-state-title">No requests found</h3>
                      <p className="empty-state-text">
                        {hasActiveFilters
                          ? "Try adjusting your filters to find what you're looking for."
                          : "No requests have been submitted yet."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                data?.items.map((request) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={(e) => {
                      if ((e.target as HTMLElement).tagName !== "INPUT") {
                        navigate(`/requests/${request.id}`);
                      }
                    }}
                  >
                    {(user.role === "agent" || user.role === "admin") && (
                      <td className="checkbox-cell" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => handleSelectOne(request.id)}
                        />
                      </td>
                    )}
                    <td>
                      <span
                        style={{ color: "var(--color-primary-600)", fontWeight: 500 }}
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
                        {statusLabels[request.status]}
                      </span>
                    </td>
                    <td>
                      <div className="priority-indicator">
                        <span className={`priority-dot ${request.priority}`} />
                        {priorityLabels[request.priority]}
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      <span title={new Date(request.created_at).toLocaleString()}>
                        {formatRelativeTime(request.created_at)}
                      </span>
                    </td>
                    <td>
                      {request.assignee_name || (
                        <span style={{ color: "var(--text-tertiary)" }}>Unassigned</span>
                      )}
                    </td>
                    <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-icon btn-sm">
                        <MoreHorizontal size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.total > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {(filters.page! - 1) * filters.page_size! + 1} -{" "}
              {Math.min(filters.page! * filters.page_size!, data.total)} of {data.total}{" "}
              requests
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
              <select
                className="form-select"
                value={filters.page_size}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    page_size: parseInt(e.target.value),
                    page: 1,
                  })
                }
                style={{ width: "auto" }}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>

              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(1)}
                  disabled={filters.page === 1}
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(filters.page! - 1)}
                  disabled={filters.page === 1}
                >
                  <ChevronLeft size={16} />
                </button>

                {Array.from({ length: Math.min(5, data.total_pages) }, (_, i) => {
                  let pageNum;
                  if (data.total_pages <= 5) {
                    pageNum = i + 1;
                  } else if (filters.page! <= 3) {
                    pageNum = i + 1;
                  } else if (filters.page! >= data.total_pages - 2) {
                    pageNum = data.total_pages - 4 + i;
                  } else {
                    pageNum = filters.page! - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${filters.page === pageNum ? "active" : ""}`}
                      onClick={() => handlePageChange(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(filters.page! + 1)}
                  disabled={filters.page === data.total_pages}
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(data.total_pages)}
                  disabled={filters.page === data.total_pages}
                >
                  <ChevronsRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
