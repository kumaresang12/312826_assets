import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Edit, ArrowLeft, Mail, Phone, MapPin, Calendar, User } from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import { Card, CardHeader } from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import type { Student, AttendanceRecord } from '../../types';

export default function StudentProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const [studentData, attendanceData] = await Promise.all([
          apiClient.getStudent(id),
          apiClient.getAttendanceHistory({ student_id: id }),
        ]);
        setStudent(studentData);
        setAttendance(attendanceData);
      } catch (err) {
        setError('Failed to load student profile');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading student profile...</span>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="empty-state">
        <h3 className="empty-state-title">Student Not Found</h3>
        <p className="empty-state-description">{error || 'The student could not be found.'}</p>
        <Button onClick={() => navigate('/students')}>Back to Students</Button>
      </div>
    );
  }

  // Calculate attendance statistics
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let leaveCount = 0;

  attendance.forEach(record => {
    record.entries.forEach(entry => {
      if (entry.student_id === student.id) {
        switch (entry.status) {
          case 'present': presentCount++; break;
          case 'absent': absentCount++; break;
          case 'late': lateCount++; break;
          case 'leave': leaveCount++; break;
        }
      }
    });
  });

  return (
    <>
      <PageHeader
        title="Student Profile"
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Students', path: '/students' },
          { label: student.name },
        ]}
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button variant="secondary" onClick={() => navigate(-1)} icon={<ArrowLeft size={16} />}>
              Back
            </Button>
            <Link to={`/students/${student.id}/edit`}>
              <Button icon={<Edit size={16} />}>Edit</Button>
            </Link>
          </div>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 'var(--space-6)' }}>
        <div>
          <Card>
            <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
              <div style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'var(--color-primary-100)',
                color: 'var(--color-primary-700)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 'var(--font-weight-bold)',
                margin: '0 auto var(--space-3)',
              }}>
                {student.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-semibold)' }}>
                {student.name}
              </h2>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                {student.admission_number}
              </p>
              <Badge variant={student.status === 'active' ? 'success' : 'default'} >
                {student.status}
              </Badge>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <User size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Class</div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.class_name} - Section {student.section}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <Calendar size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Date of Birth</div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.date_of_birth}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <User size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Gender</div>
                  <div style={{ fontSize: 'var(--font-size-sm)', textTransform: 'capitalize' }}>{student.gender}</div>
                </div>
              </div>
            </div>
          </Card>

          <Card style={{ marginTop: 'var(--space-6)' }}>
            <CardHeader title="Parent Information" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <User size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Name</div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.parent_name}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <Mail size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Email</div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.parent_email}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <Phone size={16} style={{ color: 'var(--color-gray-400)' }} />
                <div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Phone</div>
                  <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.parent_phone}</div>
                </div>
              </div>
              {student.address && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <MapPin size={16} style={{ color: 'var(--color-gray-400)' }} />
                  <div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>Address</div>
                    <div style={{ fontSize: 'var(--font-size-sm)' }}>{student.address}</div>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Attendance Overview" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)', background: 'var(--color-success-50)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-success-600)' }}>
                  {presentCount}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-success-700)' }}>Present</div>
              </div>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)', background: 'var(--color-error-50)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-error-600)' }}>
                  {absentCount}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-error-700)' }}>Absent</div>
              </div>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)', background: 'var(--color-warning-50)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-warning-600)' }}>
                  {lateCount}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-warning-700)' }}>Late</div>
              </div>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)', background: 'var(--color-primary-50)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary-600)' }}>
                  {leaveCount}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary-700)' }}>Leave</div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 'var(--space-6)',
              background: student.attendance_percentage >= 75 ? 'var(--color-success-50)' : 'var(--color-error-50)',
              borderRadius: 'var(--radius-xl)',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  fontSize: '2.5rem',
                  fontWeight: 'var(--font-weight-bold)',
                  color: student.attendance_percentage >= 75 ? 'var(--color-success-600)' : 'var(--color-error-600)',
                }}>
                  {student.attendance_percentage}%
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  Overall Attendance Rate
                </div>
              </div>
            </div>
          </Card>

          <Card style={{ marginTop: 'var(--space-6)' }}>
            <CardHeader
              title="Recent Attendance"
              actions={
                <Link to={`/attendance/history?student_id=${student.id}`} className="btn btn-secondary btn-sm">
                  View All
                </Link>
              }
            />
            {attendance.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
                No attendance records yet
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {attendance.slice(0, 10).map((record) => {
                  const entry = record.entries.find(e => e.student_id === student.id);
                  if (!entry) return null;
                  return (
                    <div
                      key={record.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 'var(--space-3)',
                        background: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                          {record.subject_name}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                          {record.date}
                        </div>
                      </div>
                      <Badge variant={
                        entry.status === 'present' ? 'success' :
                        entry.status === 'absent' ? 'danger' :
                        entry.status === 'late' ? 'warning' : 'primary'
                      }>
                        {entry.status}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
