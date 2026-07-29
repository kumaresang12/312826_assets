import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
  Plus,
  FileText,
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
  RequestEnriched,
  Category,
  RequestStatus,
  Priority,
  PaginationMeta,
} from "../types";

interface AllRequestsProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function AllRequests({ user }: AllRequestsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<RequestEnriched[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Filter state
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState<RequestStatus[]>(
    (searchParams.get("status")?.split(",") as RequestStatus[]) || []
  );
  const [priorityFilter, setPriorityFilter] = useState<Priority[]>(
    (searchParams.get("priority")?.split(",") as Priority[]) || []
  );
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get("category") || "");
  const [assigneeFilter, setAssigneeFilter] = useState(searchParams.get("assignee") || "");
  const [dateFrom, setDateFrom] = useState(searchParams.get("date_from") || "");
  const [dateTo, setDateTo] = useState(searchParams.get("date_to") || "");

  // Sort state
  const [sortBy, setSortBy] = useState(searchParams.get("sort_by") || "created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    (searchParams.get("sort_order") as "asc" | "desc") || "desc"
  );

  // Pagination state
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const [pageSize, setPageSize] = useState(Number(searchParams.get("page_size")) || 25);

  const canBulkEdit = user.role === "agent" || user.role === "admin";

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [categoriesData, agentsData] = await Promise.all([
          getCategories(),
          user.role === "admin" || user.role === "agent" ? getAgents() : Promise.resolve([]),
        ]);
        setCategories(categoriesData);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to fetch filter data:", error);
      }
    };

    fetchInitialData();
  }, [user.role]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Parameters<typeof getRequests>[0] = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      };

      // For employees, only show their own requests
      if (user.role === "employee") {
        filters.requester_id = user.id;
      }

      if (search) filters.search = search;
      if (statusFilter.length > 0) filters.status = statusFilter;
      if (priorityFilter.length > 0) filters.priority = priorityFilter;
      if (categoryFilter) filters.category_id = categoryFilter;
      if (assigneeFilter) filters.assignee_id = assigneeFilter;
      if (dateFrom) filters.date_from = dateFrom;
      if (dateTo) filters.date_to = dateTo;

      const response = await getRequests(filters);
      setRequests(response.data);
      setPagination(response.meta || null);
    } catch (error) {
      console.error("Failed to fetch requests:", error);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortBy, sortOrder, search, statusFilter, priorityFilter, categoryFilter, assigneeFilter, dateFrom, dateTo, user]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Update URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter.length > 0) params.set("status", statusFilter.join(","));
    if (priorityFilter.length > 0) params.set("priority", priorityFilter.join(","));
    if (categoryFilter) params.set("category", categoryFilter);
    if (assigneeFilter) params.set("assignee", assigneeFilter);
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    if (page > 1) params.set("page", String(page));
    if (pageSize !== 25) params.set("page_size", String(pageSize));
    if (sortBy !== "created_at") params.set("sort_by", sortBy);
    if (sortOrder !== "desc") params.set("sort_order", sortOrder);
    setSearchParams(params);
  }, [search, statusFilter, priorityFilter, categoryFilter, assigneeFilter, dateFrom, dateTo, page, pageSize, sortBy, sortOrder, setSearchParams]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === requests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(requests.map((r) => r.id));
    }
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = async (status: RequestStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdateStatus(selectedIds, status, user.id);
      setSelectedIds([]);
      setShowBulkActions(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk status update failed:", error);
    }
  };

  const handleBulkAssign = async (assigneeId: string | null) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkAssign(selectedIds, assigneeId, user.id);
      setSelectedIds([]);
      setShowBulkActions(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk assign failed:", error);
    }
  };

  const handleBulkPriority = async (priority: Priority) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkUpdatePriority(selectedIds, priority, user.id);
      setSelectedIds([]);
      setShowBulkActions(false);
      fetchRequests();
    } catch (error) {
      console.error("Bulk priority update failed:", error);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter([]);
    setPriorityFilter([]);
    setCategoryFilter("");
    setAssigneeFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasActiveFilters =
    search ||
    statusFilter.length > 0 ||
    priorityFilter.length > 0 ||
    categoryFilter ||
    assigneeFilter ||
    dateFrom ||
    dateTo;

  const totalPages = pagination?.total_pages || 1;

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return null;
    return sortOrder === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Requests</h1>
          <p className="page-subtitle">
            {pagination ? `${pagination.total_count} total requests` : "Loading..."}
          </p>
        </div>
        <div className="page-actions">
          <Link to="/new-request" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      <div className="card">
        {/* Search and Filter Bar */}
        <div className="filters-bar">
          <div className="search-bar">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search by ticket ID, title, or description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <button
            className={`btn btn-secondary ${showFilters ? "btn-primary" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            Filters
            {hasActiveFilters && (
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "var(--color-primary-500)",
                  marginLeft: 4,
                }}
              />
            )}
          </button>

          {hasActiveFilters && (
            <button className="btn btn-ghost" onClick={clearFilters}>
              <X size={16} />
              Clear
            </button>
          )}

          {canBulkEdit && selectedIds.length > 0 && (
            <div style={{ marginLeft: "auto", display: "flex", gap: "var(--spacing-2)" }}>
              <span className="text-sm text-muted" style={{ alignSelf: "center" }}>
                {selectedIds.length} selected
              </span>
              <div className="dropdown">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowBulkActions(!showBulkActions)}
                >
                  Bulk Actions
                  <ChevronDown size={14} />
                </button>
                {showBulkActions && (
                  <div className="dropdown-menu" style={{ width: 200 }}>
                    <div className="dropdown-item" style={{ fontWeight: 500, pointerEvents: "none" }}>
                      Change Status
                    </div>
                    {STATUS_OPTIONS.slice(0, 4).map((status) => (
                      <div
                        key={status.value}
                        className="dropdown-item"
                        onClick={() => handleBulkStatus(status.value)}
                      >
                        {status.label}
                      </div>
                    ))}
                    <div className="dropdown-divider" />
                    <div className="dropdown-item" style={{ fontWeight: 500, pointerEvents: "none" }}>
                      Change Priority
                    </div>
                    {PRIORITY_OPTIONS.map((priority) => (
                      <div
                        key={priority.value}
                        className="dropdown-item"
                        onClick={() => handleBulkPriority(priority.value)}
                      >
                        {priority.label}
                      </div>
                    ))}
                    <div className="dropdown-divider" />
                    <div className="dropdown-item" style={{ fontWeight: 500, pointerEvents: "none" }}>
                      Assign To
                    </div>
                    <div
                      className="dropdown-item"
                      onClick={() => handleBulkAssign(null)}
                    >
                      Unassigned
                    </div>
                    {agents.slice(0, 5).map((agent) => (
                      <div
                        key={agent.id}
                        className="dropdown-item"
                        onClick={() => handleBulkAssign(agent.id)}
                      >
                        {agent.first_name} {agent.last_name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div
            className="filters-bar"
            style={{ borderTop: "none", paddingTop: 0, flexWrap: "wrap" }}
          >
            <div className="filter-group">
              <label className="filter-label">Status:</label>
              <select
                className="filter-select"
                value=""
                onChange={(e) => {
                  const val = e.target.value as RequestStatus;
                  if (val && !statusFilter.includes(val)) {
                    setStatusFilter([...statusFilter, val]);
                    setPage(1);
                  }
                }}
              >
                <option value="">Add status...</option>
                {STATUS_OPTIONS.filter((s) => !statusFilter.includes(s.value)).map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Priority:</label>
              <select
                className="filter-select"
                value=""
                onChange={(e) => {
                  const val = e.target.value as Priority;
                  if (val && !priorityFilter.includes(val)) {
                    setPriorityFilter([...priorityFilter, val]);
                    setPage(1);
                  }
                }}
              >
                <option value="">Add priority...</option>
                {PRIORITY_OPTIONS.filter((p) => !priorityFilter.includes(p.value)).map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Category:</label>
              <select
                className="filter-select"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {(user.role === "agent" || user.role === "admin") && (
              <div className="filter-group">
                <label className="filter-label">Assignee:</label>
                <select
                  className="filter-select"
                  value={assigneeFilter}
                  onChange={(e) => {
                    setAssigneeFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Assignees</option>
                  <option value="unassigned">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.first_name} {a.last_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="filter-group">
              <label className="filter-label">From:</label>
              <input
                type="date"
                className="filter-select"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">To:</label>
              <input
                type="date"
                className="filter-select"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {(statusFilter.length > 0 || priorityFilter.length > 0) && (
              <div className="filter-chips" style={{ width: "100%", marginTop: "var(--spacing-2)" }}>
                {statusFilter.map((s) => (
                  <span key={s} className="filter-chip">
                    {STATUS_LABELS[s]}
                    <X
                      size={14}
                      className="filter-chip-remove"
                      onClick={() => {
                        setStatusFilter(statusFilter.filter((x) => x !== s));
                        setPage(1);
                      }}
                    />
                  </span>
                ))}
                {priorityFilter.map((p) => (
                  <span key={p} className="filter-chip">
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                    <X
                      size={14}
                      className="filter-chip-remove"
                      onClick={() => {
                        setPriorityFilter(priorityFilter.filter((x) => x !== p));
                        setPage(1);
                      }}
                    />
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Table */}
        <div className="table-container">
          {loading ? (
            <div className="loading-overlay" style={{ position: "relative", minHeight: 300 }}>
              <div className="loading-spinner" />
            </div>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <FileText size={48} />
              <p className="empty-state-title">No requests found</p>
              <p className="empty-state-text">
                {hasActiveFilters
                  ? "Try adjusting your filters"
                  : "Create your first service request to get started"}
              </p>
              {!hasActiveFilters && (
                <Link to="/new-request" className="btn btn-primary">
                  <Plus size={18} />
                  New Request
                </Link>
              )}
            </div>
          ) : (
            <table className="table table-sortable">
              <thead>
                <tr>
                  {canBulkEdit && (
                    <th style={{ width: 40 }}>
                      <input
                        type="checkbox"
                        className="checkbox"
                        checked={selectedIds.length === requests.length && requests.length > 0}
                        onChange={handleSelectAll}
                      />
                    </th>
                  )}
                  <th style={{ width: 120 }} onClick={() => handleSort("ticket_id")}>
                    Ticket ID <SortIcon column="ticket_id" />
                  </th>
                  <th onClick={() => handleSort("title")}>
                    Title <SortIcon column="title" />
                  </th>
                  <th style={{ width: 150 }} onClick={() => handleSort("requester_id")}>
                    Requester <SortIcon column="requester_id" />
                  </th>
                  <th style={{ width: 150 }} onClick={() => handleSort("category_id")}>
                    Category <SortIcon column="category_id" />
                  </th>
                  <th style={{ width: 100 }} onClick={() => handleSort("priority")}>
                    Priority <SortIcon column="priority" />
                  </th>
                  <th style={{ width: 120 }} onClick={() => handleSort("status")}>
                    Status <SortIcon column="status" />
                  </th>
                  <th style={{ width: 150 }} onClick={() => handleSort("assignee_id")}>
                    Assignee <SortIcon column="assignee_id" />
                  </th>
                  <th style={{ width: 140 }} onClick={() => handleSort("created_at")}>
                    Created <SortIcon column="created_at" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    {canBulkEdit && (
                      <td>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={selectedIds.includes(request.id)}
                          onChange={() => handleSelect(request.id)}
                        />
                      </td>
                    )}
                    <td>
                      <Link to={`/requests/${request.id}`} className="table-link">
                        {request.ticket_id}
                      </Link>
                    </td>
                    <td className="truncate" style={{ maxWidth: 250 }}>
                      <Link
                        to={`/requests/${request.id}`}
                        style={{ color: "inherit", textDecoration: "none" }}
                      >
                        {request.title}
                      </Link>
                    </td>
                    <td>
                      {request.requester
                        ? `${request.requester.first_name} ${request.requester.last_name}`
                        : "-"}
                    </td>
                    <td>{request.category?.name || "-"}</td>
                    <td>
                      <span className={`badge badge-priority-${request.priority}`}>
                        {request.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-status-${request.status}`}>
                        {STATUS_LABELS[request.status]}
                      </span>
                    </td>
                    <td>
                      {request.assignee
                        ? `${request.assignee.first_name} ${request.assignee.last_name}`
                        : "Unassigned"}
                    </td>
                    <td className="text-sm text-muted">{formatDate(request.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.total_count > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {(page - 1) * pageSize + 1}-
              {Math.min(page * pageSize, pagination.total_count)} of {pagination.total_count} results
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
              <div className="filter-group">
                <label className="filter-label">Per page:</label>
                <select
                  className="filter-select"
                  style={{ minWidth: 70 }}
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                  title="First page"
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  title="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? "active" : ""}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                  title="Next page"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(totalPages)}
                  title="Last page"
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
