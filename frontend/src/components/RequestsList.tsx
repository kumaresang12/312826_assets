import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { getRequests } from "../api-client";
import type { Request, RequestListResponse, Status, Priority, Category } from "../types";

const AVATAR_COLORS: Record<string, string> = {
  JD: "var(--avatar-purple)",
  KP: "var(--avatar-teal)",
  SP: "var(--avatar-pink)",
};

function getInitials(name: string): string {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return parts[0][0] + parts[parts.length - 1][0];
  }
  return name.slice(0, 2).toUpperCase();
}

function getAvatarColor(initials: string): string {
  return AVATAR_COLORS[initials] || "var(--avatar-purple)";
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).replace(",", ",");
}

function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  }
  return `${diffHours} hr${diffHours !== 1 ? "s" : ""} ago`;
}

function getSlaStatus(request: Request): { text: string; className: string } {
  if (request.status === "resolved") {
    return { text: "✓ Done", className: "sla-done" };
  }
  if (request.status === "closed") {
    return { text: "Closed", className: "sla-closed" };
  }
  
  const deadline = new Date(request.sla_deadline);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  
  if (diffHours < 0) {
    return { text: `⚠ ${Math.abs(Math.round(diffHours))}h overdue`, className: "sla-critical" };
  }
  if (diffHours < 2) {
    return { text: `⚠ ${Math.round(diffHours)}h left`, className: "sla-critical" };
  }
  if (diffHours < 8) {
    return { text: `${Math.round(diffHours)}h left`, className: "sla-warning" };
  }
  if (diffHours < 24) {
    return { text: `${Math.round(diffHours)}h left`, className: "sla-normal" };
  }
  return { text: `${Math.round(diffHours / 24)}d left`, className: "sla-normal" };
}

function getPriorityBadgeClass(priority: Priority): string {
  return `badge badge-${priority}`;
}

function getStatusBadgeClass(status: Status): string {
  const statusMap: Record<Status, string> = {
    open: "badge badge-open",
    in_progress: "badge badge-in-progress",
    resolved: "badge badge-resolved",
    closed: "badge badge-closed",
  };
  return statusMap[status];
}

function formatStatus(status: Status): string {
  const statusMap: Record<Status, string> = {
    open: "Open",
    in_progress: "In Progress",
    resolved: "Resolved",
    closed: "Closed",
  };
  return statusMap[status];
}

function formatPriority(priority: Priority): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export default function RequestsList() {
  const navigate = useNavigate();
  const [data, setData] = useState<RequestListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Status | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "">("");

  useEffect(() => {
    setLoading(true);
    const filters: {
      status?: Status;
      priority?: Priority;
      category?: Category;
      search?: string;
    } = {};
    
    if (activeTab !== "all") {
      filters.status = activeTab;
    }
    if (priorityFilter) {
      filters.priority = priorityFilter;
    }
    if (categoryFilter) {
      filters.category = categoryFilter;
    }
    if (searchQuery) {
      filters.search = searchQuery;
    }
    
    getRequests(filters)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeTab, priorityFilter, categoryFilter, searchQuery]);

  const handleRowClick = (request: Request) => {
    navigate(`/requests/${request.id}`);
  };

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">All Requests</h1>
        <div className="page-actions">
          <div className="search-input">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search tickets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            + Raise request
          </Link>
        </div>
      </header>

      <div className="status-tabs">
        <button
          className={`status-tab ${activeTab === "all" ? "active" : ""}`}
          onClick={() => setActiveTab("all")}
        >
          All
        </button>
        <button
          className={`status-tab ${activeTab === "open" ? "active" : ""}`}
          onClick={() => setActiveTab("open")}
        >
          Open
        </button>
        <button
          className={`status-tab ${activeTab === "in_progress" ? "active" : ""}`}
          onClick={() => setActiveTab("in_progress")}
        >
          In Progress
        </button>
        <button
          className={`status-tab ${activeTab === "resolved" ? "active" : ""}`}
          onClick={() => setActiveTab("resolved")}
        >
          Resolved
        </button>
        <button
          className={`status-tab ${activeTab === "closed" ? "active" : ""}`}
          onClick={() => setActiveTab("closed")}
        >
          Closed
        </button>
        
        <div className="filter-group">
          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | "")}
          >
            <option value="">Priority ▾</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | "")}
          >
            <option value="">Category ▾</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Email / Comms">Email / Comms</option>
            <option value="Network">Network</option>
            <option value="Hardware">Hardware</option>
            <option value="Onboarding">Onboarding</option>
            <option value="Software">Software</option>
            <option value="Facilities">Facilities</option>
          </select>
        </div>
      </div>

      <div className="page-body">
        {loading ? (
          <div className="loading">Loading requests...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : data && data.items.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">📋</span>
            <p className="empty-state-text">No requests found</p>
          </div>
        ) : data ? (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: "100px" }}>TICKET ID</th>
                    <th style={{ width: "320px" }}>TITLE</th>
                    <th>CATEGORY</th>
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>ASSIGNEE</th>
                    <th>CREATED</th>
                    <th>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((request) => {
                    const slaStatus = getSlaStatus(request);
                    const initials = request.assignee_name
                      ? getInitials(request.assignee_name)
                      : "";
                    const isCriticalRow = request.priority === "critical" && 
                      request.status !== "resolved" && 
                      request.status !== "closed";
                    
                    return (
                      <tr
                        key={request.id}
                        className={`table-row ${isCriticalRow ? "critical-row" : ""}`}
                        onClick={() => handleRowClick(request)}
                        style={{ cursor: "pointer", position: "relative" }}
                      >
                        <td style={{ position: "relative" }}>
                          <div
                            className={`priority-indicator ${request.priority}`}
                          />
                          <span className="ticket-id">{request.ticket_id}</span>
                        </td>
                        <td>
                          <div
                            className={`ticket-title ${
                              request.status === "resolved" ||
                              request.status === "closed"
                                ? "resolved"
                                : ""
                            }`}
                          >
                            {request.title}
                          </div>
                          <div className="ticket-meta">
                            Reported by: {request.reporter_name} · {getTimeAgo(request.created_at)}
                          </div>
                        </td>
                        <td>
                          <span className="category-text">{request.category}</span>
                        </td>
                        <td>
                          <span className={getPriorityBadgeClass(request.priority)}>
                            {formatPriority(request.priority)}
                          </span>
                        </td>
                        <td>
                          <span className={getStatusBadgeClass(request.status)}>
                            {formatStatus(request.status)}
                          </span>
                        </td>
                        <td>
                          {request.assignee_name ? (
                            <div className="assignee-cell">
                              <div
                                className="assignee-avatar"
                                style={{ backgroundColor: getAvatarColor(initials) }}
                              >
                                {initials}
                              </div>
                              <span className="assignee-name">
                                {request.assignee_name.split(" ")[0]}{" "}
                                {request.assignee_name.split(" ")[1]?.[0]}.
                              </span>
                            </div>
                          ) : (
                            <span className="unassigned">Unassigned</span>
                          )}
                        </td>
                        <td>
                          <span className="date-text">
                            {formatDate(request.created_at)}
                          </span>
                        </td>
                        <td>
                          <span className={slaStatus.className}>
                            {slaStatus.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="footer-stats">
              <div className="stat-item">
                <span className="stat-label">Total tickets</span>
                <span className="stat-value">{data.total}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Open</span>
                <span className="stat-value primary">{data.open_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">In Progress</span>
                <span className="stat-value warning">{data.in_progress_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Resolved</span>
                <span className="stat-value success">{data.resolved_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Critical</span>
                <span className="stat-value error">{data.critical_count}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">SLA breached</span>
                <span className="stat-value error">{data.sla_breached_count}</span>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
