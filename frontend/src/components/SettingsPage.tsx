import { useState, useEffect, FormEvent } from 'react';
import {
  Settings,
  Mail,
  Clock,
  Tag,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Save,
  Plus,
  Edit2,
  Users,
  FolderOpen,
  X,
} from 'lucide-react';
import {
  getSettings,
  updateSettings,
  getCategories,
  createCategory,
  updateCategory,
  getSubcategories,
  createSubcategory,
  getUsers,
  createUser,
  updateUser,
  getSLAPolicies,
  createSLAPolicy,
  updateSLAPolicy,
} from '../api-client';
import type {
  User,
  SystemSettings,
  SystemSettingsUpdate,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Subcategory,
  SubcategoryCreate,
  SLAPolicy,
  SLAPolicyCreate,
  SLAPolicyUpdate,
  UserCreate,
  UserUpdate,
  UserRole,
} from '../types';

interface SettingsPageProps {
  user: User;
}

type SettingsTab = 'general' | 'categories' | 'users' | 'sla';

export default function SettingsPage({ user }: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // General settings
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [settingsForm, setSettingsForm] = useState<SystemSettingsUpdate>({});
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryCreate>({ name: '', description: '' });
  const [subcategoryForm, setSubcategoryForm] = useState<SubcategoryCreate>({
    category_id: '',
    name: '',
    description: '',
  });
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Users
  const [users, setUsers] = useState<User[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState<UserCreate>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'employee',
    department: '',
    phone: '',
  });
  const [isSavingUser, setIsSavingUser] = useState(false);

  // SLA Policies
  const [slaPolicies, setSLAPolicies] = useState<SLAPolicy[]>([]);
  const [showSLAModal, setShowSLAModal] = useState(false);
  const [editingSLA, setEditingSLA] = useState<SLAPolicy | null>(null);
  const [slaForm, setSLAForm] = useState<SLAPolicyCreate>({
    name: '',
    description: '',
    response_time_low: 24,
    response_time_medium: 12,
    response_time_high: 4,
    resolution_time_low: 72,
    resolution_time_medium: 48,
    resolution_time_high: 24,
  });
  const [isSavingSLA, setIsSavingSLA] = useState(false);

  // Check if admin
  if (user.role !== 'admin') {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div
                className="empty-state-icon"
                style={{ backgroundColor: 'var(--color-warning-50)', color: 'var(--color-warning-600)' }}
              >
                <AlertCircle size={32} />
              </div>
              <h3 className="empty-state-title">Access Restricted</h3>
              <p className="empty-state-description">
                Settings are only available to administrators.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');

      try {
        const [settingsData, catsData, subsData, usersData, slaData] = await Promise.all([
          getSettings(),
          getCategories(),
          getSubcategories({}),
          getUsers({}),
          getSLAPolicies(),
        ]);

        setSettings(settingsData);
        setSettingsForm(settingsData);
        setCategories(catsData);
        setSubcategories(subsData);
        setUsers(usersData);
        setSLAPolicies(slaData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load settings');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // General settings handlers
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setError('');

    try {
      const updated = await updateSettings(settingsForm);
      setSettings(updated);
      setSettingsForm(updated);
      showSuccess('Settings saved successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Category handlers
  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingCategory(true);
    setError('');

    try {
      if (editingCategory) {
        const updated = await updateCategory(editingCategory.id, categoryForm as CategoryUpdate);
        setCategories(categories.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        const created = await createCategory(categoryForm);
        setCategories([...categories, created]);
      }
      setShowCategoryModal(false);
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '' });
      showSuccess(editingCategory ? 'Category updated' : 'Category created');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleSaveSubcategory = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingCategory(true);
    setError('');

    try {
      const created = await createSubcategory(subcategoryForm);
      setSubcategories([...subcategories, created]);
      setShowSubcategoryModal(false);
      setSubcategoryForm({ category_id: '', name: '', description: '' });
      showSuccess('Subcategory created');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save subcategory');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || '',
      status: category.status,
    });
    setShowCategoryModal(true);
  };

  const toggleCategoryStatus = async (category: Category) => {
    try {
      const newStatus = category.status === 'active' ? 'inactive' : 'active';
      const updated = await updateCategory(category.id, { status: newStatus });
      setCategories(categories.map((c) => (c.id === updated.id ? updated : c)));
      showSuccess(`Category ${newStatus === 'active' ? 'activated' : 'deactivated'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update category');
    }
  };

  // User handlers
  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingUser(true);
    setError('');

    try {
      if (editingUser) {
        const updateData: UserUpdate = {
          first_name: userForm.first_name,
          last_name: userForm.last_name,
          role: userForm.role,
          department: userForm.department || null,
          phone: userForm.phone || null,
        };
        const updated = await updateUser(editingUser.id, updateData);
        setUsers(users.map((u) => (u.id === updated.id ? updated : u)));
      } else {
        const created = await createUser(userForm);
        setUsers([...users, created]);
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'employee',
        department: '',
        phone: '',
      });
      showSuccess(editingUser ? 'User updated' : 'User created');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setIsSavingUser(false);
    }
  };

  const openEditUser = (u: User) => {
    setEditingUser(u);
    setUserForm({
      email: u.email,
      password: '',
      first_name: u.first_name,
      last_name: u.last_name,
      role: u.role,
      department: u.department || '',
      phone: u.phone || '',
    });
    setShowUserModal(true);
  };

  const toggleUserStatus = async (u: User) => {
    try {
      const newStatus = u.status === 'active' ? 'inactive' : 'active';
      const updated = await updateUser(u.id, { status: newStatus });
      setUsers(users.map((user) => (user.id === updated.id ? updated : user)));
      showSuccess(`User ${newStatus === 'active' ? 'activated' : 'deactivated'}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  };

  // SLA handlers
  const handleSaveSLA = async (e: FormEvent) => {
    e.preventDefault();
    setIsSavingSLA(true);
    setError('');

    try {
      if (editingSLA) {
        const updated = await updateSLAPolicy(editingSLA.id, slaForm as SLAPolicyUpdate);
        setSLAPolicies(slaPolicies.map((s) => (s.id === updated.id ? updated : s)));
      } else {
        const created = await createSLAPolicy(slaForm);
        setSLAPolicies([...slaPolicies, created]);
      }
      setShowSLAModal(false);
      setEditingSLA(null);
      setSLAForm({
        name: '',
        description: '',
        response_time_low: 24,
        response_time_medium: 12,
        response_time_high: 4,
        resolution_time_low: 72,
        resolution_time_medium: 48,
        resolution_time_high: 24,
      });
      showSuccess(editingSLA ? 'SLA policy updated' : 'SLA policy created');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save SLA policy');
    } finally {
      setIsSavingSLA(false);
    }
  };

  const openEditSLA = (sla: SLAPolicy) => {
    setEditingSLA(sla);
    setSLAForm({
      name: sla.name,
      description: sla.description || '',
      response_time_low: sla.response_time_low,
      response_time_medium: sla.response_time_medium,
      response_time_high: sla.response_time_high,
      resolution_time_low: sla.resolution_time_low,
      resolution_time_medium: sla.resolution_time_medium,
      resolution_time_high: sla.resolution_time_high,
    });
    setShowSLAModal(true);
  };

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure system settings and manage resources</p>
        </div>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {successMessage && (
        <div
          style={{
            marginBottom: 'var(--spacing-4)',
            padding: 'var(--spacing-3) var(--spacing-4)',
            backgroundColor: 'var(--color-success-50)',
            color: 'var(--color-success-700)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--spacing-2)',
          }}
        >
          <CheckCircle size={16} />
          {successMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 'var(--spacing-6)' }}>
        <button
          className={`tab ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          <Settings size={16} />
          General
        </button>
        <button
          className={`tab ${activeTab === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <FolderOpen size={16} />
          Categories
        </button>
        <button
          className={`tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={16} />
          Users
        </button>
        <button
          className={`tab ${activeTab === 'sla' ? 'active' : ''}`}
          onClick={() => setActiveTab('sla')}
        >
          <Clock size={16} />
          SLA Policies
        </button>
      </div>

      {/* General Settings */}
      {activeTab === 'general' && settings && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">General Settings</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleSaveSettings}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <Mail size={14} style={{ marginRight: 'var(--spacing-2)' }} />
                    Email Notifications
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={settingsForm.email_notifications_enabled ?? settings.email_notifications_enabled}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, email_notifications_enabled: e.target.checked })
                      }
                    />
                    Enable email notifications
                  </label>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Tag size={14} style={{ marginRight: 'var(--spacing-2)' }} />
                    Ticket ID Prefix
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={settingsForm.ticket_prefix ?? settings.ticket_prefix}
                    onChange={(e) => setSettingsForm({ ...settingsForm, ticket_prefix: e.target.value })}
                    placeholder="HR"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">
                    <AlertTriangle size={14} style={{ marginRight: 'var(--spacing-2)' }} />
                    Default Priority
                  </label>
                  <select
                    className="form-select"
                    value={settingsForm.default_priority ?? settings.default_priority}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        default_priority: e.target.value as 'low' | 'medium' | 'high',
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Clock size={14} style={{ marginRight: 'var(--spacing-2)' }} />
                    Session Timeout (minutes)
                  </label>
                  <input
                    type="number"
                    className="form-input"
                    value={settingsForm.session_timeout_minutes ?? settings.session_timeout_minutes}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, session_timeout_minutes: parseInt(e.target.value) })
                    }
                    min={5}
                    max={1440}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={isSavingSettings}>
                  <Save size={16} />
                  {isSavingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Categories */}
      {activeTab === 'categories' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Categories & Subcategories</h3>
            <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSubcategoryForm({ category_id: categories[0]?.id || '', name: '', description: '' });
                  setShowSubcategoryModal(true);
                }}
              >
                <Plus size={16} />
                Add Subcategory
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryForm({ name: '', description: '' });
                  setShowCategoryModal(true);
                }}
              >
                <Plus size={16} />
                Add Category
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Subcategories</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const catSubs = subcategories.filter((s) => s.category_id === cat.id);
                    return (
                      <tr key={cat.id}>
                        <td>{cat.name}</td>
                        <td className="text-muted">{cat.description || '-'}</td>
                        <td>
                          {catSubs.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-1)' }}>
                              {catSubs.map((sub) => (
                                <span key={sub.id} className="badge badge-secondary">
                                  {sub.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted">None</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-${cat.status === 'active' ? 'success' : 'secondary'}`}>
                            {cat.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                            <button
                              className="btn btn-sm btn-secondary"
                              onClick={() => openEditCategory(cat)}
                              title="Edit"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              className="btn btn-sm btn-secondary"
                              onClick={() => toggleCategoryStatus(cat)}
                              title={cat.status === 'active' ? 'Deactivate' : 'Activate'}
                            >
                              {cat.status === 'active' ? <X size={14} /> : <CheckCircle size={14} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Users */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">User Management</h3>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingUser(null);
                setUserForm({
                  email: '',
                  password: '',
                  first_name: '',
                  last_name: '',
                  role: 'employee',
                  department: '',
                  phone: '',
                });
                setShowUserModal(true);
              }}
            >
              <Plus size={16} />
              Add User
            </button>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.first_name} {u.last_name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge badge-role-${u.role}`}>
                          {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                        </span>
                      </td>
                      <td>{u.department || '-'}</td>
                      <td>
                        <span className={`badge badge-${u.status === 'active' ? 'success' : 'secondary'}`}>
                          {u.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => openEditUser(u)}
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => toggleUserStatus(u)}
                            title={u.status === 'active' ? 'Deactivate' : 'Activate'}
                          >
                            {u.status === 'active' ? <X size={14} /> : <CheckCircle size={14} />}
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
      )}

      {/* SLA Policies */}
      {activeTab === 'sla' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">SLA Policies</h3>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingSLA(null);
                setSLAForm({
                  name: '',
                  description: '',
                  response_time_low: 24,
                  response_time_medium: 12,
                  response_time_high: 4,
                  resolution_time_low: 72,
                  resolution_time_medium: 48,
                  resolution_time_high: 24,
                });
                setShowSLAModal(true);
              }}
            >
              <Plus size={16} />
              Add Policy
            </button>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Response Time (hours)</th>
                    <th>Resolution Time (hours)</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {slaPolicies.map((sla) => (
                    <tr key={sla.id}>
                      <td>{sla.name}</td>
                      <td className="text-muted">{sla.description || '-'}</td>
                      <td>
                        <span className="badge badge-priority-high">{sla.response_time_high}h</span>
                        <span className="badge badge-priority-medium" style={{ marginLeft: '4px' }}>{sla.response_time_medium}h</span>
                        <span className="badge badge-priority-low" style={{ marginLeft: '4px' }}>{sla.response_time_low}h</span>
                      </td>
                      <td>
                        <span className="badge badge-priority-high">{sla.resolution_time_high}h</span>
                        <span className="badge badge-priority-medium" style={{ marginLeft: '4px' }}>{sla.resolution_time_medium}h</span>
                        <span className="badge badge-priority-low" style={{ marginLeft: '4px' }}>{sla.resolution_time_low}h</span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => openEditSLA(sla)}
                          title="Edit"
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
        </div>
      )}

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingCategory ? 'Edit Category' : 'Add Category'}</h3>
              <button className="modal-close" onClick={() => setShowCategoryModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveCategory}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={categoryForm.description || ''}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSavingCategory || !categoryForm.name}>
                  {isSavingCategory ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subcategory Modal */}
      {showSubcategoryModal && (
        <div className="modal-overlay" onClick={() => setShowSubcategoryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Subcategory</h3>
              <button className="modal-close" onClick={() => setShowSubcategoryModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveSubcategory}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Parent Category</label>
                  <select
                    className="form-select"
                    value={subcategoryForm.category_id}
                    onChange={(e) => setSubcategoryForm({ ...subcategoryForm, category_id: e.target.value })}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={subcategoryForm.name}
                    onChange={(e) => setSubcategoryForm({ ...subcategoryForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={subcategoryForm.description || ''}
                    onChange={(e) => setSubcategoryForm({ ...subcategoryForm, description: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSubcategoryModal(false)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSavingCategory || !subcategoryForm.category_id || !subcategoryForm.name}
                >
                  {isSavingCategory ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingUser ? 'Edit User' : 'Add User'}</h3>
              <button className="modal-close" onClick={() => setShowUserModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveUser}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={userForm.first_name}
                      onChange={(e) => setUserForm({ ...userForm, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={userForm.last_name}
                      onChange={(e) => setUserForm({ ...userForm, last_name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    required
                    disabled={!!editingUser}
                  />
                </div>
                {!editingUser && (
                  <div className="form-group">
                    <label className="form-label required">Password</label>
                    <input
                      type="password"
                      className="form-input"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      required={!editingUser}
                      minLength={8}
                    />
                    <p className="form-hint">Min 8 characters</p>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Role</label>
                    <select
                      className="form-select"
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                      required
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
                      value={userForm.department || ''}
                      onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={userForm.phone || ''}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUserModal(false)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={
                    isSavingUser ||
                    !userForm.first_name ||
                    !userForm.last_name ||
                    !userForm.email ||
                    (!editingUser && !userForm.password)
                  }
                >
                  {isSavingUser ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SLA Modal */}
      {showSLAModal && (
        <div className="modal-overlay" onClick={() => setShowSLAModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{editingSLA ? 'Edit SLA Policy' : 'Add SLA Policy'}</h3>
              <button className="modal-close" onClick={() => setShowSLAModal(false)}>×</button>
            </div>
            <form onSubmit={handleSaveSLA}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Policy Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={slaForm.name}
                    onChange={(e) => setSLAForm({ ...slaForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={slaForm.description || ''}
                    onChange={(e) => setSLAForm({ ...slaForm, description: e.target.value })}
                    rows={2}
                  />
                </div>

                <h4 style={{ marginTop: 'var(--spacing-4)', marginBottom: 'var(--spacing-2)' }}>
                  Response Time (hours)
                </h4>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">High Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.response_time_high}
                      onChange={(e) => setSLAForm({ ...slaForm, response_time_high: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medium Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.response_time_medium}
                      onChange={(e) => setSLAForm({ ...slaForm, response_time_medium: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Low Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.response_time_low}
                      onChange={(e) => setSLAForm({ ...slaForm, response_time_low: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>

                <h4 style={{ marginTop: 'var(--spacing-4)', marginBottom: 'var(--spacing-2)' }}>
                  Resolution Time (hours)
                </h4>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">High Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.resolution_time_high}
                      onChange={(e) => setSLAForm({ ...slaForm, resolution_time_high: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medium Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.resolution_time_medium}
                      onChange={(e) => setSLAForm({ ...slaForm, resolution_time_medium: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Low Priority</label>
                    <input
                      type="number"
                      className="form-input"
                      value={slaForm.resolution_time_low}
                      onChange={(e) => setSLAForm({ ...slaForm, resolution_time_low: parseInt(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSLAModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSavingSLA || !slaForm.name}>
                  {isSavingSLA ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
