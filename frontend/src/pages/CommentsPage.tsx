import { useNavigate } from 'react-router-dom';
export default function CommentsPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <p>Comments are managed within individual request details.</p>
      <button className="btn btn-primary" onClick={() => navigate('/requests')}>Go to All Requests</button>
    </div>
  );
}