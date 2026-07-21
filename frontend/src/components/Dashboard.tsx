import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  ChevronRight,
  Plus
} from 'lucide-react';
import { getClasses } from '../api-client';
import type { ClassWithStats } from '../types';

export default function Dashboard() {
  const [classes, setClasses] = useState<ClassWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const data = await getClasses();
      setClasses(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  // Calculate overall stats
  const totalStudents = classes.reduce((sum, c) => sum + c.student_count, 0);
  const totalMarked = classes.reduce((sum, c) => sum + c.today_marked, 0);
  const totalToMark = classes.reduce((sum, c) => sum + c.today_total, 0);
  const classesWithData = classes.filter(c => c.today_attendance_rate !== null);
  const overallRate = classesWithData.length > 0
    ? classesWithData.reduce((sum, c) => sum + (c.today_attendance_rate || 0), 0) / classesWithData.length
    : null;

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">{formatDate()}</p>
          </div>
        </header>
        <div className="page-content">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span className="loading-text">Loading dashboard...</span>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">{formatDate()}</p>
          </div>
        </header>
        <div className="page-content">
          <div className="alert alert-danger">
            <AlertTriangle size={20} />
            <div>{error}</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">{formatDate()}</p>
        </div>
        <div className="page-header-right">
          <Link to="/classes" className="btn btn-primary">
            <Plus size={16} />
            Add Class
          </Link>
        </div>
      </header>

      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Users size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{totalStudents}</div>
              <div className="stat-label">Total Students</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-success">
              <CheckCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">
                {overallRate !== null ? `${overallRate.toFixed(1)}%` : '—'}
              </div>
              <div className="stat-label">Today's Attendance</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-warning">
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{totalMarked}/{totalToMark}</div>
              <div className="stat-label">Students Marked</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Users size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{classes.length}</div>
              <div className="stat-label">Active Classes</div>
            </div>
          </div>
        </div>

        {/* Classes Grid */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Your Classes</h2>
            <Link to="/attendance" className="btn btn-secondary btn-sm">
              Take Attendance
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {classes.length === 0 ? (
              <div className="empty-state">
                <Users className="empty-state-icon" />
                <h3 className="empty-state-title">No classes yet</h3>
                <p className="empty-state-description">
                  Create your first class to start tracking attendance.
                </p>
                <Link to="/classes" className="btn btn-primary">
                  <Plus size={16} />
                  Create Class
                </Link>
              </div>
            ) : (
              <div className="class-grid" style={{ padding: 'var(--spacing-5)' }}>
                {classes.map((cls) => (
                  <div key={cls.id} className="class-card">
                    <div className="class-card-header">
                      <h3 className="class-card-title">{cls.name}</h3>
                      {cls.subject && (
                        <p className="class-card-subtitle">{cls.subject}</p>
                      )}
                    </div>
                    <div className="class-card-body">
                      <div className="class-card-stats">
                        <div className="class-card-stat">
                          <div className="class-card-stat-value">{cls.student_count}</div>
                          <div className="class-card-stat-label">Students</div>
                        </div>
                        <div className="class-card-stat">
                          <div className="class-card-stat-value">
                            {cls.today_attendance_rate !== null 
                              ? `${cls.today_attendance_rate.toFixed(0)}%`
                              : '—'
                            }
                          </div>
                          <div className="class-card-stat-label">Today</div>
                        </div>
                        <div className="class-card-stat">
                          <div className="class-card-stat-value">
                            {cls.today_marked}/{cls.today_total}
                          </div>
                          <div className="class-card-stat-label">Marked</div>
                        </div>
                      </div>
                      <div className="class-card-progress">
                        <div 
                          className="class-card-progress-bar"
                          style={{ 
                            width: cls.today_total > 0 
                              ? `${(cls.today_marked / cls.today_total) * 100}%` 
                              : '0%' 
                          }}
                        />
                      </div>
                    </div>
                    <div className="class-card-footer">
                      <Link 
                        to={`/attendance/${cls.id}`} 
                        className="btn btn-primary btn-sm"
                      >
                        Take Attendance
                      </Link>
                      <Link 
                        to={`/reports/${cls.id}`} 
                        className="btn btn-ghost btn-sm"
                      >
                        View Reports
                        <ChevronRight size={16} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
