import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_users, create_user, update_user } from '../api-client';
import type { User, UserCreate, UserUpdate, UserListParams } from '../types';
import { CUSTOMER_SEGMENT_OPTIONS, CITY_OPTIONS } from '../types';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserListParams>({});
  const [form, setForm] = useState<UserCreate>({
    name: '',
    email: '',
    phone: '',
    customer_segment: 'family',
    city: 'indore',
    default_address: null
  });

  const loadData = async (params: UserListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_users(params);
      setUsers(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      setSubmitting(true);
      const newUser = await create_user(form);
      setUsers(prev => [newUser, ...prev]);
      setShowModal(false);
      setForm({
        name: '',
        email: '',
        phone: '',
        customer_segment: 'family',
        city: 'indore',
        default_address: null
      });
      setToast('User created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editingUser) return;
    try {
      setSubmitting(true);
      const updatedUser = await update_user(editingUser.id, form as UserUpdate);
      setUsers(prev => prev.map(user => user.id === updatedUser.id ? updatedUser : user));
      setShowModal(false);
      setEditingUser(null);
      setToast('User updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleActiveToggle = async (user: User) => {
    try {
      const updated = await update_user(user.id, { is_active: !user.is_active });
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setToast(`User ${updated.is_active ? 'activated' : 'deactivated'} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setForm({
      name: '',
      email: '',
      phone: '',
      customer_segment: 'family',
      city: 'indore',
      default_address: null
    });
    setEditingUser(null);
    setShowModal(true);
  };

  const openEditModal = (user: User) => {
    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone,
      customer_segment: user.customer_segment,
      city: user.city,
      default_address: user.default_address
    });
    setEditingUser(user);
    setShowModal(true);
  };

  const columns: Column<User>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'customer_segment', header: 'Segment', render: (value) => <span className={`badge badge-${value}`}>{String(value).replace('_', ' ')}</span> },
    { key: 'city', header: 'City', render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1) },
    { key: 'total_orders', header: 'Orders', render: (value) => Number(value) },
    { key: 'is_active', header: 'Status', render: (value, row) => 
      <button 
        className={`badge ${value ? 'badge-delivered' : 'badge-cancelled'}`}
        onClick={() => handleActiveToggle(row)}
      >
        {value ? 'Active' : 'Inactive'}
      </button>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add User
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search users..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Segment</label>
          <select
            className="filter-input"
            value={filters.customer_segment || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, customer_segment: e.target.value as any }))}
          >
            <option value="">All</option>
            {CUSTOMER_SEGMENT_OPTIONS.map(segment => (
              <option key={segment} value={segment}>{segment.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">City</label>
          <select
            className="filter-input"
            value={filters.city || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value as any }))}
          >
            <option value="">All</option>
            {CITY_OPTIONS.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={users}
        columns={columns}
        loading={loading}
        emptyMessage="No users found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingUser ? 'Edit User' : 'Create User'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                required
                disabled={!!editingUser}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input
                type="text"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Segment *</label>
              <select
                className="form-input"
                value={form.customer_segment}
                onChange={(e) => setForm(prev => ({ ...prev, customer_segment: e.target.value as any }))}
                required
              >
                {CUSTOMER_SEGMENT_OPTIONS.map(segment => (
                  <option key={segment} value={segment}>{segment.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">City *</label>
              <select
                className="form-input"
                value={form.city}
                onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value as any }))}
                required
              >
                {CITY_OPTIONS.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Default Address</label>
              <textarea
                className="form-input form-textarea"
                value={form.default_address || ''}
                onChange={(e) => setForm(prev => ({ ...prev, default_address: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={editingUser ? handleEdit : handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : editingUser ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('created') || toast.includes('updated') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}