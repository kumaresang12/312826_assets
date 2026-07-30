import { useState, useEffect, useMemo } from "react";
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
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  getRequests,
  getCategories,
  getAgents,
  bulkUpdateRequests,
  deleteRequest,
} from "../api-client";
import {
  Request,
  CategoryWithChildren,
  User,
  RequestStatus,
  RequestPriority,
} from "../types";

interface RequestsListProps {
  user: User;
  myRequestsOnly?: boolean;
}

const STATUS_OPTIONS: { value: RequestStatus | ""; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const PRIORITY_OPTIONS: { value: RequestPriority | ""; label: string }[] = [
  { value: "", label: "All Priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function RequestsList({ user, myRequestsOnly = false }: RequestsListProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<Request[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showBulkAssign, setShowBulkAssign] = useState(false);

  // Filters from URL params
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const priority = searchParams.get("priority") || "";
  const categoryId = searchParams.get("category") || "";
  const assigneeId = searchParams.get("assignee") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);
  const sortBy = searchParams.get("sortBy") || "created_at";
  const sortOrder = searchParams.get("sortOrder") || "desc";

  useEffect(() => {
    loadCategories();
    loadAgents();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [search, status, priority, categoryId, assigneeId, page, pageSize, sortBy, sortOrder, user.id, myRequestsOnly]);

  const loadCategories = async () => {
    try {
      const data = await getCategories(true);
      setCategories(data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await getAgents();
      setAgents(data);
    } catch (error) {
      console.error("Failed to load agents:", error);
    }
  };

  const loadRequests = async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
        user_id: user.id,
        user_role: user.role,
      };

      if (search) params.search = search;
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (categoryId) params.category_id = categoryId;

      if (myRequestsOnly) {
        params.requester_id = user.id;
      } else if (assigneeId === "me") {
        params.assignee_id = user.id;
      } else if (assigneeId === "unassigned") {
        params.assignee_id = "unassigned";
      } else if (assigneeId) {
        params.assignee_id = assigneeId;
      }

      const response = await getRequests(params as any);
      setRequests(response.items);
      setTotalCount(response.total);
      setTotalPages(response.total_pages);
      setSelectedIds(new Set());
    } catch (error) {
      console.error("Failed to load requests:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateParam = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    // Reset to page 1 when filters change (except for page change)
    if (key !== "page") {
      newParams.set("page", "1");
    }
    setSearchParams(newParams);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      updateParam("sortOrder", sortOrder === "asc" ? "desc" : "asc");
    } else {
      const newParams = new URLSearchParams(searchParams);
      newParams.set("sortBy", column);
      newParams.set("sortOrder", "desc");
      setSearchParams(newParams);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)));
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

  const handleBulkStatusChange = async (newStatus: RequestStatus) => {
    if (selectedIds.size === 0) return;
    try {
      await bulkUpdateRequests(
        { request_ids: Array.from(selectedIds), status: newStatus },
        user.id
      );
      loadRequests();
      setShowBulkActions(false);
    } catch (error) {
      console.error("Failed to bulk update:", error);
    }
  };

  const handleBulkAssign = async (agentId: string) => {
    if (selectedIds.size === 0) return;
    try {
      await bulkUpdateRequests(
        { request_ids: Array.from(selectedIds), assignee_id: agentId },
        user.id
      );
      loadRequests();
      setShowBulkActions(false);
    } catch (error) {
      console.error("Failed to bulk assign:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this request?")) return;
    try {
      await deleteRequest(id);
      loadRequests();
    } catch (error) {
      console.error("Failed to delete request:", error);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getSortIcon = (column: string) => {
    if (sortBy !== column) return null;
    return sortOrder === "asc" ? (
      <ChevronUp size={14} />
    ) : (
      <ChevronDown size={14} />
    );
  };

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (page <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (page >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", page - 1, page, page + 1, "...", totalPages);
      }
    }

    return pages;
  }, [page, totalPages]);

  const startRecord = (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, totalCount);

  return (
    <div>
      {/* Filters */}
      <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
        <div className="card-body" style={{ padding: "var(--spacing-4)" }}>
          <div className="filters-bar">
            <div className="search-input-wrapper">
              <Search />
              <input
                type="text"
                className="form-input"
                placeholder="Search tickets..."
                value={search}
                onChange={(e) => updateParam("search", e.target.value)}
              />
            </div>

            <select
              className="form-select filter-select"
              value={status}
              onChange={(e) => updateParam("status", e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="form-select filter-select"
              value={priority}
              onChange={(e) => updateParam("priority", e.target.value)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="form-select filter-select"
              value={categoryId}
              onChange={(e) => updateParam("category", e.target.value)}
            >
              <option value="">All Categories</option>
              {categories
                .filter((c) => !c.parent_id)
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
            </select>

            {!myRequestsOnly && (user.role === "agent" || user.role === "admin") && (
              <select
                className="form-select filter-select"
                value={assigneeId}
                onChange={(e) => updateParam("assignee", e.target.value)}
              >
                <option value="">All Assignees</option>
                <option value="me">Assigned to Me</option>
                <option value="unassigned">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.first_name} {agent.last_name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (user.role === "agent" || user.role === "admin") && (
        <div
          className="card"
          style={{
            marginBottom: "var(--spacing-4)",
            background: "var(--color-primary-50)",
            borderColor: "var(--color-primary-200)",
          }}
        >
          <div
            className="card-body"
            style={{
              padding: "var(--spacing-3) var(--spacing-4)",
              display: "flex",
              alignItems: "center",
              gap: "var(--spacing-4)",
            }}
          >
            <span style={{ fontWeight: "var(--font-weight-medium)" }}>
              {selectedIds.size} selected
            </span>

            <div style={{ display: "flex", gap: "var(--spacing-2)" }}>
              <div className="dropdown">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBulkActions(!showBulkActions)}
                >
                  Change Status
                  <ChevronDown size={14} />
                </button>
                {showBulkActions && (
                  <>
                    <div
                      style={{ position: "fixed", inset: 0 }}
                      onClick={() => setShowBulkActions(false)}
                    />
                    <div className="dropdown-menu">
                      {STATUS_OPTIONS.filter((s) => s.value).map((opt) => (
                        <button
                          key={opt.value}
                          className="dropdown-item"
                          onClick={() => handleBulkStatusChange(opt.value as RequestStatus)}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="dropdown">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBulkAssign(!showBulkAssign)}
                >
                  <UserPlus size={14} />
                  Assign
                </button>
                {showBulkAssign && (
                  <>
                    <div
                      style={{ position: "fixed", inset: 0 }}
                      onClick={() => setShowBulkAssign(false)}
                    />
                    <div className="dropdown-menu">
                      {agents.map((agent) => (
                        <button
                          key={agent.id}
                          className="dropdown-item"
                          onClick={() => handleBulkAssign(agent.id)}
                        >
                          {agent.first_name} {agent.last_name}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="table-container">
          {isLoading ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "var(--spacing-12)",
              }}
            >
              <div className="loading-spinner" />
            </div>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Filter />
              </div>
              <div className="empty-state-title">No requests found</div>
              <div className="empty-state-description">
                {search || status || priority || categoryId
                  ? "Try adjusting your filters"
                  : "No requests have been submitted yet"}
              </div>
              <Link to="/new-request" className="btn btn-primary">
                Create New Request
              </Link>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  {(user.role === "agent" || user.role === "admin") && (
                    <th style={{ width: 40 }}>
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
                    style={{ width: 140 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      Ticket ID {getSortIcon("ticket_id")}
                    </div>
                  </th>
                  <th className="sortable" onClick={() => handleSort("title")}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      Title {getSortIcon("title")}
                    </div>
                  </th>
                  {!myRequestsOnly && (
                    <th
                      className="sortable"
                      onClick={() => handleSort("requester")}
                      style={{ width: 150 }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        Requester {getSortIcon("requester")}
                      </div>
                    </th>
                  )}
                  <th style={{ width: 120 }}>Category</th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("priority")}
                    style={{ width: 100 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      Priority {getSortIcon("priority")}
                    </div>
                  </th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("status")}
                    style={{ width: 120 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      Status {getSortIcon("status")}
                    </div>
                  </th>
                  <th style={{ width: 150 }}>Assignee</th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("created_at")}
                    style={{ width: 120 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      Created {getSortIcon("created_at")}
                    </div>
                  </th>
                  <th style={{ width: 100 }}>SLA</th>
                  {user.role === "admin" && <th style={{ width: 60 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    {(user.role === "agent" || user.role === "admin") && (
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => handleSelectOne(request.id)}
                        />
                      </td>
                    )}
                    <td>
                      <Link to={`/requests/${request.id}`} className="table-link">
                        {request.ticket_id}
                      </Link>
                    </td>
                    <td
                      style={{
                        maxWidth: 300,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {request.title}
                    </td>
                    {!myRequestsOnly && (
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                          <div className="avatar avatar-sm">
                            {request.requester_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </div>
                          <span>{request.requester_name}</span>
                        </div>
                      </td>
                    )}
                    <td>
                      <span className="badge badge-gray">{request.category_name}</span>
                    </td>
                    <td>
                      <span className={`badge badge-priority-${request.priority}`}>
                        {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-status-${request.status}`}>
                        {STATUS_LABELS[request.status] || request.status}
                      </span>
                    </td>
                    <td>
                      {request.assignee_name ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                          <div className="avatar avatar-sm">
                            {request.assignee_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </div>
                          <span>{request.assignee_name}</span>
                        </div>
                      ) : (
                        <span style={{ color: "var(--color-gray-400)" }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatTime(request.created_at)}</td>
                    <td>
                      {request.sla_info ? (
                        <span className={`badge badge-sla-${request.sla_info.resolution_status}`}>
                          {request.sla_info.resolution_status === "on_track"
                            ? "On Track"
                            : request.sla_info.resolution_status === "at_risk"
                            ? "At Risk"
                            : request.sla_info.resolution_status === "breached"
                            ? "Breached"
                            : "Met"}
                        </span>
                      ) : (
                        <span style={{ color: "var(--color-gray-400)" }}>-</span>
                      )}
                    </td>
                    {user.role === "admin" && (
                      <td>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => handleDelete(request.id)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {requests.length > 0 && (
          <div className="card-footer">
            <div className="pagination">
              <div className="pagination-info">
                Showing {startRecord} to {endRecord} of {totalCount} requests
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
                <select
                  className="form-select"
                  value={pageSize}
                  onChange={(e) => updateParam("pageSize", e.target.value)}
                  style={{ width: 100 }}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size} / page
                    </option>
                  ))}
                </select>

                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    onClick={() => updateParam("page", "1")}
                    disabled={page === 1}
                  >
                    <ChevronsLeft size={16} />
                  </button>
                  <button
                    className="pagination-btn"
                    onClick={() => updateParam("page", String(page - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {pageNumbers.map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        style={{ padding: "0 var(--spacing-2)", color: "var(--color-gray-400)" }}
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={p}
                        className={`pagination-btn ${page === p ? "active" : ""}`}
                        onClick={() => updateParam("page", String(p))}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    className="pagination-btn"
                    onClick={() => updateParam("page", String(page + 1))}
                    disabled={page >= totalPages}
                  >
                    <ChevronRight size={16} />
                  </button>
                  <button
                    className="pagination-btn"
                    onClick={() => updateParam("page", String(totalPages))}
                    disabled={page >= totalPages}
                  >
                    <ChevronsRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
