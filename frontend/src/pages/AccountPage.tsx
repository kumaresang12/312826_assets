import { useState, useEffect } from 'react';
import { get_user, update_user } from '../api-client';
import type { UserResponse, UserUpdateRequest, AddressInput } from '../types';

const DEMO_USER_ID = 'demo-user-' + Math.random().toString(36).substring(7);

const emptyAddress: AddressInput = {
  full_name: '',
  street: '',
  city: '',
  state: '',
  postal_code: '',
  country: '',
  phone: null
};

export default function AccountPage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<UserUpdateRequest>({
    first_name: '',
    last_name: '',
    phone: null,
    default_shipping_address: null,
    default_billing_address: null
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_user(DEMO_USER_ID);
        setUser(res);
        setForm({
          first_name: res.first_name,
          last_name: res.last_name,
          phone: res.phone,
          default_shipping_address: res.default_shipping_address,
          default_billing_address: res.default_billing_address
        });
      } catch {
        setUser({
          id: DEMO_USER_ID,
          email: 'demo@example.com',
          first_name: 'Demo',
          last_name: 'User',
          phone: null,
          default_shipping_address: null,
          default_billing_address: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
        setForm({
          first_name: 'Demo',
          last_name: 'User',
          phone: null,
          default_shipping_address: null,
          default_billing_address: null
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const res = await update_user(user.id, form);
      setUser(res);
      setEditing(false);
      setToast('Profile updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setForm({
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone,
        default_shipping_address: user.default_shipping_address,
        default_billing_address: user.default_billing_address
      });
    }
    setEditing(false);
  };

  const updateAddress = (
    type: 'default_shipping_address' | 'default_billing_address',
    field: keyof AddressInput,
    value: string
  ) => {
    const current = form[type] || { ...emptyAddress };
    setForm({
      ...form,
      [type]: { ...current, [field]: value || (field === 'phone' ? null : '') }
    });
  };

  const renderAddressForm = (
    type: 'default_shipping_address' | 'default_billing_address',
    label: string
  ) => {
    const addr = form[type] || emptyAddress;
    return (
      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ marginBottom: '16px' }}>{label}</h3>
        <div className="grid grid-2">
          <div className="form-group">
            <label>Full Name</label>
            <input
              className="input"
              value={addr.full_name}
              onChange={e => updateAddress(type, 'full_name', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input
              className="input"
              value={addr.phone || ''}
              onChange={e => updateAddress(type, 'phone', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label>Street</label>
            <input
              className="input"
              value={addr.street}
              onChange={e => updateAddress(type, 'street', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>City</label>
            <input
              className="input"
              value={addr.city}
              onChange={e => updateAddress(type, 'city', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>State</label>
            <input
              className="input"
              value={addr.state}
              onChange={e => updateAddress(type, 'state', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>Postal Code</label>
            <input
              className="input"
              value={addr.postal_code}
              onChange={e => updateAddress(type, 'postal_code', e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>Country</label>
            <input
              className="input"
              value={addr.country}
              onChange={e => updateAddress(type, 'country', e.target.value)}
              disabled={!editing}
            />
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div>
      <div className="page-header flex flex-between flex-center">
        <div>
          <h1>My Account</h1>
          <p>Manage your profile and addresses</p>
        </div>
        {!editing ? (
          <button className="btn btn-primary" onClick={() => setEditing(true)}>
            Edit Profile
          </button>
        ) : (
          <div className="flex gap-8">
            <button className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}
      </div>
      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ marginBottom: '16px' }}>Personal Information</h3>
        <div className="grid grid-2">
          <div className="form-group">
            <label>First Name</label>
            <input
              className="input"
              value={form.first_name || ''}
              onChange={e => setForm({ ...form, first_name: e.target.value })}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>Last Name</label>
            <input
              className="input"
              value={form.last_name || ''}
              onChange={e => setForm({ ...form, last_name: e.target.value })}
              disabled={!editing}
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="input" value={user.email} disabled />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input
              className="input"
              value={form.phone || ''}
              onChange={e => setForm({ ...form, phone: e.target.value || null })}
              disabled={!editing}
            />
          </div>
        </div>
      </div>
      {renderAddressForm('default_shipping_address', 'Default Shipping Address')}
      {renderAddressForm('default_billing_address', 'Default Billing Address')}
      {toast && <div className={`toast ${toast.includes('updated') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}