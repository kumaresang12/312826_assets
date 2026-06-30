import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_registration_session, submit_registration } from '../api-client';
import type { RegistrationSessionResponse } from '../types';
export default function SubmitPage() {
  const navigate = useNavigate();
  const sessionId = sessionStorage.getItem('registration_session_id') || '';
  const [session, setSession] = useState<RegistrationSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_registration_session(sessionId);
        setSession(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sessionId]);
  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const student = await submit_registration(sessionId);
      sessionStorage.setItem('registration_number', student.registration_number);
      sessionStorage.removeItem('registration_session_id');
      sessionStorage.removeItem('registration_email');
      navigate('/register/success');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) {
    return (
      <div className="registration-container">
        <div className="registration-card">
          <div className="registration-body">
            <div className="loading"><div className="spinner" />Loading...</div>
          </div>
        </div>
      </div>
    );
  }
  if (!session) {
    return (
      <div className="registration-container">
        <div className="registration-card">
          <div className="registration-body">
            <p style={{ color: 'var(--danger)' }}>Session not found</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="registration-container">
      <div className="registration-card">
        <div className="registration-header">
          <h1>Review & Submit</h1>
          <p>Please review your information</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step active">✓</div>
          </div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3 className="section-title" style={{ marginTop: 0 }}>Personal Information</h3>
            {session.personal_info && (
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Name</div>
                  <div className="detail-value">{session.personal_info.first_name} {session.personal_info.last_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{session.email}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Date of Birth</div>
                  <div className="detail-value">{session.personal_info.date_of_birth}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  <div className="detail-value">{session.personal_info.phone}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Address</div>
                  <div className="detail-value">{session.personal_info.city}, {session.personal_info.country}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Gender</div>
                  <div className="detail-value">{session.personal_info.gender.replace(/_/g, ' ')}</div>
                </div>
              </div>
            )}
          </div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3 className="section-title" style={{ marginTop: 0 }}>Education</h3>
            {session.education && (
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">School</div>
                  <div className="detail-value">{session.education.school_name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Grade Level</div>
                  <div className="detail-value">{session.education.grade_level.replace(/_/g, ' ')}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Graduation Year</div>
                  <div className="detail-value">{session.education.expected_graduation_year}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Country</div>
                  <div className="detail-value">{session.education.country_of_education}</div>
                </div>
              </div>
            )}
          </div>
          <div className="card">
            <h3 className="section-title" style={{ marginTop: 0 }}>Program Interest</h3>
            {session.program_interest && (
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Programs Selected</div>
                  <div className="detail-value">{session.program_interest.program_ids.length} program(s)</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Start</div>
                  <div className="detail-value">{session.program_interest.intended_start_semester} {session.program_interest.intended_start_year}</div>
                </div>
              </div>
            )}
          </div>
          {error && <div className="form-error" style={{ marginTop: '1rem' }}>{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/register/program-interest')}>Back</button>
            <button type="button" className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}