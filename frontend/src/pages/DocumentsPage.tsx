import { useNavigate } from 'react-router-dom';
export default function DocumentsPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Documents are managed within each Vendor's detail page</div>
      <button className="btn btn-primary" onClick={() => navigate('/vendors')}>Go to Vendors</button>
    </div>
  );
}