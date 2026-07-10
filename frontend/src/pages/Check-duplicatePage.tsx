import { useState } from 'react'
import { check_duplicate_registration } from '../api-client'
import type { DuplicateCheckRequest, DuplicateCheckResponse } from '../types'

export default function CheckDuplicatePage() {
  const [form, setForm] = useState<DuplicateCheckRequest>({
    email: '',
    first_name: '',
    last_name: ''
  });
  const [result, setResult] = useState<DuplicateCheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleCheck = async () => {
    if (!form.email || !form.first_name || !form.last_name) {
      setToast('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const response = await check_duplicate_registration(form);
      setResult(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({ email: '', first_name: '', last_name: '' });
    setResult(null);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Check Duplicate Registration</h1>
        <p className="page-description">Check if a student has already registered</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Information</h2>
        </div>
        <div className="card-content">
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                maxLength={50}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                maxLength={50}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group" style={{ marginTop: '1rem' }}>
            <button
              className="btn btn-primary"
              onClick={handleCheck}
              disabled={loading || !form.email || !form.first_name || !form.last_name}
            >
              {loading ? 'Checking...' : 'Check for Duplicate'}
            </button>
            {result && (
              <button
                className="btn btn-secondary"
                onClick={handleReset}
                style={{ marginLeft: '1rem' }}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Check Result</h2>
          </div>
          <div className="card-content">
            {result.is_duplicate ? (
              <div>
                <div style={{ color: 'var(--warning)', fontWeight: '600', marginBottom: '1rem' }}>
                  ⚠️ Duplicate Registration Found
                </div>
                {result.existing_registration && (
                  <div>
                    <p><strong>Existing Registration:</strong></p>
                    <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                      <li>Registration Number: {result.existing_registration.registration_number}</li>
                      <li>Name: {result.existing_registration.first_name} {result.existing_registration.last_name}</li>
                      <li>Email: {result.existing_registration.email}</li>
                      <li>Status: 
                        <span className={`status-badge status-${result.existing_registration.status}`} style={{ marginLeft: '0.5rem' }}>
                          {result.existing_registration.status}
                        </span>
                      </li>
                      <li>Created: {new Date(result.existing_registration.created_at).toLocaleDateString()}</li>
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: 'var(--success)', fontWeight: '600' }}>
                ✅ No duplicate registration found. This student can proceed with registration.
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}