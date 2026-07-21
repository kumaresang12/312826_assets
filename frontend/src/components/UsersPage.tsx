import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getUsers,
  getUserStats,
  getInvitations,
  deleteUser,
  revokeInvitation,
  resendInvitation,
} from "../api-client";
import type { UserWithStats, UserStats, Invitation } from "../types";
import { SearchInput } from "./SearchInput";
import { StatusBadge } from "./StatusBadge";
import { Avatar } from "./Avatar";
import { ConfirmDialog } from "./ConfirmDialog";

// Format date as "MMM DD, YYYY"
function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Project colors for display
const projectColors: Record<string, string> = {
  "Website Redesign": "#6366F1",
  "Mobile App v2": "#F472B6",
  "Q3 Marketing": "#34D399",
  "Brand Refresh": "#FBBF24",
  "API Integration v3": "#60A5FA",
  "Customer Portal": "#A78BFA",
  "Portal Redesign": "#A78BFA",
  "Data Analytics": "#F97316",
  "Security Audit": "#EF4444",
  "Onboarding Revamp": "#10B981",
  "Internal Tools": "#8B5CF6",
};

function getProjectColor(name: string): string {
  // Check for partial match
  for (const [key, color] of Object.entries(projectColors)) {
    if (name.includes(key) || key.includes(name.split(" ")[0])) {
      return color;
    }
  }
  // Hash-based fallback
  const colors = Object.values(projectColors);
  return colors[Math.abs(name.split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % colors.length];
}

export function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [revokeToken, setRevokeToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (searchTerm?: string) => {
    try {
      const [usersData, statsData, invitationsData] = await Promise.all([
        getUsers(searchTerm),
        getUserStats(),
        getInvitations(),
      ]);
      setUsers(usersData);
      setStats(statsData);
      setInvitations(invitationsData);
      setError(null);
    } catch (err) {
      setError("Failed to load users");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(search || undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, loadData]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteUser(deleteId);
      setDeleteId(null);
      loadData(search || undefined);
    } catch (err) {
      console.error(err);
      setError("Failed to delete user");
    }
  };

  const handleRevoke = async () => {
    if (!revokeToken) return;
    try {
      await revokeInvitation(revokeToken);
      setRevokeToken(null);
      loadData(search || undefined);
    } catch (err) {
      console.error(err);
      setError("Failed to revoke invitation");
    }
  };

  const handleResend = async (token: string) => {
    try {
      await resendInvitation(token);
      // Show success feedback
    } catch (err) {
      console.error(err);
      setError("Failed to resend invitation");
    }
  };

  if (loading) {
    return <div className="loading">Loading users...</div>;
  }

  return (
    <div className="app-content" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-title">Users</h1>
        <div className="page-header-actions">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="🔍 Search users…"
          />
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </header>

      {error && (
        <div style={{ padding: "16px", color: "#EF4444" }}>{error}</div>
      )}

      {/* Table */}
      <div className="table-container" style={{ flex: 1, overflow: "auto" }}>
        <table className="table">
          <thead>
            <tr>
              <th>USER</th>
              <th>ROLE</th>
              <th>ASSIGNED PROJECTS</th>
              <th>TASKS</th>
              <th>STATUS</th>
              <th>JOINED</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="cell-user-info">
                    <Avatar initials={user.full_name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()} color={user.avatar_color} />
                    <div className="cell-user-details">
                      <span className="cell-user-name">{user.full_name}</span>
                      <span className="cell-user-email">{user.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <StatusBadge status={user.role} />
                </td>
                <td>
                  <div className="assigned-projects">
                    {user.assigned_projects.slice(0, 2).map((project, idx) => (
                      <div key={idx} className="assigned-project">
                        <div
                          className="assigned-project-dot"
                          style={{ backgroundColor: getProjectColor(project.name) }}
                        />
                        <span>{project.name.length > 16 ? project.name.slice(0, 16) : project.name}</span>
                      </div>
                    ))}
                    {user.assigned_projects.length > 2 && (
                      <span className="assigned-overflow">
                        +{user.assigned_projects.length - 2}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <span style={{ color: "#6B7280", fontSize: "12px" }}>
                    {user.task_count}
                  </span>
                </td>
                <td>
                  <StatusBadge status={user.status} />
                </td>
                <td>
                  <span style={{ color: "#9CA3AF", fontSize: "12px" }}>
                    {formatDate(user.joined_at)}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="table-action edit"
                      onClick={() => navigate(`/users/${user.id}/edit`)}
                    >
                      Edit
                    </button>
                    <button
                      className="table-action remove"
                      onClick={() => setDeleteId(user.id)}
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {/* Pending Invitations */}
            {invitations.map((invitation) => (
              <tr key={invitation.id} className="pending-row">
                <td>
                  <div className="cell-user-info">
                    <div className="avatar pending-avatar">?</div>
                    <div className="cell-user-details">
                      <span className="cell-user-name pending-name">Pending invite</span>
                      <span className="cell-user-email">{invitation.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <StatusBadge status="pending" />
                </td>
                <td>
                  <span style={{ color: "#D1D5DB", fontSize: "12px" }}>
                    Not assigned
                  </span>
                </td>
                <td>
                  <span style={{ color: "#D1D5DB", fontSize: "12px" }}>—</span>
                </td>
                <td>
                  <StatusBadge status="pending" />
                </td>
                <td>
                  <span style={{ color: "#9CA3AF", fontSize: "12px" }}>
                    {formatDate(invitation.created_at)}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="table-action resend"
                      onClick={() => handleResend(invitation.token)}
                    >
                      Resend
                    </button>
                    <button
                      className="table-action revoke"
                      onClick={() => setRevokeToken(invitation.token)}
                    >
                      Revoke
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Add row */}
        <div className="add-row">
          <Link to="/users/new" className="add-row-text">
            + Invite a new user
          </Link>
        </div>
      </div>

      {/* Stats Footer */}
      {stats && (
        <footer className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total users</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Admins</span>
            <span className="stat-value admin">{stats.admins}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Members</span>
            <span className="stat-value">{stats.members}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active</span>
            <span className="stat-value active">{stats.active}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Pending</span>
            <span className="stat-value pending">{stats.pending}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value primary">{stats.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <ConfirmDialog
          title="Remove User"
          message="Are you sure you want to remove this user? They will be unassigned from all projects."
          confirmLabel="Remove"
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
          danger
        />
      )}

      {/* Revoke Confirmation */}
      {revokeToken && (
        <ConfirmDialog
          title="Revoke Invitation"
          message="Are you sure you want to revoke this invitation?"
          confirmLabel="Revoke"
          onConfirm={handleRevoke}
          onCancel={() => setRevokeToken(null)}
          danger
        />
      )}
    </div>
  );
}
