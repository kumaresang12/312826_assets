import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { getCases } from "../api-client";
import type { Case, Status, Priority, Category, CaseListResponse } from "../types";
import SearchInput from "../components/SearchInput";
import Avatar, { getInitials } from "../components/Avatar";
import { PriorityBadge, StatusBadge } from "../components/Badges";

const STATUS_TABS: (Status | "All")[] = ["All", "Open", "In Progress", "Resolved", "Closed"];

export default function RequestsList() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<Case[]>([]);
  const [stats, setStats] = useState<CaseListResponse["stats"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Status | "All">("All");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "">("");

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const statusParam = activeTab === "All" ? undefined : activeTab;
        const data = await getCases({
          status: statusParam,
          priority: priorityFilter || undefined,
          category: categoryFilter || undefined,
          search: search || undefined,
        });
        setCases(data.items);
        setStats(data.stats);
      } catch (error) {
        console.error("Failed to fetch cases:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCases();
  }, [activeTab, search, priorityFilter, categoryFilter]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatReportedTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    }
    return `${diffHours} hr${diffHours !== 1 ? "s" : ""} ago`;
  };

  const getSLAClass = (slaRemaining: string | undefined) => {
    if (!slaRemaining) return "normal";
    if (slaRemaining.includes("Done")) return "done";
    if (slaRemaining.includes("⚠") || slaRemaining.includes("overdue")) return "critical";
    if (slaRemaining.includes("h left")) {
      const hours = parseInt(slaRemaining);
      if (hours <= 4) return "warning";
    }
    return "normal";
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <h1 className="header-title">All Requests</h1>
        <div className="header-actions">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="🔍 Search tickets…"
            className=""
          />
          <Link to="/requests/new" className="btn btn-primary btn-lg">
            <Plus size={16} />
            Raise request
          </Link>
        </div>
      </div>

      {/* Tabs and Filters */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "space-between",
        padding: "0 24px",
        background: "white",
        borderBottom: "1px solid var(--color-gray-200)"
      }}>
        <div style={{ display: "flex", gap: "16px" }}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              className={`tab-pill ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "12px", padding: "8px 0" }}>
          <select
            className="dropdown-trigger"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | "")}
            style={{ cursor: "pointer" }}
          >
            <option value="">Priority ⌄</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select
            className="dropdown-trigger"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | "")}
            style={{ cursor: "pointer" }}
          >
            <option value="">Category ⌄</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Network">Network</option>
            <option value="Software">Software</option>
            <option value="Hardware">Hardware</option>
            <option value="Onboarding">Onboarding</option>
            <option value="Facilities">Facilities</option>
            <option value="Email / Comms">Email / Comms</option>
          </select>
          <select className="dropdown-trigger" style={{ cursor: "pointer" }}>
            <option value="">Assignee ⌄</option>
          </select>
        </div>
      </div>

      {/* Table Header */}
      <div style={{ 
        display: "flex",
        alignItems: "center",
        padding: "12px 24px",
        background: "var(--color-gray-50)",
        borderBottom: "1px solid var(--color-gray-200)",
        fontSize: "11px",
        color: "var(--color-gray-400)",
        textTransform: "uppercase"
      }}>
        <span style={{ width: "90px" }}>Ticket ID</span>
        <span style={{ flex: 1 }}>Title</span>
        <span style={{ width: "100px" }}>Category</span>
        <span style={{ width: "80px" }}>Priority</span>
        <span style={{ width: "90px" }}>Status</span>
        <span style={{ width: "120px" }}>Assignee</span>
        <span style={{ width: "90px" }}>Created</span>
        <span style={{ width: "80px" }}>SLA</span>
      </div>

      {/* Case List */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
            Loading...
          </div>
        ) : cases.length === 0 ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
            No cases found
          </div>
        ) : (
          cases.map((caseItem) => (
            <div
              key={caseItem.id}
              className={`case-row ${caseItem.priority === "Critical" && caseItem.status !== "Resolved" && caseItem.status !== "Closed" ? "critical" : ""}`}
              onClick={() => navigate(`/requests/${caseItem.id}/assign`)}
            >
              <div className={`case-row-priority-indicator ${caseItem.priority.toLowerCase()}`} />
              <span className="case-row-id">#{caseItem.id}</span>
              <div className="case-row-title">
                <div className="case-row-title-text" style={{
                  color: caseItem.status === "Resolved" || caseItem.status === "Closed" 
                    ? "var(--color-gray-500)" 
                    : "var(--color-gray-900)"
                }}>
                  {caseItem.title}
                </div>
                <div className="case-row-title-meta">
                  Reported by: {caseItem.reported_by.name} · {formatReportedTime(caseItem.created_at)}
                </div>
              </div>
              <span className="case-row-category">{caseItem.category}</span>
              <span className="case-row-priority">
                <PriorityBadge priority={caseItem.priority} />
              </span>
              <span className="case-row-status">
                <StatusBadge status={caseItem.status} />
              </span>
              <span className="case-row-assignee">
                {caseItem.assignee ? (
                  <>
                    <Avatar
                      initials={getInitials(caseItem.assignee.name)}
                      color={caseItem.assignee.avatar_color}
                      size="sm"
                    />
                    <span className="case-row-assignee-name">{caseItem.assignee.name.split(" ")[0]} {caseItem.assignee.name.split(" ")[1]?.[0]}.</span>
                  </>
                ) : (
                  <span className="case-row-assignee-unassigned">Unassigned</span>
                )}
              </span>
              <span className="case-row-created">{formatDate(caseItem.created_at)}</span>
              <span className={`case-row-sla ${getSLAClass(caseItem.sla_remaining)}`}>
                {caseItem.status === "Closed" ? "Closed" : caseItem.sla_remaining}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Stats Footer */}
      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total tickets</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Open</span>
            <span className="stat-value primary">{stats.open}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">In Progress</span>
            <span className="stat-value warning">{stats.in_progress}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Resolved</span>
            <span className="stat-value success">{stats.resolved}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Critical</span>
            <span className="stat-value error">{stats.critical}</span>
          </div>
          <div className="stat-item" style={{ borderRight: "none" }}>
            <span className="stat-label">SLA breached</span>
            <span className="stat-value error">{stats.sla_breached}</span>
          </div>
        </div>
      )}
    </div>
  );
}
