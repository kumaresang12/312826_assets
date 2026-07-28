import { useState } from "react";
import { User, Mail, Save, Trash2, AlertTriangle } from "lucide-react";
import { updateProfile, deleteAccount } from "../api-client";
import type { User as UserType, UserUpdate } from "../types";

interface ProfileProps {
  user: UserType | null;
  onUpdate: (user: UserType) => void;
  onShowToast: (message: string, type: "success" | "error") => void;
  onLogout: () => void;
}

export default function Profile({ user, onUpdate, onShowToast, onLogout }: ProfileProps) {
  const [formData, setFormData] = useState<UserUpdate>({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.email?.trim()) {
      setError("Email is required");
      return;
    }

    setLoading(true);

    try {
      const updatedUser = await updateProfile({
        name: formData.name || undefined,
        email: formData.email,
      });
      onUpdate(updatedUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);

    try {
      await deleteAccount();
      onShowToast("Your account has been deleted", "success");
      onLogout();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : "Failed to delete account", "error");
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (!user) {
    return (
      <div className="loading-container">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "600px" }}>
      {/* Profile Information */}
      <div className="card" style={{ marginBottom: "var(--space-6)" }}>
        <div className="card-header">
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", color: "var(--color-gray-900)", display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <User size={20} />
            Profile Information
          </h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="form-error" style={{ marginBottom: "var(--space-4)" }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="name">
                Name
              </label>
              <input
                type="text"
                id="name"
                className="form-input"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your name"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email address
              </label>
              <div style={{ position: "relative" }}>
                <Mail
                  size={18}
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--color-gray-400)",
                  }}
                />
                <input
                  type="email"
                  id="email"
                  className="form-input"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  required
                  style={{ paddingLeft: "40px" }}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <span className="spinner" />
              ) : (
                <>
                  <Save size={18} />
                  Save changes
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Account Information */}
      <div className="card" style={{ marginBottom: "var(--space-6)" }}>
        <div className="card-header">
          <h2 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-semibold)", color: "var(--color-gray-900)" }}>
            Account Information
          </h2>
        </div>
        <div className="card-body">
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <div>
              <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-500)", marginBottom: "var(--space-1)" }}>
                Account ID
              </p>
              <p style={{ fontFamily: "monospace", fontSize: "var(--font-size-sm)", color: "var(--color-gray-700)" }}>
                {user.id}
              </p>
            </div>
            <div>
              <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-500)", marginBottom: "var(--space-1)" }}>
                Member since
              </p>
              <p style={{ color: "var(--color-gray-700)" }}>
                {formatDate(user.created_at)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-500)", marginBottom: "var(--space-1)" }}>
                Email verification
              </p>
              <p style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                {user.email_verified ? (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "var(--space-1) var(--space-3)",
                      fontSize: "var(--font-size-xs)",
                      fontWeight: "var(--font-weight-medium)",
                      borderRadius: "var(--radius-full)",
                      backgroundColor: "var(--color-success-50)",
                      color: "var(--color-success-600)",
                    }}
                  >
                    Verified
                  </span>
                ) : (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "var(--space-1) var(--space-3)",
                      fontSize: "var(--font-size-xs)",
                      fontWeight: "var(--font-weight-medium)",
                      borderRadius: "var(--radius-full)",
                      backgroundColor: "var(--color-warning-50)",
                      color: "var(--color-warning-600)",
                    }}
                  >
                    Not verified
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="danger-zone">
        <h3>
          <AlertTriangle size={18} style={{ display: "inline", marginRight: "var(--space-2)", verticalAlign: "middle" }} />
          Delete Account
        </h3>
        <p>
          Once you delete your account, there is no going back. All your data, including items,
          will be permanently deleted.
        </p>
        {showDeleteConfirm ? (
          <div style={{ display: "flex", gap: "var(--space-3)", alignItems: "center" }}>
            <span style={{ fontSize: "var(--font-size-sm)", fontWeight: "var(--font-weight-medium)" }}>
              Are you sure?
            </span>
            <button
              className="btn btn-danger"
              onClick={handleDeleteAccount}
              disabled={deleteLoading}
            >
              {deleteLoading ? <span className="spinner" /> : "Yes, delete my account"}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={deleteLoading}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn btn-danger" onClick={() => setShowDeleteConfirm(true)}>
            <Trash2 size={18} />
            Delete account
          </button>
        )}
      </div>
    </div>
  );
}
