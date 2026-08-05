import { useLocation, useNavigate } from 'react-router-dom';

export default function CompletePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const customerId = (location.state as { customerId?: string })?.customerId || 'N/A';

  return (
    <div className="wizard-container">
      <div className="card success-container">
        <div className="success-icon">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="success-title">Registration Complete!</h1>
        <p className="success-message">
          Your account has been successfully created. A welcome email and SMS have been sent to you.
        </p>
        <div className="customer-id-box">
          <div className="customer-id-label">Your Customer ID</div>
          <div className="customer-id-value">{customerId}</div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/customers')}>
          Go to Customers
        </button>
      </div>
    </div>
  );
}