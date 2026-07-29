import { useState, useEffect } from "react";
import {
  Building,
  Folder,
  Clock,
  Users,
  Bell,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  getSettings,
  updateGeneralSettings,
  getCategories,
  createCategory,
  updateCategory,
  createSubcategory,
  getSLARules,
  createSLARule,
  updateSLARule,
  deleteSLARule,
  getUsers,
  inviteUser,
  updateUser,
  updateNotificationSettings,
} from "../api-client";
import type {
  GeneralSettings,
  NotificationSettings,
  Category,
  Subcategory,
  SLARule,
  SLARuleUpdate,
  User,
  UserRole,
  Priority,
} from "../types";

interface SettingsProps {
  user: User;
}

type TabId = "general" | "categories" | "sla" | "users" | "notifications";

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "general", label: "General", icon: <Building size={18} /> },
  { id: "categories", label: "Categories", icon: <Folder size={18} /> },
  { id: "sla", label: "SLA Rules", icon: <Clock size={18} /> },
  { id: "users", label: "Users & Agents", icon: <Users size={18} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={18} /> },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "employee", label: "Employee" },
  { value: "agent", label: "Agent" },
  { value: "admin", label: "Admin" },
];

export default function Settings({ user: _user }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Data states
  const [categories, setCategories] = useState<Category[]>([]);
  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Form states
  const [generalForm, setGeneralForm] = useState<GeneralSettings | null>(null);
  const [notificationForm, setNotificationForm] = useState<NotificationSettings | null>(null);

  // Modal states
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [showSLAModal, setShowSLAModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingSubcategory, setEditingSubcategory] = useState<{ category: Category; subcategory: Subcategory | null } | null>(null);
  const [editingSLA, setEditingSLA] = useState<SLARule | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [settingsData, categoriesData, slaData, usersData] = await Promise.all([
          getSettings(),
          getCategories(),
          getSLARules(),
          getUsers(),
        ]);
        setGeneralForm(settingsData.general);
        setNotificationForm(settingsData.notifications);
        setCategories(categoriesData);
        setSlaRules(slaData);
        setUsers(usersData);
      } catch (error) {
        console.error("Failed to fetch settings:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSaveGeneral = async () => {
    if (!generalForm) return;
    setSaving(true);
    try {
      await updateGeneralSettings(generalForm);
    } catch (error) {
      console.error("Failed to save general settings:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    if (!notificationForm) return;
    setSaving(true);
    try {
      await updateNotificationSettings(notificationForm);
    } catch (error) {
      console.error("Failed to save notification settings:", error);
    } finally {
      setSaving(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  if (loading) {
    return (
      <div className="loading-overlay" style={{ position: "relative", minHeight: 400 }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure your HelpDesk Portal</p>
        </div>
      </div>

      <div className="card">
        {/* Tabs */}
        <div className="tabs" style={{ padding: "0 var(--spacing-4)", background: "var(--color-slate-50)" }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
              style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="card-body">
          {/* General Settings */}
          {activeTab === "general" && generalForm && (
            <div style={{ maxWidth: 600 }}>
              <h3 className="mb-4" style={{ fontSize: "var(--font-size-lg)" }}>General Settings</h3>

              <div className="form-group">
                <label className="form-label">Organization Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={generalForm.organization_name}
                  onChange={(e) =>
                    setGeneralForm({ ...generalForm, organization_name: e.target.value })
                  }
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Timezone</label>
                  <select
                    className="form-select"
                    value={generalForm.timezone}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, timezone: e.target.value })
                    }
                  >
                    <option value="America/New_York">America/New York (EST)</option>
                    <option value="America/Chicago">America/Chicago (CST)</option>
                    <option value="America/Denver">America/Denver (MST)</option>
                    <option value="America/Los_Angeles">America/Los Angeles (PST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                    <option value="Europe/Paris">Europe/Paris (CET)</option>
                    <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date Format</label>
                  <select
                    className="form-select"
                    value={generalForm.date_format}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, date_format: e.target.value })
                    }
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Business Hours Start</label>
                  <input
                    type="time"
                    className="form-input"
                    value={generalForm.business_hours_start}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, business_hours_start: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Business Hours End</label>
                  <input
                    type="time"
                    className="form-input"
                    value={generalForm.business_hours_end}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, business_hours_end: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-actions" style={{ justifyContent: "flex-start", borderTop: "none", marginTop: "var(--spacing-4)", paddingTop: 0 }}>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveGeneral}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="loading-spinner" size={16} /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* Categories */}
          {activeTab === "categories" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-4)" }}>
                <h3 style={{ fontSize: "var(--font-size-lg)" }}>Categories</h3>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEditingCategory(null);
                    setShowCategoryModal(true);
                  }}
                >
                  <Plus size={16} />
                  Add Category
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
                {categories.map((category) => (
                  <div key={category.id} style={{ border: "1px solid var(--color-slate-200)", borderRadius: "var(--radius-lg)" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "var(--spacing-3) var(--spacing-4)",
                        background: "var(--color-slate-50)",
                        borderRadius: "var(--radius-lg) var(--radius-lg) 0 0",
                        cursor: "pointer",
                      }}
                      onClick={() => toggleCategory(category.id)}
                    >
                      {expandedCategories.has(category.id) ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronRight size={18} />
                      )}
                      <span className="font-medium" style={{ flex: 1, marginLeft: "var(--spacing-2)" }}>
                        {category.name}
                      </span>
                      <span
                        className={`badge ${category.is_active ? "badge-status-resolved" : "badge-status-closed"}`}
                      >
                        {category.is_active ? "Active" : "Inactive"}
                      </span>
                      <button
                        className="btn btn-icon btn-ghost btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCategory(category);
                          setShowCategoryModal(true);
                        }}
                      >
                        <Edit2 size={14} />
                      </button>
                    </div>

                    {expandedCategories.has(category.id) && (
                      <div style={{ padding: "var(--spacing-3) var(--spacing-4)" }}>
                        {category.subcategories.length === 0 ? (
                          <p className="text-sm text-muted">No sub-categories</p>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
                            {category.subcategories.map((sub) => (
                              <div
                                key={sub.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  padding: "var(--spacing-2) var(--spacing-3)",
                                  background: "white",
                                  border: "1px solid var(--color-slate-200)",
                                  borderRadius: "var(--radius-md)",
                                }}
                              >
                                <span className="text-sm" style={{ flex: 1 }}>
                                  {sub.name}
                                </span>
                                <span
                                  className={`badge ${sub.is_active ? "badge-status-resolved" : "badge-status-closed"}`}
                                  style={{ fontSize: "var(--font-size-xs)" }}
                                >
                                  {sub.is_active ? "Active" : "Inactive"}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ marginTop: "var(--spacing-3)" }}
                          onClick={() => {
                            setEditingSubcategory({ category, subcategory: null });
                            setShowSubcategoryModal(true);
                          }}
                        >
                          <Plus size={14} />
                          Add Sub-category
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLA Rules */}
          {activeTab === "sla" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-4)" }}>
                <h3 style={{ fontSize: "var(--font-size-lg)" }}>SLA Rules</h3>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEditingSLA(null);
                    setShowSLAModal(true);
                  }}
                >
                  <Plus size={16} />
                  Add Rule
                </button>
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Priority</th>
                      <th>Response Time</th>
                      <th>Resolution Time</th>
                      <th>Business Hours</th>
                      <th style={{ width: 100 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slaRules.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                            <Clock size={40} />
                            <p className="empty-state-title">No SLA rules defined</p>
                            <p className="empty-state-text">Create SLA rules to track response times</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      slaRules.map((rule) => (
                        <tr key={rule.id}>
                          <td className="font-medium">{rule.name}</td>
                          <td>
                            <span className={`badge badge-priority-${rule.priority}`}>
                              {rule.priority}
                            </span>
                          </td>
                          <td>{rule.response_time_hours}h</td>
                          <td>{rule.resolution_time_hours}h</td>
                          <td>{rule.business_hours_only ? "Yes" : "No"}</td>
                          <td>
                            <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                              <button
                                className="btn btn-icon btn-ghost btn-sm"
                                onClick={() => {
                                  setEditingSLA(rule);
                                  setShowSLAModal(true);
                                }}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                className="btn btn-icon btn-ghost btn-sm"
                                onClick={async () => {
                                  if (confirm("Delete this SLA rule?")) {
                                    await deleteSLARule(rule.id);
                                    setSlaRules(slaRules.filter((r) => r.id !== rule.id));
                                  }
                                }}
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

          {/* Users & Agents */}
          {activeTab === "users" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-4)" }}>
                <h3 style={{ fontSize: "var(--font-size-lg)" }}>Users & Agents</h3>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEditingUser(null);
                    setShowUserModal(true);
                  }}
                >
                  <Plus size={16} />
                  Invite User
                </button>
              </div>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Last Login</th>
                      <th style={{ width: 100 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="font-medium">
                          {u.first_name} {u.last_name}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className="badge badge-status-new" style={{ textTransform: "capitalize" }}>
                            {u.role}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              u.status === "active"
                                ? "badge-status-resolved"
                                : u.status === "pending"
                                ? "badge-status-pending"
                                : "badge-status-closed"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="text-sm text-muted">
                          {u.last_login_at
                            ? new Date(u.last_login_at).toLocaleDateString()
                            : "Never"}
                        </td>
                        <td>
                          <button
                            className="btn btn-icon btn-ghost btn-sm"
                            onClick={() => {
                              setEditingUser(u);
                              setShowUserModal(true);
                            }}
                          >
                            <Edit2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && notificationForm && (
            <div style={{ maxWidth: 600 }}>
              <h3 className="mb-4" style={{ fontSize: "var(--font-size-lg)" }}>Notification Preferences</h3>

              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th style={{ textAlign: "center", width: 80 }}>Email</th>
                      <th style={{ textAlign: "center", width: 80 }}>In-App</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>New request submitted</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.new_request_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              new_request_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.new_request_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              new_request_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td>Request assigned</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.assigned_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              assigned_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.assigned_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              assigned_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td>Status changed</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.status_changed_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              status_changed_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.status_changed_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              status_changed_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td>Comment added</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.comment_added_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              comment_added_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.comment_added_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              comment_added_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td>SLA at risk</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.sla_at_risk_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              sla_at_risk_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.sla_at_risk_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              sla_at_risk_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                    <tr>
                      <td>SLA breached</td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.sla_breached_email}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              sla_breached_email: e.target.checked,
                            })
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="checkbox"
                          checked={notificationForm.sla_breached_in_app}
                          onChange={(e) =>
                            setNotificationForm({
                              ...notificationForm,
                              sla_breached_in_app: e.target.checked,
                            })
                          }
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="form-actions" style={{ justifyContent: "flex-start", borderTop: "none", marginTop: "var(--spacing-4)", paddingTop: 0 }}>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveNotifications}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="loading-spinner" size={16} /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <CategoryModal
          category={editingCategory}
          onClose={() => setShowCategoryModal(false)}
          onSave={async (data) => {
            if (editingCategory) {
              const updated = await updateCategory(editingCategory.id, data);
              setCategories(categories.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
            } else {
              const created = await createCategory(data);
              setCategories([...categories, { ...created, subcategories: [] }]);
            }
            setShowCategoryModal(false);
          }}
        />
      )}

      {/* Subcategory Modal */}
      {showSubcategoryModal && editingSubcategory && (
        <SubcategoryModal
          category={editingSubcategory.category}
          subcategory={editingSubcategory.subcategory}
          onClose={() => setShowSubcategoryModal(false)}
          onSave={async (data) => {
            const created = await createSubcategory(editingSubcategory.category.id, data);
            setCategories(
              categories.map((c) =>
                c.id === editingSubcategory.category.id
                  ? { ...c, subcategories: [...c.subcategories, created] }
                  : c
              )
            );
            setShowSubcategoryModal(false);
          }}
        />
      )}

      {/* SLA Modal */}
      {showSLAModal && (
        <SLAModal
          rule={editingSLA}
          categories={categories}
          onClose={() => setShowSLAModal(false)}
          onSave={async (data) => {
            if (editingSLA) {
              const updated = await updateSLARule(editingSLA.id, data);
              setSlaRules(slaRules.map((r) => (r.id === updated.id ? updated : r)));
            } else {
              const created = await createSLARule(data as any);
              setSlaRules([...slaRules, created]);
            }
            setShowSLAModal(false);
          }}
        />
      )}

      {/* User Modal */}
      {showUserModal && (
        <UserModal
          user={editingUser}
          onClose={() => setShowUserModal(false)}
          onSave={async (data) => {
            if (editingUser) {
              const updated = await updateUser(editingUser.id, data);
              setUsers(users.map((u) => (u.id === updated.id ? updated : u)));
            } else {
              const created = await inviteUser(data as any);
              setUsers([...users, created]);
            }
            setShowUserModal(false);
          }}
        />
      )}
    </div>
  );
}

// Category Modal Component
function CategoryModal({
  category,
  onClose,
  onSave,
}: {
  category: Category | null;
  onClose: () => void;
  onSave: (data: { name: string; description?: string; is_active?: boolean }) => Promise<void>;
}) {
  const [name, setName] = useState(category?.name || "");
  const [description, setDescription] = useState(category?.description || "");
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ name, description, is_active: isActive });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{category ? "Edit Category" : "Add Category"}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="radio-option">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span className="radio-label">Active</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 className="loading-spinner" size={16} /> : null}
              {category ? "Save Changes" : "Add Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Subcategory Modal Component
function SubcategoryModal({
  category,
  subcategory,
  onClose,
  onSave,
}: {
  category: Category;
  subcategory: Subcategory | null;
  onClose: () => void;
  onSave: (data: { name: string; description?: string; is_active?: boolean }) => Promise<void>;
}) {
  const [name, setName] = useState(subcategory?.name || "");
  const [description, setDescription] = useState(subcategory?.description || "");
  const [isActive, setIsActive] = useState(subcategory?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ name, description, is_active: isActive });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Add Sub-category to {category.name}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="radio-option">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span className="radio-label">Active</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 className="loading-spinner" size={16} /> : null}
              Add Sub-category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// SLA Modal Component
function SLAModal({
  rule,
  categories,
  onClose,
  onSave,
}: {
  rule: SLARule | null;
  categories: Category[];
  onClose: () => void;
  onSave: (data: SLARuleUpdate) => Promise<void>;
}) {
  const [name, setName] = useState(rule?.name || "");
  const [priority, setPriority] = useState<Priority>(rule?.priority || "medium");
  const [categoryId, setCategoryId] = useState(rule?.category_id || "");
  const [responseTime, setResponseTime] = useState(rule?.response_time_hours || 4);
  const [resolutionTime, setResolutionTime] = useState(rule?.resolution_time_hours || 24);
  const [businessHours, setBusinessHours] = useState(rule?.business_hours_only ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name,
        priority,
        category_id: categoryId || undefined,
        response_time_hours: responseTime,
        resolution_time_hours: resolutionTime,
        business_hours_only: businessHours,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{rule ? "Edit SLA Rule" : "Add SLA Rule"}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Rule Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category (Optional)</label>
                <select
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Response Time (hours)</label>
                <input
                  type="number"
                  className="form-input"
                  value={responseTime}
                  onChange={(e) => setResponseTime(Number(e.target.value))}
                  min={1}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Resolution Time (hours)</label>
                <input
                  type="number"
                  className="form-input"
                  value={resolutionTime}
                  onChange={(e) => setResolutionTime(Number(e.target.value))}
                  min={1}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="radio-option">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={businessHours}
                  onChange={(e) => setBusinessHours(e.target.checked)}
                />
                <span className="radio-label">Count only business hours</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 className="loading-spinner" size={16} /> : null}
              {rule ? "Save Changes" : "Add Rule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// User Modal Component
function UserModal({
  user,
  onClose,
  onSave,
}: {
  user: User | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}) {
  const [email, setEmail] = useState(user?.email || "");
  const [firstName, setFirstName] = useState(user?.first_name || "");
  const [lastName, setLastName] = useState(user?.last_name || "");
  const [role, setRole] = useState<UserRole>(user?.role || "employee");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (user) {
        await onSave({ first_name: firstName, last_name: lastName, role });
      } else {
        await onSave({
          email,
          password: password || "Welcome123!",
          first_name: firstName,
          last_name: lastName,
          role,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{user ? "Edit User" : "Invite User"}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {!user && (
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            {!user && (
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave blank for default: Welcome123!"
                />
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 className="loading-spinner" size={16} /> : null}
              {user ? "Save Changes" : "Invite User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
