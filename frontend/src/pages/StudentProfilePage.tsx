import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Calendar, Mail, Phone, MapPin } from 'lucide-react';
import { getStudent, getAttendanceHistory } from '../api-client';
import { Student, Attendance } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useNotification();

  const [student, setStudent] = useState<Student | null>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStudent();
    loadAttendance();
  }, [id]);

  const loadStudent = async () => {
    try {
      const data = await getStudent(id!);
      setStudent(data);
    } catch (error) {
      showToast('error', 'Failed to load student');
      navigate('/students');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAttendance = async () => {
    try {
      const data = await getAttendanceHistory({ student_id: id });
      setAttendanceHistory(data.slice(0, 10));
    } catch (error) {
      console.error('Failed to load attendance:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="empty-state">
        <h3>Student not found</h3>
        <Link to="/students" className="btn btn-primary">
          Back to Students
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <button onClick={() => navigate('/students')} className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={18} />
          Back to Students
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <div className="avatar avatar-lg" style={{ fontSize: 'var(--font-size-2xl)' }}>
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="page-title" style={{ marginBottom: 0 }}>{student.name}</h1>
              <p className="page-subtitle" style={{ marginTop: 'var(--space-1)' }}>
                {student.class_name} - Section {student.section} • {student.admission_number}
              </p>
            </div>
          </div>
          <Link to={`/students/${id}/edit`} className="btn btn-primary">
            <Edit size={18} />
            Edit Profile
          </Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 'var(--space-6)' }}>
        {/* Left Column - Student Info */}
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-header">
              <h3 className="card-title">Student Information</h3>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <Calendar size={18} style={{ color: 'var(--color-text-muted)' }} />
                  <div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Date of Birth</div>
                    <div>{student.date_of_birth}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <span style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                    {student.gender === 'male' ? '♂' : student.gender === 'female' ? '♀' : '⚧'}
                  </span>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Gender</div>
                    <div style={{ textTransform: 'capitalize' }}>{student.gender}</div>
                  </div>
                </div>
                <div>
                  <span className={`badge badge-${student.status === 'active' ? 'success' : 'gray'}`}>
                    {student.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Parent/Guardian</h3>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <div>
                  <div style={{ fontWeight: 'var(--font-weight-medium)' }}>{student.parent_name}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <Mail size={16} style={{ color: 'var(--color-text-muted)' }} />
                  <a href={`mailto:${student.parent_email}`} style={{ color: 'var(--color-primary-600)' }}>
                    {student.parent_email}
                  </a>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <Phone size={16} style={{ color: 'var(--color-text-muted)' }} />
                  <span>{student.parent_phone}</span>
                </div>
                {student.address && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                    <MapPin size={16} style={{ color: 'var(--color-text-muted)', marginTop: '2px' }} />
                    <span>{student.address}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Attendance */}
        <div>
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-header">
              <h3 className="card-title">Attendance Overview</h3>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
                <div style={{ textAlign: 'center', padding: 'var(--space-4)', backgroundColor: 'var(--color-success-50)', borderRadius: 'var(--radius-lg)' }}>
                  <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-success-600)' }}>
                    {student.attendance_percentage}%
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-success-700)' }}>Overall</div>
                </div>
                <div style={{ textAlign: 'center', padding: 'var(--space-4)', backgroundColor: 'var(--color-primary-50)', borderRadius: 'var(--radius-lg)' }}>
                  <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary-600)' }}>
                    45
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary-700)' }}>Days Present</div>
                </div>
                <div style={{ textAlign: 'center', padding: 'var(--space-4)', backgroundColor: 'var(--color-error-50)', borderRadius: 'var(--radius-lg)' }}>
                  <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-error-600)' }}>
                    3
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-error-700)' }}>Days Absent</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Attendance</h3>
              <Link to={`/reports/student/${id}`} className="btn btn-ghost btn-sm">
                View Full Report
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {attendanceHistory.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                  <p>No attendance records yet</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Subject</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceHistory.map((record) => (
                        <tr key={record.id}>
                          <td>{record.date}</td>
                          <td>{record.subject_name}</td>
                          <td>
                            {record.entries.filter((e) => e.student_id === id).map((e) => (
                              <span
                                key={e.student_id}
                                className={`badge badge-${
                                  e.status === 'present' ? 'success' :
                                  e.status === 'absent' ? 'danger' :
                                  e.status === 'late' ? 'warning' : 'gray'
                                }`}
                              >
                                {e.status}
                              </span>
                            ))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
