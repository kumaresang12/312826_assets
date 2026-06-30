import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register_user, create_profile, complete_profile } from '../api-client';
import type { RegisterRequest, CreateProfileRequest, CompleteProfileRequest, EducationLevel, LearningPreference } from '../types';
import { EDUCATION_LEVEL_OPTIONS, LEARNING_PREFERENCE_OPTIONS } from '../types';
type Step = 1 | 2 | 3 | 4;
export default function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [step1, setStep1] = useState<RegisterRequest>({ email: '', password: '', confirm_password: '' });
  const [step3, setStep3] = useState<Omit<CreateProfileRequest, 'user_id'>>({
    first_name: '', last_name: '', date_of_birth: '', country: '', phone_number: '', region: ''
  });
  const [step4, setStep4] = useState<CompleteProfileRequest>({
    education_level: 'high_school', field_of_study: '', school_name: '', grade_level: '',
    gpa: null, learning_preferences: [], email_notifications: true, sms_notifications: false,
    marketing_consent: false, terms_accepted: false
  });
  const handleStep1Submit = async () => {
    if (!step1.email || !step1.password || !step1.confirm_password) {
      setError('All fields are required');
      return;
    }
    if (step1.password !== step1.confirm_password) {
      setError('Passwords do not match');
      return;
    }
    if (step1.password.length < 12) {
      setError('Password must be at least 12 characters');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await register_user(step1);
      setUserId(user.id);
      setEmail(step1.email);
      navigate('/verify', { state: { email: step1.email, userId: user.id } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleStep3Submit = async () => {
    if (!step3.first_name || !step3.last_name || !step3.date_of_birth || !step3.country) {
      setError('Please fill in all required fields');
      return;
    }
    if (!userId) {
      setError('User ID not found');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const profile = await create_profile({ ...step3, user_id: userId });
      setProfileId(profile.id);
      setStep(4);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleStep4Submit = async () => {
    if (!step4.education_level || !step4.field_of_study || !step4.terms_accepted) {
      setError('Please fill in all required fields and accept terms');
      return;
    }
    if (!profileId) {
      setError('Profile ID not found');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await complete_profile(profileId, step4);
      navigate('/dashboard');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleLearningPrefChange = (pref: LearningPreference) => {
    const current = step4.learning_preferences || [];
    if (current.includes(pref)) {
      setStep4({ ...step4, learning_preferences: current.filter(p => p !== pref) });
    } else {
      setStep4({ ...step4, learning_preferences: [...current, pref] });
    }
  };
  const renderProgressBar = () => (
    <div className="progress-bar">
      {[1, 2, 3, 4].map(s => (
        <div key={s} className={`progress-step ${step === s ? 'active' : ''} ${step > s ? 'completed' : ''}`}>
          <div className="step-circle">{step > s ? '✓' : s}</div>
          <span className="step-label">
            {s === 1 ? 'Account' : s === 2 ? 'Verify' : s === 3 ? 'Personal' : 'Complete'}
          </span>
        </div>
      ))}
    </div>
  );
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        <div className="auth-logo">
          <h1>Neo Student</h1>
        </div>
        {renderProgressBar()}
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', fontSize: '0.875rem' }}>{error}</div>}
        {step === 1 && (
          <>
            <h2 className="auth-title">Create Account</h2>
            <p className="auth-subtitle">Enter your email and create a password</p>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input type="email" className="form-input" value={step1.email}
                onChange={e => setStep1({ ...step1, email: e.target.value })} placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input type="password" className="form-input" value={step1.password}
                onChange={e => setStep1({ ...step1, password: e.target.value })} placeholder="At least 12 characters" />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input type="password" className="form-input" value={step1.confirm_password}
                onChange={e => setStep1({ ...step1, confirm_password: e.target.value })} placeholder="Confirm your password" />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleStep1Submit} disabled={loading}>
              {loading ? 'Creating...' : 'Next'}
            </button>
            <div className="auth-link">Already have an account? <Link to="/login">Login</Link></div>
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="auth-title">Personal Information</h2>
            <p className="auth-subtitle">Tell us about yourself</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" className="form-input" value={step3.first_name}
                  onChange={e => setStep3({ ...step3, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" className="form-input" value={step3.last_name}
                  onChange={e => setStep3({ ...step3, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input type="date" className="form-input" value={step3.date_of_birth}
                onChange={e => setStep3({ ...step3, date_of_birth: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input type="tel" className="form-input" value={step3.phone_number || ''}
                onChange={e => setStep3({ ...step3, phone_number: e.target.value || null })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Country *</label>
                <input type="text" className="form-input" value={step3.country}
                  onChange={e => setStep3({ ...step3, country: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input type="text" className="form-input" value={step3.region || ''}
                  onChange={e => setStep3({ ...step3, region: e.target.value || null })} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => navigate('/verify', { state: { email, userId } })}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleStep3Submit} disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h2 className="auth-title">Complete Your Profile</h2>
            <p className="auth-subtitle">Education and preferences</p>
            <div className="form-group">
              <label className="form-label">Education Level *</label>
              <select className="form-select" value={step4.education_level}
                onChange={e => setStep4({ ...step4, education_level: e.target.value as EducationLevel })}>
                {EDUCATION_LEVEL_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Field of Study *</label>
              <input type="text" className="form-input" value={step4.field_of_study}
                onChange={e => setStep4({ ...step4, field_of_study: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">School Name</label>
                <input type="text" className="form-input" value={step4.school_name || ''}
                  onChange={e => setStep4({ ...step4, school_name: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level</label>
                <input type="text" className="form-input" value={step4.grade_level || ''}
                  onChange={e => setStep4({ ...step4, grade_level: e.target.value || null })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">GPA (0-5)</label>
              <input type="number" className="form-input" min="0" max="5" step="0.01" value={step4.gpa ?? ''}
                onChange={e => setStep4({ ...step4, gpa: e.target.value ? Number(e.target.value) : null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Learning Preferences</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
                {LEARNING_PREFERENCE_OPTIONS.map(pref => (
                  <label key={pref} className="form-checkbox">
                    <input type="checkbox" checked={step4.learning_preferences?.includes(pref) || false}
                      onChange={() => handleLearningPrefChange(pref)} />
                    {pref.charAt(0).toUpperCase() + pref.slice(1)}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label className="form-label">Notifications</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                <label className="form-checkbox">
                  <input type="checkbox" checked={step4.email_notifications}
                    onChange={e => setStep4({ ...step4, email_notifications: e.target.checked })} />
                  Email notifications
                </label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={step4.sms_notifications}
                    onChange={e => setStep4({ ...step4, sms_notifications: e.target.checked })} />
                  SMS notifications
                </label>
                <label className="form-checkbox">
                  <input type="checkbox" checked={step4.marketing_consent}
                    onChange={e => setStep4({ ...step4, marketing_consent: e.target.checked })} />
                  Marketing communications
                </label>
              </div>
            </div>
            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label className="form-checkbox">
                <input type="checkbox" checked={step4.terms_accepted}
                  onChange={e => setStep4({ ...step4, terms_accepted: e.target.checked })} />
                I accept the Terms and Conditions *
              </label>
            </div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(3)}>Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleStep4Submit} disabled={loading}>
                {loading ? 'Completing...' : 'Complete Registration'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}