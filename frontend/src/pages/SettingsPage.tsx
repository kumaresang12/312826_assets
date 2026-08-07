import { useState, useEffect } from 'react';
import { get_settings, update_settings, get_users, create_user, update_user, delete_user, get_categories, create_category, update_category, delete_category } from '../api-client';
import type { Settings, SettingsUpdate, User, UserCreate, UserUpdate, UserListParams, CategoryItem, CategoryCreate, CategoryUpdate } from '../types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

type Tab = 'general' | 'categories' | 'sla' | 'users';

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>('general');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<SettingsUpdate>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilters, setUserFilters] = useState<UserListParams>({});
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userForm, setUserForm] = useState<UserCreate>({ email: '', full_name: '', role: 'employee', password: '', status: 'active' });
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [catsLoading, setCatsLoading] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryItem | null>(null);
  const [catForm, setCatForm] = useState<CategoryCreate>({ name: '', slug: '', sub_categories: [], is_active: true });
  const [subInput, setSubInput] = useState('');
  const loadSettings = async () => {
    try {
      const data = await get_settings();
      setSettings(data);
      setForm(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await get_users({ ...userFilters, page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUsersLoading(false);
    }
  };
  const loadCategories = async () => {
    setCatsLoading(true);
    try {
      const res = await get_categories();
      setCategories(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCatsLoading(false);
    }
  };
  useEffect(() => { loadSettings(); }, []);
  useEffect(() => { if (tab === 'users') loadUsers(); }, [tab, userFilters]);
  useEffect(() => { if (tab === 'categories') loadCategories(); }, [tab]);
  const handleSaveGeneral = async () => {
    setSaving(true);
    try {
      const updated = await update_settings({ company_name: form.company_name, support_email: form.support_email, timezone: form.timezone, business_hours_start: form.business_hours_start, business_hours_end: form.business_hours_end });
      setSettings(updated);
      setToast('Settings saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleSaveSLA = async () => {
    setSaving(true);
    try {
      const updated = await update_settings({ sla_high_response_hours: form.sla_high_response_hours, sla_high_resolution_hours: form.sla_high_resolution_hours, sla_medium_response_hours: form.sla_medium_response_hours, sla_medium_resolution_hours: form.sla_medium_resolution_hours, sla_low_response_hours: form.sla_low_response_hours, sla_low_resolution_hours: form.sla_low_resolution_hours });
      setSettings(updated);
      setToast('SLA rules saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCreateUser = () => {
    setEditingUser(null);
    setUserForm({ email: '', full_name: '', role: 'employee', password: '', status: 'active' });
    setShowUserModal(true);
  };
  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setUserForm({ email: user.email, full_name: user.full_name, role: user.role, password: '', status: user.status, department: user.department });
    setShowUserModal(true);
  };
  const handleDeleteUser = async (user: User) => {
    if (!window.confirm(`Delete ${user.full_name}?`)) return;
    try {
      await delete_user(user.id);
      setToast('User deleted');
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const data: UserUpdate = { full_name: userForm.full_name, role: userForm.role, status: userForm.status, department: userForm.department };
        await update_user(editingUser.id, data);
        setToast('User updated');
      } else {
        await create_user(userForm);
        setToast('User created');
      }
      setShowUserModal(false);
      loadUsers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const generateSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  const handleCreateCat = () => {
    setEditingCat(null);
    setCatForm({ name: '', slug: '', sub_categories: [], is_active: true });
    setShowCatModal(true);
  };
  const handleEditCat = (cat: CategoryItem) => {
    setEditingCat(cat);
    setCatForm({ name: cat.name, slug: cat.slug, sub_categories: cat.sub_categories, is_active: cat.is_active });
    setShowCatModal(true);
  };
  const handleDeleteCat = async (cat: CategoryItem) => {
    if (!window.confirm(`Delete ${cat.name}?`)) return;
    try {
      await delete_category(cat.id);
      setToast('Category deleted');
      loadCategories();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmitCat = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCat) {
        const data: CategoryUpdate = { name: catForm.name, sub_categories: catForm.sub_categories, is_active: catForm.is_active };
        await update_category(editingCat.id, data);
        setToast('Category updated');
      } else {
        await create_category(catForm);
        setToast('Category created');
      }
      setShowCatModal(false);
      loadCategories();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const addSubCat = () => {
    if (subInput.trim() && !catForm.sub_categories?.includes(subInput.trim())) {
      setCatForm({ ...catForm, sub_categories: [...(catForm.sub_categories || []), subInput.trim()] });
      setSubInput('');
    }
  };
  const removeSubCat = (s: string) => setCatForm({ ...catForm, sub_categories: catForm.sub_categories?.filter(x => x !== s) });
  const userColumns: Column<User>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className="badge badge-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`badge user-status-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'actions', header: '', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => handleEditUser(row)}>✏️</button>
        <button className="icon-btn" onClick={() => handleDeleteUser(row)}>🗑️</button>
      </div>
    )}
  ];
  const catColumns: Column<CategoryItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'slug', header: 'Slug' },
    { key: 'sub_categories', header: 'Sub-Categories', render: v => (v as string[]).join(', ') || '-' },
    { key: 'is_active', header: 'Status', render: v => <span className={`badge ${v ? 'badge-green' : 'badge-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'actions', header: '', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => handleEditCat(row)}>✏️</button>
        <button className="icon-btn" onClick={() => handleDeleteCat(row)}>🗑️</button>
      </div>
    )}
  ];
  if (loading) return <div>Loading settings...</div>;
  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <div className="tabs">
        <button className={`tab ${tab === 'general' ? 'active' : ''}`} onClick={() => setTab('general')}>General Info</button>
        <button className={`tab ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>Categories</button>
        <button className={`tab ${tab === 'sla' ? 'active' : ''}`} onClick={() => setTab('sla')}>SLA Rules</button>
        <button className={`tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>Users & Agents</button>
      </div>
      {tab === 'general' && (
        <div className="card">
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input className="form-input" value={form.company_name || ''} onChange={e => setForm({ ...form, company_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input className="form-input" type="email" value={form.support_email || ''} onChange={e => setForm({ ...form, support_email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Timezone</label>
            <select className="form-select" value={form.timezone || ''} onChange={e => setForm({ ...form, timezone: e.target.value })}>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="America/Los_Angeles">America/Los_Angeles</option>
              <option value="Europe/London">Europe/London</option>
              <option value="Asia/Tokyo">Asia/Tokyo</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Business Hours Start</label>
              <input className="form-input" type="time" value={form.business_hours_start || ''} onChange={e => setForm({ ...form, business_hours_start: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Business Hours End</label>
              <input className="form-input" type="time" value={form.business_hours_end || ''} onChange={e => setForm({ ...form, business_hours_end: e.target.value })} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSaveGeneral} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      )}
      {tab === 'categories' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={handleCreateCat}>+ Add Category</button>
          </div>
          <DataTable data={categories} columns={catColumns} loading={catsLoading} />
        </div>
      )}
      {tab === 'sla' && (
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>High Priority</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div className="form-group">
              <label className="form-label">Response (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_high_response_hours || ''} onChange={e => setForm({ ...form, sla_high_response_hours: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_high_resolution_hours || ''} onChange={e => setForm({ ...form, sla_high_resolution_hours: Number(e.target.value) })} />
            </div>
          </div>
          <h3 style={{ marginBottom: 16 }}>Medium Priority</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div className="form-group">
              <label className="form-label">Response (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_medium_response_hours || ''} onChange={e => setForm({ ...form, sla_medium_response_hours: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_medium_resolution_hours || ''} onChange={e => setForm({ ...form, sla_medium_resolution_hours: Number(e.target.value) })} />
            </div>
          </div>
          <h3 style={{ marginBottom: 16 }}>Low Priority</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div className="form-group">
              <label className="form-label">Response (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_low_response_hours || ''} onChange={e => setForm({ ...form, sla_low_response_hours: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution (hours)</label>
              <input className="form-input" type="number" min={1} value={form.sla_low_resolution_hours || ''} onChange={e => setForm({ ...form, sla_low_resolution_hours: Number(e.target.value) })} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSaveSLA} disabled={saving}>{saving ? 'Saving...' : 'Save SLA Rules'}</button>
        </div>
      )}
      {tab === 'users' && (
        <div className="card">
          <div className="filters-bar" style={{ marginBottom: 16 }}>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input className="filter-input" placeholder="Search..." value={userFilters.search || ''} onChange={e => setUserFilters({ ...userFilters, search: e.target.value })} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Role</label>
              <select className="filter-input" value={userFilters.role || ''} onChange={e => setUserFilters({ ...userFilters, role: e.target.value as UserListParams['role'] || undefined })}>
                <option value="">All</option>
                {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="filter-input" value={userFilters.status || ''} onChange={e => setUserFilters({ ...userFilters, status: e.target.value as UserListParams['status'] || undefined })}>
                <option value="">All</option>
                {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={handleCreateUser}>+ Invite User</button>
          </div>
          <DataTable data={users} columns={userColumns} loading={usersLoading} />
        </div>
      )}
      {showUserModal && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'New User'}</h2>
              <button className="modal-close" onClick={() => setShowUserModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmitUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} required disabled={!!editingUser} />
                </div>
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={userForm.full_name} onChange={e => setUserForm({ ...userForm, full_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value as UserCreate['role'] })}>
                    {USER_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={userForm.status} onChange={e => setUserForm({ ...userForm, status: e.target.value as UserCreate['status'] })}>
                    {USER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={userForm.department || ''} onChange={e => setUserForm({ ...userForm, department: e.target.value || undefined })} />
                </div>
                {!editingUser && (
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input className="form-input" type="password" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} required minLength={6} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingUser ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showCatModal && (
        <div className="modal-overlay" onClick={() => setShowCatModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCat ? 'Edit Category' : 'New Category'}</h2>
              <button className="modal-close" onClick={() => setShowCatModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmitCat}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value, slug: editingCat ? catForm.slug : generateSlug(e.target.value) })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Slug</label>
                  <input className="form-input" value={catForm.slug} onChange={e => setCatForm({ ...catForm, slug: e.target.value })} required disabled={!!editingCat} />
                </div>
                <div className="form-group">
                  <label className="form-label">Sub-Categories</label>
                  <div className="tag-input">
                    {catForm.sub_categories?.map(s => <span key={s} className="tag">{s}<button type="button" className="tag-remove" onClick={() => removeSubCat(s)}>×</button></span>)}
                    <input placeholder="Add..." value={subInput} onChange={e => setSubInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubCat(); }}} />
                  </div>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={catForm.is_active} onChange={e => setCatForm({ ...catForm, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCatModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingCat ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}