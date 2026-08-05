import { useNavigate } from 'react-router-dom';
export default function SubmitPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Submit functionality is available on the Vendor Detail page</div>
      <button className="btn btn-primary" onClick={() => navigate('/vendors')}>Go to Vendors</button>
    </div>
  );
}