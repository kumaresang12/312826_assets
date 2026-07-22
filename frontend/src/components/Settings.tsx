/**
 * Settings Screen Component
 * Admin settings for categories, users, SLA rules, and general configuration
 */

import { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Tag,
  Users,
  Clock,
  Bell,
  Plus,
  Edit2,
  Trash2,
  X,
  Save,
  Mail,
  Building,
} from 'lucide-react';
import type { Category, User as UserType, SLARule, GeneralSettings } from '../types';
import { 
  getCategories, 
  getUsers, 
  getSLARules, 
  getSettings,
  createCategory,
  updateCategory,
  deleteCategory,
  updateSettings,
} from '../api-client';

type SettingsTab = 'general' | 'categories' | 'users' | 'sla' | 'notifications';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [loading, setLoading] = useState(true);

  // Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [slaRules, setSlaRules] = useState<SLARule[]>([]);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings | null>(null);

  // Modals
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categorySubcategories, setCategorySubcategories] = useState('');

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [catData, userData, slaData, settingsData] = await Promise.all([
        getCategories(),
        getUsers(),
        getSLARules(),
        getSettings(),
      ]);
      setCategories(catData);
      setUsers(userData);
      setSlaRules(slaData);
      setGeneralSettings(settingsData);
    } catch (error) {
      console.error('Failed to load settings data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!generalSettings) return;
    try {
      const updated = await updateSettings(generalSettings);
      setGeneralSettings(updated);
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const handleOpenCategoryModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setCategoryName(category.name);
      setCategorySubcategories(category.sub_categories.map(s => s.name).join(', '));
    } else {
      setEditingCategory(null);
      setCategoryName('');
      setCategorySubcategories('');
    }
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;

    const subCats = categorySubcategories
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, { name: categoryName, sub_categories: subCats });
      } else {
        await createCategory({ name: categoryName, sub_categories: subCats });
      }
      setShowCategoryModal(false);
      loadAllData();
    } catch (error) {
      console.error('Failed to save category:', error);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteCategory(categoryId);
      loadAllData();
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const tabs = [
    { id: 'general' as SettingsTab, label: 'General', icon: SettingsIcon },
    { id: 'categories' as SettingsTab, label: 'Categories', icon: Tag },
    { id: 'users' as SettingsTab, label: 'Users', icon: Users },
    { id: 'sla' as SettingsTab, label: 'SLA Rules', icon: Clock },
    { id: 'notifications' as SettingsTab, label: 'Notifications', icon: Bell },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure your service desk</p>
        </div>
      </div>

      <div className="settings-layout">
        {/* Settings Navigation */}
        <div className="settings-nav">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <div
                key={tab.id}
                className={`settings-nav-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={18} />
                {tab.label}
              </div>
            );
          })}
        </div>

        {/* Settings Content */}
        <div className="settings-content">
          {/* General Settings */}
          {activeTab === 'general' && generalSettings && (
            <div>
              <div className="settings-section">
                <h3 className="settings-section-title">General Settings</h3>
                
                <div className="form-group">
                  <label className="form-label">
                    <Building size={16} style={{ marginRight: 'var(--space-2)', verticalAlign: 'middle' }} />
                    Company Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={generalSettings.company_name}
                    onChange={(e) => setGeneralSettings({ ...generalSettings, company_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Mail size={16} style={{ marginRight: 'var(--space-2)', verticalAlign: 'middle' }} />
                    Support Email
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    value={generalSettings.support_email}
                    onChange={(e) => setGeneralSettings({ ...generalSettings, support_email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      className="checkbox-input"
                      checked={generalSettings.auto_assign_enabled}
                      onChange={(e) => setGeneralSettings({ ...generalSettings, auto_assign_enabled: e.target.checked })}
                    />
                    Enable Auto-Assignment
                  </label>
                  <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>
                    Automatically assign new requests to available agents
                  </p>
                </div>

                <div className="form-group">
                  <label className="form-label">Max Attachment Size (MB)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={generalSettings.max_attachment_size_mb}
                    onChange={(e) => setGeneralSettings({ ...generalSettings, max_attachment_size_mb: parseInt(e.target.value) || 10 })}
                    min={1}
                    max={50}
                    style={{ maxWidth: '150px' }}
                  />
                </div>

                <button className="btn btn-primary" onClick={handleSaveSettings}>
                  <Save size={16} />
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* Categories */}
          {activeTab === 'categories' && (
            <div>
              <div className="settings-section">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                  <h3 className="settings-section-title" style={{ marginBottom: 0 }}>Categories</h3>
                  <button className="btn btn-primary btn-sm" onClick={() => handleOpenCategoryModal()}>
                    <Plus size={16} />
                    Add Category
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  {categories.map(cat => (
                    <div 
                      key={cat.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        padding: 'var(--space-4)',
                        background: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div>
                        <h4 style={{ fontWeight: 600, marginBottom: 'var(--space-1)' }}>{cat.name}</h4>
                        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                          {cat.sub_categories.map(s => s.name).join(', ')}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <button 
                          className="btn btn-icon btn-outline"
                          onClick={() => handleOpenCategoryModal(cat)}
                          style={{ width: '32px', height: '32px' }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          className="btn btn-icon btn-outline"
                          onClick={() => handleDeleteCategory(cat.id)}
                          style={{ width: '32px', height: '32px', color: 'var(--color-error-600)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Users */}
          {activeTab === 'users' && (
            <div>
              <div className="settings-section">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                  <h3 className="settings-section-title" style={{ marginBottom: 0 }}>Users</h3>
                  <button className="btn btn-primary btn-sm">
                    <Plus size={16} />
                    Invite User
                  </button>
                </div>

                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user.id}>
                          <td style={{ fontWeight: 500 }}>{user.name}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className={`badge ${
                              user.role === 'admin' ? 'badge-critical' :
                              user.role === 'agent' ? 'badge-medium' : 'badge-low'
                            }`}>
                              {user.role}
                            </span>
                          </td>
                          <td>
                            <button className="btn btn-sm btn-outline">
                              <Edit2 size={14} />
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SLA Rules */}
          {activeTab === 'sla' && (
            <div>
              <div className="settings-section">
                <h3 className="settings-section-title">SLA Rules</h3>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  Configure response and resolution time targets for each priority level
                </p>

                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Priority</th>
                        <th>Response Time</th>
                        <th>Resolution Time</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slaRules.map(rule => (
                        <tr key={rule.id}>
                          <td>
                            <span className={`badge ${
                              rule.priority === 'Critical' ? 'badge-critical' :
                              rule.priority === 'High' ? 'badge-high' :
                              rule.priority === 'Medium' ? 'badge-medium' : 'badge-low'
                            }`}>
                              {rule.priority}
                            </span>
                          </td>
                          <td>{rule.response_time_hours} hours</td>
                          <td>{rule.resolution_time_hours} hours</td>
                          <td>
                            <button className="btn btn-sm btn-outline">
                              <Edit2 size={14} />
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === 'notifications' && (
            <div>
              <div className="settings-section">
                <h3 className="settings-section-title">Notification Preferences</h3>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  Configure when you receive email notifications
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" defaultChecked />
                    New request submitted
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" defaultChecked />
                    Request status changed
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" defaultChecked />
                    New comment added
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" defaultChecked />
                    Request assigned to me
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" />
                    SLA warning (at risk)
                  </label>
                  <label className="checkbox-label">
                    <input type="checkbox" className="checkbox-input" />
                    SLA breach
                  </label>
                </div>

                <button className="btn btn-primary" style={{ marginTop: 'var(--space-6)' }}>
                  <Save size={16} />
                  Save Preferences
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingCategory ? 'Edit Category' : 'Add Category'}</h3>
              <button className="modal-close" onClick={() => setShowCategoryModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Category Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="e.g., IT Support"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Sub-Categories</label>
                <textarea
                  className="form-textarea"
                  value={categorySubcategories}
                  onChange={(e) => setCategorySubcategories(e.target.value)}
                  placeholder="Enter sub-categories separated by commas&#10;e.g., Hardware, Software, Network"
                  style={{ minHeight: '100px' }}
                />
                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>
                  Separate multiple sub-categories with commas
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCategory} disabled={!categoryName.trim()}>
                {editingCategory ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
