import { useNavigate } from 'react-router-dom';
export default function ReviewPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Document Review</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <p>Document review functionality is available in the Documents page.</p>
          <button className="btn btn-primary" onClick={() => navigate('/documents?status=pending')}>Go to Pending Documents</button>
        </div>
      </div>
    </div>
  );
}