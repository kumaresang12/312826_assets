import { useLocation, useNavigate } from 'react-router-dom';
import type { StudentProfileResponse } from '../types';
export default function SuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const profile = (location.state as { profile?: StudentProfileResponse })?.profile;
  if (!profile) {
    return (
      <div className="card">
        <div className="empty-state">
          <p>No registration data found.</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/')}>
            Go to Registration
          </button>
        </div>
      </div>
    );
  }
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  return (
    <div>
      <div className="success-banner">
        <div className="success-icon">
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className="success-text">
          <h3>Registration Successful!</h3>
          <p>{profile.confirmation_message || 'Your student profile has been submitted successfully.'}</p>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Submitted Information</h3>
        </div>
        <div className="summary-grid">
          <div className="summary-item">
            <span className="summary-label">Full Name</span>
            <span className="summary-value">{profile.full_name}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Email</span>
            <span className="summary-value">{profile.email}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Phone</span>
            <span className="summary-value">{profile.phone}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Date of Birth</span>
            <span className="summary-value">{formatDate(profile.date_of_birth)}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Street Address</span>
            <span className="summary-value">{profile.street_address}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">City</span>
            <span className="summary-value">{profile.city}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">State/Province</span>
            <span className="summary-value">{profile.state_province}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Postal Code</span>
            <span className="summary-value">{profile.postal_code}</span>
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Submit Another Registration
          </button>
        </div>
      </div>
    </div>
  );
}