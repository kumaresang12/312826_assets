import React from 'react';
import { useNavigate } from 'react-router-dom';
function EnrollmentsPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Enrollments</h1>
          <p className="page-subtitle">Manage course enrollments from individual course pages</p>
        </div>
      </div>
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: '60px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>📚</div>
          <h2 style={{ marginBottom: '8px' }}>Manage Enrollments</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            To enroll or unenroll students, navigate to a specific course and manage enrollments there.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/courses')}>Go to Courses</button>
        </div>
      </div>
    </div>
  );
}
export default EnrollmentsPage;