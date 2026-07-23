import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Tag,
  Clock,
  Users,
  Bell,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react';
import type { Category, SLARule, User, GeneralSettings, NotificationPreferences, CategoryCreate, SLARuleCreate, UserCreate } from '../types';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listSLARules,
  createSLARule,
  updateSLARule,
  deleteSLARule,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  getGeneralSettings,
  updateGeneralSettings,
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../api-client';

type SettingsTab = 'general' | 'categories' | 'sla' | 'users' | 'notifications';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  
  // General settings
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings | null>(null);
  const [savingGeneral, setSavingGeneral] = useState(false);

  // Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newCategory, setNewCategory] = useState<CategoryCreate | null>(null);

  // SLA Rules
  const [slaRules, setSLARules] = useState<SLARule[]>([]);
  const [editingSLARule, setEditingSLARule] = useState<SLARule | null>(null);
  const [newSLARule, setNewSLARule] = useState<SLARuleCreate | null>(null);

  // Users
  const [users, setUsers] = useState<User[]>([]);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState<UserCreate | null>(null);

  // Notifications
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cats, rules, usrs, settings, prefs] = await Promise.all([
        listCategories(),
        listSLARules(),
        listUsers(),
        getGeneralSettings(),
        getNotificationPreferences(),
      ]);
      setCategories(cats);
      setSLARules(rules);
      setUsers(usrs);
      setGeneralSettings(settings);
      setNotificationPrefs(prefs);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  // General Settings handlers
  const handleSaveGeneral = async () => {
    if (!generalSettings) return;
    setSavingGeneral(true);
    try {
      await updateGeneralSettings(generalSettings);
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setSavingGeneral(false);
    }
  };

  // Category handlers
  const handleSaveCategory = async () => {
    if (newCategory) {
      try {
        const created = await createCategory(newCategory);
        setCategories([...categories, created]);
        setNewCategory(null);
      } catch (error) {
        console.error('Failed to create category:', error);
      }
    } else if (editingCategory) {
      try {
        const updated = await updateCategory(editingCategory.id, {
          name: editingCategory.name,
          description: editingCategory.description ?? undefined,
          icon: editingCategory.icon ?? undefined,
          color: editingCategory.color ?? undefined,
          sort_order: editingCategory.sort_order,
          is_active: editingCategory.is_active,
        });
        setCategories(categories.map((c: Category) => c.id === updated.id ? updated : c));
        setEditingCategory(null);
      } catch (error) {
        console.error('Failed to update category:', error);
      }
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteCategory(id);
      setCategories(categories.filter((c: Category) => c.id !== id));
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  // SLA Rule handlers
  const handleSaveSLARule = async () => {
    if (newSLARule) {
      try {
        const created = await createSLARule(newSLARule);
        setSLARules([...slaRules, created]);
        setNewSLARule(null);
      } catch (error) {
        console.error('Failed to create SLA rule:', error);
      }
    } else if (editingSLARule) {
      try {
        const updated = await updateSLARule(editingSLARule.id, {
          name: editingSLARule.name,
          description: editingSLARule.description ?? undefined,
          priorities: editingSLARule.priorities,
          category_ids: editingSLARule.category_ids,
          first_response_hours: editingSLARule.first_response_hours,
          resolution_hours: editingSLARule.resolution_hours,
          business_hours_only: editingSLARule.business_hours_only,
          is_active: editingSLARule.is_active,
        });
        setSLARules(slaRules.map((r: SLARule) => r.id === updated.id ? updated : r));
        setEditingSLARule(null);
      } catch (error) {
        console.error('Failed to update SLA rule:', error);
      }
    }
  };

  const handleDeleteSLARule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this SLA rule?')) return;
    try {
      await deleteSLARule(id);
      setSLARules(slaRules.filter((r: SLARule) => r.id !== id));
    } catch (error) {
      console.error('Failed to delete SLA rule:', error);
    }
  };

  // User handlers
  const handleSaveUser = async () => {
    if (newUser) {
      try {
        const created = await createUser(newUser);
        setUsers([...users, created]);
        setNewUser(null);
      } catch (error) {
        console.error('Failed to create user:', error);
      }
    } else if (editingUser) {
      try {
        const updated = await updateUser(editingUser.id, {
          first_name: editingUser.first_name,
          last_name: editingUser.last_name,
          role: editingUser.role,
          department: editingUser.department ?? undefined,
          is_active: editingUser.is_active,
        });
        setUsers(users.map((u: User) => u.id === updated.id ? updated : u));
        setEditingUser(null);
      } catch (error) {
        console.error('Failed to update user:', error);
      }
    }
  };

  const handleDeactivateUser = async (id: string) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await deleteUser(id);
      setUsers(users.map((u: User) => u.id === id ? { ...u, is_active: false } : u));
    } catch (error) {
      console.error('Failed to deactivate user:', error);
    }
  };

  // Notification preferences handler
  const handleSaveNotifications = async () => {
    if (!notificationPrefs) return;
    try {
      await updateNotificationPreferences(notificationPrefs);
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
    }
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'general', label: 'General', icon: <SettingsIcon size={18} /> },
    { id: 'categories', label: 'Categories', icon: <Tag size={18} /> },
    { id: 'sla', label: 'SLA Rules', icon: <Clock size={18} /> },
    { id: 'users', label: 'Users', icon: <Users size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage system configuration</p>
        </div>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 'var(--spacing-6)' }}>
          {/* Sidebar */}
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-body" style={{ padding: 'var(--spacing-2)' }}>
              {tabs.map((tab: { id: SettingsTab; label: string; icon: React.ReactNode }) => (
                <button
                  key={tab.id}
                  className={`nav-link ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  style={{ width: '100%', textAlign: 'left', color: activeTab === tab.id ? 'white' : 'var(--color-gray-700)' }}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="card">
            {/* General Settings */}
            {activeTab === 'general' && generalSettings && (
              <>
                <div className="card-header">
                  <h3 className="card-title">General Settings</h3>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Application Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={generalSettings.application_name}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGeneralSettings({ ...generalSettings, application_name: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Operation Mode</label>
                    <select
                      className="form-select"
                      value={generalSettings.operation_mode}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setGeneralSettings({ ...generalSettings, operation_mode: e.target.value })}
                    >
                      <option value="internal">Internal IT/Help Desk</option>
                      <option value="customer">Customer Support</option>
                    </select>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Timezone</label>
                      <select
                        className="form-select"
                        value={generalSettings.timezone}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setGeneralSettings({ ...generalSettings, timezone: e.target.value })}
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
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setGeneralSettings({ ...generalSettings, date_format: e.target.value })}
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
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGeneralSettings({ ...generalSettings, business_hours_start: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Business Hours End</label>
                      <input
                        type="time"
                        className="form-input"
                        value={generalSettings.business_hours_end}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGeneralSettings({ ...generalSettings, business_hours_end: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <div className="card-footer">
                  <button className="btn btn-primary" onClick={handleSaveGeneral} disabled={savingGeneral}>
                    <Save size={18} />
                    {savingGeneral ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </>
            )}

            {/* Categories */}
            {activeTab === 'categories' && (
              <>
                <div className="card-header">
                  <h3 className="card-title">Categories</h3>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setNewCategory({ name: '', description: '', color: '#3B82F6' })}
                  >
                    <Plus size={16} />
                    Add Category
                  </button>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Color</th>
                        <th>Status</th>
                        <th style={{ width: '100px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat: Category) => (
                        <tr key={cat.id}>
                          <td className="primary">{cat.name}</td>
                          <td>{cat.description || '-'}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                              <div style={{ width: '20px', height: '20px', borderRadius: 'var(--radius-sm)', background: cat.color || '#94a3b8' }}></div>
                              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>{cat.color}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${cat.is_active ? 'badge-on_track' : 'badge-closed'}`}>
                              {cat.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                              <button className="btn btn-ghost btn-sm" onClick={() => setEditingCategory(cat)}>
                                <Pencil size={14} />
                              </button>
                              <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteCategory(cat.id)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Category Modal */}
                {(newCategory || editingCategory) && (
                  <div className="modal-overlay">
                    <div className="modal">
                      <div className="modal-header">
                        <h3 className="modal-title">{newCategory ? 'Add Category' : 'Edit Category'}</h3>
                        <button className="modal-close" onClick={() => { setNewCategory(null); setEditingCategory(null); }}>
                          <X size={18} />
                        </button>
                      </div>
                      <div className="modal-body">
                        <div className="form-group">
                          <label className="form-label form-label-required">Name</label>
                          <input
                            type="text"
                            className="form-input"
                            value={newCategory?.name || editingCategory?.name || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                              if (newCategory) setNewCategory({ ...newCategory, name: e.target.value });
                              else if (editingCategory) setEditingCategory({ ...editingCategory, name: e.target.value });
                            }}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Description</label>
                          <textarea
                            className="form-textarea"
                            value={newCategory?.description || editingCategory?.description || ''}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                              if (newCategory) setNewCategory({ ...newCategory, description: e.target.value });
                              else if (editingCategory) setEditingCategory({ ...editingCategory, description: e.target.value });
                            }}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Color</label>
                          <input
                            type="color"
                            className="form-input"
                            style={{ width: '80px', height: '40px', padding: '4px' }}
                            value={newCategory?.color || editingCategory?.color || '#3B82F6'}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                              if (newCategory) setNewCategory({ ...newCategory, color: e.target.value });
                              else if (editingCategory) setEditingCategory({ ...editingCategory, color: e.target.value });
                            }}
                          />
                        </div>
                      </div>
                      <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={() => { setNewCategory(null); setEditingCategory(null); }}>
                          Cancel
                        </button>
                        <button className="btn btn-primary" onClick={handleSaveCategory}>
                          <Save size={16} />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SLA Rules */}
            {activeTab === 'sla' && (
              <>
                <div className="card-header">
                  <h3 className="card-title">SLA Rules</h3>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setNewSLARule({ name: '', first_response_hours: 4, resolution_hours: 24 })}
                  >
                    <Plus size={16} />
                    Add SLA Rule
                  </button>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Priorities</th>
                        <th>First Response</th>
                        <th>Resolution</th>
                        <th>Business Hours</th>
                        <th style={{ width: '100px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slaRules.map((rule: SLARule) => (
                        <tr key={rule.id}>
                          <td className="primary">{rule.name}</td>
                          <td>
                            {rule.priorities.length > 0 
                              ? rule.priorities.map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')
                              : 'All'}
                          </td>
                          <td>{rule.first_response_hours} hours</td>
                          <td>{rule.resolution_hours} hours</td>
                          <td>
                            <span className={`badge ${rule.business_hours_only ? 'badge-on_track' : 'badge-closed'}`}>
                              {rule.business_hours_only ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                              <button className="btn btn-ghost btn-sm" onClick={() => setEditingSLARule(rule)}>
                                <Pencil size={14} />
                              </button>
                              <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteSLARule(rule.id)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* SLA Rule Modal */}
                {(newSLARule || editingSLARule) && (
                  <div className="modal-overlay">
                    <div className="modal">
                      <div className="modal-header">
                        <h3 className="modal-title">{newSLARule ? 'Add SLA Rule' : 'Edit SLA Rule'}</h3>
                        <button className="modal-close" onClick={() => { setNewSLARule(null); setEditingSLARule(null); }}>
                          <X size={18} />
                        </button>
                      </div>
                      <div className="modal-body">
                        <div className="form-group">
                          <label className="form-label form-label-required">Name</label>
                          <input
                            type="text"
                            className="form-input"
                            value={newSLARule?.name || editingSLARule?.name || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                              if (newSLARule) setNewSLARule({ ...newSLARule, name: e.target.value });
                              else if (editingSLARule) setEditingSLARule({ ...editingSLARule, name: e.target.value });
                            }}
                          />
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label className="form-label form-label-required">First Response (hours)</label>
                            <input
                              type="number"
                              className="form-input"
                              min="1"
                              value={newSLARule?.first_response_hours || editingSLARule?.first_response_hours || 4}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                const val = parseInt(e.target.value);
                                if (newSLARule) setNewSLARule({ ...newSLARule, first_response_hours: val });
                                else if (editingSLARule) setEditingSLARule({ ...editingSLARule, first_response_hours: val });
                              }}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label form-label-required">Resolution (hours)</label>
                            <input
                              type="number"
                              className="form-input"
                              min="1"
                              value={newSLARule?.resolution_hours || editingSLARule?.resolution_hours || 24}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                const val = parseInt(e.target.value);
                                if (newSLARule) setNewSLARule({ ...newSLARule, resolution_hours: val });
                                else if (editingSLARule) setEditingSLARule({ ...editingSLARule, resolution_hours: val });
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={() => { setNewSLARule(null); setEditingSLARule(null); }}>
                          Cancel
                        </button>
                        <button className="btn btn-primary" onClick={handleSaveSLARule}>
                          <Save size={16} />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Users */}
            {activeTab === 'users' && (
              <>
                <div className="card-header">
                  <h3 className="card-title">Users</h3>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => setNewUser({ email: '', password: '', first_name: '', last_name: '', role: 'employee' })}
                  >
                    <Plus size={16} />
                    Add User
                  </button>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Department</th>
                        <th>Status</th>
                        <th style={{ width: '100px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user: User) => (
                        <tr key={user.id}>
                          <td className="primary">{user.first_name} {user.last_name}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className={`badge ${user.role === 'admin' ? 'badge-critical' : user.role === 'agent' ? 'badge-high' : 'badge-low'}`}>
                              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                            </span>
                          </td>
                          <td>{user.department || '-'}</td>
                          <td>
                            <span className={`badge ${user.is_active ? 'badge-on_track' : 'badge-closed'}`}>
                              {user.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                              <button className="btn btn-ghost btn-sm" onClick={() => setEditingUser(user)}>
                                <Pencil size={14} />
                              </button>
                              {user.is_active && (
                                <button className="btn btn-ghost btn-sm" onClick={() => handleDeactivateUser(user.id)}>
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* User Modal */}
                {(newUser || editingUser) && (
                  <div className="modal-overlay">
                    <div className="modal">
                      <div className="modal-header">
                        <h3 className="modal-title">{newUser ? 'Add User' : 'Edit User'}</h3>
                        <button className="modal-close" onClick={() => { setNewUser(null); setEditingUser(null); }}>
                          <X size={18} />
                        </button>
                      </div>
                      <div className="modal-body">
                        {newUser && (
                          <>
                            <div className="form-group">
                              <label className="form-label form-label-required">Email</label>
                              <input
                                type="email"
                                className="form-input"
                                value={newUser.email}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewUser({ ...newUser, email: e.target.value })}
                              />
                            </div>
                            <div className="form-group">
                              <label className="form-label form-label-required">Password</label>
                              <input
                                type="password"
                                className="form-input"
                                value={newUser.password}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewUser({ ...newUser, password: e.target.value })}
                              />
                            </div>
                          </>
                        )}
                        <div className="form-row">
                          <div className="form-group">
                            <label className="form-label form-label-required">First Name</label>
                            <input
                              type="text"
                              className="form-input"
                              value={newUser?.first_name || editingUser?.first_name || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                if (newUser) setNewUser({ ...newUser, first_name: e.target.value });
                                else if (editingUser) setEditingUser({ ...editingUser, first_name: e.target.value });
                              }}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label form-label-required">Last Name</label>
                            <input
                              type="text"
                              className="form-input"
                              value={newUser?.last_name || editingUser?.last_name || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                if (newUser) setNewUser({ ...newUser, last_name: e.target.value });
                                else if (editingUser) setEditingUser({ ...editingUser, last_name: e.target.value });
                              }}
                            />
                          </div>
                        </div>
                        <div className="form-row">
                          <div className="form-group">
                            <label className="form-label form-label-required">Role</label>
                            <select
                              className="form-select"
                              value={newUser?.role || editingUser?.role || 'employee'}
                              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                                const val = e.target.value as 'employee' | 'agent' | 'admin';
                                if (newUser) setNewUser({ ...newUser, role: val });
                                else if (editingUser) setEditingUser({ ...editingUser, role: val });
                              }}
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
                              value={newUser?.department || editingUser?.department || ''}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                if (newUser) setNewUser({ ...newUser, department: e.target.value });
                                else if (editingUser) setEditingUser({ ...editingUser, department: e.target.value || null });
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="modal-footer">
                        <button className="btn btn-secondary" onClick={() => { setNewUser(null); setEditingUser(null); }}>
                          Cancel
                        </button>
                        <button className="btn btn-primary" onClick={handleSaveUser}>
                          <Save size={16} />
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && notificationPrefs && (
              <>
                <div className="card-header">
                  <h3 className="card-title">Notification Preferences</h3>
                </div>
                <div className="card-body">
                  <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                    {[
                      { key: 'request_created', label: 'Request Created' },
                      { key: 'request_assigned', label: 'Request Assigned to Me' },
                      { key: 'status_changed', label: 'Status Changed' },
                      { key: 'comment_added', label: 'Comment Added' },
                      { key: 'sla_warning', label: 'SLA Warning' },
                      { key: 'sla_breach', label: 'SLA Breach' },
                    ].map((item: { key: string; label: string }) => (
                      <label key={item.key} className="form-checkbox-group" style={{ padding: 'var(--spacing-3)', background: 'var(--color-gray-50)', borderRadius: 'var(--radius-lg)' }}>
                        <input
                          type="checkbox"
                          className="form-checkbox"
                          checked={notificationPrefs[item.key as keyof NotificationPreferences] as boolean}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNotificationPrefs({ ...notificationPrefs, [item.key]: e.target.checked })}
                        />
                        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div style={{ marginTop: 'var(--spacing-6)' }}>
                    <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-semibold)', marginBottom: 'var(--spacing-3)' }}>
                      Notification Channels
                    </h4>
                    <div style={{ display: 'flex', gap: 'var(--spacing-6)' }}>
                      <label className="form-checkbox-group">
                        <input
                          type="checkbox"
                          className="form-checkbox"
                          checked={notificationPrefs.email_enabled}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNotificationPrefs({ ...notificationPrefs, email_enabled: e.target.checked })}
                        />
                        <span>Email</span>
                      </label>
                      <label className="form-checkbox-group">
                        <input
                          type="checkbox"
                          className="form-checkbox"
                          checked={notificationPrefs.in_app_enabled}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNotificationPrefs({ ...notificationPrefs, in_app_enabled: e.target.checked })}
                        />
                        <span>In-App</span>
                      </label>
                    </div>
                  </div>
                </div>
                <div className="card-footer">
                  <button className="btn btn-primary" onClick={handleSaveNotifications}>
                    <Save size={18} />
                    Save Preferences
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
