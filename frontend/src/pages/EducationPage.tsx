import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { update_education } from '../api-client';
import type { EducationRequest, GradeLevel } from '../types';
import { GRADE_LEVEL_OPTIONS } from '../types';
const COUNTRIES = ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'IN', 'CN', 'JP', 'BR', 'MX', 'NG', 'ZA', 'AE', 'SG'];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 17 }, (_, i) => currentYear + i);
export default function EducationPage() {
  const navigate = useNavigate();
  const sessionId = sessionStorage.getItem('registration_session_id') || '';
  const [form, setForm] = useState<EducationRequest>({
    school_name: '',
    grade_level: 'grade_12',
    expected_graduation_year: currentYear + 1,
    country_of_education: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleChange = (field: keyof EducationRequest, value: string | number) => {
    if (field === 'grade_level') {
      setForm(prev => ({ ...prev, [field]: value as GradeLevel }));
    } else if (field === 'expected_graduation_year') {
      setForm(prev => ({ ...prev, [field]: Number(value) }));
    } else {
      setForm(prev => ({ ...prev, [field]: value }));
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.school_name || !form.country_of_education) {
      setError('Please fill in all required fields');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await update_education(sessionId, form);
      navigate('/register/program-interest');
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
          <h1>Educational Background</h1>
          <p>Tell us about your education</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step active">4</div>
            <div className="step-connector" />
            <div className="step disabled">5</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">School/Institution Name *</label>
              <input type="text" className="form-input" value={form.school_name} onChange={e => handleChange('school_name', e.target.value)} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Grade Level *</label>
                <select className="form-select" value={form.grade_level} onChange={e => handleChange('grade_level', e.target.value)}>
                  {GRADE_LEVEL_OPTIONS.map(g => (
                    <option key={g} value={g}>{g.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Expected Graduation Year *</label>
                <select className="form-select" value={form.expected_graduation_year} onChange={e => handleChange('expected_graduation_year', e.target.value)}>
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Country of Education *</label>
              <select className="form-select" value={form.country_of_education} onChange={e => handleChange('country_of_education', e.target.value)}>
                <option value="">Select country</option>
                {COUNTRIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Board/Curriculum</label>
                <input type="text" className="form-input" value={form.board_curriculum || ''} onChange={e => handleChange('board_curriculum', e.target.value)} placeholder="e.g., IB, A-Levels, AP" />
              </div>
              <div className="form-group">
                <label className="form-label">GPA</label>
                <input type="text" className="form-input" value={form.gpa || ''} onChange={e => handleChange('gpa', e.target.value)} placeholder="e.g., 3.8/4.0" />
              </div>
            </div>
            {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/register/personal-info')}>Back</button>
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