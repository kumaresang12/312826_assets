import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register_user } from '../api-client';
import type { UserRegisterRequest } from '../types';
interface FormState extends UserRegisterRequest {
  confirm_password: string;
}
export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>({
    email: '',
    password: '',
    full_name: '',
    phone: null,
    student_id: '',
    confirm_password: ''
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormState, string>> = {};
    if (!form.full_name.trim()) newErrors.full_name = 'Full name is required';
    else if (form.full_name.length < 2) newErrors.full_name = 'Must be at least 2 characters';
    if (!form.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email format';
    if (!form.student_id.trim()) newErrors.student_id = 'Student ID is required';
    else if (form.student_id.length < 5) newErrors.student_id = 'Must be at least 5 characters';
    if (!form.password) newErrors.password = 'Password is required';
    else if (form.password.length < 8) newErrors.password = 'Must be at least 8 characters';
    if (!form.confirm_password) newErrors.confirm_password = 'Please confirm your password';
    else if (form.password !== form.confirm_password) newErrors.confirm_password = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await register_user({
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        phone: form.phone || null,
        student_id: form.student_id
      });
      navigate('/login', { state: { message: 'Registration successful! Please check your email to verify your account.' } });
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormState]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join the student portal</p>
        {apiError && <div className="message-box error" style={{ marginBottom: '20px' }}>{apiError}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input type="text" name="full_name" className={`form-input ${errors.full_name ? 'error' : ''}`} value={form.full_name} onChange={handleChange} placeholder="Enter your full name" />
            {errors.full_name && <div className="form-error">{errors.full_name}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" name="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email} onChange={handleChange} placeholder="you@example.com" />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Student ID *</label>
            <input type="text" name="student_id" className={`form-input ${errors.student_id ? 'error' : ''}`} value={form.student_id} onChange={handleChange} placeholder="Enter your student ID" />
            {errors.student_id && <div className="form-error">{errors.student_id}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Phone (optional)</label>
            <input type="tel" name="phone" className="form-input" value={form.phone || ''} onChange={handleChange} placeholder="+1 234 567 8900" />
          </div>
          <div className="form-group">
            <label className="form-label">Password *</label>
            <input type="password" name="password" className={`form-input ${errors.password ? 'error' : ''}`} value={form.password} onChange={handleChange} placeholder="At least 8 characters" />
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input type="password" name="confirm_password" className={`form-input ${errors.confirm_password ? 'error' : ''}`} value={form.confirm_password} onChange={handleChange} placeholder="Confirm your password" />
            {errors.confirm_password && <div className="form-error">{errors.confirm_password}</div>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <div className="auth-footer">
          Already have an account? <Link to="/login" className="auth-link">Sign In</Link>
        </div>
      </div>
    </div>
  );
}