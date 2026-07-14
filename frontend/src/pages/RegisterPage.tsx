import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register_user, get_programs } from '../api-client';
import type { UserRegistrationRequest, ProgramResponse } from '../types';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<UserRegistrationRequest & { confirm_password: string; terms_accepted: boolean }>({
    email: '',
    password: '',
    confirm_password: '',
    full_name: '',
    date_of_birth: '',
    phone_number: null,
    program_interest: null,
    terms_accepted: false
  });
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [programsLoaded, setProgramsLoaded] = useState(false);

  const loadPrograms = async () => {
    if (programsLoaded) return;
    try {
      const data = await get_programs();
      setPrograms(data);
      setProgramsLoaded(true);
    } catch (e) {
      console.error('Failed to load programs:', e);
    }
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birth = new Date(dateOfBirth);
    const age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      return age - 1 >= 18;
    }
    return age >= 18;
  };

  const getPasswordStrength = (password: string) => {
    if (password.length < 8) return { strength: 'weak', color: 'var(--danger)' };
    if (password.length < 12) return { strength: 'medium', color: 'var(--warning)' };
    return { strength: 'strong', color: 'var(--success)' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    
    if (form.password.length < 12) {
      setError('Password must be at least 12 characters long');
      return;
    }
    
    if (!validateAge(form.date_of_birth)) {
      setError('You must be at least 18 years old to register');
      return;
    }
    
    if (!form.terms_accepted) {
      setError('You must accept the terms and conditions');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const registrationData: UserRegistrationRequest = {
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        date_of_birth: form.date_of_birth,
        phone_number: form.phone_number || null,
        program_interest: form.program_interest || null
      };
      
      await register_user(registrationData);
      navigate('/verify-email');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(form.password);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">Join our student community today</p>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ color: 'var(--danger)', marginBottom: '16px', textAlign: 'center' }}>
              {error}
            </div>
          )}
          
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              className={`form-input ${form.email && !validateEmail(form.email) ? 'error' : ''}`}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            {form.email && !validateEmail(form.email) && (
              <div className="form-error">Please enter a valid email address</div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label">Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={12}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer'
                }}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {form.password && (
              <div style={{ marginTop: '4px', fontSize: '12px', color: passwordStrength.color }}>
                Strength: {passwordStrength.strength}
              </div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label">Confirm Password *</label>
            <input
              type="password"
              className={`form-input ${form.confirm_password && form.password !== form.confirm_password ? 'error' : ''}`}
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
            />
            {form.confirm_password && form.password !== form.confirm_password && (
              <div className="form-error">Passwords do not match</div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
              minLength={2}
              maxLength={100}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Date of Birth *</label>
            <input
              type="date"
              className={`form-input ${form.date_of_birth && !validateAge(form.date_of_birth) ? 'error' : ''}`}
              value={form.date_of_birth}
              onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              required
            />
            {form.date_of_birth && !validateAge(form.date_of_birth) && (
              <div className="form-error">You must be at least 18 years old</div>
            )}
          </div>
          
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              className="form-input"
              value={form.phone_number || ''}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value || null })}
              maxLength={20}
              placeholder="+1 (555) 123-4567"
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Program Interest</label>
            <select
              className="form-select"
              value={form.program_interest || ''}
              onChange={(e) => setForm({ ...form, program_interest: e.target.value || null })}
              onFocus={loadPrograms}
            >
              <option value="">Select a program</option>
              {programs.map(program => (
                <option key={program.id} value={program.id}>
                  {program.name} ({program.category})
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                className="form-checkbox"
                checked={form.terms_accepted}
                onChange={(e) => setForm({ ...form, terms_accepted: e.target.checked })}
                required
              />
              I accept the terms and conditions *
            </label>
          </div>
          
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: '16px' }}
            disabled={loading || !form.terms_accepted}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        
        <div style={{ textAlign: 'center' }}>
          <p>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="auth-link"
              style={{ border: 'none', background: 'none', cursor: 'pointer' }}
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}