import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register_student } from '../api-client';
import { DEPARTMENT_OPTIONS } from '../types';
import type { StudentRegistrationRequest, Department } from '../types';
type PasswordStrength = 'weak' | 'fair' | 'good' | 'strong';
function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 8) return 'weak';
  let score = 0;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  if (password.length >= 12) score++;
  if (score <= 2) return 'fair';
  if (score <= 3) return 'good';
  return 'strong';
}
export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<StudentRegistrationRequest>({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    employee_id: '',
    department: 'Retail',
    password: '',
    manager_email: null,
    start_date: null,
    terms_accepted: false,
    privacy_accepted: false
  });
  const [errors, setErrors] = useState<Partial<Record<keyof StudentRegistrationRequest, string>>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const passwordStrength = getPasswordStrength(form.password);
  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = 'Valid email is required';
    }
    if (!form.first_name || form.first_name.length < 2) {
      newErrors.first_name = 'First name must be at least 2 characters';
    }
    if (!form.last_name || form.last_name.length < 2) {
      newErrors.last_name = 'Last name must be at least 2 characters';
    }
    if (!form.phone || !/^\+[1-9]\d{1,14}$/.test(form.phone)) {
      newErrors.phone = 'Phone must be in international format (+1234567890)';
    }
    if (!form.employee_id || !/^[A-Za-z0-9]+$/.test(form.employee_id)) {
      newErrors.employee_id = 'Employee ID must be alphanumeric';
    }
    if (!form.password || form.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (!form.terms_accepted) {
      newErrors.terms_accepted = 'You must accept the terms';
    }
    if (!form.privacy_accepted) {
      newErrors.privacy_accepted = 'You must accept the privacy policy';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await register_student(form);
      navigate('/verify-email', { state: { email: form.email } });
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const updateField = <K extends keyof StudentRegistrationRequest>(key: K, value: StudentRegistrationRequest[K]) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors(prev => ({ ...prev, [key]: undefined }));
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '560px' }}>
        <div className="auth-header">
          <h1>Create Account</h1>
          <p>Join the Umbrella Corporation onboarding platform</p>
        </div>
        {apiError && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{apiError}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input type="text" className={`form-input ${errors.first_name ? 'error' : ''}`} value={form.first_name} onChange={e => updateField('first_name', e.target.value)} placeholder="John" />
              {errors.first_name && <div className="form-error">{errors.first_name}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input type="text" className={`form-input ${errors.last_name ? 'error' : ''}`} value={form.last_name} onChange={e => updateField('last_name', e.target.value)} placeholder="Doe" />
              {errors.last_name && <div className="form-error">{errors.last_name}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" className={`form-input ${errors.email ? 'error' : ''}`} value={form.email} onChange={e => updateField('email', e.target.value)} placeholder="john.doe@company.com" />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input type="tel" className={`form-input ${errors.phone ? 'error' : ''}`} value={form.phone} onChange={e => updateField('phone', e.target.value)} placeholder="+1234567890" />
              {errors.phone && <div className="form-error">{errors.phone}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Employee ID *</label>
              <input type="text" className={`form-input ${errors.employee_id ? 'error' : ''}`} value={form.employee_id} onChange={e => updateField('employee_id', e.target.value)} placeholder="EMP001" />
              {errors.employee_id && <div className="form-error">{errors.employee_id}</div>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Department *</label>
            <select className="form-select" value={form.department} onChange={e => updateField('department', e.target.value as Department)}>
              {DEPARTMENT_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Password *</label>
            <input type="password" className={`form-input ${errors.password ? 'error' : ''}`} value={form.password} onChange={e => updateField('password', e.target.value)} placeholder="Minimum 8 characters" />
            {form.password && (
              <div className="password-strength">
                <div className="strength-bar"><div className={`strength-fill strength-${passwordStrength}`}></div></div>
                <div className={`strength-text`} style={{ color: passwordStrength === 'weak' ? '#ef4444' : passwordStrength === 'fair' ? '#f97316' : passwordStrength === 'good' ? '#eab308' : '#10b981' }}>
                  Password strength: {passwordStrength}
                </div>
              </div>
            )}
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Manager Email</label>
              <input type="email" className="form-input" value={form.manager_email || ''} onChange={e => updateField('manager_email', e.target.value || null)} placeholder="manager@company.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input type="date" className="form-input" value={form.start_date || ''} onChange={e => updateField('start_date', e.target.value || null)} />
            </div>
          </div>
          <div className="form-group">
            <div className="form-checkbox">
              <input type="checkbox" id="terms" checked={form.terms_accepted} onChange={e => updateField('terms_accepted', e.target.checked)} />
              <label htmlFor="terms">I accept the <a href="#" className="link">Terms and Conditions</a> *</label>
            </div>
            {errors.terms_accepted && <div className="form-error">{errors.terms_accepted}</div>}
          </div>
          <div className="form-group">
            <div className="form-checkbox">
              <input type="checkbox" id="privacy" checked={form.privacy_accepted} onChange={e => updateField('privacy_accepted', e.target.checked)} />
              <label htmlFor="privacy">I accept the <a href="#" className="link">Privacy Policy</a> *</label>
            </div>
            {errors.privacy_accepted && <div className="form-error">{errors.privacy_accepted}</div>}
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner"></span> Creating Account...</> : 'Create Account'}
          </button>
        </form>
        <p className="text-center mt-2">
          Already have an account? <Link to="/login" className="link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}