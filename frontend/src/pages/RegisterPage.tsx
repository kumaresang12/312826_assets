import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register_student } from '../api-client';
import type { RegisterRequest } from '../types';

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

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterRequest & { confirm_password: string }>({
    email: '',
    password: '',
    confirm_password: '',
    first_name: '',
    last_name: '',
    phone: '',
    student_id: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.email) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email format';
    if (!form.password) newErrors.password = 'Password is required';
    else if (form.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    if (!form.first_name || form.first_name.length < 2) newErrors.first_name = 'First name must be at least 2 characters';
    if (!form.last_name || form.last_name.length < 2) newErrors.last_name = 'Last name must be at least 2 characters';
    if (!form.student_id || form.student_id.length < 5) newErrors.student_id = 'Student ID must be at least 5 characters';
    const phoneValue = form.phone ?? '';
    if (phoneValue && (phoneValue.length < 10 || phoneValue.length > 15)) newErrors.phone = 'Phone must be 10-15 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const { confirm_password, ...data } = form;
      await register_student({ ...data, phone: data.phone || null });
      setSuccess(true);
    } catch (err) {
      try {
        const errData = JSON.parse((err as Error).message);
        setApiError(errData.message || 'Registration failed');
      } catch {
        setApiError((err as Error).message);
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

  const strength = getPasswordStrength(form.password);

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-header">
            <h1>✅ Registration Successful!</h1>
            <p>Please check your email to verify your account.</p>
          </div>
          <div className="alert alert-success">
            A verification link has been sent to <strong>{form.email}</strong>. The link expires in 24 hours.
          </div>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Create Account</h1>
          <p>Register for the Student Portal</p>
        </div>
        {apiError && <div className="alert alert-error">{apiError}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                name="first_name"
                className={`form-input ${errors.first_name ? 'error' : ''}`}
                value={form.first_name}
                onChange={handleChange}
                placeholder="John"
              />
              {errors.first_name && <div className="form-error">{errors.first_name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                name="last_name"
                className={`form-input ${errors.last_name ? 'error' : ''}`}
                value={form.last_name}
                onChange={handleChange}
                placeholder="Doe"
              />
              {errors.last_name && <div className="form-error">{errors.last_name}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              name="email"
              className={`form-input ${errors.email ? 'error' : ''}`}
              value={form.email}
              onChange={handleChange}
              placeholder="john.doe@university.edu"
            />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Student ID *</label>
            <input
              type="text"
              name="student_id"
              className={`form-input ${errors.student_id ? 'error' : ''}`}
              value={form.student_id}
              onChange={handleChange}
              placeholder="STU12345"
            />
            {errors.student_id && <div className="form-error">{errors.student_id}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Phone (optional)</label>
            <input
              type="tel"
              name="phone"
              className={`form-input ${errors.phone ? 'error' : ''}`}
              value={form.phone ?? ''}
              onChange={handleChange}
              placeholder="1234567890"
            />
            {errors.phone && <div className="form-error">{errors.phone}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Password *</label>
            <input
              type="password"
              name="password"
              className={`form-input ${errors.password ? 'error' : ''}`}
              value={form.password}
              onChange={handleChange}
              placeholder="Min 8 characters"
            />
            {form.password && (
              <div className="password-strength">
                <div className="strength-bar">
                  <div className={`strength-fill strength-${strength}`}></div>
                </div>
                <div className="strength-label" style={{ color: strength === 'strong' ? 'var(--success)' : strength === 'medium' ? 'var(--warning)' : 'var(--danger)' }}>
                  Password strength: {strength}
                </div>
              </div>
            )}
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input
              type="password"
              name="confirm_password"
              className={`form-input ${errors.confirm_password ? 'error' : ''}`}
              value={form.confirm_password}
              onChange={handleChange}
              placeholder="Re-enter password"
            />
            {errors.confirm_password && <div className="form-error">{errors.confirm_password}</div>}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}