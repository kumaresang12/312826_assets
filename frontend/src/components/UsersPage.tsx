import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import type { User, UserStats, Project } from "../types";
import { getUsers, deleteUser, revokeInvite, resendInvite, getProjects } from "../api-client";

const PROJECT_COLORS: Record<string, string> = {
  "Website Redesign Q3": "#6366F1",
  "Website Redesign": "#6366F1",
  "Mobile App v2": "#F472B6",
  "Q3 Marketing Campaign": "#34D399",
  "Q3 Marketing": "#34D399",
  "Brand Refresh": "#FBBF24",
  "API Integration v3": "#60A5FA",
  "Customer Portal Redesign": "#A78BFA",
  "Customer Portal": "#A78BFA",
  "Portal Redesign": "#A78BFA",
  "Portal": "#A78BFA",
  "Data Analytics Dashboard": "#F97316",
  "Data Analytics": "#F97316",
  "Onboarding Revamp": "#10B981",
  "Security Audit 2026": "#EF4444",
  "Security Audit": "#EF4444",
  "Internal Tools Platform": "#8B5CF6",
  "Internal Tools": "#8B5CF6",
};

function getProjectColor(name: string): string {
  // Try exact match first
  if (PROJECT_COLORS[name]) return PROJECT_COLORS[name];
  // Try partial match
  for (const [key, color] of Object.entries(PROJECT_COLORS)) {
    if (name.includes(key) || key.includes(name)) return color;
  }
  return "#6366F1";
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0].substring(0, 2).toUpperCase();
}

function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [removeId, setRemoveId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    try {
      const [usersData, projectsData] = await Promise.all([
        getUsers(search || undefined),
        getProjects(),
      ]);
      setUsers(usersData.users);
      setStats(usersData.stats);
      setProjects(projectsData.projects);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }

  function getProjectName(projectId: string): string {
    const project = projects.find((p) => p.id === projectId);
    return project?.name || "Unknown Project";
  }

  function getProjectsForUser(user: User): { name: string; color: string }[] {
    return user.project_ids.map((pid) => {
      const name = getProjectName(pid);
      return { name, color: getProjectColor(name) };
    });
  }

  async function handleRemove(id: string) {
    try {
      const user = users.find((u) => u.id === id);
      if (user?.status === "pending") {
        await revokeInvite(id);
      } else {
        await deleteUser(id);
      }
      setRemoveId(null);
      loadData();
    } catch (error) {
      console.error("Failed to remove user:", error);
    }
  }

  async function handleResend(id: string) {
    try {
      await resendInvite(id);
      alert("Invitation resent!");
    } catch (error) {
      console.error("Failed to resend invite:", error);
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-actions">
          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#9CA3AF",
              }}
            />
            <input
              type="text"
              className="search-input"
              placeholder="Search users…"
              value={search}
              onChange={handleSearchChange}
              style={{ paddingLeft: "32px" }}
            />
          </div>
          <Link to="/users/new" className="btn-primary">
            <Plus size={14} />
            Add user
          </Link>
        </div>
      </header>

      <div className="table-container">
        {loading ? (
          <div className="loading">Loading users...</div>
        ) : (
          <table className="data-table">
            <thead className="table-header">
              <tr className="table-header-row">
                <th className="table-header-cell" style={{ width: "20%" }}>
                  USER
                </th>
                <th className="table-header-cell" style={{ width: "10%" }}>
                  ROLE
                </th>
                <th className="table-header-cell" style={{ width: "25%" }}>
                  ASSIGNED PROJECTS
                </th>
                <th className="table-header-cell" style={{ width: "8%" }}>
                  TASKS
                </th>
                <th className="table-header-cell" style={{ width: "10%" }}>
                  STATUS
                </th>
                <th className="table-header-cell" style={{ width: "12%" }}>
                  JOINED
                </th>
                <th className="table-header-cell" style={{ width: "15%" }}>
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const userProjects = getProjectsForUser(user);
                const isPending = user.status === "pending";

                return (
                  <tr
                    key={user.id}
                    className={`table-body-row ${isPending ? "pending" : ""}`}
                    style={{ height: "54px" }}
                  >
                    <td className="table-body-cell">
                      <div className="user-cell">
                        {isPending ? (
                          <div
                            className="avatar lg"
                            style={{
                              backgroundColor: "#F3F4F6",
                              border: "2px dashed #D1D5DB",
                              color: "#9CA3AF",
                              fontWeight: 400,
                              fontSize: "14px",
                            }}
                          >
                            ?
                          </div>
                        ) : (
                          <div
                            className="avatar lg"
                            style={{ backgroundColor: user.avatar_color }}
                          >
                            {getInitials(user.full_name)}
                          </div>
                        )}
                        <div className="user-info">
                          <span
                            className="user-name"
                            style={{
                              color: isPending ? "#9CA3AF" : "#111827",
                            }}
                          >
                            {isPending ? "Pending invite" : user.full_name}
                          </span>
                          <span className="user-email">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="table-body-cell">
                      {isPending ? (
                        <span className="role-badge" style={{ backgroundColor: "#FEF9C3", color: "#854D0E" }}>
                          Pending
                        </span>
                      ) : (
                        <span className={`role-badge ${user.role}`}>
                          {user.role === "admin" ? "Admin" : "Member"}
                        </span>
                      )}
                    </td>
                    <td className="table-body-cell">
                      {userProjects.length === 0 ? (
                        <span className="not-assigned">Not assigned</span>
                      ) : (
                        <div className="assigned-projects">
                          {userProjects.slice(0, 3).map((proj, idx) => (
                            <div key={idx} className="project-tag">
                              <div
                                className="project-dot"
                                style={{ backgroundColor: proj.color }}
                              />
                              <span>{proj.name.length > 20 ? proj.name.substring(0, 17) + "..." : proj.name}</span>
                            </div>
                          ))}
                          {userProjects.length > 3 && (
                            <span className="projects-overflow">
                              +{userProjects.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="table-body-cell">
                      <span className="task-count">
                        {isPending ? "—" : user.task_count}
                      </span>
                    </td>
                    <td className="table-body-cell">
                      <span
                        className={`status-badge ${user.status}`}
                      >
                        {user.status === "active" ? "Active" : "Pending"}
                      </span>
                    </td>
                    <td className="table-body-cell">
                      <span className="date-text">
                        {formatDate(user.joined_at)}
                      </span>
                    </td>
                    <td className="table-body-cell">
                      <div className="actions-cell">
                        {isPending ? (
                          <>
                            <button
                              className="action-link resend"
                              onClick={() => handleResend(user.id)}
                            >
                              Resend
                            </button>
                            <button
                              className="action-link revoke"
                              onClick={() => setRemoveId(user.id)}
                            >
                              Revoke
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="action-link edit"
                              onClick={() => navigate(`/users/${user.id}/edit`)}
                            >
                              Edit
                            </button>
                            <button
                              className="action-link remove"
                              onClick={() => setRemoveId(user.id)}
                            >
                              Remove
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              <tr className="table-body-row add-row">
                <td
                  className="table-body-cell add-row-text"
                  colSpan={7}
                  onClick={() => navigate("/users/new")}
                >
                  + Invite a new user
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {stats && (
        <footer className="table-footer">
          <div className="footer-stats">
            <div className="footer-stat">
              <span className="footer-stat-label">Total users</span>
              <span className="footer-stat-value">{stats.total}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Admins</span>
              <span className="footer-stat-value admin">{stats.admins}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Members</span>
              <span className="footer-stat-value">{stats.members}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Active</span>
              <span className="footer-stat-value active">{stats.active}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Pending</span>
              <span className="footer-stat-value pending">{stats.pending}</span>
            </div>
            <div className="footer-stat">
              <span className="footer-stat-label">Total tasks</span>
              <span className="footer-stat-value primary">
                {stats.total_tasks}
              </span>
            </div>
          </div>
        </footer>
      )}

      {removeId && (
        <div className="modal-overlay" onClick={() => setRemoveId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {users.find((u) => u.id === removeId)?.status === "pending"
                ? "Revoke Invitation"
                : "Remove User"}
            </h2>
            <p className="modal-text">
              {users.find((u) => u.id === removeId)?.status === "pending"
                ? "Are you sure you want to revoke this invitation?"
                : "This will revoke access and unassign all projects."}
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={() => setRemoveId(null)}
              >
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={() => handleRemove(removeId)}
              >
                {users.find((u) => u.id === removeId)?.status === "pending"
                  ? "Revoke"
                  : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default UsersPage;
