import { useState, useEffect } from 'react';
import { create_user_address } from '../api-client';
import { ADDRESS_TYPE_OPTIONS } from '../types';
import type { AddressRequest } from '../types';

export default function AddressPage() {
  const [form, setForm] = useState<AddressRequest>({
    street_address: '',
    address_line_2: '',
    city: '',
    state_province: '',
    postal_code: '',
    country: '',
    address_type: 'billing'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('userId');
    if (id) {
      setUserId(id);
    } else {
      setError('User ID is required');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setError('User ID is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await create_user_address(userId, form);
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div>
        <div className="page-header">
          <h1>Address Added Successfully</h1>
        </div>

        <div className="card">
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--success-color)', marginBottom: '1rem' }}>
              ✓ Registration Complete
            </h2>
            <p>Your address has been added successfully!</p>
            <a href="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Continue to Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Add Address</h1>
        <p>Please provide your address information</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              Street Address <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.street_address}
              onChange={(e) => setForm({ ...form, street_address: e.target.value })}
              required
              minLength={5}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label>Address Line 2</label>
            <input
              type="text"
              value={form.address_line_2}
              onChange={(e) => setForm({ ...form, address_line_2: e.target.value })}
              maxLength={100}
              placeholder="Apartment, suite, etc. (optional)"
            />
          </div>

          <div className="form-group">
            <label>
              City <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
              minLength={2}
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              State/Province <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.state_province}
              onChange={(e) => setForm({ ...form, state_province: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Postal Code <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              required
              maxLength={20}
            />
          </div>

          <div className="form-group">
            <label>
              Country <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              required
              maxLength={3}
              placeholder="Country code (e.g., USA, CAN)"
            />
          </div>

          <div className="form-group">
            <label>
              Address Type <span className="required">*</span>
            </label>
            <select
              value={form.address_type}
              onChange={(e) => setForm({ ...form, address_type: e.target.value as typeof form.address_type })}
              required
            >
              {ADDRESS_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Adding Address...' : 'Add Address'}
          </button>
        </form>
      </div>
    </div>
  );
}