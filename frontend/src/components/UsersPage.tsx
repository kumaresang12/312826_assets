import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import type { User, UsersSummary } from "../types";
import { getUsers, getUsersSummary, deleteUser, resendInvite } from "../api-client";

// Role badge component
function RoleBadge({ role }: { role: string }) {
  const roleLabels: Record<string, string> = {
    admin: "Admin",
    member: "Member",
  };
  return (
    <span className={`role-badge ${role}`}>{roleLabels[role] || role}</span>
  );
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusLabels: Record<string, string> = {
    active: "Active",
    pending: "Pending",
  };
  return (
    <span className={`status-badge ${status}`}>
      {statusLabels[status] || status}
    </span>
  );
}

// Avatar component
function Avatar({
  initials,
  color,
  pending = false,
}: {
  initials: string;
  color: string;
  pending?: boolean;
}) {
  if (pending) {
    return <div className="avatar avatar-lg avatar-pending">?</div>;
  }
  return (
    <div className="avatar avatar-lg" style={{ backgroundColor: color }}>
      {initials}
    </div>
  );
}

// Get initials from full name
function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return parts[0]?.slice(0, 2).toUpperCase() || "??";
}

// Get project color for dot indicator
function getProjectColor(projectName: string): string {
  // Map project names to colors based on Figma design
  const colorMap: Record<string, string> = {
    "Website Redesign": "#6366F1",
    "Brand Refresh": "#FBBF24",
    "Mobile App v2": "#F472B6",
    "Q3 Marketing": "#34D399",
    "Customer Portal": "#A78BFA",
    "Portal Redesign": "#A78BFA",
    "API Integration v3": "#60A5FA",
    "Internal Tools": "#8B5CF6",
    "Data Analytics": "#F97316",
    "Security Audit": "#EF4444",
    "Onboarding Revamp": "#10B981",
  };

  // Find matching color
  for (const [key, color] of Object.entries(colorMap)) {
    if (projectName.includes(key)) {
      return color;
    }
  }
  return "#6366F1";
}

// Delete confirmation modal
function DeleteModal({
  userName,
  onConfirm,
  onCancel,
}: {
  userName: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">Remove User</h3>
        <p className="modal-text">
          Are you sure you want to remove "{userName}"? This will revoke their
          access and unassign them from all projects.
        </p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [summary, setSummary] = useState<UsersSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteModalUser, setDeleteModalUser] = useState<User | null>(null);

  useEffect(() => {
    loadData();
  }, [searchQuery]);

  async function loadData() {
    try {
      setLoading(true);
      const [usersData, summaryData] = await Promise.all([
        getUsers(searchQuery || undefined),
        getUsersSummary(),
      ]);
      setUsers(usersData.users);
      setSummary(summaryData);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteModalUser) return;
    try {
      await deleteUser(deleteModalUser.id);
      setDeleteModalUser(null);
      loadData();
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  }

  async function handleResendInvite(userId: string) {
    try {
      await resendInvite(userId);
      alert("Invitation resent successfully");
    } catch (error) {
      console.error("Failed to resend invite:", error);
    }
  }

  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  return (
    <>
      {/* Header */}
      <header className="page-header">
        <h1 className="page-header-title">Users</h1>
        <div className="page-header-actions">
          <div className="search-input">
            <Search size={14} className="search-input-icon" />
            <input
              type="text"
              placeholder="Search users…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/users/new" className="btn btn-primary">
            <Plus size={14} />
            Add user
          </Link>
        </div>
      </header>

      {/* Table */}
      <div className="data-table-container users-table">
        {/* Table Header */}
        <div className="data-table-header">
          <div className="data-table-header-cell col-user">USER</div>
          <div className="data-table-header-cell col-role">ROLE</div>
          <div className="data-table-header-cell col-projects">
            ASSIGNED PROJECTS
          </div>
          <div className="data-table-header-cell col-tasks">TASKS</div>
          <div className="data-table-header-cell col-status">STATUS</div>
          <div className="data-table-header-cell col-joined">JOINED</div>
          <div className="data-table-header-cell col-actions">ACTIONS</div>
        </div>

        {/* Table Body */}
        <div className="data-table-body">
          {loading ? (
            <div
              className="data-table-row data-table-row-lg"
              style={{ justifyContent: "center" }}
            >
              <span className="text-muted">Loading...</span>
            </div>
          ) : users.length === 0 ? (
            <div
              className="data-table-row data-table-row-lg"
              style={{ justifyContent: "center" }}
            >
              <span className="text-muted">No users found</span>
            </div>
          ) : (
            users.map((user) => {
              const isPending = user.status === "pending";
              return (
                <div
                  key={user.id}
                  className={`data-table-row data-table-row-lg ${isPending ? "pending-row" : ""}`}
                >
                  {/* User */}
                  <div className="data-table-cell col-user">
                    <div className="user-cell">
                      <Avatar
                        initials={getInitials(user.full_name)}
                        color={user.avatar_color}
                        pending={isPending}
                      />
                      <div className="user-cell-info">
                        <span
                          className={`user-cell-name ${isPending ? "pending" : ""}`}
                        >
                          {isPending ? "Pending invite" : user.full_name}
                        </span>
                        <span className="user-cell-email">{user.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Role */}
                  <div className="data-table-cell col-role">
                    {isPending ? (
                      <StatusBadge status="pending" />
                    ) : (
                      <RoleBadge role={user.role} />
                    )}
                  </div>

                  {/* Assigned Projects */}
                  <div className="data-table-cell col-projects">
                    {isPending || user.assigned_projects.length === 0 ? (
                      <span className="not-assigned">Not assigned</span>
                    ) : (
                      <div className="assigned-projects">
                        {user.assigned_projects.slice(0, 3).map((project) => (
                          <span
                            key={project.id}
                            className="assigned-project-tag"
                          >
                            <span
                              className="project-dot"
                              style={{
                                backgroundColor: getProjectColor(project.name),
                              }}
                            />
                            {project.name.length > 16
                              ? project.name.slice(0, 16) + "…"
                              : project.name}
                          </span>
                        ))}
                        {user.assigned_projects.length > 3 && (
                          <span className="avatar-overflow">
                            +{user.assigned_projects.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Tasks */}
                  <div className="data-table-cell col-tasks text-muted">
                    {isPending ? "—" : user.task_count}
                  </div>

                  {/* Status */}
                  <div className="data-table-cell col-status">
                    <StatusBadge status={user.status} />
                  </div>

                  {/* Joined */}
                  <div className="data-table-cell col-joined text-light">
                    {formatDate(user.joined_at)}
                  </div>

                  {/* Actions */}
                  <div className="data-table-cell col-actions">
                    {isPending ? (
                      <>
                        <button
                          className="btn btn-text-muted"
                          onClick={() => handleResendInvite(user.id)}
                        >
                          Resend
                        </button>
                        <button
                          className="btn btn-text-danger ml-2"
                          onClick={() => setDeleteModalUser(user)}
                        >
                          Revoke
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="btn btn-text"
                          onClick={() => navigate(`/users/${user.id}/edit`)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-text-danger ml-2"
                          onClick={() => setDeleteModalUser(user)}
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Add row */}
          <div
            className="data-table-add-row"
            onClick={() => navigate("/users/new")}
          >
            + Invite a new user
          </div>
        </div>
      </div>

      {/* Summary Footer */}
      {summary && (
        <footer className="summary-bar">
          <div className="summary-item">
            <span className="summary-label">Total users</span>
            <span className="summary-value">{summary.total_users}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Admins</span>
            <span className="summary-value admin">{summary.admins}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Members</span>
            <span className="summary-value member">{summary.members}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Active</span>
            <span className="summary-value active">{summary.active}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Pending</span>
            <span className="summary-value pending">{summary.pending}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Total tasks</span>
            <span className="summary-value primary">{summary.total_tasks}</span>
          </div>
        </footer>
      )}

      {/* Delete Modal */}
      {deleteModalUser && (
        <DeleteModal
          userName={
            deleteModalUser.status === "pending"
              ? deleteModalUser.email
              : deleteModalUser.full_name
          }
          onConfirm={handleDelete}
          onCancel={() => setDeleteModalUser(null)}
        />
      )}
    </>
  );
}

export default UsersPage;
