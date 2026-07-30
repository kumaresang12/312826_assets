import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building,
  Folder,
  Clock,
  Users,
  Bell,
  Save,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  UserPlus,
  X,
} from "lucide-react";
import {
  getOrganizationSettings,
  updateOrganizationSettings,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getSlaRules,
  updateSlaRule,
  getUsers,
  inviteUser,
  updateUser,
  deleteUser,
  getNotificationSettings,
  updateNotificationSettings,
} from "../api-client";
import type {
  User,
  OrganizationSettings as OrgSettings,
  Category,
  SLARule,
  UserRole,
  UserStatus,
  NotificationSettings as NotifSettings,
  Priority,
} from "../types";

interface SettingsProps {
  user: User;
}

type SettingsTab = "general" | "categories" | "sla" | "users" | "notifications";

const tabs: { id: SettingsTab; label: string; icon: React.ReactNode; adminOnly: boolean }[] = [
  { id: "general", label: "General", icon: <Building size={18} />, adminOnly: true },
  { id: "categories", label: "Categories", icon: <Folder size={18} />, adminOnly: true },
  { id: "sla", label: "SLA Rules", icon: <Clock size={18} />, adminOnly: true },
  { id: "users", label: "Users & Agents", icon: <Users size={18} />, adminOnly: true },
  { id: "notifications", label: "Notifications", icon: <Bell size={18} />, adminOnly: false },
];

const notificationEvents = [
  { key: "new_assigned", label: "New request assigned" },
  { key: "status_changed", label: "Request status changed" },
  { key: "new_comment", label: "New comment added" },
  { key: "sla_warning", label: "SLA warning" },
  { key: "sla_breach", label: "SLA breach" },
  { key: "request_resolved", label: "Request resolved" },
  { key: "daily_summary", label: "Daily summary" },
  { key: "weekly_report", label: "Weekly report" },
];

export default function Settings({ user }: SettingsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as SettingsTab) || "notifications";
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    user.role === "admin" ? initialTab : "notifications"
  );

  // General Settings State
  const [orgSettings, setOrgSettings] = useState<OrgSettings | null>(null);
  const [orgSettingsLoading, setOrgSettingsLoading] = useState(false);
  const [orgSettingsSaving, setOrgSettingsSaving] = useState(false);

  // Categories State
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "", icon: "" });

  // SLA Rules State
  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [slaLoading, setSlaLoading] = useState(false);
  const [slaSaving, setSlaSaving] = useState(false);

  // Users State
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilter, setUserFilter] = useState<{ role?: UserRole; status?: UserStatus; search: string }>({
    search: "",
  });
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: "", role: "employee" as UserRole });
  const [inviting, setInviting] = useState(false);

  // Notifications State
  const [notifSettings, setNotifSettings] = useState<NotifSettings | null>(null);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifSaving, setNotifSaving] = useState(false);

  // Update URL when tab changes
  useEffect(() => {
    setSearchParams({ tab: activeTab }, { replace: true });
  }, [activeTab, setSearchParams]);

  // Fetch data based on active tab
  useEffect(() => {
    const fetchTabData = async () => {
      switch (activeTab) {
        case "general":
          if (!orgSettings) {
            setOrgSettingsLoading(true);
            try {
              const data = await getOrganizationSettings();
              setOrgSettings(data);
            } catch (e) {
              console.error("Failed to load org settings:", e);
            } finally {
              setOrgSettingsLoading(false);
            }
          }
          break;

        case "categories":
          if (categories.length === 0) {
            setCategoriesLoading(true);
            try {
              const data = await getCategories(true);
              setCategories(data);
            } catch (e) {
              console.error("Failed to load categories:", e);
            } finally {
              setCategoriesLoading(false);
            }
          }
          break;

        case "sla":
          if (slaRules.length === 0) {
            setSlaLoading(true);
            try {
              const data = await getSlaRules();
              setSlaRules(data);
            } catch (e) {
              console.error("Failed to load SLA rules:", e);
            } finally {
              setSlaLoading(false);
            }
          }
          break;

        case "users":
          if (users.length === 0) {
            setUsersLoading(true);
            try {
              const data = await getUsers();
              setUsers(data);
            } catch (e) {
              console.error("Failed to load users:", e);
            } finally {
              setUsersLoading(false);
            }
          }
          break;

        case "notifications":
          if (!notifSettings) {
            setNotifLoading(true);
            try {
              const data = await getNotificationSettings(user.id);
              setNotifSettings(data);
            } catch (e) {
              console.error("Failed to load notification settings:", e);
            } finally {
              setNotifLoading(false);
            }
          }
          break;
      }
    };

    fetchTabData();
  }, [activeTab, orgSettings, categories.length, slaRules.length, users.length, notifSettings, user.id]);

  // Save general settings
  const saveOrgSettings = async () => {
    if (!orgSettings) return;
    setOrgSettingsSaving(true);
    try {
      const updated = await updateOrganizationSettings(orgSettings);
      setOrgSettings(updated);
    } catch (e) {
      console.error("Failed to save org settings:", e);
    } finally {
      setOrgSettingsSaving(false);
    }
  };

  // Category operations
  const handleSaveCategory = async () => {
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, categoryForm);
      } else {
        await createCategory(categoryForm);
      }
      const data = await getCategories(true);
      setCategories(data);
      setShowCategoryModal(false);
      setCategoryForm({ name: "", description: "", icon: "" });
      setEditingCategory(null);
    } catch (e) {
      console.error("Failed to save category:", e);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    try {
      await deleteCategory(id);
      setCategories(categories.filter((c) => c.id !== id));
    } catch (e) {
      console.error("Failed to delete category:", e);
      alert("Cannot delete category with associated requests");
    }
  };

  // SLA operations
  const handleSlaChange = (ruleId: string, field: string, value: number) => {
    setSlaRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId ? { ...rule, [field]: value } : rule
      )
    );
  };

  const saveSlaRules = async () => {
    setSlaSaving(true);
    try {
      for (const rule of slaRules) {
        await updateSlaRule(rule.id, {
          first_response_hours: rule.first_response_hours,
          resolution_hours: rule.resolution_hours,
          escalation_hours: rule.escalation_hours,
        });
      }
    } catch (e) {
      console.error("Failed to save SLA rules:", e);
    } finally {
      setSlaSaving(false);
    }
  };

  // User operations
  const handleInviteUser = async () => {
    setInviting(true);
    try {
      const newUser = await inviteUser({
        email: inviteForm.email,
        role: inviteForm.role,
        send_invitation: true,
      });
      setUsers([...users, newUser]);
      setShowInviteModal(false);
      setInviteForm({ email: "", role: "employee" });
    } catch (e) {
      console.error("Failed to invite user:", e);
    } finally {
      setInviting(false);
    }
  };

  const handleUpdateUserStatus = async (userId: string, status: UserStatus) => {
    try {
      await updateUser(userId, { status });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status } : u))
      );
    } catch (e) {
      console.error("Failed to update user:", e);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      await deleteUser(userId);
      setUsers(users.filter((u) => u.id !== userId));
    } catch (e) {
      console.error("Failed to delete user:", e);
    }
  };

  // Notification operations
  const handleNotifToggle = (eventKey: string, channel: "email" | "in_app" | "push") => {
    if (!notifSettings) return;
    setNotifSettings({
      ...notifSettings,
      preferences: notifSettings.preferences.map((pref) =>
        pref.event === eventKey ? { ...pref, [channel]: !pref[channel] } : pref
      ),
    });
  };

  const saveNotifSettings = async () => {
    if (!notifSettings) return;
    setNotifSaving(true);
    try {
      await updateNotificationSettings(user.id, notifSettings);
    } catch (e) {
      console.error("Failed to save notification settings:", e);
    } finally {
      setNotifSaving(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (userFilter.role && u.role !== userFilter.role) return false;
    if (userFilter.status && u.status !== userFilter.status) return false;
    if (userFilter.search) {
      const search = userFilter.search.toLowerCase();
      if (!u.name.toLowerCase().includes(search) && !u.email.toLowerCase().includes(search)) {
        return false;
      }
    }
    return true;
  });

  const visibleTabs = tabs.filter((tab) => !tab.adminOnly || user.role === "admin");

  const priorityLabels: Record<Priority, string> = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
  };

  return (
    <div>
      {/* Tabs */}
      <div className="tabs mb-6">
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span style={{ marginLeft: "var(--spacing-2)" }}>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* General Tab */}
      {activeTab === "general" && user.role === "admin" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Organization Settings</h3>
          </div>
          <div className="card-body">
            {orgSettingsLoading ? (
              <div className="skeleton" style={{ height: 200 }} />
            ) : orgSettings ? (
              <div style={{ maxWidth: 600 }}>
                <div className="form-group">
                  <label className="form-label">Organization Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={orgSettings.name}
                    onChange={(e) => setOrgSettings({ ...orgSettings, name: e.target.value })}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Timezone</label>
                    <select
                      className="form-select"
                      value={orgSettings.timezone}
                      onChange={(e) => setOrgSettings({ ...orgSettings, timezone: e.target.value })}
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Date Format</label>
                    <select
                      className="form-select"
                      value={orgSettings.date_format}
                      onChange={(e) => setOrgSettings({ ...orgSettings, date_format: e.target.value })}
                    >
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Default Priority</label>
                    <select
                      className="form-select"
                      value={orgSettings.default_priority}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, default_priority: e.target.value as Priority })
                      }
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Auto-close resolved after (days)</label>
                    <input
                      type="number"
                      className="form-input"
                      min={1}
                      max={90}
                      value={orgSettings.auto_close_days}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, auto_close_days: parseInt(e.target.value) })
                      }
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Business Hours Start</label>
                    <input
                      type="time"
                      className="form-input"
                      value={orgSettings.business_hours_start}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, business_hours_start: e.target.value })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Business Hours End</label>
                    <input
                      type="time"
                      className="form-input"
                      value={orgSettings.business_hours_end}
                      onChange={(e) =>
                        setOrgSettings({ ...orgSettings, business_hours_end: e.target.value })
                      }
                    />
                  </div>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={saveOrgSettings}
                  disabled={orgSettingsSaving}
                >
                  {orgSettingsSaving ? <span className="loading-spinner" /> : <Save size={18} />}
                  Save Changes
                </button>
              </div>
            ) : (
              <p>Failed to load settings</p>
            )}
          </div>
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === "categories" && user.role === "admin" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Categories</h3>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingCategory(null);
                setCategoryForm({ name: "", description: "", icon: "" });
                setShowCategoryModal(true);
              }}
            >
              <Plus size={18} />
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
                  <th style={{ width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categoriesLoading ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="skeleton" style={{ height: 100 }} />
                    </td>
                  </tr>
                ) : categories.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                        <p className="empty-state-text">No categories configured</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <>
                      <tr key={cat.id}>
                        <td>
                          {cat.sub_categories.length > 0 && (
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => {
                                const newSet = new Set(expandedCategories);
                                if (newSet.has(cat.id)) {
                                  newSet.delete(cat.id);
                                } else {
                                  newSet.add(cat.id);
                                }
                                setExpandedCategories(newSet);
                              }}
                            >
                              {expandedCategories.has(cat.id) ? (
                                <ChevronDown size={16} />
                              ) : (
                                <ChevronRight size={16} />
                              )}
                            </button>
                          )}
                        </td>
                        <td style={{ fontWeight: 500 }}>{cat.name}</td>
                        <td style={{ color: "var(--text-secondary)" }}>
                          {cat.description || "—"}
                        </td>
                        <td>{cat.sub_categories.length}</td>
                        <td>
                          <span
                            className={`badge ${cat.is_active ? "badge-resolved" : "badge-closed"}`}
                          >
                            {cat.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => {
                                setEditingCategory(cat);
                                setCategoryForm({
                                  name: cat.name,
                                  description: cat.description || "",
                                  icon: cat.icon || "",
                                });
                                setShowCategoryModal(true);
                              }}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => handleDeleteCategory(cat.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expandedCategories.has(cat.id) &&
                        cat.sub_categories.map((sub) => (
                          <tr key={sub.id} style={{ background: "var(--bg-secondary)" }}>
                            <td></td>
                            <td style={{ paddingLeft: "var(--spacing-8)" }}>{sub.name}</td>
                            <td style={{ color: "var(--text-secondary)" }}>
                              {sub.description || "—"}
                            </td>
                            <td>—</td>
                            <td>
                              <span
                                className={`badge ${sub.is_active ? "badge-resolved" : "badge-closed"}`}
                              >
                                {sub.is_active ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td></td>
                          </tr>
                        ))}
                    </>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SLA Rules Tab */}
      {activeTab === "sla" && user.role === "admin" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">SLA Rules</h3>
            <button
              className="btn btn-primary"
              onClick={saveSlaRules}
              disabled={slaSaving}
            >
              {slaSaving ? <span className="loading-spinner" /> : <Save size={18} />}
              Save Changes
            </button>
          </div>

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
                {slaLoading ? (
                  <tr>
                    <td colSpan={4}>
                      <div className="skeleton" style={{ height: 100 }} />
                    </td>
                  </tr>
                ) : (
                  slaRules.map((rule) => (
                    <tr key={rule.id}>
                      <td>
                        <div className="priority-indicator">
                          <span className={`priority-dot ${rule.priority}`} />
                          {priorityLabels[rule.priority]}
                        </div>
                      </td>
                      <td>
                        <input
                          type="number"
                          className="form-input"
                          style={{ width: 100 }}
                          min={1}
                          value={rule.first_response_hours}
                          onChange={(e) =>
                            handleSlaChange(rule.id, "first_response_hours", parseInt(e.target.value))
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="form-input"
                          style={{ width: 100 }}
                          min={1}
                          value={rule.resolution_hours}
                          onChange={(e) =>
                            handleSlaChange(rule.id, "resolution_hours", parseInt(e.target.value))
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="form-input"
                          style={{ width: 100 }}
                          min={1}
                          value={rule.escalation_hours}
                          onChange={(e) =>
                            handleSlaChange(rule.id, "escalation_hours", parseInt(e.target.value))
                          }
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === "users" && user.role === "admin" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Users & Agents</h3>
            <button className="btn btn-primary" onClick={() => setShowInviteModal(true)}>
              <UserPlus size={18} />
              Invite User
            </button>
          </div>

          {/* Filters */}
          <div className="filter-panel">
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email..."
              value={userFilter.search}
              onChange={(e) => setUserFilter({ ...userFilter, search: e.target.value })}
              style={{ width: 250 }}
            />
            <select
              className="form-select"
              value={userFilter.role || ""}
              onChange={(e) =>
                setUserFilter({ ...userFilter, role: (e.target.value as UserRole) || undefined })
              }
              style={{ width: "auto" }}
            >
              <option value="">All Roles</option>
              <option value="employee">Employee</option>
              <option value="agent">Agent</option>
              <option value="admin">Admin</option>
            </select>
            <select
              className="form-select"
              value={userFilter.status || ""}
              onChange={(e) =>
                setUserFilter({ ...userFilter, status: (e.target.value as UserStatus) || undefined })
              }
              style={{ width: "auto" }}
            >
              <option value="">All Status</option>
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
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Active</th>
                  <th style={{ width: 100 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersLoading ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="skeleton" style={{ height: 100 }} />
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                        <p className="empty-state-text">No users found</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                          <div className="user-avatar" style={{ width: 36, height: 36, fontSize: "var(--font-size-sm)" }}>
                            {u.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500 }}>{u.name}</div>
                            <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)" }}>
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            u.role === "admin"
                              ? "badge-open"
                              : u.role === "agent"
                              ? "badge-in-progress"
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
                              : "badge-closed"
                          }`}
                        >
                          {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                        </span>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>
                        {u.last_active
                          ? new Date(u.last_active).toLocaleDateString()
                          : "Never"}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                          {u.status === "active" ? (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleUpdateUserStatus(u.id, "inactive")}
                              disabled={u.id === user.id}
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleUpdateUserStatus(u.id, "active")}
                            >
                              Activate
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => handleDeleteUser(u.id)}
                            disabled={u.id === user.id}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Notification Preferences</h3>
            <button
              className="btn btn-primary"
              onClick={saveNotifSettings}
              disabled={notifSaving}
            >
              {notifSaving ? <span className="loading-spinner" /> : <Save size={18} />}
              Save Changes
            </button>
          </div>

          <div className="card-body">
            {notifLoading ? (
              <div className="skeleton" style={{ height: 200 }} />
            ) : notifSettings ? (
              <>
                <div className="table-container" style={{ marginBottom: "var(--spacing-6)" }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th style={{ width: 100, textAlign: "center" }}>Email</th>
                        <th style={{ width: 100, textAlign: "center" }}>In-App</th>
                        <th style={{ width: 100, textAlign: "center" }}>Push</th>
                      </tr>
                    </thead>
                    <tbody>
                      {notificationEvents.map((event) => {
                        const pref = notifSettings.preferences.find((p) => p.event === event.key);
                        return (
                          <tr key={event.key}>
                            <td>{event.label}</td>
                            <td style={{ textAlign: "center" }}>
                              <input
                                type="checkbox"
                                checked={pref?.email ?? true}
                                onChange={() => handleNotifToggle(event.key, "email")}
                                style={{ width: 18, height: 18 }}
                              />
                            </td>
                            <td style={{ textAlign: "center" }}>
                              {!event.key.includes("summary") && !event.key.includes("report") && (
                                <input
                                  type="checkbox"
                                  checked={pref?.in_app ?? true}
                                  onChange={() => handleNotifToggle(event.key, "in_app")}
                                  style={{ width: 18, height: 18 }}
                                />
                              )}
                            </td>
                            <td style={{ textAlign: "center" }}>
                              {!event.key.includes("summary") && !event.key.includes("report") && (
                                <input
                                  type="checkbox"
                                  checked={pref?.push ?? false}
                                  onChange={() => handleNotifToggle(event.key, "push")}
                                  style={{ width: 18, height: 18 }}
                                />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="form-row" style={{ maxWidth: 600 }}>
                  <div className="form-group">
                    <label className="form-label">Email Frequency</label>
                    <select
                      className="form-select"
                      value={notifSettings.email_frequency}
                      onChange={(e) =>
                        setNotifSettings({ ...notifSettings, email_frequency: e.target.value })
                      }
                    >
                      <option value="immediate">Immediate</option>
                      <option value="hourly">Hourly Digest</option>
                      <option value="daily">Daily Digest</option>
                    </select>
                  </div>
                </div>

                <div className="form-row" style={{ maxWidth: 600 }}>
                  <div className="form-group">
                    <label className="form-label">Quiet Hours Start</label>
                    <input
                      type="time"
                      className="form-input"
                      value={notifSettings.quiet_hours_start || ""}
                      onChange={(e) =>
                        setNotifSettings({
                          ...notifSettings,
                          quiet_hours_start: e.target.value || null,
                        })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quiet Hours End</label>
                    <input
                      type="time"
                      className="form-input"
                      value={notifSettings.quiet_hours_end || ""}
                      onChange={(e) =>
                        setNotifSettings({
                          ...notifSettings,
                          quiet_hours_end: e.target.value || null,
                        })
                      }
                    />
                  </div>
                </div>
              </>
            ) : (
              <p>Failed to load notification settings</p>
            )}
          </div>
        </div>
      )}

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h3>
              <button className="modal-close" onClick={() => setShowCategoryModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSaveCategory}
                disabled={!categoryForm.name}
              >
                {editingCategory ? "Save Changes" : "Add Category"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Invite User</h3>
              <button className="modal-close" onClick={() => setShowInviteModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                  placeholder="user@company.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-select"
                  value={inviteForm.role}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, role: e.target.value as UserRole })
                  }
                >
                  <option value="employee">Employee</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowInviteModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleInviteUser}
                disabled={!inviteForm.email || inviting}
              >
                {inviting ? <span className="loading-spinner" /> : <UserPlus size={18} />}
                Send Invitation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
