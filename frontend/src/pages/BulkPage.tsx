import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Attendance</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>← Back to Attendance</button>
      </div>
      <div className="card">
        <p style={{ color: 'var(--text-secondary)' }}>
          Bulk attendance recording is available through the Attendance page. Click the "Bulk Attendance" button to record attendance for an entire class at once.
        </p>
      </div>
    </div>
  );
}