import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Attendance</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>Back to Attendance</button>
      </div>
      <div className="card">
        <p>Bulk attendance functionality is available in the Mark Attendance modal on the Attendance page.</p>
      </div>
    </div>
  );
}