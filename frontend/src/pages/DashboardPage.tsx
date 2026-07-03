import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_data } from '../api-client';
import type { DashboardData } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const userId = JSON.parse(localStorage.getItem('user') || '{}')?.id;

  useEffect(() => {
    if (!userId) {
      navigate('/login');
      return;
    }
    loadDashboard();
  }, [userId, navigate]);

  const loadDashboard = async () => {
    try {
      const response = await get_dashboard_data(userId);
      setData(response);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = () => {
    navigate('/profile');
  };

  const handleStatClick = (path: string) => {
    navigate(path);
  };

  const handleViewAllCourses = () => {
    navigate('/courses');
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!data) {
    return <div className="empty-state">Dashboard not available</div>;
  }

  return (
    <div>
      <div className="card">
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
          Welcome, {data.user.first_name}!
        </h1>
        <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
          Here's an overview of your academic progress and activities.
        </p>
        
        {!data.user.profile_complete && (
          <div style={{ padding: '1rem', background: 'var(--warning)', color: 'white', borderRadius: 'var(--border-radius)', marginBottom: '1.5rem' }}>
            <p>Your profile is incomplete. Please complete your profile to access all features.</p>
            <button 
              className="btn btn-secondary" 
              onClick={handleCompleteProfile}
              style={{ marginTop: '0.5rem', background: 'white', color: 'var(--warning)' }}
            >
              Complete Profile
            </button>
          </div>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatClick('/courses')}>
          <span className="stat-value">{data.stats.total_courses}</span>
          <span className="stat-label">Total Courses Available</span>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('/my-courses?status=enrolled')}>
          <span className="stat-value">{data.stats.active_enrollments}</span>
          <span className="stat-label">Active Enrollments</span>
        </div>
        <div className="stat-card" onClick={() => handleStatClick('/my-courses?status=completed')}>
          <span className="stat-value">{data.stats.completed_courses}</span>
          <span className="stat-label">Completed Courses</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{data.stats.total_credits}</span>
          <span className="stat-label">Total Credits</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Enrollments</h3>
          </div>
          {data.recent_enrollments.length === 0 ? (
            <div className="empty-state">
              <p>No recent enrollments</p>
              <button className="btn btn-primary" onClick={handleViewAllCourses}>
                Browse Courses
              </button>
            </div>
          ) : (
            <div>
              {data.recent_enrollments.map((enrollment) => (
                <div 
                  key={enrollment.id} 
                  style={{ 
                    padding: '1rem', 
                    border: '1px solid var(--border)', 
                    borderRadius: 'var(--border-radius)', 
                    marginBottom: '1rem',
                    cursor: 'pointer'
                  }}
                  onClick={() => enrollment.course && navigate(`/courses/${enrollment.course.id}`)}
                >
                  <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>
                    {enrollment.course?.title || 'Unknown Course'}
                  </h4>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', margin: 0 }}>
                    {enrollment.course?.course_code} • {enrollment.course?.department}
                  </p>
                  <span className={`status-pill status-${enrollment.status}`} style={{ marginTop: '0.5rem', display: 'inline-block' }}>
                    {enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)}
                  </span>
                </div>
              ))}
              <button className="btn btn-secondary" onClick={handleViewAllCourses} style={{ width: '100%', marginTop: '1rem' }}>
                View All Courses
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Upcoming Deadlines</h3>
          </div>
          {data.upcoming_deadlines.length === 0 ? (
            <div className="empty-state">
              <p>No upcoming deadlines</p>
            </div>
          ) : (
            <div>
              {data.upcoming_deadlines.map((deadline) => (
                <div 
                  key={deadline.id} 
                  style={{ 
                    padding: '1rem', 
                    border: '1px solid var(--border)', 
                    borderRadius: 'var(--border-radius)', 
                    marginBottom: '1rem' 
                  }}
                >
                  <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>{deadline.title}</h4>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', margin: 0 }}>
                    {deadline.course_title}
                  </p>
                  <p style={{ color: 'var(--error)', fontSize: '0.875rem', margin: '0.5rem 0 0 0' }}>
                    Due: {new Date(deadline.due_date).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}