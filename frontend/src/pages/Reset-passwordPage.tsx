import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { reset_password } from '../api-client';
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [errors, setErrors] = useState<{ new_password?: string; confirm_password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!form.new_password) newErrors.new_password = 'Password is required';
    else if (form.new_password.length < 8) newErrors.new_password = 'Must be at least 8 characters';
    if (!form.confirm_password) newErrors.confirm_password = 'Please confirm your password';
    else if (form.new_password !== form.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    if (!token) {
      setApiError('No reset token provided.');
      return;
    }
    setLoading(true);
    try {
      await reset_password({ token, new_password: form.new_password });
      navigate('/login', { state: { message: 'Password reset successfully! Please sign in with your new password.' } });
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };
  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>❌</div>
          <h1 className="auth-title">Invalid Link</h1>
          <p className="auth-subtitle">No reset token provided.</p>
          <Link to="/forgot-password" className="btn btn-primary" style={{ marginTop: '24px', display: 'inline-flex' }}>
            Request New Link
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Reset Password</h1>
        <p className="auth-subtitle">Enter your new password</p>
        {apiError && <div className="message-box error" style={{ marginBottom: '20px' }}>{apiError}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input type="password" name="new_password" className={`form-input ${errors.new_password ? 'error' : ''}`} value={form.new_password} onChange={handleChange} placeholder="At least 8 characters" />
            {errors.new_password && <div className="form-error">{errors.new_password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input type="password" name="confirm_password" className={`form-input ${errors.confirm_password ? 'error' : ''}`} value={form.confirm_password} onChange={handleChange} placeholder="Confirm your new password" />
            {errors.confirm_password && <div className="form-error">{errors.confirm_password}</div>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
        <div className="auth-footer">
          <Link to="/login" className="auth-link">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}