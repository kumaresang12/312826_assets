import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  FolderTree,
  Clock,
  Users,
  Bell,
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  Save,
  X,
} from 'lucide-react';
import type { 
  Settings as SettingsType, 
  Category, 
  SLARule, 
  User, 
  NotificationSetting,
  GeneralSettings,
} from '../types';
import {
  getSettings,
  updateGeneralSettings,
  updateSLARule,
  updateNotification,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getUsers,
} from '../api-client';

type Tab = 'general' | 'categories' | 'sla' | 'users' | 'notifications';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'sla', label: 'SLA Rules', icon: Clock },
  { id: 'users', label: 'Users & Agents', icon: Users },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
];

const DATE_FORMATS = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US)' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (EU)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)' },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // General settings form state
  const [generalForm, setGeneralForm] = useState<GeneralSettings | null>(null);

  // Category modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    sub_categories: [''],
  });

  // User filter
  const [userRoleFilter, setUserRoleFilter] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [settingsData, categoriesData, usersData] = await Promise.all([
          getSettings(),
          getCategories(),
          getUsers(),
        ]);
        setSettings(settingsData);
        setGeneralForm(settingsData.general);
        setCategories(categoriesData);
        setUsers(usersData);
      } catch (error) {
        console.error('Failed to fetch settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleSaveGeneral = async () => {
    if (!generalForm) return;
    setIsSaving(true);
    try {
      const updated = await updateGeneralSettings(generalForm);
      setSettings(prev => prev ? { ...prev, general: updated } : null);
      showSuccess('General settings saved successfully');
    } catch (error) {
      console.error('Failed to save general settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSLARule = async (rule: SLARule) => {
    setIsSaving(true);
    try {
      await updateSLARule(rule.id, {
        response_time_hours: rule.response_time_hours,
        resolution_time_hours: rule.resolution_time_hours,
        business_hours_only: rule.business_hours_only,
        escalation_email: rule.escalation_email,
      });
      showSuccess('SLA rule updated successfully');
    } catch (error) {
      console.error('Failed to update SLA rule:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleNotification = async (notif: NotificationSetting, field: 'email_enabled' | 'in_app_enabled') => {
    try {
      const updated = await updateNotification(notif.id, {
        [field]: !notif[field],
      });
      setSettings(prev => {
        if (!prev) return null;
        return {
          ...prev,
          notifications: prev.notifications.map(n => n.id === notif.id ? updated : n),
        };
      });
    } catch (error) {
      console.error('Failed to update notification:', error);
    }
  };

  const handleOpenCategoryModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({
        name: category.name,
        description: category.description,
        sub_categories: category.sub_categories.map(s => s.name),
      });
    } else {
      setEditingCategory(null);
      setCategoryForm({
        name: '',
        description: '',
        sub_categories: [''],
      });
    }
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name.trim()) return;
    
    setIsSaving(true);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: categoryForm.name,
          description: categoryForm.description,
        });
      } else {
        await createCategory({
          name: categoryForm.name,
          description: categoryForm.description,
          sub_categories: categoryForm.sub_categories.filter(s => s.trim()),
        });
      }
      
      // Refresh categories
      const updated = await getCategories();
      setCategories(updated);
      setCategoryModalOpen(false);
      showSuccess(editingCategory ? 'Category updated' : 'Category created');
    } catch (error) {
      console.error('Failed to save category:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    
    try {
      await deleteCategory(categoryId);
      setCategories(prev => prev.filter(c => c.id !== categoryId));
      showSuccess('Category deleted');
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const filteredUsers = users.filter(user => {
    if (!userRoleFilter) return true;
    return user.role === userRoleFilter;
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (!settings) {
    return <div>Failed to load settings</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div
          style={{
            position: 'fixed',
            top: 80,
            right: 24,
            background: 'var(--color-success)',
            color: 'white',
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}
        >
          <Save size={16} />
          {successMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="settings-tabs">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon size={16} style={{ marginRight: '8px' }} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="settings-section">
        {/* General Tab */}
        {activeTab === 'general' && generalForm && (
          <div>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-6)' }}>
              General Settings
            </h2>
            
            <div className="settings-grid">
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={generalForm.company_name}
                  onChange={(e) => setGeneralForm({ ...generalForm, company_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Support Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={generalForm.support_email}
                  onChange={(e) => setGeneralForm({ ...generalForm, support_email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Time Zone</label>
                <div style={{ position: 'relative' }}>
                  <select
                    className="form-select"
                    value={generalForm.timezone}
                    onChange={(e) => setGeneralForm({ ...generalForm, timezone: e.target.value })}
                  >
                    {TIMEZONES.map(tz => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--color-gray-400)',
                      pointerEvents: 'none',
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Date Format</label>
                <div style={{ position: 'relative' }}>
                  <select
                    className="form-select"
                    value={generalForm.date_format}
                    onChange={(e) => setGeneralForm({ ...generalForm, date_format: e.target.value })}
                  >
                    {DATE_FORMATS.map(fmt => (
                      <option key={fmt.value} value={fmt.value}>{fmt.label}</option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--color-gray-400)',
                      pointerEvents: 'none',
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Working Hours Start</label>
                <input
                  type="time"
                  className="form-input"
                  value={generalForm.working_hours_start}
                  onChange={(e) => setGeneralForm({ ...generalForm, working_hours_start: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Working Hours End</label>
                <input
                  type="time"
                  className="form-input"
                  value={generalForm.working_hours_end}
                  onChange={(e) => setGeneralForm({ ...generalForm, working_hours_end: e.target.value })}
                />
              </div>
            </div>

            <div style={{ marginTop: 'var(--space-6)' }}>
              <button className="btn btn-primary" onClick={handleSaveGeneral} disabled={isSaving}>
                {isSaving ? <div className="spinner" /> : <Save size={16} />}
                Save Changes
              </button>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                Categories
              </h2>
              <button className="btn btn-primary" onClick={() => handleOpenCategoryModal()}>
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
                    <th>Sub-categories</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map(category => (
                    <tr key={category.id}>
                      <td style={{ fontWeight: 500 }}>{category.name}</td>
                      <td style={{ color: 'var(--color-gray-500)' }}>{category.description || '-'}</td>
                      <td>{category.sub_categories.length}</td>
                      <td>
                        <span className={`badge ${category.is_active ? 'badge-sla-on_track' : 'badge-status-closed'}`}>
                          {category.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleOpenCategoryModal(category)}
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteCategory(category.id)}
                            style={{ color: 'var(--color-error)' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SLA Rules Tab */}
        {activeTab === 'sla' && (
          <div>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-6)' }}>
              SLA Rules
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {settings.sla_rules.map(rule => (
                <div
                  key={rule.id}
                  className="card"
                  style={{ padding: 'var(--space-4)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                    <span className={`badge badge-priority-${rule.priority}`} style={{ fontSize: 'var(--font-size-sm)' }}>
                      {rule.priority.toUpperCase()}
                    </span>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSaveSLARule(rule)}
                      disabled={isSaving}
                    >
                      <Save size={14} />
                      Save
                    </button>
                  </div>

                  <div className="settings-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Response Time (hours)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={rule.response_time_hours}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          setSettings(prev => {
                            if (!prev) return null;
                            return {
                              ...prev,
                              sla_rules: prev.sla_rules.map(r =>
                                r.id === rule.id ? { ...r, response_time_hours: value } : r
                              ),
                            };
                          });
                        }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Resolution Time (hours)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={rule.resolution_time_hours}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          setSettings(prev => {
                            if (!prev) return null;
                            return {
                              ...prev,
                              sla_rules: prev.sla_rules.map(r =>
                                r.id === rule.id ? { ...r, resolution_time_hours: value } : r
                              ),
                            };
                          });
                        }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Escalation Email</label>
                      <input
                        type="email"
                        className="form-input"
                        value={rule.escalation_email}
                        onChange={(e) => {
                          setSettings(prev => {
                            if (!prev) return null;
                            return {
                              ...prev,
                              sla_rules: prev.sla_rules.map(r =>
                                r.id === rule.id ? { ...r, escalation_email: e.target.value } : r
                              ),
                            };
                          });
                        }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Business Hours Only</label>
                      <label className="toggle" style={{ marginTop: '8px' }}>
                        <input
                          type="checkbox"
                          className="toggle-input"
                          checked={rule.business_hours_only}
                          onChange={(e) => {
                            setSettings(prev => {
                              if (!prev) return null;
                              return {
                                ...prev,
                                sla_rules: prev.sla_rules.map(r =>
                                  r.id === rule.id ? { ...r, business_hours_only: e.target.checked } : r
                                ),
                              };
                            });
                          }}
                        />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                Users & Agents
              </h2>
              <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                <select
                  className="form-select"
                  style={{ width: 'auto' }}
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="agent">Agent</option>
                  <option value="employee">Employee</option>
                </select>
                <button className="btn btn-primary">
                  <Plus size={16} />
                  Invite User
                </button>
              </div>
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
                  {filteredUsers.map(user => (
                    <tr key={user.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                          <div className="user-avatar" style={{ width: 32, height: 32, fontSize: '12px' }}>
                            {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </div>
                          <span style={{ fontWeight: 500 }}>{user.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--color-gray-500)' }}>{user.email}</td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background: user.role === 'admin'
                              ? 'var(--color-primary-100)'
                              : user.role === 'agent'
                              ? '#ede9fe'
                              : 'var(--color-gray-100)',
                            color: user.role === 'admin'
                              ? 'var(--color-primary-700)'
                              : user.role === 'agent'
                              ? '#7c3aed'
                              : 'var(--color-gray-700)',
                          }}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${user.is_active ? 'badge-sla-on_track' : 'badge-status-closed'}`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-ghost btn-sm">
                            <Edit size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-6)' }}>
              Notification Settings
            </h2>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Notification</th>
                    <th>Description</th>
                    <th style={{ textAlign: 'center' }}>Email</th>
                    <th style={{ textAlign: 'center' }}>In-App</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.notifications.map(notif => (
                    <tr key={notif.id}>
                      <td style={{ fontWeight: 500 }}>{notif.name}</td>
                      <td style={{ color: 'var(--color-gray-500)' }}>{notif.description}</td>
                      <td style={{ textAlign: 'center' }}>
                        <label className="toggle">
                          <input
                            type="checkbox"
                            className="toggle-input"
                            checked={notif.email_enabled}
                            onChange={() => handleToggleNotification(notif, 'email_enabled')}
                          />
                          <span className="toggle-slider" />
                        </label>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <label className="toggle">
                          <input
                            type="checkbox"
                            className="toggle-input"
                            checked={notif.in_app_enabled}
                            onChange={() => handleToggleNotification(notif, 'in_app_enabled')}
                          />
                          <span className="toggle-slider" />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Category Modal */}
      {categoryModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setCategoryModalOpen(false)}
        >
          <div
            className="card"
            style={{ width: 480, maxHeight: '80vh', overflow: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setCategoryModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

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
                style={{ minHeight: 80 }}
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
              />
            </div>

            {!editingCategory && (
              <div className="form-group">
                <label className="form-label">Sub-categories</label>
                {categoryForm.sub_categories.map((sub, index) => (
                  <div key={index} style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Sub-category name"
                      value={sub}
                      onChange={(e) => {
                        const updated = [...categoryForm.sub_categories];
                        updated[index] = e.target.value;
                        setCategoryForm({ ...categoryForm, sub_categories: updated });
                      }}
                    />
                    {categoryForm.sub_categories.length > 1 && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          const updated = categoryForm.sub_categories.filter((_, i) => i !== index);
                          setCategoryForm({ ...categoryForm, sub_categories: updated });
                        }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setCategoryForm({
                    ...categoryForm,
                    sub_categories: [...categoryForm.sub_categories, ''],
                  })}
                >
                  <Plus size={14} />
                  Add Sub-category
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button className="btn btn-secondary" onClick={() => setCategoryModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveCategory} disabled={isSaving}>
                {isSaving ? <div className="spinner" /> : <Save size={16} />}
                {editingCategory ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
