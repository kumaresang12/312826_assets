import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  FolderTree,
  Clock,
  Users,
  Bell,
  Save,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  X,
  Mail,
  UserPlus,
  MoreVertical,
} from "lucide-react";
import {
  getOrganizationSettings,
  updateOrganizationSettings,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  createSubCategory,
  deleteSubCategory,
  getSlaRules,
  updateSlaRule,
  getUsers,
  updateUser,
  inviteUser,
  getNotificationSettings,
  updateNotificationSettings,
} from "../api-client";
import type {
  User,
  OrganizationSettings,
  Category,
  SLARule,
  Priority,
  UserRole,
  NotificationSettings,
} from "../types";

interface SettingsScreenProps {
  user: User;
}

const TABS = [
  { id: "general", label: "General", icon: <Building2 size={18} />, adminOnly: true },
  { id: "categories", label: "Categories", icon: <FolderTree size={18} />, adminOnly: true },
  { id: "sla", label: "SLA Rules", icon: <Clock size={18} />, adminOnly: true },
  { id: "users", label: "Users & Agents", icon: <Users size={18} />, adminOnly: true },
  { id: "notifications", label: "Notifications", icon: <Bell size={18} />, adminOnly: false },
];

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
];

const DATE_FORMATS = [
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
];

const NOTIFICATION_EVENTS = [
  { event: "new_request_assigned", label: "New request assigned" },
  { event: "request_status_changed", label: "Request status changed" },
  { event: "new_comment_added", label: "New comment added" },
  { event: "sla_warning", label: "SLA warning" },
  { event: "sla_breach", label: "SLA breach" },
  { event: "request_resolved", label: "Request resolved" },
  { event: "daily_summary", label: "Daily summary" },
  { event: "weekly_report", label: "Weekly report" },
];

export default function SettingsScreen({ user }: SettingsScreenProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || (user.role === "admin" ? "general" : "notifications");

  // Determine which tabs to show
  const visibleTabs = TABS.filter((tab) => !tab.adminOnly || user.role === "admin");

  const setTab = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  return (
    <div>
      {/* Tab Navigation */}
      <div className="tabs" style={{ marginBottom: "var(--spacing-6)" }}>
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${currentTab === tab.id ? "active" : ""}`}
            onClick={() => setTab(tab.id)}
          >
            {tab.icon}
            <span style={{ marginLeft: "var(--spacing-2)" }}>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {currentTab === "general" && user.role === "admin" && <GeneralSettings />}
      {currentTab === "categories" && user.role === "admin" && <CategoriesSettings />}
      {currentTab === "sla" && user.role === "admin" && <SLASettings />}
      {currentTab === "users" && user.role === "admin" && <UsersSettings />}
      {currentTab === "notifications" && <NotificationsSettings user={user} />}
    </div>
  );
}

// ==================
// General Settings Tab
// ==================

function GeneralSettings() {
  const [settings, setSettings] = useState<OrganizationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getOrganizationSettings();
        setSettings(data);
      } catch (error) {
        console.error("Failed to fetch settings:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (field: keyof OrganizationSettings, value: string | number | number[]) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      await updateOrganizationSettings(settings);
      setHasChanges(false);
      alert("Settings saved successfully");
    } catch (error) {
      console.error("Failed to save settings:", error);
      alert("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton" style={{ height: 200, marginTop: "var(--spacing-4)" }} />
        </div>
      </div>
    );
  }

  if (!settings) {
    return <div className="card"><div className="card-body">Failed to load settings</div></div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Organization Settings</h3>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={!hasChanges || isSaving}
        >
          {isSaving ? <span className="loading-spinner" /> : <Save size={16} />}
          Save Changes
        </button>
      </div>
      <div className="card-body">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Organization Name</label>
            <input
              type="text"
              className="form-input"
              value={settings.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Time Zone</label>
            <select
              className="form-select"
              value={settings.timezone}
              onChange={(e) => handleChange("timezone", e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Date Format</label>
            <select
              className="form-select"
              value={settings.date_format}
              onChange={(e) => handleChange("date_format", e.target.value)}
            >
              {DATE_FORMATS.map((df) => (
                <option key={df.value} value={df.value}>{df.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Default Priority</label>
            <select
              className="form-select"
              value={settings.default_priority}
              onChange={(e) => handleChange("default_priority", e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Auto-close resolved requests after (days)</label>
            <input
              type="number"
              className="form-input"
              value={settings.auto_close_days}
              onChange={(e) => handleChange("auto_close_days", parseInt(e.target.value, 10))}
              min={1}
              max={90}
            />
          </div>
        </div>

        <div style={{ marginTop: "var(--spacing-6)" }}>
          <h4 style={{ fontSize: "var(--font-size-base)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--spacing-4)" }}>
            Business Hours
          </h4>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input
                type="time"
                className="form-input"
                value={settings.business_hours_start}
                onChange={(e) => handleChange("business_hours_start", e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Time</label>
              <input
                type="time"
                className="form-input"
                value={settings.business_hours_end}
                onChange={(e) => handleChange("business_hours_end", e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Business Days</label>
            <div style={{ display: "flex", gap: "var(--spacing-3)", flexWrap: "wrap" }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => (
                <label key={day} className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={settings.business_days.includes(index)}
                    onChange={(e) => {
                      const days = e.target.checked
                        ? [...settings.business_days, index].sort()
                        : settings.business_days.filter((d) => d !== index);
                      handleChange("business_days", days);
                    }}
                  />
                  <span>{day}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================
// Categories Settings Tab
// ==================

function CategoriesSettings() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [addingSubTo, setAddingSubTo] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);

  const fetchCategories = async () => {
    try {
      const data = await getCategories(true);
      setCategories(data);
    } catch (error) {
      console.error("Failed to fetch categories:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const openAddModal = () => {
    setFormName("");
    setFormDescription("");
    setFormIsActive(true);
    setEditingCategory(null);
    setAddingSubTo(null);
    setShowAddModal(true);
  };

  const openEditModal = (category: Category) => {
    setFormName(category.name);
    setFormDescription(category.description || "");
    setFormIsActive(category.is_active);
    setEditingCategory(category);
    setAddingSubTo(null);
    setShowAddModal(true);
  };

  const openAddSubModal = (categoryId: string) => {
    setFormName("");
    setFormDescription("");
    setFormIsActive(true);
    setEditingCategory(null);
    setAddingSubTo(categoryId);
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    if (!formName.trim()) return;

    try {
      if (addingSubTo) {
        // Adding sub-category
        await createSubCategory(addingSubTo, {
          name: formName.trim(),
          description: formDescription.trim() || null,
          is_active: formIsActive,
        });
      } else if (editingCategory) {
        // Editing category
        await updateCategory(editingCategory.id, {
          name: formName.trim(),
          description: formDescription.trim() || null,
          is_active: formIsActive,
        });
      } else {
        // Adding category
        await createCategory({
          name: formName.trim(),
          description: formDescription.trim() || null,
          is_active: formIsActive,
        });
      }

      setShowAddModal(false);
      fetchCategories();
    } catch (error) {
      console.error("Failed to save category:", error);
      alert("Failed to save category");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;

    try {
      await deleteCategory(id);
      fetchCategories();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Failed to delete category:", error);
      alert(`Failed to delete category: ${errorMessage}`);
    }
  };

  const handleDeleteSubCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sub-category?")) return;

    try {
      await deleteSubCategory(id);
      fetchCategories();
    } catch (error) {
      console.error("Failed to delete sub-category:", error);
      alert("Failed to delete sub-category");
    }
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton" style={{ height: 200, marginTop: "var(--spacing-4)" }} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Categories</h3>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            Add Category
          </button>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th>Name</th>
                <th>Description</th>
                <th>Sub-categories</th>
                <th>Status</th>
                <th className="actions-cell"></th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <FolderTree size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No categories yet</p>
                    </div>
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <>
                    <tr key={category.id}>
                      <td>
                        {category.sub_categories.length > 0 && (
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => toggleExpand(category.id)}
                          >
                            {expandedIds.has(category.id) ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </button>
                        )}
                      </td>
                      <td style={{ fontWeight: "var(--font-weight-medium)" }}>
                        {category.name}
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>
                        {category.description || "-"}
                      </td>
                      <td>{category.sub_categories.length}</td>
                      <td>
                        <span
                          className={`badge ${category.is_active ? "badge-resolved" : "badge-pending"}`}
                        >
                          {category.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openAddSubModal(category.id)}
                            title="Add sub-category"
                          >
                            <Plus size={14} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEditModal(category)}
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDeleteCategory(category.id)}
                            title="Delete"
                            style={{ color: "var(--color-error-600)" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedIds.has(category.id) &&
                      category.sub_categories.map((sub) => (
                        <tr key={sub.id} style={{ background: "var(--bg-secondary)" }}>
                          <td></td>
                          <td style={{ paddingLeft: "var(--spacing-8)" }}>
                            ↳ {sub.name}
                          </td>
                          <td style={{ color: "var(--text-secondary)" }}>
                            {sub.description || "-"}
                          </td>
                          <td></td>
                          <td>
                            <span
                              className={`badge ${sub.is_active ? "badge-resolved" : "badge-pending"}`}
                            >
                              {sub.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="actions-cell">
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => handleDeleteSubCategory(sub.id)}
                              title="Delete"
                              style={{ color: "var(--color-error-600)" }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory
                  ? "Edit Category"
                  : addingSubTo
                  ? "Add Sub-Category"
                  : "Add Category"}
              </h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Category name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Optional description"
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!formName.trim()}
              >
                {editingCategory ? "Save Changes" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==================
// SLA Settings Tab
// ==================

function SLASettings() {
  const [rules, setRules] = useState<SLARule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);

  const fetchRules = async () => {
    try {
      const data = await getSlaRules();
      setRules(data);
    } catch (error) {
      console.error("Failed to fetch SLA rules:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleUpdate = async (rule: SLARule, field: string, value: number) => {
    setIsSaving(rule.id);
    try {
      const updated = await updateSlaRule(rule.id, { [field]: value });
      setRules((prev) => prev.map((r) => (r.id === rule.id ? updated : r)));
    } catch (error) {
      console.error("Failed to update SLA rule:", error);
      alert("Failed to update SLA rule");
    } finally {
      setIsSaving(null);
    }
  };

  const priorityLabels: Record<Priority, string> = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
  };

  const priorityOrder: Priority[] = ["critical", "high", "medium", "low"];

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton" style={{ height: 200, marginTop: "var(--spacing-4)" }} />
        </div>
      </div>
    );
  }

  const sortedRules = [...rules].sort(
    (a, b) => priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority)
  );

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">SLA Rules</h3>
      </div>
      <div className="card-body">
        <p style={{ color: "var(--text-secondary)", marginBottom: "var(--spacing-6)" }}>
          Configure response and resolution time targets for each priority level.
        </p>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>First Response (hours)</th>
                <th>Resolution Time (hours)</th>
                <th>Escalation After (hours)</th>
              </tr>
            </thead>
            <tbody>
              {sortedRules.map((rule) => (
                <tr key={rule.id}>
                  <td>
                    <div className="priority-indicator">
                      <span className={`priority-dot ${rule.priority}`} />
                      <strong>{priorityLabels[rule.priority]}</strong>
                    </div>
                  </td>
                  <td>
                    <input
                      type="number"
                      className="form-input"
                      style={{ width: 100 }}
                      value={rule.first_response_hours}
                      onChange={(e) =>
                        handleUpdate(rule, "first_response_hours", parseFloat(e.target.value))
                      }
                      disabled={isSaving === rule.id}
                      min={0.5}
                      step={0.5}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="form-input"
                      style={{ width: 100 }}
                      value={rule.resolution_hours}
                      onChange={(e) =>
                        handleUpdate(rule, "resolution_hours", parseFloat(e.target.value))
                      }
                      disabled={isSaving === rule.id}
                      min={1}
                      step={1}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="form-input"
                      style={{ width: 100 }}
                      value={rule.escalation_hours}
                      onChange={(e) =>
                        handleUpdate(rule, "escalation_hours", parseFloat(e.target.value))
                      }
                      disabled={isSaving === rule.id}
                      min={0.5}
                      step={0.5}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ==================
// Users Settings Tab
// ==================

function UsersSettings() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);

  // Filters
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("employee");
  const [isInviting, setIsInviting] = useState(false);

  // Edit form
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("employee");
  const [editStatus, setEditStatus] = useState<string>("active");
  const [editDepartment, setEditDepartment] = useState("");

  const fetchUsers = async () => {
    try {
      const data = await getUsers({
        role: roleFilter as UserRole | undefined,
        status: statusFilter as "active" | "inactive" | "pending" | undefined,
        search: searchQuery || undefined,
      });
      setUsers(data);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter, searchQuery]);

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditRole(user.role);
    setEditStatus(user.status);
    setEditDepartment(user.department || "");
    setShowEditModal(true);
    setActionMenuOpen(null);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;

    setIsInviting(true);
    try {
      await inviteUser({
        email: inviteEmail.trim(),
        role: inviteRole,
        send_invitation: true,
      });
      setShowInviteModal(false);
      setInviteEmail("");
      setInviteRole("employee");
      fetchUsers();
    } catch (error) {
      console.error("Failed to invite user:", error);
      alert("Failed to invite user");
    } finally {
      setIsInviting(false);
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    try {
      await updateUser(editingUser.id, {
        name: editName.trim(),
        role: editRole,
        status: editStatus as "active" | "inactive" | "pending",
        department: editDepartment.trim() || null,
      });
      setShowEditModal(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      console.error("Failed to update user:", error);
      alert("Failed to update user");
    }
  };

  const handleDeactivate = async (userId: string) => {
    if (!confirm("Are you sure you want to deactivate this user?")) return;

    try {
      await updateUser(userId, { status: "inactive" });
      fetchUsers();
    } catch (error) {
      console.error("Failed to deactivate user:", error);
      alert("Failed to deactivate user");
    }
  };

  const formatRelativeTime = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Users & Agents</h3>
          <button className="btn btn-primary" onClick={() => setShowInviteModal(true)}>
            <UserPlus size={16} />
            Invite User
          </button>
        </div>

        {/* Filters */}
        <div
          style={{
            padding: "var(--spacing-4)",
            borderBottom: "1px solid var(--border-light)",
            display: "flex",
            gap: "var(--spacing-3)",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            className="form-input"
            style={{ width: 200 }}
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: 140 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="agent">Agent</option>
            <option value="admin">Admin</option>
          </select>
          <select
            className="form-select"
            style={{ width: 140 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Active</th>
                <th className="actions-cell"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td><div className="skeleton skeleton-text medium" /></td>
                    <td><div className="skeleton skeleton-text medium" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td><div className="skeleton skeleton-text short" /></td>
                    <td></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <Users size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No users found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                        <div className="user-avatar">{getInitials(u.name)}</div>
                        <span style={{ fontWeight: "var(--font-weight-medium)" }}>{u.name}</span>
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.role === "admin"
                            ? "badge-new"
                            : u.role === "agent"
                            ? "badge-open"
                            : "badge-pending"
                        }`}
                      >
                        {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          u.status === "active"
                            ? "badge-resolved"
                            : u.status === "pending"
                            ? "badge-in-progress"
                            : "badge-cancelled"
                        }`}
                      >
                        {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                      </span>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {formatRelativeTime(u.last_active)}
                    </td>
                    <td className="actions-cell">
                      <div className="dropdown" style={{ position: "relative" }}>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() =>
                            setActionMenuOpen(actionMenuOpen === u.id ? null : u.id)
                          }
                        >
                          <MoreVertical size={16} />
                        </button>
                        {actionMenuOpen === u.id && (
                          <div className="dropdown-menu" style={{ right: 0, left: "auto" }}>
                            <div
                              className="dropdown-item"
                              onClick={() => openEditModal(u)}
                            >
                              <Edit2 size={14} />
                              Edit
                            </div>
                            {u.status === "active" && (
                              <div
                                className="dropdown-item danger"
                                onClick={() => {
                                  handleDeactivate(u.id);
                                  setActionMenuOpen(null);
                                }}
                              >
                                <X size={14} />
                                Deactivate
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Invite User</h3>
              <button className="modal-close" onClick={() => setShowInviteModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email Address</label>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                  <Mail size={18} style={{ color: "var(--text-tertiary)" }} />
                  <input
                    type="email"
                    className="form-input"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="user@example.com"
                    style={{ flex: 1 }}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                >
                  <option value="employee">Employee</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowInviteModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleInvite}
                disabled={!inviteEmail.trim() || isInviting}
              >
                {isInviting ? <span className="loading-spinner" /> : <Mail size={16} />}
                Send Invitation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editingUser.email}
                  disabled
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                  >
                    <option value="employee">Employee</option>
                    <option value="agent">Agent</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editDepartment}
                  onChange={(e) => setEditDepartment(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdateUser}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==================
// Notifications Settings Tab
// ==================

function NotificationsSettings({ user }: { user: User }) {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getNotificationSettings(user.id);
        setSettings(data);
      } catch (error) {
        console.error("Failed to fetch notification settings:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, [user.id]);

  const handleToggle = (event: string, channel: "email" | "in_app" | "push") => {
    if (!settings) return;

    const updatedPrefs = settings.preferences.map((pref) =>
      pref.event === event ? { ...pref, [channel]: !pref[channel] } : pref
    );

    setSettings({ ...settings, preferences: updatedPrefs });
  };

  const handleEnableAll = () => {
    if (!settings) return;
    const updatedPrefs = settings.preferences.map((pref) => ({
      ...pref,
      email: true,
      in_app: true,
      push: true,
    }));
    setSettings({ ...settings, preferences: updatedPrefs });
  };

  const handleDisableAll = () => {
    if (!settings) return;
    const updatedPrefs = settings.preferences.map((pref) => ({
      ...pref,
      email: false,
      in_app: false,
      push: false,
    }));
    setSettings({ ...settings, preferences: updatedPrefs });
  };

  const handleSave = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      await updateNotificationSettings(user.id, settings);
      alert("Notification preferences saved");
    } catch (error) {
      console.error("Failed to save notification settings:", error);
      alert("Failed to save notification settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton" style={{ height: 200, marginTop: "var(--spacing-4)" }} />
        </div>
      </div>
    );
  }

  if (!settings) {
    return <div className="card"><div className="card-body">Failed to load notification settings</div></div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Notification Preferences</h3>
        <div style={{ display: "flex", gap: "var(--spacing-2)" }}>
          <button className="btn btn-ghost btn-sm" onClick={handleEnableAll}>
            Enable All
          </button>
          <button className="btn btn-ghost btn-sm" onClick={handleDisableAll}>
            Disable All
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? <span className="loading-spinner" /> : <Save size={16} />}
            Save
          </button>
        </div>
      </div>
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Event</th>
              <th style={{ textAlign: "center" }}>Email</th>
              <th style={{ textAlign: "center" }}>In-App</th>
              <th style={{ textAlign: "center" }}>Push</th>
            </tr>
          </thead>
          <tbody>
            {NOTIFICATION_EVENTS.map((ne) => {
              const pref = settings.preferences.find((p) => p.event === ne.event);
              if (!pref) return null;

              const isDigestOnly = ne.event.includes("summary") || ne.event.includes("report");

              return (
                <tr key={ne.event}>
                  <td>{ne.label}</td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={pref.email}
                      onChange={() => handleToggle(ne.event, "email")}
                      style={{ width: 18, height: 18, accentColor: "var(--color-primary-600)" }}
                    />
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {isDigestOnly ? (
                      <span style={{ color: "var(--text-tertiary)" }}>—</span>
                    ) : (
                      <input
                        type="checkbox"
                        checked={pref.in_app}
                        onChange={() => handleToggle(ne.event, "in_app")}
                        style={{ width: 18, height: 18, accentColor: "var(--color-primary-600)" }}
                      />
                    )}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {isDigestOnly ? (
                      <span style={{ color: "var(--text-tertiary)" }}>—</span>
                    ) : (
                      <input
                        type="checkbox"
                        checked={pref.push}
                        onChange={() => handleToggle(ne.event, "push")}
                        style={{ width: 18, height: 18, accentColor: "var(--color-primary-600)" }}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Email Settings */}
      <div className="card-body" style={{ borderTop: "1px solid var(--border-light)" }}>
        <h4 style={{ fontSize: "var(--font-size-base)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--spacing-4)" }}>
          Email Settings
        </h4>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Email Frequency</label>
            <select
              className="form-select"
              value={settings.email_frequency}
              onChange={(e) => setSettings({ ...settings, email_frequency: e.target.value })}
            >
              <option value="immediate">Immediate</option>
              <option value="hourly">Hourly Digest</option>
              <option value="daily">Daily Digest</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Quiet Hours Start</label>
            <input
              type="time"
              className="form-input"
              value={settings.quiet_hours_start || ""}
              onChange={(e) =>
                setSettings({ ...settings, quiet_hours_start: e.target.value || null })
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">Quiet Hours End</label>
            <input
              type="time"
              className="form-input"
              value={settings.quiet_hours_end || ""}
              onChange={(e) =>
                setSettings({ ...settings, quiet_hours_end: e.target.value || null })
              }
            />
          </div>
        </div>
        <p className="form-hint">
          During quiet hours, you won&apos;t receive push notifications.
        </p>
      </div>
    </div>
  );
}
