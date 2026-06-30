import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { update_personal_info } from '../api-client';
import type { PersonalInfoRequest, Gender } from '../types';
import { GENDER_OPTIONS } from '../types';
const COUNTRIES = ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'IN', 'CN', 'JP', 'BR', 'MX', 'NG', 'ZA', 'AE', 'SG'];
export default function PersonalInfoPage() {
  const navigate = useNavigate();
  const sessionId = sessionStorage.getItem('registration_session_id') || '';
  const [form, setForm] = useState<PersonalInfoRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'prefer_not_to_say',
    phone: '',
    street_address: '',
    city: '',
    state_province: '',
    postal_code: '',
    country: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleChange = (field: keyof PersonalInfoRequest, value: string) => {
    if (field === 'gender') {
      setForm(prev => ({ ...prev, [field]: value as Gender }));
    } else {
      setForm(prev => ({ ...prev, [field]: value }));
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.date_of_birth || !form.phone || !form.street_address || !form.city || !form.state_province || !form.postal_code || !form.country) {
      setError('Please fill in all required fields');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await update_personal_info(sessionId, form);
      navigate('/register/education');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="registration-container">
      <div className="registration-card">
        <div className="registration-header">
          <h1>Personal Information</h1>
          <p>Tell us about yourself</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step active">3</div>
            <div className="step-connector" />
            <div className="step disabled">4</div>
            <div className="step-connector" />
            <div className="step disabled">5</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input type="text" className="form-input" value={form.first_name} onChange={e => handleChange('first_name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input type="text" className="form-input" value={form.last_name} onChange={e => handleChange('last_name', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Middle Name</label>
                <input type="text" className="form-input" value={form.middle_name || ''} onChange={e => handleChange('middle_name', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Name</label>
                <input type="text" className="form-input" value={form.preferred_name || ''} onChange={e => handleChange('preferred_name', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input type="date" className="form-input" value={form.date_of_birth} onChange={e => handleChange('date_of_birth', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Gender *</label>
                <select className="form-select" value={form.gender} onChange={e => handleChange('gender', e.target.value)}>
                  {GENDER_OPTIONS.map(g => (
                    <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input type="tel" className="form-input" value={form.phone} onChange={e => handleChange('phone', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Alternative Phone</label>
                <input type="tel" className="form-input" value={form.alternative_phone || ''} onChange={e => handleChange('alternative_phone', e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Street Address *</label>
              <input type="text" className="form-input" value={form.street_address} onChange={e => handleChange('street_address', e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input type="text" className="form-input" value={form.city} onChange={e => handleChange('city', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">State/Province *</label>
                <input type="text" className="form-input" value={form.state_province} onChange={e => handleChange('state_province', e.target.value)} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Postal Code *</label>
                <input type="text" className="form-input" value={form.postal_code} onChange={e => handleChange('postal_code', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Country *</label>
                <select className="form-select" value={form.country} onChange={e => handleChange('country', e.target.value)}>
                  <option value="">Select country</option>
                  {COUNTRIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/register/verify')}>Back</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}