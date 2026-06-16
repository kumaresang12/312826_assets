import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { reset_password } from '../api-client';
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const token = searchParams.get('token') || '';
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!newPassword) errs.newPassword = 'Password is required';
    else if (newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setToast({ type: 'error', message: 'Invalid reset link' });
      return;
    }
    if (!validate()) return;
    setLoading(true);
    try {
      await reset_password({ token, new_password: newPassword });
      setToast({ type: 'success', message: 'Password reset successful!' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message || 'Reset failed' });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div className="auth-card">
        <div className="auth-logo">
          <h1>AuthManager</h1>
          <p>Set new password</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">New Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.newPassword ? 'error' : ''}`}
              placeholder="Enter new password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
            {errors.newPassword && <div className="form-error">{errors.newPassword}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
            />
            {errors.confirmPassword && <div className="form-error">{errors.confirmPassword}</div>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        <div className="auth-links">
          <Link to="/login">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}