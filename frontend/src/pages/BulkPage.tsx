import React from 'react';
import { useNavigate } from 'react-router-dom';
function BulkPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Attendance</h1>
          <p className="page-subtitle">Record attendance for multiple students at once</p>
        </div>
      </div>
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>📋</div>
          <h2 style={{ marginBottom: '8px' }}>Bulk Attendance Recording</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Access bulk attendance recording from the Attendance page or from a specific course's detail page.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/attendance')}>Go to Attendance</button>
        </div>
      </div>
    </div>
  );
}
export default BulkPage;