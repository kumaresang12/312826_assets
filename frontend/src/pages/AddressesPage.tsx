import { useState, useEffect } from 'react';
import { list_user_addresses, create_user_address, update_user_address, delete_user_address } from '../api-client';
import type { AddressResponse, AddressCreateRequest, AddressUpdateRequest } from '../types';

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AddressResponse | null>(null);
  const [form, setForm] = useState<AddressCreateRequest>({
    label: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: '', is_default: false
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_user_addresses();
      setAddresses(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ label: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: '', is_default: false });
    setShowModal(true);
  };

  const openEdit = (addr: AddressResponse) => {
    setEditing(addr);
    setForm({
      label: addr.label || '', address_line1: addr.address_line1, address_line2: addr.address_line2 || '',
      city: addr.city, state: addr.state, postal_code: addr.postal_code, country: addr.country, is_default: addr.is_default
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated: AddressUpdateRequest = { ...form };
        await update_user_address(editing.id, updated);
        setToast('Address updated');
      } else {
        await create_user_address(form);
        setToast('Address added');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await delete_user_address(id);
      setToast('Address deleted');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSetDefault = async (addr: AddressResponse) => {
    try {
      await update_user_address(addr.id, { is_default: true });
      setToast('Default address updated');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><div className="toast toast-error" style={{ position: 'static' }}>{error}</div></div>;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Addresses</h2>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Address</button>
        </div>
        {addresses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📍</div>
            <div className="empty-state-title">No addresses saved</div>
            <p>Add a shipping address to speed up checkout</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {addresses.map(addr => (
              <div key={addr.id} className={`address-card ${addr.is_default ? 'default' : ''}`}>
                <div className="address-card-header">
                  <div className="address-card-label">
                    {addr.label || 'Address'}
                    {addr.is_default && <span className="pill pill-success" style={{ marginLeft: '0.5rem' }}>Default</span>}
                  </div>
                  <div className="address-card-actions">
                    {!addr.is_default && (
                      <button className="btn btn-sm btn-secondary" onClick={() => handleSetDefault(addr)}>Set Default</button>
                    )}
                    <button className="btn btn-sm btn-secondary" onClick={() => openEdit(addr)}>Edit</button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(addr.id)}>Delete</button>
                  </div>
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', lineHeight: 1.6 }}>
                  {addr.address_line1}<br />
                  {addr.address_line2 && <>{addr.address_line2}<br /></>}
                  {addr.city}, {addr.state} {addr.postal_code}<br />
                  {addr.country}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Address' : 'Add Address'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Label (e.g. Home, Work)</label>
                  <input type="text" className="form-input" value={form.label || ''}
                    onChange={(e) => setForm({ ...form, label: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1 *</label>
                  <input type="text" className="form-input" required value={form.address_line1}
                    onChange={(e) => setForm({ ...form, address_line1: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={form.address_line2 || ''}
                    onChange={(e) => setForm({ ...form, address_line2: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input type="text" className="form-input" required value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State *</label>
                    <input type="text" className="form-input" required value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Postal Code *</label>
                    <input type="text" className="form-input" required value={form.postal_code}
                      onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Country *</label>
                    <input type="text" className="form-input" required value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })} />
                  </div>
                </div>
                <div className="form-checkbox">
                  <input type="checkbox" id="is_default" checked={form.is_default || false}
                    onChange={(e) => setForm({ ...form, is_default: e.target.checked })} />
                  <label htmlFor="is_default">Set as default address</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Address'}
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