import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_course_roster } from '../api-client';
import type { CourseRosterResponse } from '../types';
export default function RosterPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [roster, setRoster] = useState<CourseRosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        setRoster(await get_course_roster(id));
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading-container"><div className="loading-spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p></div>;
  if (!roster) return null;
  return (
    <>
      <div className="topbar">
        <div>
          <h1 className="page-title">Course Roster</h1>
          <p className="page-subtitle">{roster.course.course_code} - {roster.course.course_name}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(`/courses/${id}`)}>Back to Course</button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Enrolled Students ({roster.total_students})</h3>
        </div>
        {roster.students.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👤</div>
            <div className="empty-title">No students enrolled</div>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>ID</th>
                  <th>Status</th>
                  <th>Enrolled At</th>
                </tr>
              </thead>
              <tbody>
                {roster.students.map(s => (
                  <tr key={s.enrollment_id} onClick={() => navigate(`/students/${s.student.id}`)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div className="user-cell">
                        <div className="avatar">{s.student.first_name[0]}{s.student.last_name[0]}</div>
                        <div className="user-info">
                          <div className="user-name">{s.student.full_name}</div>
                          <div className="user-email">{s.student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{s.student.student_id_number}</td>
                    <td><span className={`badge ${s.enrollment_status === 'enrolled' ? 'badge-success' : 'badge-neutral'}`}>{s.enrollment_status}</span></td>
                    <td>{new Date(s.enrolled_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}