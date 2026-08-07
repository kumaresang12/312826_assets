import { useEffect, useState } from 'react';
import { get_settings, update_settings, get_categories, create_category, update_category, delete_category, reorder_categories, get_sla_rules, create_sla_rule, update_sla_rule, delete_sla_rule, get_users, create_user, update_user } from '../api-client';
import type { SettingsResponse, SettingsUpdate, CategoryResponse, CategoryCreate, CategoryUpdate, SlaRuleResponse, SlaRuleCreate, SlaRuleUpdate, UserResponse, UserCreate, UserUpdate, Role, Priority, NotificationFrequency } from '../types';
import { ROLE_OPTIONS, PRIORITY_OPTIONS, NOTIFICATION_FREQUENCY_OPTIONS } from '../types';
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'categories' | 'sla' | 'users'>('general');
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [slaRules, setSlaRules] = useState<SlaRuleResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userFilters, setUserFilters] = useState<{ role?: string; is_active?: string; search?: string }>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [settingsForm, setSettingsForm] = useState<SettingsUpdate>({});
  const [categoryModal, setCategoryModal] = useState<CategoryResponse | 'new' | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryCreate>({ name: '', sub_categories: [] });
  const [subCatInput, setSubCatInput] = useState('');
  const [slaModal, setSlaModal] = useState<SlaRuleResponse | 'new' | null>(null);
  const [slaForm, setSlaForm] = useState<SlaRuleCreate>({ priority: 'low', first_response_hours: 1, resolution_hours: 1 });
  const [userModal, setUserModal] = useState<UserResponse | 'new' | null>(null);
  const [userForm, setUserForm] = useState<UserCreate>({ email: '', name: '', role: 'employee', password: '' });
  const [draggedCat, setDraggedCat] = useState<string | null>(null);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, c, r] = await Promise.all([get_settings(), get_categories(), get_sla_rules()]);
        setSettings(s);
        setSettingsForm(s);
        setCategories(c);
        setSlaRules(r);
      } catch (e) {
        setToast({ type: 'error', message: (e as Error).message });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const params: Record<string, unknown> = { page: userPage, page_size: 25 };
        if (userFilters.role && userFilters.role !== 'all') params.role = userFilters.role;
        if (userFilters.is_active === 'active') params.is_active = true;
        if (userFilters.is_active === 'inactive') params.is_active = false;
        if (userFilters.search) params.search = userFilters.search;
        const res = await get_users(params as { role?: string; is_active?: boolean; search?: string; page?: number; page_size?: number });
        setUsers(res.items);
        setUserTotal(res.total);
      } catch (e) {
        console.error(e);
      }
    };
    if (activeTab === 'users') loadUsers();
  }, [activeTab, userPage, userFilters]);
  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const updated = await update_settings(settingsForm);
      setSettings(updated);
      setToast({ type: 'success', message: 'Settings saved' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleSaveCategory = async () => {
    setSaving(true);
    try {
      if (categoryModal === 'new') {
        const created = await create_category(categoryForm);
        setCategories([...categories, created]);
      } else if (categoryModal) {
        const updated = await update_category(categoryModal.id, categoryForm as CategoryUpdate);
        setCategories(categories.map(c => c.id === categoryModal.id ? updated : c));
      }
      setCategoryModal(null);
      setToast({ type: 'success', message: 'Category saved' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await delete_category(id);
      setCategories(categories.filter(c => c.id !== id));
      setToast({ type: 'success', message: 'Category deleted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleDragStart = (id: string) => setDraggedCat(id);
  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedCat || draggedCat === targetId) return;
    const oldIndex = categories.findIndex(c => c.id === draggedCat);
    const newIndex = categories.findIndex(c => c.id === targetId);
    const newOrder = [...categories];
    const [moved] = newOrder.splice(oldIndex, 1);
    newOrder.splice(newIndex, 0, moved);
    setCategories(newOrder);
  };
  const handleDragEnd = async () => {
    if (!draggedCat) return;
    setDraggedCat(null);
    try {
      await reorder_categories(categories.map(c => c.id));
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleSaveSla = async () => {
    setSaving(true);
    try {
      if (slaModal === 'new') {
        const created = await create_sla_rule(slaForm);
        setSlaRules([...slaRules, created]);
      } else if (slaModal) {
        const updated = await update_sla_rule(slaModal.id, slaForm as SlaRuleUpdate);
        setSlaRules(slaRules.map(r => r.id === slaModal.id ? updated : r));
      }
      setSlaModal(null);
      setToast({ type: 'success', message: 'SLA rule saved' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteSla = async (id: string) => {
    if (!window.confirm('Delete this SLA rule?')) return;
    try {
      await delete_sla_rule(id);
      setSlaRules(slaRules.filter(r => r.id !== id));
      setToast({ type: 'success', message: 'SLA rule deleted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleSaveUser = async () => {
    setSaving(true);
    try {
      if (userModal === 'new') {
        const created = await create_user(userForm);
        setUsers([...users, created]);
      } else if (userModal) {
        const updated = await update_user(userModal.id, userForm as UserUpdate);
        setUsers(users.map(u => u.id === userModal.id ? updated : u));
      }
      setUserModal(null);
      setToast({ type: 'success', message: 'User saved' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleToggleActive = async (user: UserResponse) => {
    try {
      const updated = await update_user(user.id, { is_active: !user.is_active });
      setUsers(users.map(u => u.id === user.id ? updated : u));
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const addSubCategory = () => {
    if (!subCatInput.trim()) return;
    setCategoryForm({ ...categoryForm, sub_categories: [...(categoryForm.sub_categories || []), subCatInput.trim()] });
    setSubCatInput('');
  };
  const removeSubCategory = (index: number) => {
    setCategoryForm({ ...categoryForm, sub_categories: categoryForm.sub_categories?.filter((_, i) => i !== index) });
  };
  if (loading) {
    return <div className="card"><div className="skeleton" style={{ height: 400 }}></div></div>;
  }
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div className="tabs">
        <div className={`tab ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>General</div>
        <div className={`tab ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>Categories</div>
        <div className={`tab ${activeTab === 'sla' ? 'active' : ''}`} onClick={() => setActiveTab('sla')}>SLA Rules</div>
        <div className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</div>
      </div>
      {activeTab === 'general' && settings && (
        <div className="card" style={{ maxWidth: 600 }}>
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input
              type="text"
              className="form-input"
              value={settingsForm.company_name || ''}
              onChange={e => setSettingsForm({ ...settingsForm, company_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Timezone</label>
            <select
              className="form-select"
              value={settingsForm.timezone || ''}
              onChange={e => setSettingsForm({ ...settingsForm, timezone: e.target.value })}
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="America/Los_Angeles">America/Los_Angeles</option>
              <option value="Europe/London">Europe/London</option>
              <option value="Asia/Tokyo">Asia/Tokyo</option>
            </select>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Business Hours Start</label>
              <input
                type="time"
                className="form-input"
                value={settingsForm.business_hours_start || ''}
                onChange={e => setSettingsForm({ ...settingsForm, business_hours_start: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Business Hours End</label>
              <input
                type="time"
                className="form-input"
                value={settingsForm.business_hours_end || ''}
                onChange={e => setSettingsForm({ ...settingsForm, business_hours_end: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={settingsForm.email_notifications_enabled || false}
                onChange={e => setSettingsForm({ ...settingsForm, email_notifications_enabled: e.target.checked })}
              />
              Email Notifications
            </label>
          </div>
          <div className="form-group">
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={settingsForm.in_app_notifications_enabled || false}
                onChange={e => setSettingsForm({ ...settingsForm, in_app_notifications_enabled: e.target.checked })}
              />
              In-App Notifications
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Notification Frequency</label>
            <select
              className="form-select"
              value={settingsForm.notification_frequency || ''}
              onChange={e => setSettingsForm({ ...settingsForm, notification_frequency: e.target.value as NotificationFrequency })}
            >
              {NOTIFICATION_FREQUENCY_OPTIONS.map(f => (
                <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Quiet Hours Start</label>
              <input
                type="time"
                className="form-input"
                value={settingsForm.quiet_hours_start || ''}
                onChange={e => setSettingsForm({ ...settingsForm, quiet_hours_start: e.target.value || null })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Quiet Hours End</label>
              <input
                type="time"
                className="form-input"
                value={settingsForm.quiet_hours_end || ''}
                onChange={e => setSettingsForm({ ...settingsForm, quiet_hours_end: e.target.value || null })}
              />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      )}
      {activeTab === 'categories' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Categories</h3>
            <button className="btn btn-primary" onClick={() => { setCategoryModal('new'); setCategoryForm({ name: '', sub_categories: [] }); }}>
              + Add Category
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th>Name</th>
                <th>Sub-categories</th>
                <th>Order</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(cat => (
                <tr
                  key={cat.id}
                  draggable
                  onDragStart={() => handleDragStart(cat.id)}
                  onDragOver={e => handleDragOver(e, cat.id)}
                  onDragEnd={handleDragEnd}
                  style={{ opacity: draggedCat === cat.id ? 0.5 : 1 }}
                >
                  <td><span className="drag-handle">⠿</span></td>
                  <td>{cat.name}</td>
                  <td>{cat.sub_categories.length} items</td>
                  <td>{cat.sort_order}</td>
                  <td>
                    <button className="btn-icon" onClick={() => { setCategoryModal(cat); setCategoryForm({ name: cat.name, sub_categories: cat.sub_categories }); }}>✏️</button>
                    <button className="btn-icon" onClick={() => handleDeleteCategory(cat.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {activeTab === 'sla' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">SLA Rules</h3>
            <button className="btn btn-primary" onClick={() => { setSlaModal('new'); setSlaForm({ priority: 'low', first_response_hours: 1, resolution_hours: 1 }); }}>
              + Add Rule
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>Priority</th>
                <th>First Response (hours)</th>
                <th>Resolution (hours)</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {slaRules.map(rule => (
                <tr key={rule.id}>
                  <td><span className={`pill pill-${rule.priority}`}>{rule.priority}</span></td>
                  <td>{rule.first_response_hours}h</td>
                  <td>{rule.resolution_hours}h</td>
                  <td>
                    <button className="btn-icon" onClick={() => { setSlaModal(rule); setSlaForm({ priority: rule.priority, first_response_hours: rule.first_response_hours, resolution_hours: rule.resolution_hours }); }}>✏️</button>
                    <button className="btn-icon" onClick={() => handleDeleteSla(rule.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Users</h3>
            <button className="btn btn-primary" onClick={() => { setUserModal('new'); setUserForm({ email: '', name: '', role: 'employee', password: '' }); }}>
              + Invite User
            </button>
          </div>
          <div className="filters">
            <select
              className="form-select"
              value={userFilters.role || 'all'}
              onChange={e => { setUserFilters({ ...userFilters, role: e.target.value }); setUserPage(1); }}
              style={{ maxWidth: 120 }}
            >
              <option value="all">All Roles</option>
              {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
            <select
              className="form-select"
              value={userFilters.is_active || 'all'}
              onChange={e => { setUserFilters({ ...userFilters, is_active: e.target.value }); setUserPage(1); }}
              style={{ maxWidth: 120 }}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <input
              type="text"
              className="form-input"
              placeholder="Search users..."
              value={userFilters.search || ''}
              onChange={e => { setUserFilters({ ...userFilters, search: e.target.value }); setUserPage(1); }}
              style={{ maxWidth: 200 }}
            />
          </div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td><span className={`pill pill-${user.role}`}>{user.role}</span></td>
                  <td>
                    <button
                      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                      onClick={() => handleToggleActive(user)}
                    >
                      <span className={`status-dot ${user.is_active ? 'active' : 'inactive'}`}></span>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td>
                    <button className="btn-icon" onClick={() => { setUserModal(user); setUserForm({ email: user.email, name: user.name, role: user.role }); }}>✏️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pagination">
            <span className="pagination-info">{userTotal} users total</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={userPage <= 1}
                onClick={() => setUserPage(userPage - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.875rem' }}>Page {userPage}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={users.length < 25}
                onClick={() => setUserPage(userPage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
      {categoryModal && (
        <div className="modal-overlay" onClick={() => setCategoryModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{categoryModal === 'new' ? 'Add Category' : 'Edit Category'}</h3>
              <button className="btn-icon" onClick={() => setCategoryModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={categoryForm.name}
                  onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  maxLength={100}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Sub-categories</label>
                <div className="tag-input">
                  {categoryForm.sub_categories?.map((sub, i) => (
                    <span key={i} className="tag">
                      {sub}
                      <button onClick={() => removeSubCategory(i)}>×</button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder="Add sub-category..."
                    value={subCatInput}
                    onChange={e => setSubCatInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubCategory(); } }}
                  />
                </div>
                <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: '0.5rem' }} onClick={addSubCategory}>
                  Add
                </button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCategoryModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCategory} disabled={saving || !categoryForm.name}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {slaModal && (
        <div className="modal-overlay" onClick={() => setSlaModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{slaModal === 'new' ? 'Add SLA Rule' : 'Edit SLA Rule'}</h3>
              <button className="btn-icon" onClick={() => setSlaModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-select"
                  value={slaForm.priority}
                  onChange={e => setSlaForm({ ...slaForm, priority: e.target.value as Priority })}
                  disabled={slaModal !== 'new'}
                >
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">First Response (hours) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={slaForm.first_response_hours}
                  onChange={e => setSlaForm({ ...slaForm, first_response_hours: Number(e.target.value) })}
                  min={1}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution (hours) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={slaForm.resolution_hours}
                  onChange={e => setSlaForm({ ...slaForm, resolution_hours: Number(e.target.value) })}
                  min={1}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSlaModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveSla} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {userModal && (
        <div className="modal-overlay" onClick={() => setUserModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{userModal === 'new' ? 'Invite User' : 'Edit User'}</h3>
              <button className="btn-icon" onClick={() => setUserModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={userForm.email}
                  onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                  disabled={userModal !== 'new'}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={userForm.name}
                  onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  value={userForm.role}
                  onChange={e => setUserForm({ ...userForm, role: e.target.value as Role })}
                >
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                </select>
              </div>
              {userModal === 'new' && (
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={userForm.password || ''}
                    onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                    minLength={6}
                  />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setUserModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveUser} disabled={saving || !userForm.email || !userForm.name}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}