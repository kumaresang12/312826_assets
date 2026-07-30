import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Settings as SettingsIcon,
  Folder,
  Shield,
  Users,
  Bell,
  Save,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import {
  getGeneralSettings,
  updateGeneralSettings,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getSLARules,
  createSLARule,
  updateSLARule,
  deleteSLARule,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../api-client";
import {
  GeneralSettings,
  CategoryWithChildren,
  Category,
  SLARule,
  SLARuleCreate,
  User,
  UserCreate,
  UserUpdate,
  UserRole,
  UserStatus,
  NotificationPreferences,
  RequestPriority,
} from "../types";

interface SettingsProps {
  currentUser: User;
}

const TABS = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "categories", label: "Categories", icon: Folder },
  { id: "sla", label: "SLA Rules", icon: Shield },
  { id: "users", label: "Users & Agents", icon: Users },
  { id: "notifications", label: "Notifications", icon: Bell },
];

const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Australia/Sydney",
  "UTC",
];

const DATE_FORMATS = ["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"];

const WORKING_DAYS = [
  { value: "monday", label: "Monday" },
  { value: "tuesday", label: "Tuesday" },
  { value: "wednesday", label: "Wednesday" },
  { value: "thursday", label: "Thursday" },
  { value: "friday", label: "Friday" },
  { value: "saturday", label: "Saturday" },
  { value: "sunday", label: "Sunday" },
];

const PRIORITY_OPTIONS: { value: RequestPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export default function Settings({ currentUser }: SettingsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "general";

  const setActiveTab = (tab: string) => {
    setSearchParams({ tab });
  };

  return (
    <div>
      {/* Tabs Navigation */}
      <div className="card" style={{ marginBottom: "var(--spacing-6)" }}>
        <div style={{ display: "flex", borderBottom: "1px solid var(--color-gray-200)" }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`tab ${activeTab === tab.id ? "active" : ""}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--spacing-2)",
                padding: "var(--spacing-4) var(--spacing-6)",
                margin: 0,
              }}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "general" && <GeneralSettingsTab />}
      {activeTab === "categories" && <CategoriesTab />}
      {activeTab === "sla" && <SLARulesTab />}
      {activeTab === "users" && <UsersTab currentUser={currentUser} />}
      {activeTab === "notifications" && <NotificationsTab userId={currentUser.id} />}
    </div>
  );
}

// General Settings Tab
function GeneralSettingsTab() {
  const [settings, setSettings] = useState<GeneralSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getGeneralSettings();
      setSettings(data);
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      await updateGeneralSettings(settings);
      setSuccessMessage("Settings saved successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error("Failed to save settings:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: keyof GeneralSettings, value: string | string[]) => {
    setSettings((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const toggleWorkingDay = (day: string) => {
    if (!settings) return;
    const days = [...settings.working_days];
    const idx = days.indexOf(day);
    if (idx >= 0) {
      days.splice(idx, 1);
    } else {
      days.push(day);
    }
    setSettings({ ...settings, working_days: days });
  };

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-12)" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">General Settings</h3>
      </div>
      <div className="card-body">
        {successMessage && (
          <div className="alert alert-success" style={{ marginBottom: "var(--spacing-6)" }}>
            <Check size={18} />
            {successMessage}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-6)" }}>
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input
              type="text"
              className="form-input"
              value={settings.company_name}
              onChange={(e) => handleChange("company_name", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input
              type="email"
              className="form-input"
              value={settings.support_email}
              onChange={(e) => handleChange("support_email", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Timezone</label>
            <select
              className="form-select"
              value={settings.timezone}
              onChange={(e) => handleChange("timezone", e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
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
              {DATE_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Business Hours Start</label>
            <input
              type="time"
              className="form-input"
              value={settings.business_hours_start}
              onChange={(e) => handleChange("business_hours_start", e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Business Hours End</label>
            <input
              type="time"
              className="form-input"
              value={settings.business_hours_end}
              onChange={(e) => handleChange("business_hours_end", e.target.value)}
            />
          </div>

          <div className="form-group" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Working Days</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-3)" }}>
              {WORKING_DAYS.map((day) => (
                <label key={day.value} className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={settings.working_days.includes(day.value)}
                    onChange={() => toggleWorkingDay(day.value)}
                  />
                  <span>{day.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Theme</label>
            <select
              className="form-select"
              value={settings.theme}
              onChange={(e) => handleChange("theme", e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </div>
        </div>
      </div>
      <div className="card-footer" style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <span className="loading-spinner loading-spinner-sm" /> : <Save size={16} />}
          Save Changes
        </button>
      </div>
    </div>
  );
}

// Categories Tab
function CategoriesTab() {
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    try {
      await deleteCategory(id);
      loadCategories();
    } catch (error) {
      console.error("Failed to delete category:", error);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-12)" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Categories</h3>
        <button
          className="btn btn-primary"
          onClick={() => {
            setParentId(null);
            setShowAddModal(true);
          }}
        >
          <Plus size={16} />
          Add Category
        </button>
      </div>
      <div className="card-body" style={{ padding: 0 }}>
        {categories.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Folder />
            </div>
            <div className="empty-state-title">No categories yet</div>
            <div className="empty-state-description">Add categories to organize service requests</div>
          </div>
        ) : (
          <div>
            {categories.map((category) => (
              <div key={category.id}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "var(--spacing-4) var(--spacing-6)",
                    borderBottom: "1px solid var(--color-gray-100)",
                  }}
                >
                  <Folder
                    size={18}
                    style={{ color: "var(--color-primary-500)", marginRight: "var(--spacing-3)" }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: "var(--font-weight-medium)" }}>{category.name}</div>
                    {category.description && (
                      <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-500)" }}>
                        {category.description}
                      </div>
                    )}
                  </div>
                  <span
                    className={`badge ${category.is_active ? "badge-success" : "badge-gray"}`}
                    style={{ marginRight: "var(--spacing-3)" }}
                  >
                    {category.is_active ? "Active" : "Inactive"}
                  </span>
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => setEditingCategory(category)}
                    title="Edit"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => {
                      setParentId(category.id);
                      setShowAddModal(true);
                    }}
                    title="Add Subcategory"
                  >
                    <Plus size={16} />
                  </button>
                  <button
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={() => handleDelete(category.id)}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                {category.children && category.children.length > 0 && (
                  <div style={{ marginLeft: "var(--spacing-10)" }}>
                    {category.children.map((sub) => (
                      <div
                        key={sub.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "var(--spacing-3) var(--spacing-6)",
                          borderBottom: "1px solid var(--color-gray-100)",
                        }}
                      >
                        <ChevronRight
                          size={14}
                          style={{ color: "var(--color-gray-400)", marginRight: "var(--spacing-2)" }}
                        />
                        <div style={{ flex: 1 }}>
                          <span>{sub.name}</span>
                        </div>
                        <span
                          className={`badge ${sub.is_active ? "badge-success" : "badge-gray"}`}
                          style={{ marginRight: "var(--spacing-3)" }}
                        >
                          {sub.is_active ? "Active" : "Inactive"}
                        </span>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => setEditingCategory(sub as Category)}
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => handleDelete(sub.id)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Category Modal */}
      {showAddModal && (
        <CategoryModal
          parentId={parentId}
          onClose={() => setShowAddModal(false)}
          onSaved={() => {
            setShowAddModal(false);
            loadCategories();
          }}
        />
      )}

      {/* Edit Category Modal */}
      {editingCategory && (
        <CategoryModal
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSaved={() => {
            setEditingCategory(null);
            loadCategories();
          }}
        />
      )}
    </div>
  );
}

// Category Modal
function CategoryModal({
  category,
  parentId,
  onClose,
  onSaved,
}: {
  category?: Category;
  parentId?: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name || "");
  const [description, setDescription] = useState(category?.description || "");
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (category) {
        await updateCategory(category.id, { name, description, is_active: isActive });
      } else {
        await createCategory({
          name,
          description,
          is_active: isActive,
          parent_id: parentId || undefined,
        });
      }
      onSaved();
    } catch (error) {
      console.error("Failed to save category:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            {category ? "Edit Category" : parentId ? "Add Subcategory" : "Add Category"}
          </h3>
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
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? <span className="loading-spinner loading-spinner-sm" /> : <Save size={16} />}
              {category ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// SLA Rules Tab
function SLARulesTab() {
  const [rules, setRules] = useState<SLARule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingRule, setEditingRule] = useState<SLARule | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    try {
      const data = await getSLARules(false);
      setRules(data);
    } catch (error) {
      console.error("Failed to load SLA rules:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this SLA rule?")) return;
    try {
      await deleteSLARule(id);
      loadRules();
    } catch (error) {
      console.error("Failed to delete SLA rule:", error);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-12)" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">SLA Rules</h3>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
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
              <th>First Response</th>
              <th>Resolution</th>
              <th>Business Hours</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "var(--spacing-8)" }}>
                  No SLA rules defined
                </td>
              </tr>
            ) : (
              rules.map((rule) => (
                <tr key={rule.id}>
                  <td style={{ fontWeight: "var(--font-weight-medium)" }}>{rule.name}</td>
                  <td>
                    <span className={`badge badge-priority-${rule.priority}`}>
                      {rule.priority.charAt(0).toUpperCase() + rule.priority.slice(1)}
                    </span>
                  </td>
                  <td>{rule.first_response_hours}h</td>
                  <td>{rule.resolution_hours}h</td>
                  <td>{rule.business_hours_only ? "Yes" : "No"}</td>
                  <td>
                    <span className={`badge ${rule.is_active ? "badge-success" : "badge-gray"}`}>
                      {rule.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => setEditingRule(rule)}
                        title="Edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleDelete(rule.id)}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit SLA Rule Modal */}
      {(showAddModal || editingRule) && (
        <SLARuleModal
          rule={editingRule || undefined}
          onClose={() => {
            setShowAddModal(false);
            setEditingRule(null);
          }}
          onSaved={() => {
            setShowAddModal(false);
            setEditingRule(null);
            loadRules();
          }}
        />
      )}
    </div>
  );
}

// SLA Rule Modal
function SLARuleModal({
  rule,
  onClose,
  onSaved,
}: {
  rule?: SLARule;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [formData, setFormData] = useState<SLARuleCreate>({
    name: rule?.name || "",
    priority: rule?.priority || "medium",
    first_response_hours: rule?.first_response_hours || 4,
    resolution_hours: rule?.resolution_hours || 24,
    business_hours_only: rule?.business_hours_only ?? true,
    escalation_enabled: rule?.escalation_enabled ?? false,
    is_active: rule?.is_active ?? true,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      if (rule) {
        await updateSLARule(rule.id, formData);
      } else {
        await createSLARule(formData);
      }
      onSaved();
    } catch (error) {
      console.error("Failed to save SLA rule:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{rule ? "Edit SLA Rule" : "Add SLA Rule"}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
              <div className="form-group">
                <label className="form-label required">Rule Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({ ...formData, priority: e.target.value as RequestPriority })
                  }
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">First Response (hours)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.first_response_hours}
                  onChange={(e) =>
                    setFormData({ ...formData, first_response_hours: parseInt(e.target.value) || 0 })
                  }
                  min="1"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Resolution (hours)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.resolution_hours}
                  onChange={(e) =>
                    setFormData({ ...formData, resolution_hours: parseInt(e.target.value) || 0 })
                  }
                  min="1"
                  required
                />
              </div>
            </div>
            <div className="form-group" style={{ marginTop: "var(--spacing-4)" }}>
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={formData.business_hours_only}
                  onChange={(e) => setFormData({ ...formData, business_hours_only: e.target.checked })}
                />
                <span>Business Hours Only</span>
              </label>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={formData.escalation_enabled}
                  onChange={(e) => setFormData({ ...formData, escalation_enabled: e.target.checked })}
                />
                <span>Enable Escalation</span>
              </label>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                />
                <span>Active</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? <span className="loading-spinner loading-spinner-sm" /> : <Save size={16} />}
              {rule ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Users Tab
function UsersTab({ currentUser }: { currentUser: User }) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter, search]);

  const loadUsers = async () => {
    try {
      const data = await getUsers({
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      setUsers(data);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (id === currentUser.id) {
      alert("You cannot delete your own account.");
      return;
    }
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      await deleteUser(id);
      loadUsers();
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      await updateUser(user.id, {
        status: user.status === "active" ? "inactive" : "active",
      });
      loadUsers();
    } catch (error) {
      console.error("Failed to update user status:", error);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-12)" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Users & Agents</h3>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} />
          Add User
        </button>
      </div>

      {/* Filters */}
      <div
        style={{
          padding: "var(--spacing-4) var(--spacing-6)",
          borderBottom: "1px solid var(--color-gray-200)",
          display: "flex",
          gap: "var(--spacing-3)",
        }}
      >
        <div className="search-input-wrapper" style={{ flex: 1, maxWidth: 300 }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: "var(--spacing-10)" }}
          />
        </div>
        <select
          className="form-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
          style={{ width: 150 }}
        >
          <option value="">All Roles</option>
          <option value="employee">Employee</option>
          <option value="agent">Agent</option>
          <option value="admin">Admin</option>
        </select>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as UserStatus | "")}
          style={{ width: 150 }}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="invited">Invited</option>
        </select>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Last Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "var(--spacing-8)" }}>
                  No users found
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                      <div className="avatar avatar-sm">
                        {user.first_name.charAt(0)}
                        {user.last_name.charAt(0)}
                      </div>
                      <span>
                        {user.first_name} {user.last_name}
                      </span>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span className="badge badge-primary" style={{ textTransform: "capitalize" }}>
                      {user.role}
                    </span>
                  </td>
                  <td>{user.department || "-"}</td>
                  <td>
                    <span
                      className={`badge ${
                        user.status === "active"
                          ? "badge-success"
                          : user.status === "invited"
                          ? "badge-warning"
                          : "badge-gray"
                      }`}
                      style={{ textTransform: "capitalize" }}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td>
                    {user.last_login_at
                      ? new Date(user.last_login_at).toLocaleDateString()
                      : "Never"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => setEditingUser(user)}
                        title="Edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleToggleStatus(user)}
                        title={user.status === "active" ? "Deactivate" : "Activate"}
                      >
                        {user.status === "active" ? <X size={16} /> : <Check size={16} />}
                      </button>
                      {user.id !== currentUser.id && (
                        <button
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => handleDelete(user.id)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit User Modal */}
      {(showAddModal || editingUser) && (
        <UserModal
          user={editingUser || undefined}
          onClose={() => {
            setShowAddModal(false);
            setEditingUser(null);
          }}
          onSaved={() => {
            setShowAddModal(false);
            setEditingUser(null);
            loadUsers();
          }}
        />
      )}
    </div>
  );
}

// User Modal
function UserModal({
  user,
  onClose,
  onSaved,
}: {
  user?: User;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [formData, setFormData] = useState<UserCreate>({
    email: user?.email || "",
    password: "",
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    role: user?.role || "employee",
    department: user?.department || null,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      if (user) {
        const updateData: UserUpdate = {
          email: formData.email,
          first_name: formData.first_name,
          last_name: formData.last_name,
          role: formData.role,
          department: formData.department,
        };
        await updateUser(user.id, updateData);
      } else {
        if (!formData.password) {
          setError("Password is required for new users");
          setIsSaving(false);
          return;
        }
        await createUser(formData);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save user");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{user ? "Edit User" : "Add User"}</h3>
          <button className="modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" style={{ marginBottom: "var(--spacing-4)" }}>
                <AlertCircle size={18} />
                {error}
              </div>
            )}
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            {!user && (
              <div className="form-group">
                <label className="form-label required">Password</label>
                <input
                  type="password"
                  className="form-input"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  minLength={8}
                  required
                />
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select
                className="form-select"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
              >
                <option value="employee">Employee</option>
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                className="form-input"
                value={formData.department || ""}
                onChange={(e) => setFormData({ ...formData, department: e.target.value || null })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? <span className="loading-spinner loading-spinner-sm" /> : <Save size={16} />}
              {user ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Notifications Tab
function NotificationsTab({ userId }: { userId: string }) {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadPrefs();
  }, [userId]);

  const loadPrefs = async () => {
    try {
      const data = await getNotificationPreferences(userId);
      setPrefs(data);
    } catch (error) {
      console.error("Failed to load notification preferences:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!prefs) return;
    setIsSaving(true);
    try {
      await updateNotificationPreferences(userId, prefs);
      setSuccessMessage("Preferences saved successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error) {
      console.error("Failed to save preferences:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = (field: keyof NotificationPreferences) => {
    setPrefs((prev) => (prev ? { ...prev, [field]: !prev[field] } : prev));
  };

  if (isLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: "var(--spacing-12)" }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!prefs) return null;

  const notificationRows = [
    {
      label: "New Request Assigned",
      emailKey: "new_request_assigned_email",
      inappKey: "new_request_assigned_inapp",
    },
    {
      label: "Request Status Changed",
      emailKey: "status_changed_email",
      inappKey: "status_changed_inapp",
    },
    {
      label: "New Public Comment",
      emailKey: "new_comment_public_email",
      inappKey: "new_comment_public_inapp",
    },
    {
      label: "New Internal Comment",
      emailKey: "new_comment_internal_email",
      inappKey: "new_comment_internal_inapp",
    },
    {
      label: "SLA Warning (At Risk)",
      emailKey: "sla_warning_email",
      inappKey: "sla_warning_inapp",
    },
    {
      label: "SLA Breached",
      emailKey: "sla_breached_email",
      inappKey: "sla_breached_inapp",
    },
  ];

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Notification Preferences</h3>
      </div>
      <div className="card-body">
        {successMessage && (
          <div className="alert alert-success" style={{ marginBottom: "var(--spacing-6)" }}>
            <Check size={18} />
            {successMessage}
          </div>
        )}

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Event</th>
                <th style={{ textAlign: "center" }}>Email</th>
                <th style={{ textAlign: "center" }}>In-App</th>
              </tr>
            </thead>
            <tbody>
              {notificationRows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={prefs[row.emailKey as keyof NotificationPreferences] as boolean}
                      onChange={() => handleToggle(row.emailKey as keyof NotificationPreferences)}
                    />
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={prefs[row.inappKey as keyof NotificationPreferences] as boolean}
                      onChange={() => handleToggle(row.inappKey as keyof NotificationPreferences)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: "var(--spacing-6)" }}>
          <h4 style={{ marginBottom: "var(--spacing-3)" }}>Digest & Summary</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={prefs.daily_digest_email}
                onChange={() => handleToggle("daily_digest_email")}
              />
              <span>Daily Digest (email summary of activity)</span>
            </label>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={prefs.weekly_summary_email}
                onChange={() => handleToggle("weekly_summary_email")}
              />
              <span>Weekly Summary Report</span>
            </label>
          </div>
        </div>
      </div>
      <div className="card-footer" style={{ display: "flex", justifyContent: "flex-end" }}>
        <button className="btn btn-primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <span className="loading-spinner loading-spinner-sm" /> : <Save size={16} />}
          Save Preferences
        </button>
      </div>
    </div>
  );
}
