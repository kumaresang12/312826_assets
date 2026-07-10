import { useState } from 'react'
import { recommend_programs } from '../api-client'
import type { RecommendationRequest, RecommendationResponse } from '../types'

export default function RecommendPage() {
  const [form, setForm] = useState<RecommendationRequest>({
    interests: [],
    education_level: 'high_school'
  });
  const [interestInput, setInterestInput] = useState('');
  const [recommendations, setRecommendations] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const addInterest = () => {
    if (interestInput.trim() && !form.interests.includes(interestInput.trim())) {
      setForm({
        ...form,
        interests: [...form.interests, interestInput.trim()]
      });
      setInterestInput('');
    }
  };

  const removeInterest = (interest: string) => {
    setForm({
      ...form,
      interests: form.interests.filter(i => i !== interest)
    });
  };

  const handleRecommend = async () => {
    if (form.interests.length === 0) {
      setToast('Please add at least one interest');
      return;
    }

    try {
      setLoading(true);
      const response = await recommend_programs(form);
      setRecommendations(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({
      interests: [],
      education_level: 'high_school'
    });
    setRecommendations(null);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Program Recommendations</h1>
        <p className="page-description">Get personalized program recommendations based on your profile</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Profile</h2>
        </div>
        <div className="card-content">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Education Level *</label>
              <select
                className="form-select"
                value={form.education_level}
                onChange={(e) => setForm({ ...form, education_level: e.target.value as any })}
              >
                <option value="high_school">High School</option>
                <option value="bachelors">Bachelor's Degree</option>
                <option value="masters">Master's Degree</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Years of Experience</label>
              <input
                type="number"
                min="0"
                className="form-input"
                value={form.experience_years || ''}
                onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) || undefined })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Career Goals</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Describe your career aspirations..."
                value={form.career_goals || ''}
                onChange={(e) => setForm({ ...form, career_goals: e.target.value })}
                maxLength={200}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Interests *</label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Add an interest..."
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addInterest()}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addInterest}
                >
                  Add
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {form.interests.map(interest => (
                  <span
                    key={interest}
                    style={{
                      background: 'var(--primary)',
                      color: 'white',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
                    onClick={() => removeInterest(interest)}
                  >
                    {interest} ×
                  </span>
                ))}
              </div>
            </div>
            <div className="form-group">
              <button
                className="btn btn-primary"
                onClick={handleRecommend}
                disabled={loading || form.interests.length === 0}
              >
                {loading ? 'Getting Recommendations...' : 'Get Recommendations'}
              </button>
              {recommendations && (
                <button
                  className="btn btn-secondary"
                  onClick={handleReset}
                  style={{ marginLeft: '1rem' }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {recommendations && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recommended Programs</h2>
          </div>
          <div className="card-content">
            {recommendations.recommendations.length === 0 ? (
              <p style={{ color: 'var(--gray-600)' }}>No matching programs found for your profile.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recommendations.recommendations.map((rec, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '1rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px',
                      background: 'var(--gray-50)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
                      <h3 style={{ margin: 0, color: 'var(--gray-900)' }}>{rec.program.name}</h3>
                      <span
                        style={{
                          background: rec.match_score >= 80 ? 'var(--success)' : rec.match_score >= 60 ? 'var(--warning)' : 'var(--secondary)',
                          color: 'white',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: '600'
                        }}
                      >
                        {rec.match_score}% Match
                      </span>
                    </div>
                    <p style={{ margin: '0 0 0.5rem 0', color: 'var(--gray-600)' }}>
                      {rec.program.description || 'No description available'}
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                      <span className={`category-badge category-${rec.program.category}`}>
                        {rec.program.category}
                      </span>
                      <span>Duration: {rec.program.duration_months} months</span>
                      <span>Tuition: ${rec.program.tuition_amount.toLocaleString()}</span>
                    </div>
                    <div>
                      <strong style={{ fontSize: '0.875rem', color: 'var(--gray-700)' }}>Match Reasons:</strong>
                      <ul style={{ margin: '0.25rem 0 0 1rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                        {rec.match_reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}