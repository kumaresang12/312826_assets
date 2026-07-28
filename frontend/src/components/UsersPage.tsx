import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getUsers,
  getUserStats,
  deleteUser,
  resendInvite,
  revokeInvite,
} from "../api-client";
import type { UserWithProjects, UserStats } from "../types";
import Avatar from "./Avatar";
import StatusBadge, { RoleBadge } from "./StatusBadge";
import ConfirmModal from "./ConfirmModal";

// Simple search icon
const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserWithProjects[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    userId: string;
    userName: string;
    isPending: boolean;
  }>({ open: false, userId: "", userName: "", isPending: false });

  const loadData = useCallback(async (searchQuery?: string) => {
    try {
      const [usersData, statsData] = await Promise.all([
        getUsers(searchQuery),
        getUserStats(),
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadData(search || undefined);
    }, 200);
    return () => clearTimeout(timeoutId);
  }, [search, loadData]);

  const handleDelete = async () => {
    try {
      if (deleteModal.isPending) {
        await revokeInvite(deleteModal.userId);
      } else {
        await deleteUser(deleteModal.userId);
      }
      setDeleteModal({ open: false, userId: "", userName: "", isPending: false });
      loadData(search || undefined);
    } catch (error) {
      console.error("Failed to delete/revoke user:", error);
    }
  };

  const handleResend = async (userId: string) => {
    try {
      await resendInvite(userId);
      // Could show a toast here
    } catch (error) {
      console.error("Failed to resend invite:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getInitials = (name: string): string => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getProjectColor = (index: number): string => {
    const colors = [
      "#6366F1",
      "#F472B6",
      "#34D399",
      "#FBBF24",
      "#60A5FA",
      "#A78BFA",
      "#F97316",
      "#EF4444",
    ];
    return colors[index % colors.length];
  };

  return (
    <>
      {/* Header */}
      <header className="app-header">
        <h1 className="page-title">Users</h1>
        <div className="header-actions">
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "#9CA3AF",
                display: "flex",
              }}
            >
              <SearchIcon />
            </span>
            <input
              type="text"
              className="search-input"
              placeholder="Search users…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "32px" }}
            />
          </div>
          <Link to="/users/new" className="btn btn-primary">
            + Add user
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className="app-content">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <div className="table-container">
            {/* Table Header */}
            <div
              className="table-header"
              style={{
                gridTemplateColumns:
                  "200px 80px 280px 60px 80px 100px 120px",
              }}
            >
              <div>USER</div>
              <div>ROLE</div>
              <div>ASSIGNED PROJECTS</div>
              <div>TASKS</div>
              <div>STATUS</div>
              <div>JOINED</div>
              <div>ACTIONS</div>
            </div>

            {/* Table Body */}
            <div className="table-body">
              {users.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state-text">
                    {search
                      ? `No users found matching "${search}"`
                      : "No users yet"}
                  </p>
                </div>
              ) : (
                users.map((user) => {
                  const isPending = user.status === "pending";
                  return (
                    <div
                      key={user.id}
                      className={`table-row ${isPending ? "pending" : ""}`}
                      style={{
                        gridTemplateColumns:
                          "200px 80px 280px 60px 80px 100px 120px",
                      }}
                    >
                      {/* User */}
                      <div className="user-cell">
                        <Avatar
                          initials={
                            isPending ? "?" : getInitials(user.full_name)
                          }
                          color={user.avatar_color}
                          size="md"
                          pending={isPending}
                        />
                        <div className="user-cell-info">
                          <span
                            className={`user-cell-name ${
                              isPending ? "pending" : ""
                            }`}
                          >
                            {isPending ? "Pending invite" : user.full_name}
                          </span>
                          <span className="user-cell-email">{user.email}</span>
                        </div>
                      </div>

                      {/* Role */}
                      <div>
                        {isPending ? (
                          <span
                            className="role-badge"
                            style={{
                              background: "#FEF9C3",
                              color: "#854D0E",
                            }}
                          >
                            Pending
                          </span>
                        ) : (
                          <RoleBadge role={user.role} />
                        )}
                      </div>

                      {/* Assigned Projects */}
                      <div className="projects-cell">
                        {isPending ? (
                          <span style={{ color: "#D1D5DB", fontSize: "12px" }}>
                            Not assigned
                          </span>
                        ) : user.assigned_projects.length === 0 ? (
                          <span style={{ color: "#D1D5DB", fontSize: "12px" }}>
                            No projects
                          </span>
                        ) : (
                          <>
                            {user.assigned_projects.slice(0, 2).map((proj, idx) => (
                              <div
                                key={proj.id}
                                className="project-indicator"
                              >
                                <div
                                  className="project-dot"
                                  style={{
                                    background: getProjectColor(idx),
                                  }}
                                />
                                <span className="project-indicator-name">
                                  {proj.name.length > 18
                                    ? proj.name.substring(0, 18) + "..."
                                    : proj.name}
                                </span>
                              </div>
                            ))}
                            {user.assigned_projects.length > 2 && (
                              <span className="avatar-overflow">
                                +{user.assigned_projects.length - 2}
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      {/* Tasks */}
                      <div className="task-count">
                        {isPending ? "—" : user.task_count}
                      </div>

                      {/* Status */}
                      <div>
                        <StatusBadge status={user.status} />
                      </div>

                      {/* Joined */}
                      <div className="date-cell">
                        {formatDate(user.joined_at)}
                      </div>

                      {/* Actions */}
                      <div className="actions-cell">
                        {isPending ? (
                          <>
                            <button
                              className="btn-text-muted"
                              onClick={() => handleResend(user.id)}
                            >
                              Resend
                            </button>
                            <button
                              className="btn-text-danger"
                              onClick={() =>
                                setDeleteModal({
                                  open: true,
                                  userId: user.id,
                                  userName: user.email,
                                  isPending: true,
                                })
                              }
                            >
                              Revoke
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="btn-text"
                              onClick={() =>
                                navigate(`/users/${user.id}/edit`)
                              }
                            >
                              Edit
                            </button>
                            <button
                              className="btn-text-danger"
                              onClick={() =>
                                setDeleteModal({
                                  open: true,
                                  userId: user.id,
                                  userName: user.full_name,
                                  isPending: false,
                                })
                              }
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

              {/* Add user row */}
              <div
                className="table-add-row"
                onClick={() => navigate("/users/new")}
              >
                + Invite a new user
              </div>
            </div>

            {/* Footer Stats */}
            {stats && (
              <div className="table-footer">
                <div className="stat-item">
                  <span className="stat-label">Total users</span>
                  <span className="stat-value">{stats.total_users}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Admins</span>
                  <span className="stat-value admin">{stats.admins}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Members</span>
                  <span className="stat-value muted">{stats.members}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Active</span>
                  <span className="stat-value success">{stats.active}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Pending</span>
                  <span className="stat-value warning">{stats.pending}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total tasks</span>
                  <span className="stat-value primary">{stats.total_tasks}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete/Revoke confirmation modal */}
      <ConfirmModal
        open={deleteModal.open}
        title={deleteModal.isPending ? "Revoke Invitation" : "Remove User"}
        message={
          deleteModal.isPending
            ? `Are you sure you want to revoke the invitation for ${deleteModal.userName}?`
            : `Are you sure you want to remove ${deleteModal.userName}? This will revoke access and unassign all projects.`
        }
        confirmLabel={deleteModal.isPending ? "Revoke" : "Remove"}
        onConfirm={handleDelete}
        onCancel={() =>
          setDeleteModal({
            open: false,
            userId: "",
            userName: "",
            isPending: false,
          })
        }
        danger
      />
    </>
  );
}
