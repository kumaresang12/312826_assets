import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Layers,
  Clock,
  Users,
  Bell,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  ChevronDown,
  Save,
} from 'lucide-react';
import {
  getGeneralSettings,
  updateGeneralSettings,
  getCategories,
  createCategory,
  deleteCategory,
  addSubCategory,
  getSLARules,
  updateSLARule,
  getUsers,
  createUser,
  updateUser,
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../api-client';
import type {
  GeneralSettings,
  Category,
  SLARule,
  User,
  NotificationPreferences,
  UserRole,
  RequestPriority,
} from '../types';

type SettingsTab = 'general' | 'categories' | 'sla' | 'users' | 'notifications';

interface SettingsProps {
  currentUser: User;
}

export default function Settings({ currentUser }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [loading, setLoading] = useState(true);

  // General settings
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings | null>(null);
  const [savingGeneral, setSavingGeneral] = useState(false);

  // Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubCategoryName, setNewSubCategoryName] = useState<Record<string, string>>({});

  // SLA Rules
  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [editingSla, setEditingSla] = useState<RequestPriority | null>(null);

  // Users
  const [users, setUsers] = useState<User[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('employee');

  // Notifications
  const [notifications, setNotifications] = useState<NotificationPreferences | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [generalData, categoriesData, slaData, usersData, notifData] = await Promise.all([
          getGeneralSettings(),
          getCategories(),
          getSLARules(),
          getUsers(),
          getNotificationPreferences(currentUser.id),
        ]);
        setGeneralSettings(generalData);
        setCategories(categoriesData);
        setSlaRules(slaData);
        setUsers(usersData);
        setNotifications(notifData);
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser.id]);

  const handleSaveGeneral = async () => {
    if (!generalSettings) return;
    setSavingGeneral(true);
    try {
      const updated = await updateGeneralSettings(generalSettings);
      setGeneralSettings(updated);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSavingGeneral(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const newCat = await createCategory({ name: newCategoryName });
      setCategories([...categories, newCat]);
      setNewCategoryName('');
    } catch (error) {
      console.error('Failed to add category:', error);
    }
  };

  const handleAddSubCategory = async (categoryId: string) => {
    const name = newSubCategoryName[categoryId];
    if (!name?.trim()) return;
    try {
      await addSubCategory(categoryId, { name });
      // Refresh categories
      const updated = await getCategories();
      setCategories(updated);
      setNewSubCategoryName({ ...newSubCategoryName, [categoryId]: '' });
    } catch (error) {
      console.error('Failed to add sub-category:', error);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteCategory(categoryId);
      setCategories(categories.filter((c) => c.id !== categoryId));
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const handleSaveSla = async (rule: SLARule) => {
    try {
      await updateSLARule(rule.priority, {
        first_response_hours: rule.first_response_hours,
        resolution_hours: rule.resolution_hours,
        business_hours_only: rule.business_hours_only,
      });
      setEditingSla(null);
    } catch (error) {
      console.error('Failed to update SLA:', error);
    }
  };

  const handleInviteUser = async () => {
    if (!newUserEmail || !newUserName) return;
    try {
      const newUser = await createUser({
        email: newUserEmail,
        name: newUserName,
        role: newUserRole,
        password: 'password123', // Default password
      });
      setUsers([...users, newUser]);
      setShowInviteModal(false);
      setNewUserEmail('');
      setNewUserName('');
      setNewUserRole('employee');
    } catch (error) {
      console.error('Failed to invite user:', error);
    }
  };

  const handleToggleUserActive = async (userId: string, isActive: boolean) => {
    try {
      await updateUser(userId, { is_active: !isActive });
      setUsers(users.map((u) => (u.id === userId ? { ...u, is_active: !isActive } : u)));
    } catch (error) {
      console.error('Failed to update user:', error);
    }
  };

  const handleNotificationChange = async (event: string, field: 'email' | 'in_app' | 'push') => {
    if (!notifications) return;
    const updated = {
      ...notifications,
      preferences: notifications.preferences.map((p) =>
        p.event === event ? { ...p, [field]: !p[field] } : p
      ),
    };
    setNotifications(updated);
    try {
      await updateNotificationPreferences(currentUser.id, updated);
    } catch (error) {
      console.error('Failed to update notifications:', error);
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof SettingsIcon }[] = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'sla', label: 'SLA Rules', icon: Clock },
    { id: 'users', label: 'Users & Agents', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  if (loading) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div className="settings-layout">
      {/* Sidebar */}
      <div className="settings-nav">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`settings-nav-item ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon size={18} />
            {tab.label}
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="settings-content">
        {/* General Settings */}
        {activeTab === 'general' && generalSettings && (
          <div>
            <h2 style={{ marginBottom: 'var(--space-6)' }}>General Settings</h2>

            <div className="settings-section">
              <h4 className="settings-section-title">Organization</h4>
              <div className="form-group">
                <label className="form-label">Organization Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={generalSettings.organization_name}
                  onChange={(e) =>
                    setGeneralSettings({ ...generalSettings, organization_name: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Support Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={generalSettings.support_email}
                  onChange={(e) =>
                    setGeneralSettings({ ...generalSettings, support_email: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="settings-section">
              <h4 className="settings-section-title">Regional</h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Timezone</label>
                  <select
                    className="form-select"
                    value={generalSettings.timezone}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, timezone: e.target.value })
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
                  <label className="form-label">Date Format</label>
                  <select
                    className="form-select"
                    value={generalSettings.date_format}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, date_format: e.target.value })
                    }
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="settings-section">
              <h4 className="settings-section-title">Business Hours</h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={generalSettings.business_hours_start}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, business_hours_start: e.target.value })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={generalSettings.business_hours_end}
                    onChange={(e) =>
                      setGeneralSettings({ ...generalSettings, business_hours_end: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <button
              className="btn btn-primary"
              onClick={handleSaveGeneral}
              disabled={savingGeneral}
            >
              {savingGeneral ? (
                <>
                  <span className="spinner" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        )}

        {/* Categories */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              <h2>Categories</h2>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
              <input
                type="text"
                className="form-input"
                placeholder="New category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleAddCategory}>
                <Plus size={16} />
                Add
              </button>
            </div>

            <div className="category-tree">
              {categories.map((category) => (
                <div key={category.id}>
                  <div className="category-item">
                    <button
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => {
                        const newExpanded = new Set(expandedCategories);
                        if (newExpanded.has(category.id)) {
                          newExpanded.delete(category.id);
                        } else {
                          newExpanded.add(category.id);
                        }
                        setExpandedCategories(newExpanded);
                      }}
                    >
                      {expandedCategories.has(category.id) ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </button>
                    <span className="category-name">{category.name}</span>
                    <span className="text-xs text-tertiary">
                      {category.sub_categories.length} sub-categories
                    </span>
                    <div className="category-actions">
                      <button className="btn btn-ghost btn-icon btn-sm">
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => handleDeleteCategory(category.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {expandedCategories.has(category.id) && (
                    <div>
                      {category.sub_categories.map((sub) => (
                        <div key={sub.id} className="category-item sub">
                          <span className="category-name">{sub.name}</span>
                          <div className="category-actions">
                            <button className="btn btn-ghost btn-icon btn-sm">
                              <Edit2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                      <div
                        className="category-item sub"
                        style={{ background: 'var(--color-surface-secondary)' }}
                      >
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Add sub-category"
                          value={newSubCategoryName[category.id] || ''}
                          onChange={(e) =>
                            setNewSubCategoryName({
                              ...newSubCategoryName,
                              [category.id]: e.target.value,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleAddSubCategory(category.id);
                            }
                          }}
                          style={{ flex: 1 }}
                        />
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAddSubCategory(category.id)}
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLA Rules */}
        {activeTab === 'sla' && (
          <div>
            <h2 style={{ marginBottom: 'var(--space-6)' }}>SLA Rules</h2>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>First Response</th>
                    <th>Resolution Time</th>
                    <th>Business Hours Only</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {slaRules.map((rule) => (
                    <tr key={rule.priority}>
                      <td>
                        <span className={`priority-badge ${rule.priority}`}>
                          {rule.priority}
                        </span>
                      </td>
                      <td>
                        {editingSla === rule.priority ? (
                          <input
                            type="number"
                            className="form-input"
                            style={{ width: 80 }}
                            value={rule.first_response_hours}
                            onChange={(e) =>
                              setSlaRules(
                                slaRules.map((r) =>
                                  r.priority === rule.priority
                                    ? { ...r, first_response_hours: parseInt(e.target.value) }
                                    : r
                                )
                              )
                            }
                          />
                        ) : (
                          `${rule.first_response_hours} hours`
                        )}
                      </td>
                      <td>
                        {editingSla === rule.priority ? (
                          <input
                            type="number"
                            className="form-input"
                            style={{ width: 80 }}
                            value={rule.resolution_hours}
                            onChange={(e) =>
                              setSlaRules(
                                slaRules.map((r) =>
                                  r.priority === rule.priority
                                    ? { ...r, resolution_hours: parseInt(e.target.value) }
                                    : r
                                )
                              )
                            }
                          />
                        ) : (
                          `${rule.resolution_hours} hours`
                        )}
                      </td>
                      <td>
                        {editingSla === rule.priority ? (
                          <input
                            type="checkbox"
                            checked={rule.business_hours_only}
                            onChange={(e) =>
                              setSlaRules(
                                slaRules.map((r) =>
                                  r.priority === rule.priority
                                    ? { ...r, business_hours_only: e.target.checked }
                                    : r
                                )
                              )
                            }
                          />
                        ) : rule.business_hours_only ? (
                          'Yes'
                        ) : (
                          'No'
                        )}
                      </td>
                      <td>
                        {editingSla === rule.priority ? (
                          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleSaveSla(rule)}
                            >
                              Save
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => setEditingSla(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setEditingSla(rule.priority)}
                          >
                            <Edit2 size={14} />
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Users */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              <h2>Users & Agents</h2>
              <button className="btn btn-primary" onClick={() => setShowInviteModal(true)}>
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
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: '50%',
                              background: 'var(--color-primary-100)',
                              color: 'var(--color-primary-700)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 'var(--font-size-sm)',
                              fontWeight: 'var(--font-weight-semibold)',
                            }}
                          >
                            {user.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .toUpperCase()
                              .slice(0, 2)}
                          </div>
                          <span>{user.name}</span>
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background:
                              user.role === 'admin'
                                ? 'var(--color-primary-100)'
                                : user.role === 'agent'
                                ? 'var(--color-success-100)'
                                : 'var(--color-slate-100)',
                            color:
                              user.role === 'admin'
                                ? 'var(--color-primary-700)'
                                : user.role === 'agent'
                                ? 'var(--color-success-700)'
                                : 'var(--color-slate-700)',
                          }}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background: user.is_active
                              ? 'var(--color-success-100)'
                              : 'var(--color-slate-100)',
                            color: user.is_active
                              ? 'var(--color-success-700)'
                              : 'var(--color-slate-600)',
                          }}
                        >
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleToggleUserActive(user.id, user.is_active)}
                        >
                          {user.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Invite Modal */}
            {showInviteModal && (
              <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3 className="modal-title">Invite User</h3>
                    <button
                      className="modal-close"
                      onClick={() => setShowInviteModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div className="form-group">
                      <label className="form-label required">Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Email</label>
                      <input
                        type="email"
                        className="form-input"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Role</label>
                      <select
                        className="form-select"
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                      >
                        <option value="employee">Employee</option>
                        <option value="agent">Agent</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      className="btn btn-secondary"
                      onClick={() => setShowInviteModal(false)}
                    >
                      Cancel
                    </button>
                    <button className="btn btn-primary" onClick={handleInviteUser}>
                      Send Invitation
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notifications */}
        {activeTab === 'notifications' && notifications && (
          <div>
            <h2 style={{ marginBottom: 'var(--space-6)' }}>Notification Preferences</h2>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Email</th>
                    <th>In-App</th>
                    <th>Push</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.preferences.map((pref) => (
                    <tr key={pref.event}>
                      <td style={{ textTransform: 'capitalize' }}>
                        {pref.event.replace(/_/g, ' ')}
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={pref.email}
                          onChange={() => handleNotificationChange(pref.event, 'email')}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={pref.in_app}
                          onChange={() => handleNotificationChange(pref.event, 'in_app')}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={pref.push}
                          onChange={() => handleNotificationChange(pref.event, 'push')}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
