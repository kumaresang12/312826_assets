import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { admin_login, admin_logout, get_admin_session, get_locations, create_location, update_location, delete_location, get_timezones } from '../api-client';
import type { AdminSessionResponse, LocationResponse, LocationCreate, LocationUpdate } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function LoginPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<AdminSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [locationsError, setLocationsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingLocation, setEditingLocation] = useState<LocationResponse | null>(null);
  const [form, setForm] = useState<LocationCreate>({ city: '', timezone: '', label: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [timezones, setTimezones] = useState<string[]>([]);
  const [tzSearch, setTzSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const checkSession = useCallback(async () => {
    try {
      const sess = await get_admin_session();
      setSession(sess);
    } catch {
      setSession({ authenticated: false, expires_at: null });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadLocations = useCallback(async (searchTerm?: string) => {
    setLocationsLoading(true);
    try {
      const data = await get_locations({ search: searchTerm });
      setLocations(data.items);
      setLocationsError(null);
    } catch (e) {
      setLocationsError((e as Error).message);
    } finally {
      setLocationsLoading(false);
    }
  }, []);
  const loadTimezones = useCallback(async (searchTerm?: string) => {
    try {
      const data = await get_timezones(searchTerm);
      setTimezones(data.timezones);
    } catch {
      setTimezones([]);
    }
  }, []);
  useEffect(() => {
    checkSession();
  }, [checkSession]);
  useEffect(() => {
    if (session?.authenticated) {
      loadLocations();
      loadTimezones();
    }
  }, [session?.authenticated, loadLocations, loadTimezones]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      if (session?.authenticated) {
        loadLocations(search || undefined);
      }
    }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search, session?.authenticated]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      await admin_login({ password });
      setPassword('');
      await checkSession();
    } catch (err) {
      setLoginError((err as Error).message);
    } finally {
      setLoginLoading(false);
    }
  };
  const handleLogout = async () => {
    try {
      await admin_logout();
      setSession({ authenticated: false, expires_at: null });
      setLocations([]);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openCreateModal = () => {
    setEditingLocation(null);
    setForm({ city: '', timezone: '', label: '' });
    setFormError(null);
    setShowModal(true);
  };
  const openEditModal = (location: LocationResponse) => {
    setEditingLocation(location);
    setForm({ city: location.city, timezone: location.timezone, label: location.label || '' });
    setFormError(null);
    setShowModal(true);
  };
  const handleDelete = async (location: LocationResponse) => {
    if (!window.confirm(`Delete ${location.city}?`)) return;
    try {
      await delete_location(location.id);
      setLocations((prev) => prev.filter((l) => l.id !== location.id));
      setToast('Location deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.city.trim() || !form.timezone.trim()) {
      setFormError('City and timezone are required');
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      if (editingLocation) {
        const updateData: LocationUpdate = {
          city: form.city,
          timezone: form.timezone,
          label: form.label || null,
        };
        const updated = await update_location(editingLocation.id, updateData);
        setLocations((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        setToast('Location updated');
      } else {
        const created = await create_location(form);
        setLocations((prev) => [...prev, created]);
        setToast('Location created');
      }
      setShowModal(false);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setFormLoading(false);
    }
  };
  const handleTzSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTzSearch(val);
    loadTimezones(val || undefined);
  };
  const columns: Column<LocationResponse>[] = [
    { key: 'city', header: 'City' },
    { key: 'label', header: 'Label', render: (v) => (v as string) || '—' },
    { key: 'timezone', header: 'Timezone' },
    { key: 'utc_offset', header: 'UTC Offset' },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(v as string).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }
  if (!session?.authenticated) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h1 className="login-title">Admin Login</h1>
          <p className="login-subtitle">Enter your password to manage locations</p>
          {loginError && <div className="error-message">{loginError}</div>}
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label className="input-label input-required">Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loginLoading}>
              {loginLoading ? <span className="loading-spinner"></span> : null} Login
            </button>
          </form>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="admin-header">
        <div>
          <h1 className="page-title">Location Management</h1>
          <p className="page-subtitle">Add, edit, or remove team locations</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Location</button>
          <button className="btn btn-secondary" onClick={() => navigate('/admin/bulk-import')}>📥 Bulk Import</button>
          <button className="btn btn-secondary" onClick={() => navigate('/admin/audit')}>📋 Audit Log</button>
          <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </div>
      <div className="card">
        <div className="search-bar">
          <input
            type="text"
            className="input search-input"
            placeholder="Search city or timezone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {locationsError && <div className="error-message">{locationsError}</div>}
        <DataTable<LocationResponse> data={locations} columns={columns} loading={locationsLoading} />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingLocation ? 'Edit Location' : 'Add Location'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {formError && <div className="error-message">{formError}</div>}
                <div className="input-group">
                  <label className="input-label input-required">City</label>
                  <input
                    type="text"
                    className="input"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="e.g., New York"
                    minLength={2}
                    maxLength={50}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label input-required">Timezone</label>
                  <input
                    type="text"
                    className="input"
                    value={tzSearch || form.timezone}
                    onChange={handleTzSearch}
                    placeholder="Search timezone..."
                    list="tz-list"
                  />
                  <datalist id="tz-list">
                    {timezones.slice(0, 20).map((tz) => (
                      <option key={tz} value={tz} />
                    ))}
                  </datalist>
                  <select
                    className="input select"
                    value={form.timezone}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, timezone: e.target.value }));
                      setTzSearch('');
                    }}
                    style={{ marginTop: '0.5rem' }}
                  >
                    <option value="">Select timezone</option>
                    {timezones.slice(0, 50).map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Label (optional)</label>
                  <input
                    type="text"
                    className="input"
                    value={form.label || ''}
                    onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="e.g., HQ, Engineering"
                    maxLength={100}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={formLoading}>
                  {formLoading ? <span className="loading-spinner"></span> : null}
                  {editingLocation ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}