import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Operations</h1>
          <p className="page-subtitle">Perform bulk attendance recording</p>
        </div>
      </div>
      <div className="card">
        <p style={{ marginBottom: 20 }}>
          For bulk attendance recording, please use the Attendance page.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/attendance')}>
          Go to Attendance
        </button>
      </div>
    </div>
  );
}