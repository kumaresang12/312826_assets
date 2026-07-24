import { useState } from 'react';
import { register_guardian, check_email_availability } from '../api-client';
import { RELATIONSHIP_OPTIONS } from '../types';
import type { GuardianRegistrationRequest } from '../types';

export default function DependentsPage() {
  const [form, setForm] = useState<GuardianRegistrationRequest & { confirm_password: string }>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
    dependent: {
      first_name: '',
      last_name: '',
      date_of_birth: '',
      relationship: 'child'
    },
    consent_confirmed: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string>('');
  const [checkingEmail, setCheckingEmail] = useState(false);

  const handleEmailBlur = async () => {
    if (!form.email) return;
    setCheckingEmail(true);
    try {
      const result = await check_email_availability({ email: form.email });
      setEmailStatus(result.available ? 'Email available' : 'Email already registered');
    } catch (err) {
      setEmailStatus('Error checking email');
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }

    if (!form.consent_confirmed) {
      setError('You must confirm consent to register as a guardian');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { confirm_password, ...guardianData } = form;
      await register_guardian(guardianData);
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div>
        <div className="page-header">
          <h1>Guardian Registration Successful</h1>
        </div>

        <div className="card">
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: 'var(--success-color)', marginBottom: '1rem' }}>
              ✓ Registration Complete
            </h2>
            <p>Your guardian account has been created successfully!</p>
            <p>Please check your email for verification instructions.</p>
            <a href="/" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Continue to Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Guardian Registration</h1>
        <p>Register as a guardian with your first dependent</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <h3 style={{ marginBottom: '1rem', color: 'var(--primary-color)' }}>Guardian Information</h3>
          
          <div className="form-group">
            <label>
              First Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Last Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Email <span className="required">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={handleEmailBlur}
              required
              maxLength={255}
            />
            {checkingEmail && <div className="form-success">Checking...</div>}
            {emailStatus && !checkingEmail && (
              <div className={emailStatus.includes('available') ? 'form-success' : 'form-error'}>
                {emailStatus}
              </div>
            )}
          </div>

          <div className="form-group">
            <label>
              Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label>
              Confirm Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
            />
          </div>

          <h3 style={{ margin: '2rem 0 1rem 0', color: 'var(--primary-color)' }}>Dependent Information</h3>

          <div className="form-group">
            <label>
              Dependent First Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.dependent.first_name}
              onChange={(e) => setForm({ 
                ...form, 
                dependent: { ...form.dependent, first_name: e.target.value } 
              })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Dependent Last Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.dependent.last_name}
              onChange={(e) => setForm({ 
                ...form, 
                dependent: { ...form.dependent, last_name: e.target.value } 
              })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Dependent Date of Birth <span className="required">*</span>
            </label>
            <input
              type="date"
              value={form.dependent.date_of_birth}
              onChange={(e) => setForm({ 
                ...form, 
                dependent: { ...form.dependent, date_of_birth: e.target.value } 
              })}
              required
            />
          </div>

          <div className="form-group">
            <label>
              Relationship <span className="required">*</span>
            </label>
            <select
              value={form.dependent.relationship}
              onChange={(e) => setForm({ 
                ...form, 
                dependent: { ...form.dependent, relationship: e.target.value as typeof form.dependent.relationship } 
              })}
              required
            >
              {RELATIONSHIP_OPTIONS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel.charAt(0).toUpperCase() + rel.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                checked={form.consent_confirmed}
                onChange={(e) => setForm({ ...form, consent_confirmed: e.target.checked })}
                required
              />
              <span>
                I confirm that I have consent to register this dependent <span className="required">*</span>
              </span>
            </label>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Registering Guardian...' : 'Register Guardian'}
          </button>
        </form>
      </div>
    </div>
  );
}