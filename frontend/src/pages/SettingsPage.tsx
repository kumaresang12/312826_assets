import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, User, Users, Settings as SettingsIcon, Plus, Edit2, X, AlertCircle, Check } from 'lucide-react';
import type { Setting, User as UserType, UserCreate, UserUpdate, UserRole } from '../types';
import { getSettings, updateSetting, getUsers, createUser, updateUser } from '../api-client';

export default function SettingsPage() {
  const { user } = useAuth();
  const currentRole = user?.current_role || 'teacher';
  const isAdmin = currentRole === 'admin';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500">Manage your profile and system settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="card">
            <div className="card-body p-4">
              <nav className="space-y-1">
                <a href="#profile" className="nav-item active">
                  <User className="w-5 h-5" />
                  Profile
                </a>
                {isAdmin && (
                  <>
                    <a href="#users" className="nav-item">
                      <Users className="w-5 h-5" />
                      User Management
                    </a>
                    <a href="#system" className="nav-item">
                      <SettingsIcon className="w-5 h-5" />
                      System Settings
                    </a>
                  </>
                )}
              </nav>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <ProfileSection user={user} />
          {isAdmin && <UserManagementSection />}
          {isAdmin && <SystemSettingsSection />}
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ user }: { user: { id: string; name: string; email: string } | null }) {
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
    }
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    try {
      await updateUser(user.id, { name });
      setMessage({ type: 'success', text: 'Profile updated successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" id="profile">
      <div className="card-header">
        <h2 className="text-lg font-semibold text-gray-900">Profile Settings</h2>
      </div>
      <div className="card-body space-y-4">
        {message && (
          <div
            className={`flex items-center gap-2 p-3 rounded-lg ${
              message.type === 'success' ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700'
            }`}
          >
            {message.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </div>
        )}

        <div>
          <label className="label">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>

        <div>
          <label className="label">Email</label>
          <input type="email" value={user?.email || ''} className="input" disabled />
          <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
        </div>

        <div className="pt-4">
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? (
              <>
                <span className="spinner" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserManagementSection() {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchUsers = async () => {
    try {
      const response = await getUsers();
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSave = async (data: UserCreate | UserUpdate) => {
    try {
      if (editingUser) {
        await updateUser(editingUser.id, data as UserUpdate);
        setMessage({ type: 'success', text: 'User updated successfully' });
      } else {
        await createUser(data as UserCreate);
        setMessage({ type: 'success', text: 'User created successfully' });
      }
      setShowModal(false);
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to save user' });
    }
  };

  return (
    <div className="card" id="users">
      <div className="card-header flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">User Management</h2>
        <button
          onClick={() => {
            setEditingUser(null);
            setShowModal(true);
          }}
          className="btn btn-primary btn-sm"
        >
          <Plus className="w-4 h-4" />
          Add User
        </button>
      </div>
      <div className="card-body p-0">
        {message && (
          <div
            className={`flex items-center justify-between gap-2 p-4 border-b ${
              message.type === 'success' ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="spinner w-6 h-6" />
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="avatar avatar-sm">{u.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
                        <div>
                          <p className="font-medium text-gray-900">{u.name}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="capitalize text-sm">{u.role}</span>
                    </td>
                    <td>
                      <span
                        className={`badge ${u.is_active ? 'badge-present' : 'badge-absent'}`}
                      >
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => {
                          setEditingUser(u);
                          setShowModal(true);
                        }}
                        className="btn btn-ghost btn-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <UserModal
          user={editingUser}
          onClose={() => {
            setShowModal(false);
            setEditingUser(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function UserModal({
  user,
  onClose,
  onSave,
}: {
  user: UserType | null;
  onClose: () => void;
  onSave: (data: UserCreate | UserUpdate) => void;
}) {
  const [formData, setFormData] = useState({
    email: user?.email || '',
    name: user?.name || '',
    password: '',
    role: (user?.role || 'teacher') as UserRole,
    is_active: user?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (user) {
        // Update - only send changed fields
        const updates: UserUpdate = {};
        if (formData.name !== user.name) updates.name = formData.name;
        if (formData.email !== user.email) updates.email = formData.email;
        if (formData.password) updates.password = formData.password;
        if (formData.role !== user.role) updates.role = formData.role;
        if (formData.is_active !== user.is_active) updates.is_active = formData.is_active;
        await onSave(updates);
      } else {
        // Create
        await onSave({
          email: formData.email,
          name: formData.name,
          password: formData.password,
          role: formData.role,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{user ? 'Edit User' : 'Add New User'}</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div>
              <label className="label">Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">{user ? 'New Password (leave blank to keep current)' : 'Password *'}</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input"
                required={!user}
              />
            </div>
            <div>
              <label className="label">Role *</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="select"
              >
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
                <option value="both">Both</option>
              </select>
            </div>
            {user && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="is_active" className="text-sm text-gray-700">
                  Active account
                </label>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SystemSettingsSection() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await getSettings();
        setSettings(response.data);
        const values: Record<string, string> = {};
        response.data.forEach((s) => {
          values[s.key] = s.value;
        });
        setEditValues(values);
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (key: string) => {
    setSaving(key);
    setMessage(null);
    try {
      await updateSetting(key, editValues[key]);
      setMessage({ type: 'success', text: `Setting "${key}" updated successfully` });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Failed to update setting' });
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="card" id="system">
      <div className="card-header">
        <h2 className="text-lg font-semibold text-gray-900">System Settings</h2>
      </div>
      <div className="card-body">
        {message && (
          <div
            className={`flex items-center justify-between gap-2 p-3 rounded-lg mb-4 ${
              message.type === 'success' ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="spinner w-6 h-6" />
          </div>
        ) : (
          <div className="space-y-4">
            {settings.map((setting) => (
              <div key={setting.id} className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="label">{setting.key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</label>
                  {setting.description && (
                    <p className="text-xs text-gray-500 mb-1">{setting.description}</p>
                  )}
                  <input
                    type="text"
                    value={editValues[setting.key] || ''}
                    onChange={(e) => setEditValues({ ...editValues, [setting.key]: e.target.value })}
                    className="input"
                  />
                </div>
                <button
                  onClick={() => handleSave(setting.key)}
                  disabled={saving === setting.key || editValues[setting.key] === setting.value}
                  className="btn btn-secondary"
                >
                  {saving === setting.key ? <span className="spinner" /> : <Save className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
