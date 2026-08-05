import { useNavigate } from 'react-router-dom';

export default function VerifyEmailOtpPage() {
  const navigate = useNavigate();
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
      <h2>Verify Email OTP</h2>
      <p style={{ color: 'var(--gray-500)', marginTop: '1rem' }}>
        This page is part of the onboarding wizard.
      </p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/onboarding')}>
        Go to Onboarding
      </button>
    </div>
  );
}