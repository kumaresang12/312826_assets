import { useNavigate } from 'react-router-dom';
export default function VerifyKycPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>KYC verification is handled in the Customer Detail page.</p>
      <button className="btn btn-primary" onClick={() => navigate('/customers')}>Go to Customers</button>
    </div>
  );
}