import { useState } from 'react';
import { Link } from 'react-router-dom';
import { register_student } from '../api-client';
import type { StudentRegistrationRequest, StudentResponse } from '../types';
interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
}
export default function RegisterPage() {
  const [form, setForm] = useState<StudentRegistrationRequest>({ name: '', email: '', phone: '', date_of_birth: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<StudentResponse | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const validateField = (field: keyof StudentRegistrationRequest, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Name is required';
        if (value.length < 2) return 'Name must be at least 2 characters';
        if (!/^[a-zA-Z\s]+$/.test(value)) return 'Name can only contain letters and spaces';
        break;
      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
      case 'phone':
        if (!value.trim()) return 'Phone is required';
        if (!/^\+?[0-9]{10,15}$/.test(value)) return 'Phone must be 10-15 digits';
        break;
      case 'date_of_birth':
        if (!value) return 'Date of birth is required';
        const dob = new Date(value);
        const age = Math.floor((Date.now() - dob.getTime()) / 31557600000);
        if (age < 13 || age > 100) return 'Age must be between 13 and 100';
        break;
    }
    return undefined;
  };
  const handleBlur = (field: keyof StudentRegistrationRequest) => {
    const error = validateField(field, form[field]);
    setErrors(prev => ({ ...prev, [field]: error }));
  };
  const handleChange = (field: keyof StudentRegistrationRequest, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: FormErrors = {};
    (Object.keys(form) as (keyof StudentRegistrationRequest)[]).forEach(field => {
      const error = validateField(field, form[field]);
      if (error) newErrors[field] = error;
    });
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      const student = await register_student(form);
      setSuccess(student);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes('409') || msg.toLowerCase().includes('already')) {
        setServerError('Email already registered');
      } else {
        setServerError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };
  const handleRegisterAnother = () => {
    setForm({ name: '', email: '', phone: '', date_of_birth: '' });
    setErrors({});
    setSuccess(null);
    setServerError(null);
  };
  if (success) {
    return (
      <div className="register-page">
        <div className="register-card">
          <div className="success-message">
            <div className="success-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h2>Thank you for registering!</h2>
            <p>We'll contact you soon at {success.email}</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Your student number: <strong className="mono">{success.student_number}</strong></p>
            <button className="btn btn-primary" onClick={handleRegisterAnother}>Register Another Student</button>
          </div>
          <Link to="/dashboard" className="admin-link">Go to Admin Dashboard →</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="register-page">
      <div className="register-card">
        <div className="register-header">
          <h1>Student Registration</h1>
          <p>Fill out the form below to register</p>
        </div>
        {serverError && <div style={{ background: 'var(--danger-bg)', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: 'var(--radius)', marginBottom: '1rem', fontSize: '0.875rem' }}>{serverError}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-required">Full Name</label>
            <input type="text" value={form.name} onChange={e => handleChange('name', e.target.value)} onBlur={() => handleBlur('name')} className={errors.name ? 'error' : ''} placeholder="John Doe" />
            {errors.name && <div className="form-error">{errors.name}</div>}
          </div>
          <div className="form-group">
            <label className="form-required">Email Address</label>
            <input type="email" value={form.email} onChange={e => handleChange('email', e.target.value)} onBlur={() => handleBlur('email')} className={errors.email ? 'error' : ''} placeholder="john@example.com" />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="form-required">Phone Number</label>
            <input type="tel" value={form.phone} onChange={e => handleChange('phone', e.target.value)} onBlur={() => handleBlur('phone')} className={errors.phone ? 'error' : ''} placeholder="+1234567890" />
            {errors.phone && <div className="form-error">{errors.phone}</div>}
          </div>
          <div className="form-group">
            <label className="form-required">Date of Birth</label>
            <input type="date" value={form.date_of_birth} onChange={e => handleChange('date_of_birth', e.target.value)} onBlur={() => handleBlur('date_of_birth')} className={errors.date_of_birth ? 'error' : ''} />
            {errors.date_of_birth && <div className="form-error">{errors.date_of_birth}</div>}
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Register'}
          </button>
        </form>
        <Link to="/dashboard" className="admin-link">Admin Dashboard →</Link>
      </div>
    </div>
  );
}