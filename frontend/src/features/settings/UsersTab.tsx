import { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import { usersApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { UserPublic, UserRole } from "../../types";
import { SkeletonLoader, ConfirmDialog, EmptyState } from "../../components/shared";

export function UsersTab() {
  const { addToast } = useToast();

  const [users, setUsers] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite modal
  const [showInvite, setShowInvite] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("Employee");
  const [inviting, setInviting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  // Deactivate confirmation
  const [deactivateUser, setDeactivateUser] = useState<UserPublic | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const usrs = await usersApi.list();
      setUsers(usrs);
    } catch {
      addToast("error", "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    setInviting(true);
    try {
      const result = await usersApi.invite({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setTempPassword(result.temporaryPassword);
      loadUsers();
      addToast("success", "User invited successfully");
    } catch (error) {
      addToast("error", error instanceof Error ? error.message : "Failed to invite user");
    } finally {
      setInviting(false);
    }
  };

  const handleToggleActive = async (user: UserPublic) => {
    try {
      await usersApi.patch(user.id, { isActive: !user.isActive });
      loadUsers();
      addToast("success", user.isActive ? "User deactivated" : "User activated");
    } catch (error) {
      addToast("error", error instanceof Error ? error.message : "Failed to update user");
    } finally {
      setDeactivateUser(null);
    }
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await usersApi.patch(userId, { role: newRole });
      loadUsers();
      addToast("success", "Role updated");
    } catch (error) {
      addToast("error", error instanceof Error ? error.message : "Failed to update role");
    }
  };

  const resetInviteForm = () => {
    setShowInvite(false);
    setInviteName("");
    setInviteEmail("");
    setInviteRole("Employee");
    setTempPassword(null);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Users</h3>
        </div>
        <div className="card-body">
          <SkeletonLoader rows={5} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3>Users</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowInvite(true)}>
            <Plus size={16} />
            Invite User
          </button>
        </div>
        <div className="card-body">
          {users.length === 0 ? (
            <EmptyState title="No users" description="Invite users to get started" />
          ) : (
            <div className="user-list">
              {users.map((user) => (
                <div key={user.id} className="user-row">
                  <div className="avatar user-avatar">{getInitials(user.name)}</div>
                  <div className="user-info">
                    <span className="user-name">{user.name}</span>
                    <span className="user-email">{user.email}</span>
                  </div>
                  <select
                    className="user-role"
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                  >
                    <option value="Employee">Employee</option>
                    <option value="Agent">Agent</option>
                    <option value="Admin">Admin</option>
                  </select>
                  <span className={`user-status ${user.isActive ? "active" : "inactive"}`}>
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => user.isActive ? setDeactivateUser(user) : handleToggleActive(user)}
                  >
                    {user.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="modal-backdrop" onClick={resetInviteForm}>
          <div className="modal invite-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Invite User</h3>
              <button className="btn btn-ghost" onClick={resetInviteForm}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {tempPassword ? (
                <div className="temp-password-box">
                  <p className="mb-4">User created successfully!</p>
                  <label>Temporary Password</label>
                  <p className="temp-password">{tempPassword}</p>
                  <p className="form-hint mt-2">Share this password with the new user</p>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label>Name</label>
                    <input
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="Email address"
                    />
                  </div>
                  <div className="form-group">
                    <label>Role</label>
                    <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as UserRole)}>
                      <option value="Employee">Employee</option>
                      <option value="Agent">Agent</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              {tempPassword ? (
                <button className="btn btn-primary" onClick={resetInviteForm}>
                  Done
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={resetInviteForm}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleInvite}
                    disabled={inviting || !inviteName.trim() || !inviteEmail.trim()}
                  >
                    {inviting ? <span className="loading-spinner" /> : "Send Invite"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Deactivate Confirmation */}
      <ConfirmDialog
        isOpen={!!deactivateUser}
        title="Deactivate User"
        message={`Are you sure you want to deactivate ${deactivateUser?.name}? They will no longer be able to log in.`}
        variant="warning"
        confirmLabel="Deactivate"
        onConfirm={() => deactivateUser && handleToggleActive(deactivateUser)}
        onCancel={() => setDeactivateUser(null)}
      />
    </>
  );
}
