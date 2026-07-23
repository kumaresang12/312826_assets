import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, AlertTriangle, ChevronRight } from 'lucide-react';
import { getTeacherClasses } from '../api-client';
import type { Class } from '../types';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await getTeacherClasses();
      setClasses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const handleClassSelect = (classId: string) => {
    navigate(`/teacher/attendance/${classId}`);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <AlertTriangle size={20} />
        {error}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Classes</h1>
        <p className="page-subtitle">Select a class to mark today's attendance</p>
      </div>

      <div className="page-content">
        {classes.length === 0 ? (
          <div className="empty-state">
            <BookOpen className="empty-state-icon" />
            <h3 className="empty-state-title">No Classes Assigned</h3>
            <p className="empty-state-text">
              You don't have any classes assigned yet. Contact your administrator.
            </p>
          </div>
        ) : (
          <div className="class-grid">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="class-card"
                onClick={() => handleClassSelect(cls.id)}
              >
                <div className="class-card-header">
                  <div>
                    <h3 className="class-card-title">{cls.name}</h3>
                    <p className="class-card-grade">{cls.grade_level}</p>
                  </div>
                  <div className="class-card-icon">
                    <BookOpen size={24} />
                  </div>
                </div>
                <div className="class-card-stats">
                  <div className="class-stat">
                    <div className="class-stat-value">{cls.student_count || 0}</div>
                    <div className="class-stat-label">Students</div>
                  </div>
                  <div className="class-stat">
                    <div className="class-stat-value">{cls.academic_year}</div>
                    <div className="class-stat-label">Year</div>
                  </div>
                </div>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'flex-end', 
                  marginTop: 'var(--spacing-4)',
                  color: 'var(--color-primary-600)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 'var(--font-weight-medium)'
                }}>
                  Mark Attendance <ChevronRight size={16} style={{ marginLeft: '4px' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
