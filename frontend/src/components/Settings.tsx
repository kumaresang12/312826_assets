import { useState, useEffect, FormEvent } from 'react';
import {
  Building,
  Tag,
  Clock,
  Users,
  Bell,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
} from 'lucide-react';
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
  getNotificationSettings,
  updateNotificationSettings,
} from '../api-client';
import type {
  User,
  Category,
  SLARule,
  GeneralSettings,
  NotificationSettings,
  CategoryCreate,
  SLARuleCreate,
  UserCreate,
  Priority,
  UserRole,
} from '../types';

interface SettingsProps {
  user: User;
}

type SettingsTab = 'general' | 'categories' | 'sla' | 'users' | 'notifications';

export default function Settings({ user }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  
  return (
    <div>
      {/* Tabs */}
      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          <Building size={14} style={{ marginRight: 4 }} />
          General
        </button>
        <button
          className={`settings-tab ${activeTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <Tag size={14} style={{ marginRight: 4 }} />
          Categories
        </button>
        <button
          className={`settings-tab ${activeTab === 'sla' ? 'active' : ''}`}
          onClick={() => setActiveTab('sla')}
        >
          <Clock size={14} style={{ marginRight: 4 }} />
          SLA Rules
        </button>
        <button
          className={`settings-tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={14} style={{ marginRight: 4 }} />
          Users & Agents
        </button>
        <button
          className={`settings-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          <Bell size={14} style={{ marginRight: 4 }} />
          Notifications
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'general' && <GeneralSettingsTab />}
      {activeTab === 'categories' && <CategoriesTab />}
      {activeTab === 'sla' && <SLARulesTab />}
      {activeTab === 'users' && <UsersTab currentUser={user} />}
      {activeTab === 'notifications' && <NotificationsTab />}
    </div>
  );
}

function GeneralSettingsTab() {
  const [settings, setSettings] = useState<GeneralSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getGeneralSettings();
        setSettings(data);
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    
    setSaving(true);
    try {
      await updateGeneralSettings(settings);
      alert('Settings saved successfully!');
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">General Settings</h3>
      </div>
      <div className="card-body">
        <form onSubmit={handleSave}>
          <div className="settings-form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="org_name">
                Organization Name
              </label>
              <input
                id="org_name"
                type="text"
                className="form-input"
                value={settings.organization_name}
                onChange={(e) =>
                  setSettings({ ...settings, organization_name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="support_email">
                Support Email
              </label>
              <input
                id="support_email"
                type="email"
                className="form-input"
                value={settings.support_email}
                onChange={(e) =>
                  setSettings({ ...settings, support_email: e.target.value })
                }
              />
            </div>
          </div>

          <div className="settings-form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="timezone">
                Timezone
              </label>
              <select
                id="timezone"
                className="form-select"
                value={settings.timezone}
                onChange={(e) =>
                  setSettings({ ...settings, timezone: e.target.value })
                }
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="date_format">
                Date Format
              </label>
              <select
                id="date_format"
                className="form-select"
                value={settings.date_format}
                onChange={(e) =>
                  setSettings({ ...settings, date_format: e.target.value })
                }
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              </select>
            </div>
          </div>

          <div className="settings-form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="business_start">
                Business Hours Start
              </label>
              <input
                id="business_start"
                type="time"
                className="form-input"
                value={settings.business_hours_start}
                onChange={(e) =>
                  setSettings({ ...settings, business_hours_start: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="business_end">
                Business Hours End
              </label>
              <input
                id="business_end"
                type="time"
                className="form-input"
                value={settings.business_hours_end}
                onChange={(e) =>
                  setSettings({ ...settings, business_hours_end: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex gap-3" style={{ justifyContent: 'flex-end', marginTop: 'var(--spacing-6)' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <span className="spinner" style={{ width: 14, height: 14 }} />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={14} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CategoriesTab() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CategoryCreate>({
    name: '',
    description: '',
    parent_id: undefined,
    icon: '',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await getCategories(undefined, false);
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateCategory(editingId, formData);
      } else {
        await createCategory(formData);
      }
      fetchCategories();
      resetForm();
    } catch (err) {
      console.error('Failed to save category:', err);
    }
  };

  const handleEdit = (category: Category) => {
    setFormData({
      name: category.name,
      description: category.description || '',
      parent_id: category.parent_id || undefined,
      icon: category.icon || '',
    });
    setEditingId(category.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteCategory(id);
      fetchCategories();
    } catch (err) {
      console.error('Failed to delete category:', err);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', parent_id: undefined, icon: '' });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  const rootCategories = categories.filter((c) => !c.parent_id);

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Categories</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
          <Plus size={14} />
          Add Category
        </button>
      </div>
      <div className="card-body">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              padding: 'var(--spacing-4)',
              background: 'var(--color-gray-50)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="cat_name">
                  Name
                </label>
                <input
                  id="cat_name"
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="cat_parent">
                  Parent Category
                </label>
                <select
                  id="cat_parent"
                  className="form-select"
                  value={formData.parent_id || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, parent_id: e.target.value || undefined })
                  }
                >
                  <option value="">None (Root Category)</option>
                  {rootCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cat_desc">
                Description
              </label>
              <textarea
                id="cat_desc"
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
              />
            </div>
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        )}

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Parent</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td style={{ fontWeight: 500 }}>{category.name}</td>
                  <td>
                    {category.parent_id
                      ? categories.find((c) => c.id === category.parent_id)?.name || '-'
                      : '-'}
                  </td>
                  <td className="truncate" style={{ maxWidth: 200 }}>
                    {category.description || '-'}
                  </td>
                  <td>
                    <span className={`badge ${category.is_active ? 'badge-resolved' : 'badge-closed'}`}>
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleEdit(category)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleDelete(category.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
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

function SLARulesTab() {
  const [rules, setRules] = useState<SLARule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<SLARuleCreate>({
    name: '',
    priority: undefined,
    first_response_hours: 8,
    resolution_hours: 24,
    escalation_percentage: 80,
  });

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const data = await getSLARules(false);
      setRules(data);
    } catch (err) {
      console.error('Failed to load SLA rules:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateSLARule(editingId, formData);
      } else {
        await createSLARule(formData);
      }
      fetchRules();
      resetForm();
    } catch (err) {
      console.error('Failed to save SLA rule:', err);
    }
  };

  const handleEdit = (rule: SLARule) => {
    setFormData({
      name: rule.name,
      priority: rule.priority || undefined,
      first_response_hours: rule.first_response_hours,
      resolution_hours: rule.resolution_hours,
      escalation_percentage: rule.escalation_percentage,
    });
    setEditingId(rule.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this SLA rule?')) return;
    try {
      await deleteSLARule(id);
      fetchRules();
    } catch (err) {
      console.error('Failed to delete SLA rule:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      priority: undefined,
      first_response_hours: 8,
      resolution_hours: 24,
      escalation_percentage: 80,
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">SLA Rules</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
          <Plus size={14} />
          Add Rule
        </button>
      </div>
      <div className="card-body">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              padding: 'var(--spacing-4)',
              background: 'var(--color-gray-50)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="sla_name">
                  Rule Name
                </label>
                <input
                  id="sla_name"
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="sla_priority">
                  Priority (optional)
                </label>
                <select
                  id="sla_priority"
                  className="form-select"
                  value={formData.priority || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority: (e.target.value as Priority) || undefined,
                    })
                  }
                >
                  <option value="">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="sla_response">
                  First Response (hours)
                </label>
                <input
                  id="sla_response"
                  type="number"
                  className="form-input"
                  value={formData.first_response_hours}
                  onChange={(e) =>
                    setFormData({ ...formData, first_response_hours: Number(e.target.value) })
                  }
                  min={1}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="sla_resolution">
                  Resolution Time (hours)
                </label>
                <input
                  id="sla_resolution"
                  type="number"
                  className="form-input"
                  value={formData.resolution_hours}
                  onChange={(e) =>
                    setFormData({ ...formData, resolution_hours: Number(e.target.value) })
                  }
                  min={1}
                  required
                />
              </div>
            </div>
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        )}

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Priority</th>
                <th>First Response</th>
                <th>Resolution Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td style={{ fontWeight: 500 }}>{rule.name}</td>
                  <td>
                    {rule.priority ? (
                      <span className={`badge badge-priority-${rule.priority}`}>
                        {rule.priority}
                      </span>
                    ) : (
                      'All'
                    )}
                  </td>
                  <td>{rule.first_response_hours}h</td>
                  <td>{rule.resolution_hours}h</td>
                  <td>
                    <span className={`badge ${rule.is_active ? 'badge-resolved' : 'badge-closed'}`}>
                      {rule.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleEdit(rule)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleDelete(rule.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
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

function UsersTab({ currentUser }: { currentUser: User }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<UserCreate>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'employee',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createUser(formData);
      fetchUsers();
      resetForm();
    } catch (err) {
      console.error('Failed to create user:', err);
      alert('Failed to create user. Email may already exist.');
    }
  };

  const handleDelete = async (id: string) => {
    if (id === currentUser.id) {
      alert('You cannot delete your own account');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await deleteUser(id);
      fetchUsers();
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    try {
      await updateUser(user.id, { status: newStatus });
      fetchUsers();
    } catch (err) {
      console.error('Failed to update user status:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      first_name: '',
      last_name: '',
      role: 'employee',
    });
    setShowForm(false);
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Users & Agents</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
          <Plus size={14} />
          Add User
        </button>
      </div>
      <div className="card-body">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              padding: 'var(--spacing-4)',
              background: 'var(--color-gray-50)',
              borderRadius: 'var(--radius-lg)',
              marginBottom: 'var(--spacing-4)',
            }}
          >
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="user_first">
                  First Name
                </label>
                <input
                  id="user_first"
                  type="text"
                  className="form-input"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="user_last">
                  Last Name
                </label>
                <input
                  id="user_last"
                  type="text"
                  className="form-input"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="user_email">
                  Email
                </label>
                <input
                  id="user_email"
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="user_password">
                  Password
                </label>
                <input
                  id="user_password"
                  type="password"
                  className="form-input"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  minLength={8}
                />
              </div>
            </div>
            <div className="settings-form-row">
              <div className="form-group">
                <label className="form-label form-label-required" htmlFor="user_role">
                  Role
                </label>
                <select
                  id="user_role"
                  className="form-select"
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value as UserRole })
                  }
                >
                  <option value="employee">Employee</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user_dept">
                  Department
                </label>
                <input
                  id="user_dept"
                  type="text"
                  className="form-input"
                  value={formData.department || ''}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create User
              </button>
            </div>
          </form>
        )}

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Last Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td style={{ fontWeight: 500 }}>
                    {user.first_name} {user.last_name}
                    {user.id === currentUser.id && (
                      <span className="text-muted" style={{ marginLeft: 4 }}>(You)</span>
                    )}
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`badge badge-${user.role === 'admin' ? 'priority-high' : user.role === 'agent' ? 'in-progress' : 'open'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td>{user.department || '-'}</td>
                  <td>
                    <span className={`badge ${user.status === 'active' ? 'badge-resolved' : 'badge-closed'}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="text-muted">
                    {user.last_login_at
                      ? new Date(user.last_login_at).toLocaleDateString()
                      : 'Never'}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleToggleStatus(user)}
                        title={user.status === 'active' ? 'Deactivate' : 'Activate'}
                        disabled={user.id === currentUser.id}
                      >
                        {user.status === 'active' ? <X size={14} /> : <Edit2 size={14} />}
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleDelete(user.id)}
                        disabled={user.id === currentUser.id}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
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

function NotificationsTab() {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await getNotificationSettings();
        setSettings(data);
      } catch (err) {
        console.error('Failed to load notification settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    
    setSaving(true);
    try {
      await updateNotificationSettings(settings);
      alert('Notification settings saved successfully!');
    } catch (err) {
      console.error('Failed to save notification settings:', err);
      alert('Failed to save notification settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  const toggleSetting = (key: keyof NotificationSettings) => {
    setSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Notification Preferences</h3>
      </div>
      <div className="card-body">
        <div className="settings-section">
          <h4 className="settings-section-title" style={{ fontSize: 'var(--font-size-base)' }}>
            Notification Events
          </h4>
          <div className="flex" style={{ flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            {[
              { key: 'new_request_assigned', label: 'New request assigned to me' },
              { key: 'request_status_changed', label: 'Request status changed' },
              { key: 'new_comment', label: 'New comment on my requests' },
              { key: 'sla_warning', label: 'SLA warning (approaching deadline)' },
              { key: 'sla_breach', label: 'SLA breach' },
              { key: 'daily_summary', label: 'Daily summary digest' },
            ].map((item) => (
              <label key={item.key} className="form-checkbox">
                <input
                  type="checkbox"
                  checked={settings[item.key as keyof NotificationSettings] as boolean}
                  onChange={() => toggleSetting(item.key as keyof NotificationSettings)}
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>

        <div className="settings-section mt-6">
          <h4 className="settings-section-title" style={{ fontSize: 'var(--font-size-base)' }}>
            Notification Channels
          </h4>
          <div className="flex" style={{ flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={settings.email_enabled}
                onChange={() => toggleSetting('email_enabled')}
              />
              Email notifications
            </label>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={settings.in_app_enabled}
                onChange={() => toggleSetting('in_app_enabled')}
              />
              In-app notifications
            </label>
          </div>
        </div>

        <div className="flex gap-3" style={{ justifyContent: 'flex-end', marginTop: 'var(--spacing-6)' }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <span className="spinner" style={{ width: 14, height: 14 }} />
                Saving...
              </>
            ) : (
              <>
                <Save size={14} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
