import { useState, useEffect } from 'react';
import { create_registration, check_email_availability, check_phone_availability } from '../api-client';
import type { RegistrationCreate } from '../types';

interface FieldValidation {
  valid: boolean;
  message: string;
  checking?: boolean;
}

export default function RegistrationFormPage() {
  const [form, setForm] = useState<RegistrationCreate>({
    name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    consent_given: false
  });
  const [validation, setValidation] = useState<Record<string, FieldValidation>>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [emailDebounce, setEmailDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [phoneDebounce, setPhoneDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const validateName = (value: string): FieldValidation => {
    if (value.length < 2) return { valid: false, message: 'Name must be at least 2 characters' };
    if (value.length > 100) return { valid: false, message: 'Name must be less than 100 characters' };
    if (!/^[a-zA-Z\s\-']+$/.test(value)) return { valid: false, message: 'Only letters, spaces, hyphens, and apostrophes allowed' };
    return { valid: true, message: 'Valid name' };
  };

  const validateEmail = (value: string): FieldValidation => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return { valid: false, message: 'Please enter a valid email address' };
    return { valid: true, message: '', checking: true };
  };

  const validatePhone = (value: string): FieldValidation => {
    if (!/^\+?[0-9]{10,15}$/.test(value)) return { valid: false, message: 'Please enter a valid phone number (10-15 digits)' };
    return { valid: true, message: '', checking: true };
  };

  const validateDateOfBirth = (value: string): FieldValidation => {
    if (!value) return { valid: false, message: 'Date of birth is required' };
    const date = new Date(value);
    const today = new Date();
    const age = today.getFullYear() - date.getFullYear();
    const adjustedAge = today < new Date(today.getFullYear(), date.getMonth(), date.getDate()) ? age - 1 : age;
    if (adjustedAge < 13) return { valid: false, message: 'You must be at least 13 years old' };
    if (adjustedAge > 120) return { valid: false, message: 'Please enter a valid date of birth' };
    return { valid: true, message: 'Valid date of birth' };
  };

  const handleNameBlur = () => {
    const result = validateName(form.name);
    setValidation(v => ({ ...v, name: result }));
  };

  const handleEmailBlur = () => {
    const result = validateEmail(form.email);
    setValidation(v => ({ ...v, email: result }));
    if (!result.valid) return;
    if (emailDebounce) clearTimeout(emailDebounce);
    const timeout = setTimeout(async () => {
      try {
        const availability = await check_email_availability(form.email);
        setValidation(v => ({
          ...v,
          email: availability.available
            ? { valid: true, message: 'Email is available' }
            : { valid: false, message: 'This email is already registered' }
        }));
      } catch {
        setValidation(v => ({ ...v, email: { valid: false, message: 'Could not verify email' } }));
      }
    }, 500);
    setEmailDebounce(timeout);
  };

  const handlePhoneBlur = () => {
    const result = validatePhone(form.phone);
    setValidation(v => ({ ...v, phone: result }));
    if (!result.valid) return;
    if (phoneDebounce) clearTimeout(phoneDebounce);
    const timeout = setTimeout(async () => {
      try {
        const availability = await check_phone_availability(form.phone);
        setValidation(v => ({
          ...v,
          phone: availability.available
            ? { valid: true, message: 'Phone number is available' }
            : { valid: false, message: 'This phone number is already registered' }
        }));
      } catch {
        setValidation(v => ({ ...v, phone: { valid: false, message: 'Could not verify phone' } }));
      }
    }, 500);
    setPhoneDebounce(timeout);
  };

  const handleDateBlur = () => {
    const result = validateDateOfBirth(form.date_of_birth);
    setValidation(v => ({ ...v, date_of_birth: result }));
  };

  const isFormValid = () => {
    const nameValid = validateName(form.name).valid;
    const emailValid = validation.email?.valid && !validation.email?.checking;
    const phoneValid = validation.phone?.valid && !validation.phone?.checking;
    const dobValid = validateDateOfBirth(form.date_of_birth).valid;
    return nameValid && emailValid && phoneValid && dobValid && form.consent_given;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;
    setSubmitting(true);
    try {
      await create_registration(form);
      setToast({ type: 'success', message: 'Registration submitted successfully!' });
      setForm({ name: '', email: '', phone: '', date_of_birth: '', consent_given: false });
      setValidation({});
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registration Form</h1>
      </div>
      <div className="card registration-form">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className={`form-input ${validation.name ? (validation.name.valid ? 'success' : 'error') : ''}`}
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                onBlur={handleNameBlur}
                placeholder="John Doe"
                minLength={2}
                maxLength={100}
                required
              />
              {validation.name && (
                <div className={validation.name.valid ? 'form-success' : 'form-error'}>
                  {validation.name.valid ? '✓ ' : ''}{validation.name.message}
                </div>
              )}
              <div className="form-hint">Letters, spaces, hyphens, and apostrophes only</div>
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className={`form-input ${validation.email ? (validation.email.valid ? 'success' : 'error') : ''}`}
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                onBlur={handleEmailBlur}
                placeholder="john@example.com"
                maxLength={254}
                required
              />
              {validation.email && (
                <div className={`availability-indicator ${validation.email.valid ? 'available' : 'taken'}`}>
                  {validation.email.checking ? (
                    <><span className="loading-spinner"></span> Checking availability...</>
                  ) : (
                    <>{validation.email.valid ? '✓' : '✕'} {validation.email.message}</>
                  )}
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className={`form-input ${validation.phone ? (validation.phone.valid ? 'success' : 'error') : ''}`}
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                onBlur={handlePhoneBlur}
                placeholder="+1234567890"
                minLength={10}
                maxLength={15}
                required
              />
              {validation.phone && (
                <div className={`availability-indicator ${validation.phone.valid ? 'available' : 'taken'}`}>
                  {validation.phone.checking ? (
                    <><span className="loading-spinner"></span> Checking availability...</>
                  ) : (
                    <>{validation.phone.valid ? '✓' : '✕'} {validation.phone.message}</>
                  )}
                </div>
              )}
              <div className="form-hint">E.164 format: +[country code][number]</div>
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input
                type="date"
                className={`form-input ${validation.date_of_birth ? (validation.date_of_birth.valid ? 'success' : 'error') : ''}`}
                value={form.date_of_birth}
                onChange={e => {
                  setForm({ ...form, date_of_birth: e.target.value });
                  const result = validateDateOfBirth(e.target.value);
                  setValidation(v => ({ ...v, date_of_birth: result }));
                }}
                onBlur={handleDateBlur}
                required
              />
              {validation.date_of_birth && (
                <div className={validation.date_of_birth.valid ? 'form-success' : 'form-error'}>
                  {validation.date_of_birth.valid ? '✓ ' : ''}{validation.date_of_birth.message}
                </div>
              )}
              <div className="form-hint">You must be between 13 and 120 years old</div>
            </div>
            <div className="form-group">
              <div className="checkbox-group">
                <input
                  type="checkbox"
                  id="consent"
                  checked={form.consent_given}
                  onChange={e => setForm({ ...form, consent_given: e.target.checked })}
                  required
                />
                <label htmlFor="consent" style={{ fontSize: '0.875rem' }}>
                  I consent to the processing of my personal data in accordance with the{' '}
                  <a href="#" style={{ color: 'var(--color-primary)' }}>Privacy Policy</a> (GDPR compliance) *
                </label>
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1rem' }}
              disabled={!isFormValid() || submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </form>
        </div>
      </div>
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}