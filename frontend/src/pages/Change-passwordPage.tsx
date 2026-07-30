import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { change_password } from '../api-client';
import { useAuth } from '../App';
export default function ChangePasswordPage() {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { setRequiresPasswordChange } = useAuth();
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.current_password || form.current_password.length < 8) e.current_password = 'Current password is required (min 8 characters)';
    if (!form.new_password || form.new_password.length < 8) e.new_password = 'New password is required (min 8 characters)';
    if (form.new_password !== form.confirm_password) e.confirm_password = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await change_password({ current_password: form.current_password, new_password: form.new_password });
      setRequiresPasswordChange(false);
      navigate('/dashboard');
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">Change Password</div>
          <p className="login-subtitle">Please set a new password to continue</p>
        </div>
        <form onSubmit={handleSubmit}>
          {apiError && <div style={{ color: 'var(--color-danger)', marginBottom: 16, fontSize: 14 }}>{apiError}</div>}
          <div className="form-group">
            <label className="form-label">Current Password <span className="required">*</span></label>
            <input type="password" className={`form-input ${errors.current_password ? 'error' : ''}`} value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
            {errors.current_password && <div className="form-error">{errors.current_password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">New Password <span className="required">*</span></label>
            <input type="password" className={`form-input ${errors.new_password ? 'error' : ''}`} value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
            {errors.new_password && <div className="form-error">{errors.new_password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password <span className="required">*</span></label>
            <input type="password" className={`form-input ${errors.confirm_password ? 'error' : ''}`} value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
            {errors.confirm_password && <div className="form-error">{errors.confirm_password}</div>}
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? <><span className="loading-spinner"></span> Changing...</> : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}