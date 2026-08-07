import { useNavigate } from 'react-router-dom';
export default function ValidatePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Validate Page</h1></div>
      <p>Please use the Documents page to validate documents.</p>
      <button className="btn btn-primary" onClick={() => navigate('/documents')}>Go to Documents</button>
    </div>
  );
}