import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, CheckCircle, Clock, FileText } from 'lucide-react';
import { getMyClassrooms } from '../api-client';
import type { ClassroomWithStatus } from '../types';

export default function DashboardPage() {
  const [classrooms, setClassrooms] = useState<ClassroomWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchClassrooms = async () => {
      try {
        const data = await getMyClassrooms();
        setClassrooms(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load classrooms');
      } finally {
        setLoading(false);
      }
    };

    fetchClassrooms();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETE':
        return (
          <span className="badge badge-success">
            <CheckCircle size={12} style={{ marginRight: '4px' }} />
            Complete
          </span>
        );
      case 'DRAFT':
        return (
          <span className="badge badge-warning">
            <FileText size={12} style={{ marginRight: '4px' }} />
            Draft
          </span>
        );
      default:
        return (
          <span className="badge badge-neutral">
            <Clock size={12} style={{ marginRight: '4px' }} />
            Pending
          </span>
        );
    }
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Error Loading Classrooms</div>
        <p className="empty-state-description">{error}</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <div>
            <h1 className="page-title">My Classrooms</h1>
            <p className="page-subtitle">{today}</p>
          </div>
        </div>
      </div>

      <div className="page-body">
        {classrooms.length === 0 ? (
          <div className="empty-state">
            <Users size={64} className="empty-state-icon" />
            <div className="empty-state-title">No Classrooms Assigned</div>
            <p className="empty-state-description">
              You don't have any classrooms assigned to you yet. Please contact your administrator.
            </p>
          </div>
        ) : (
          <div className="classroom-grid">
            {classrooms.map((classroom) => (
              <Link
                key={classroom.id}
                to={`/classrooms/${classroom.id}/attendance`}
                className="classroom-card"
              >
                <div className="classroom-card-header">
                  <div>
                    <h3 className="classroom-card-name">{classroom.name}</h3>
                    <p className="classroom-card-grade">
                      Grade {classroom.gradeLevel} • {classroom.academicYear}
                    </p>
                  </div>
                  {getStatusBadge(classroom.attendanceStatus)}
                </div>
                <div className="classroom-card-stats">
                  <div className="classroom-stat">
                    <span className="classroom-stat-value">{classroom.studentCount}</span>
                    <span className="classroom-stat-label">Students</span>
                  </div>
                  <div className="classroom-stat">
                    <span className="classroom-stat-value">
                      {classroom.attendanceStatus === 'COMPLETE' ? '✓' : '-'}
                    </span>
                    <span className="classroom-stat-label">Today's Attendance</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
