import { Link } from 'react-router-dom';
export default function RegistrationsPage() {
  const registrationNumber = sessionStorage.getItem('registration_number') || 'N/A';
  return (
    <div className="registration-container">
      <div className="registration-card">
        <div className="registration-body">
          <div className="success-container">
            <div className="success-icon">✓</div>
            <h1 className="success-title">Registration Successful!</h1>
            <p className="success-message">Your application has been submitted successfully. Please save your registration number for future reference.</p>
            <div className="reg-number">{registrationNumber}</div>
            <p style={{ marginTop: '1.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              You will receive a confirmation email shortly with further instructions.
            </p>
            <div style={{ marginTop: '2rem' }}>
              <Link to="/register" className="btn btn-primary">Start New Registration</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}