import { useState, useEffect } from 'react';
import { Save, Plus, ChevronDown, ChevronRight, UserPlus, Edit2 } from 'lucide-react';
import {
  getGeneralSettings,
  updateGeneralSettings,
  getNotificationPreferences,
  updateNotificationPreferences,
  getCategories,
  getSLARules,
  getUsers,
  inviteUser,
} from '../api-client';
import type {
  User,
  GeneralSettings,
  NotificationPreferences,
  Category,
  SLARule,
  UserRole,
} from '../types';

interface SettingsProps {
  user: User;
}

type SettingsTab = 'general' | 'categories' | 'sla' | 'users' | 'notifications';

export default function Settings({ user }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    user.role === 'Admin' ? 'general' : 'notifications'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Data states
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings | null>(null);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Invite modal
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('Employee');
  const [isInviting, setIsInviting] = useState(false);

  const isAdmin = user.role === 'Admin';

  useEffect(() => {
    loadData();
  }, [activeTab, user.id]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      switch (activeTab) {
        case 'general':
          if (isAdmin) {
            const settings = await getGeneralSettings();
            setGeneralSettings(settings);
          }
          break;
        case 'categories':
          if (isAdmin) {
            const cats = await getCategories(true);
            setCategories(cats);
          }
          break;
        case 'sla':
          if (isAdmin) {
            const rules = await getSLARules();
            setSlaRules(rules);
          }
          break;
        case 'users':
          if (isAdmin) {
            const userList = await getUsers();
            setUsers(userList);
          }
          break;
        case 'notifications':
          const prefs = await getNotificationPreferences(user.id);
          setNotificationPrefs(prefs);
          break;
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveGeneralSettings = async () => {
    if (!generalSettings) return;
    setIsSaving(true);
    try {
      await updateGeneralSettings(generalSettings);
      setSaveMessage('Settings saved successfully');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveMessage('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNotificationPrefs = async () => {
    if (!notificationPrefs) return;
    setIsSaving(true);
    try {
      await updateNotificationPreferences(user.id, notificationPrefs);
      setSaveMessage('Preferences saved successfully');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save preferences:', error);
      setSaveMessage('Failed to save preferences');
    } finally {
      setIsSaving(false);
    }
  };

  const handleInviteUser = async () => {
    if (!inviteEmail) return;
    setIsInviting(true);
    try {
      await inviteUser({ email: inviteEmail, role: inviteRole, send_welcome_email: true });
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteRole('Employee');
      loadData();
    } catch (error) {
      console.error('Failed to invite user:', error);
    } finally {
      setIsInviting(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const tabs: { id: SettingsTab; label: string; adminOnly: boolean }[] = [
    { id: 'general', label: 'General', adminOnly: true },
    { id: 'categories', label: 'Categories', adminOnly: true },
    { id: 'sla', label: 'SLA Rules', adminOnly: true },
    { id: 'users', label: 'Users & Agents', adminOnly: true },
    { id: 'notifications', label: 'Notifications', adminOnly: false },
  ];

  const visibleTabs = tabs.filter((tab) => !tab.adminOnly || isAdmin);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Configure system settings, categories, SLA rules, and user management.'
              : 'Manage your notification preferences.'}
          </p>
        </div>
      </div>

      <div className="card">
        {/* Tabs */}
        <div className="tabs" style={{ padding: '0 var(--spacing-4)' }}>
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="tab-content" style={{ padding: 'var(--spacing-6)' }}>
          {isLoading ? (
            <div className="loading-page" style={{ minHeight: '200px' }}>
              <div className="loading-spinner" />
            </div>
          ) : (
            <>
              {/* General Settings */}
              {activeTab === 'general' && isAdmin && generalSettings && (
                <div className="settings-section">
                  <h3 className="settings-section-title">Organization Settings</h3>
                  <div className="settings-form">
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

                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Timezone</label>
                        <select
                          className="form-input form-select"
                          value={generalSettings.timezone}
                          onChange={(e) =>
                            setGeneralSettings({ ...generalSettings, timezone: e.target.value })
                          }
                        >
                          <option value="America/New_York">Eastern Time (ET)</option>
                          <option value="America/Chicago">Central Time (CT)</option>
                          <option value="America/Denver">Mountain Time (MT)</option>
                          <option value="America/Los_Angeles">Pacific Time (PT)</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Date Format</label>
                        <select
                          className="form-input form-select"
                          value={generalSettings.date_format}
                          onChange={(e) =>
                            setGeneralSettings({ ...generalSettings, date_format: e.target.value })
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
                          value={generalSettings.business_hours_start}
                          onChange={(e) =>
                            setGeneralSettings({ ...generalSettings, business_hours_start: e.target.value })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Business Hours End</label>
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

                    <div className="form-group">
                      <label className="form-label">Auto-close Resolved Requests After (days)</label>
                      <input
                        type="number"
                        className="form-input"
                        style={{ maxWidth: '120px' }}
                        value={generalSettings.auto_close_days}
                        onChange={(e) =>
                          setGeneralSettings({ ...generalSettings, auto_close_days: parseInt(e.target.value) || 7 })
                        }
                        min={1}
                        max={30}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                      <button
                        className="btn btn-primary"
                        onClick={handleSaveGeneralSettings}
                        disabled={isSaving}
                      >
                        <Save size={16} />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                      {saveMessage && (
                        <span style={{
                          fontSize: 'var(--font-size-sm)',
                          color: saveMessage.includes('success') ? 'var(--color-success-600)' : 'var(--color-danger-600)',
                        }}>
                          {saveMessage}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Categories */}
              {activeTab === 'categories' && isAdmin && (
                <div className="settings-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
                    <h3 className="settings-section-title" style={{ marginBottom: 0 }}>Categories & Sub-categories</h3>
                    <button className="btn btn-primary btn-sm">
                      <Plus size={16} />
                      Add Category
                    </button>
                  </div>

                  <div className="category-tree">
                    {categories.map((category) => (
                      <div key={category.id} className="category-item">
                        <div
                          className="category-header"
                          onClick={() => toggleCategory(category.id)}
                        >
                          {expandedCategories.has(category.id) ? (
                            <ChevronDown size={18} />
                          ) : (
                            <ChevronRight size={18} />
                          )}
                          <span className="category-name">{category.name}</span>
                          <span className={`badge ${category.is_active ? 'badge-active' : 'badge-inactive'}`}>
                            {category.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <button className="btn btn-ghost btn-sm btn-icon" onClick={(e) => e.stopPropagation()}>
                            <Edit2 size={14} />
                          </button>
                        </div>

                        {expandedCategories.has(category.id) && (
                          <div className="subcategory-list">
                            {category.sub_categories.map((sub) => (
                              <div key={sub.id} className="subcategory-item">
                                <span className="subcategory-name">{sub.name}</span>
                                <span className={`badge ${sub.is_active ? 'badge-active' : 'badge-inactive'}`}>
                                  {sub.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            ))}
                            <button
                              className="btn btn-ghost btn-sm"
                              style={{ marginLeft: 'var(--spacing-4)', marginTop: 'var(--spacing-2)' }}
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
              {activeTab === 'sla' && isAdmin && (
                <div className="settings-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
                    <h3 className="settings-section-title" style={{ marginBottom: 0 }}>SLA Rules</h3>
                    <button className="btn btn-primary btn-sm">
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
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {slaRules.map((rule) => (
                          <tr key={rule.id}>
                            <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{rule.name}</td>
                            <td>
                              <span className={`badge badge-priority-${rule.priority.toLowerCase()}`}>
                                {rule.priority}
                              </span>
                            </td>
                            <td>{rule.response_time_hours}h</td>
                            <td>{rule.resolution_time_hours}h</td>
                            <td>{rule.business_hours_only ? 'Yes' : 'No'}</td>
                            <td>
                              <span className={`badge ${rule.is_active ? 'badge-active' : 'badge-inactive'}`}>
                                {rule.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Users */}
              {activeTab === 'users' && isAdmin && (
                <div className="settings-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
                    <h3 className="settings-section-title" style={{ marginBottom: 0 }}>Users & Agents</h3>
                    <button className="btn btn-primary btn-sm" onClick={() => setShowInviteModal(true)}>
                      <UserPlus size={16} />
                      Invite User
                    </button>
                  </div>

                  <div>
                    {users.map((u) => (
                      <div key={u.id} className="user-list-item">
                        <div className="user-list-avatar">{getInitials(u.name)}</div>
                        <div className="user-list-info">
                          <div className="user-list-name">{u.name}</div>
                          <div className="user-list-email">{u.email}</div>
                        </div>
                        <div className="user-list-role">
                          <span className={`badge badge-priority-${u.role === 'Admin' ? 'critical' : u.role === 'Agent' ? 'medium' : 'low'}`}>
                            {u.role}
                          </span>
                        </div>
                        <div className="user-list-status">
                          <span className={`badge ${u.is_active ? 'badge-active' : 'badge-inactive'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notifications */}
              {activeTab === 'notifications' && notificationPrefs && (
                <div className="settings-section">
                  <h3 className="settings-section-title">Email Notifications</h3>
                  <div className="toggle-group" style={{ marginBottom: 'var(--spacing-6)' }}>
                    <div className="toggle-item">
                      <span className="toggle-label">Request created</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.email_request_created}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, email_request_created: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    <div className="toggle-item">
                      <span className="toggle-label">Status changed</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.email_status_changed}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, email_status_changed: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    <div className="toggle-item">
                      <span className="toggle-label">New comment</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.email_new_comment}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, email_new_comment: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    {(user.role === 'Agent' || user.role === 'Admin') && (
                      <>
                        <div className="toggle-item">
                          <span className="toggle-label">Request assigned to me</span>
                          <label className="toggle-switch">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_request_assigned}
                              onChange={(e) =>
                                setNotificationPrefs({ ...notificationPrefs, email_request_assigned: e.target.checked })
                              }
                            />
                            <span className="toggle-slider" />
                          </label>
                        </div>
                        <div className="toggle-item">
                          <span className="toggle-label">SLA warning</span>
                          <label className="toggle-switch">
                            <input
                              type="checkbox"
                              checked={notificationPrefs.email_sla_warning}
                              onChange={(e) =>
                                setNotificationPrefs({ ...notificationPrefs, email_sla_warning: e.target.checked })
                              }
                            />
                            <span className="toggle-slider" />
                          </label>
                        </div>
                      </>
                    )}
                  </div>

                  <h3 className="settings-section-title">In-App Notifications</h3>
                  <div className="toggle-group" style={{ marginBottom: 'var(--spacing-6)' }}>
                    <div className="toggle-item">
                      <span className="toggle-label">Request created</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.in_app_request_created}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, in_app_request_created: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    <div className="toggle-item">
                      <span className="toggle-label">Status changed</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.in_app_status_changed}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, in_app_status_changed: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    <div className="toggle-item">
                      <span className="toggle-label">New comment</span>
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={notificationPrefs.in_app_new_comment}
                          onChange={(e) =>
                            setNotificationPrefs({ ...notificationPrefs, in_app_new_comment: e.target.checked })
                          }
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                  </div>

                  <div className="form-group" style={{ maxWidth: '300px', marginBottom: 'var(--spacing-6)' }}>
                    <label className="form-label">Notification Frequency</label>
                    <select
                      className="form-input form-select"
                      value={notificationPrefs.notification_frequency}
                      onChange={(e) =>
                        setNotificationPrefs({ ...notificationPrefs, notification_frequency: e.target.value })
                      }
                    >
                      <option value="Immediate">Immediate</option>
                      <option value="Hourly Digest">Hourly Digest</option>
                      <option value="Daily Digest">Daily Digest</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                    <button
                      className="btn btn-primary"
                      onClick={handleSaveNotificationPrefs}
                      disabled={isSaving}
                    >
                      <Save size={16} />
                      {isSaving ? 'Saving...' : 'Save Preferences'}
                    </button>
                    {saveMessage && (
                      <span style={{
                        fontSize: 'var(--font-size-sm)',
                        color: saveMessage.includes('success') ? 'var(--color-success-600)' : 'var(--color-danger-600)',
                      }}>
                        {saveMessage}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Invite User</h3>
              <button className="modal-close" onClick={() => setShowInviteModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                <label className="form-label required">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="user@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select
                  className="form-input form-select"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                >
                  <option value="Employee">Employee</option>
                  <option value="Agent">Agent</option>
                  <option value="Admin">Admin</option>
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
                disabled={!inviteEmail || isInviting}
              >
                {isInviting ? 'Inviting...' : 'Send Invitation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
