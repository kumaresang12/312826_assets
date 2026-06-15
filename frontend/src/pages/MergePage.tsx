import { useNavigate } from 'react-router-dom';

export default function MergePage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Merge Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>← Back to Duplicates</button>
      </div>
      <div className="card">
        <div className="card-body">
          <p>Please use the Duplicates page to merge student records.</p>
        </div>
      </div>
    </div>
  );
}