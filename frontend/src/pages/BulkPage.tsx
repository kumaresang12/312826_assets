import React from 'react';
import { useNavigate } from 'react-router-dom';
const BulkPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Attendance</h1>
          <p className="page-subtitle">Access bulk attendance from the Attendance page</p>
        </div>
      </div>
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3 className="empty-title">Bulk Attendance Entry</h3>
          <p className="empty-text">Use the "Bulk Entry" button on the Attendance page to record attendance for multiple students at once.</p>
          <button className="btn btn-primary" onClick={() => navigate('/attendance')}>Go to Attendance</button>
        </div>
      </div>
    </div>
  );
};
export default BulkPage;