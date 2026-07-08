import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register_student } from '../api-client';
import type { StudentRegistrationRequest, Address, EmergencyContact } from '../types';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<StudentRegistrationRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: ''
    },
    emergency_contact: {
      name: '',
      phone: ''
    },
    terms_accepted: true,
    privacy_accepted: true
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const student = await register_student(form);
      setToast('Registration successful! Redirecting to document upload...');
      setTimeout(() => {
        navigate(`/upload/${student.id}`);
      }, 1000);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const updateForm = (field: string, value: unknown) => {
    setForm(prev => {
      if (field.includes('.')) {
        const [parent, child] = field.split('.');
        return {
          ...prev,
          [parent]: {
            ...(prev[parent as keyof typeof prev] as Address | EmergencyContact),
            [child]: value
          }
        };
      }
      return { ...prev, [field]: value };
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', padding: '2rem 0' }}>
      {toast && (
        <div className={`toast ${toast.includes('successful') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="container">
        <div className="registration-form">
          <h1 style={{ marginBottom: '0.5rem', textAlign: 'center' }}>Student Registration</h1>
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: '2rem' }}>
            Complete your registration to begin the application process
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => updateForm('first_name', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => updateForm('last_name', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => updateForm('email', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => updateForm('phone', e.target.value)}
                  pattern="[0-9]{10,15}"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label required">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth}
                onChange={(e) => updateForm('date_of_birth', e.target.value)}
                required
              />
            </div>

            <h3 style={{ margin: '2rem 0 1rem' }}>Address</h3>
            
            <div className="form-group">
              <label className="form-label required">Address Line 1</label>
              <input
                type="text"
                className="form-input"
                value={form.address.line1}
                onChange={(e) => updateForm('address.line1', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Address Line 2</label>
              <input
                type="text"
                className="form-input"
                value={form.address.line2}
                onChange={(e) => updateForm('address.line2', e.target.value)}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address.city}
                  onChange={(e) => updateForm('address.city', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">State</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address.state}
                  onChange={(e) => updateForm('address.state', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address.postal_code}
                  onChange={(e) => updateForm('address.postal_code', e.target.value)}
                  pattern="[0-9]{5}(-[0-9]{4})?"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address.country}
                  onChange={(e) => updateForm('address.country', e.target.value)}
                  required
                />
              </div>
            </div>

            <h3 style={{ margin: '2rem 0 1rem' }}>Emergency Contact</h3>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label required">Contact Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.emergency_contact.name}
                  onChange={(e) => updateForm('emergency_contact.name', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label required">Contact Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.emergency_contact.phone}
                  onChange={(e) => updateForm('emergency_contact.phone', e.target.value)}
                  pattern="[0-9]{10,15}"
                  required
                />
              </div>
            </div>

            <div style={{ margin: '2rem 0' }}>
              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="terms"
                  checked={form.terms_accepted}
                  onChange={(e) => updateForm('terms_accepted', e.target.checked)}
                  required
                />
                <label htmlFor="terms" className="form-label required">
                  I accept the terms and conditions
                </label>
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="privacy"
                  checked={form.privacy_accepted}
                  onChange={(e) => updateForm('privacy_accepted', e.target.checked)}
                  required
                />
                <label htmlFor="privacy" className="form-label required">
                  I accept the privacy policy
                </label>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Submitting Registration...' : 'Submit Registration'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}