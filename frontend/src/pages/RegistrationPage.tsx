import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { submit_student_profile } from '../api-client';
import type { StudentProfileCreate } from '../types';
interface FormErrors {
  full_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  street_address?: string;
  city?: string;
  state_province?: string;
  postal_code?: string;
}
export default function RegistrationPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<StudentProfileCreate>({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    street_address: '',
    city: '',
    state_province: '',
    postal_code: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const validate = (field: keyof StudentProfileCreate, value: string): string | undefined => {
    if (!value.trim()) return 'This field is required';
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
    return undefined;
  };
  const handleChange = (field: keyof StudentProfileCreate, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      setErrors((prev) => ({ ...prev, [field]: validate(field, value) }));
    }
  };
  const handleBlur = (field: keyof StudentProfileCreate) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validate(field, form[field]) }));
  };
  const validateAll = (): boolean => {
    const newErrors: FormErrors = {};
    let valid = true;
    (Object.keys(form) as (keyof StudentProfileCreate)[]).forEach((field) => {
      const error = validate(field, form[field]);
      if (error) {
        newErrors[field] = error;
        valid = false;
      }
    });
    setErrors(newErrors);
    setTouched({
      full_name: true,
      email: true,
      phone: true,
      date_of_birth: true,
      street_address: true,
      city: true,
      state_province: true,
      postal_code: true,
    });
    return valid;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateAll()) return;
    setSubmitting(true);
    try {
      const response = await submit_student_profile(form);
      navigate('/success', { state: { profile: response } });
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Student Profile Registration</h3>
      </div>
      {submitError && (
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
          {submitError}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Full Name<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.full_name && touched.full_name ? 'error' : ''}`}
              value={form.full_name}
              onChange={(e) => handleChange('full_name', e.target.value)}
              onBlur={() => handleBlur('full_name')}
              placeholder="Enter full name"
            />
            {errors.full_name && touched.full_name && <span className="error-text">{errors.full_name}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Email<span className="required">*</span></label>
            <input
              type="email"
              className={`form-input ${errors.email && touched.email ? 'error' : ''}`}
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
              placeholder="Enter email address"
            />
            {errors.email && touched.email && <span className="error-text">{errors.email}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Phone<span className="required">*</span></label>
            <input
              type="tel"
              className={`form-input ${errors.phone && touched.phone ? 'error' : ''}`}
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              onBlur={() => handleBlur('phone')}
              placeholder="Enter phone number"
            />
            {errors.phone && touched.phone && <span className="error-text">{errors.phone}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Date of Birth<span className="required">*</span></label>
            <input
              type="date"
              className={`form-input ${errors.date_of_birth && touched.date_of_birth ? 'error' : ''}`}
              value={form.date_of_birth}
              onChange={(e) => handleChange('date_of_birth', e.target.value)}
              onBlur={() => handleBlur('date_of_birth')}
            />
            {errors.date_of_birth && touched.date_of_birth && <span className="error-text">{errors.date_of_birth}</span>}
          </div>
          <div className="form-group full-width">
            <label className="form-label">Street Address<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.street_address && touched.street_address ? 'error' : ''}`}
              value={form.street_address}
              onChange={(e) => handleChange('street_address', e.target.value)}
              onBlur={() => handleBlur('street_address')}
              placeholder="Enter street address"
            />
            {errors.street_address && touched.street_address && <span className="error-text">{errors.street_address}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">City<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.city && touched.city ? 'error' : ''}`}
              value={form.city}
              onChange={(e) => handleChange('city', e.target.value)}
              onBlur={() => handleBlur('city')}
              placeholder="Enter city"
            />
            {errors.city && touched.city && <span className="error-text">{errors.city}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">State/Province<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.state_province && touched.state_province ? 'error' : ''}`}
              value={form.state_province}
              onChange={(e) => handleChange('state_province', e.target.value)}
              onBlur={() => handleBlur('state_province')}
              placeholder="Enter state or province"
            />
            {errors.state_province && touched.state_province && <span className="error-text">{errors.state_province}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Postal Code<span className="required">*</span></label>
            <input
              type="text"
              className={`form-input ${errors.postal_code && touched.postal_code ? 'error' : ''}`}
              value={form.postal_code}
              onChange={(e) => handleChange('postal_code', e.target.value)}
              onBlur={() => handleBlur('postal_code')}
              placeholder="Enter postal code"
            />
            {errors.postal_code && touched.postal_code && <span className="error-text">{errors.postal_code}</span>}
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Registration'}
          </button>
        </div>
      </form>
    </div>
  );
}