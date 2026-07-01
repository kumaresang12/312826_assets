import { useState, useEffect } from 'react';
import { change_password } from '../api-client';
import type { ChangePasswordRequest } from '../types';

function getPasswordStrength(password: string): 'weak' | 'medium' | 'strong' {
  if (password.length < 8) return 'weak';
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  if (score >= 3 && password.length >= 12) return 'strong';
  if (score >= 2 && password.length >= 8) return 'medium';
  return 'weak';
}

export default function ChangePasswordPage() {
  const [form, setForm] = useState<ChangePasswordRequest & { confirm_password: string }>({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.current_password) newErrors.current_password = 'Current password is required';
    if (!form.new_password) newErrors.new_password = 'New password is required';
    else if (form.new_password.length < 8) newErrors.new_password = 'Password must be at least 8 characters';
    if (form.new_password !== form.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    if (form.current_password === form.new_password) newErrors.new_password = 'New password must be different from current';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await change_password({
        current_password: form.current_password,
        new_password: form.new_password
      });
      setToast({ type: 'success', message: 'Password changed successfully' });
      setForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      try {
        const errData = JSON.parse((err as Error).message);
        setToast({ type: 'error', message: errData.message || 'Failed to change password' });
      } catch {
        setToast({ type: 'error', message: (err as Error).message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const strength = getPasswordStrength(form.new_password);

  return (
    <div className="security-card">
      <h2>Change Password</h2>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Current Password *</label>
          <input
            type="password"
            name="current_password"
            className={`form-input ${errors.current_password ? 'error' : ''}`}
            value={form.current_password}
            onChange={handleChange}
            placeholder="Enter current password"
          />
          {errors.current_password && <div className="form-error">{errors.current_password}</div>}
        </div>
        <div className="form-group">
          <label className="form-label">New Password *</label>
          <input
            type="password"
            name="new_password"
            className={`form-input ${errors.new_password ? 'error' : ''}`}
            value={form.new_password}
            onChange={handleChange}
            placeholder="Min 8 characters"
          />
          {form.new_password && (
            <div className="password-strength">
              <div className="strength-bar">
                <div className={`strength-fill strength-${strength}`}></div>
              </div>
              <div className="strength-label" style={{ color: strength === 'strong' ? 'var(--success)' : strength === 'medium' ? 'var(--warning)' : 'var(--danger)' }}>
                Password strength: {strength}
              </div>
            </div>
          )}
          {errors.new_password && <div className="form-error">{errors.new_password}</div>}
        </div>
        <div className="form-group">
          <label className="form-label">Confirm New Password *</label>
          <input
            type="password"
            name="confirm_password"
            className={`form-input ${errors.confirm_password ? 'error' : ''}`}
            value={form.confirm_password}
            onChange={handleChange}
            placeholder="Re-enter new password"
          />
          {errors.confirm_password && <div className="form-error">{errors.confirm_password}</div>}
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Changing...' : 'Change Password'}
        </button>
      </form>
    </div>
  );
}