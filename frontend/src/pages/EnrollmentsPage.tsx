import React from 'react';
import { useNavigate } from 'react-router-dom';
const EnrollmentsPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Enrollments</h1>
          <p className="page-subtitle">Manage enrollments from course detail pages</p>
        </div>
      </div>
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3 className="empty-title">Enrollments are managed per course</h3>
          <p className="empty-text">Navigate to a course detail page to view and manage enrollments.</p>
          <button className="btn btn-primary" onClick={() => navigate('/courses')}>Go to Courses</button>
        </div>
      </div>
    </div>
  );
};
export default EnrollmentsPage;