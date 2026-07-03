import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { change_password } from '../api-client';
import type { ChangePasswordRequest } from '../types';

export default function PasswordPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ChangePasswordRequest & { confirm_new_password: string }>({
    current_password: '',
    new_password: '',
    confirm_new_password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.new_password !== form.confirm_new_password) {
      setError('New passwords do not match');
      return;
    }

    const storedStudent = localStorage.getItem('student');
    if (!storedStudent) {
      setError('Student not found');
      return;
    }

    const studentData = JSON.parse(storedStudent);
    setLoading(true);

    try {
      await change_password(studentData.id, {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      setSuccess(true);
      setTimeout(() => navigate('/profile'), 2000);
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
          <h1 className="page-title">Password Changed</h1>
          <p className="page-description">Your password has been updated successfully</p>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--success)', marginBottom: '1rem' }}>
              ✓ Password changed successfully!
            </div>
            <p style={{ color: 'var(--gray-600)' }}>
              Redirecting you back to profile...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Change Password</h1>
        <p className="page-description">Update your account password</p>
      </div>

      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                value={form.current_password}
                onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                required
                minLength={8}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                value={form.confirm_new_password}
                onChange={(e) => setForm({ ...form, confirm_new_password: e.target.value })}
                required
              />
            </div>

            {error && (
              <div className="form-error" style={{ marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Changing...' : 'Change Password'}
              </button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => navigate('/profile')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}