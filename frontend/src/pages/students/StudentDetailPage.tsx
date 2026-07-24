import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Edit, ArrowLeft } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge, AttendanceBadge } from '../../components/ui/Badge';
import { Loading } from '../../components/ui/Spinner';
import { studentsApi, attendanceApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Student, StudentAttendanceSummary, AttendanceRecord, ApiError } from '../../types';

export function StudentDetailPage() {
  const { id } = useParams();
  const [student, setStudent] = useState<Student | null>(null);
  const [summary, setSummary] = useState<StudentAttendanceSummary | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    if (!id) return;
    
    const fetchData = async () => {
      try {
        const [studentData, summaryData] = await Promise.all([
          studentsApi.get(id),
          attendanceApi.getStudentSummary(id),
        ]);
        setStudent(studentData);
        setSummary(summaryData);
        
        // Fetch recent attendance
        try {
          const records = await attendanceApi.getStudentAttendance(id, { start_date: '', end_date: '' });
          setRecentAttendance(records.slice(0, 10));
        } catch {
          // Attendance data may not exist
        }
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load student', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, showError]);

  if (loading) return <Loading />;
  if (!student) return <div>Student not found</div>;

  return (
    <div>
      <PageHeader
        title={`${student.first_name} ${student.last_name}`}
        breadcrumbs={[
          { label: 'Dashboard', path: '/' },
          { label: 'Students', path: '/students' },
          { label: student.first_name },
        ]}
        actions={
          <div className="flex gap-2">
            <Link to="/students">
              <Button variant="secondary">
                <ArrowLeft size={16} />
                Back
              </Button>
            </Link>
            <Link to={`/students/${id}/edit`}>
              <Button>
                <Edit size={16} />
                Edit
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid-2 gap-4">
        <Card>
          <CardHeader>Personal Information</CardHeader>
          <CardBody>
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Full Name</div>
                <div className="info-value">{student.first_name} {student.last_name}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Email</div>
                <div className="info-value">{student.email}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Roll Number</div>
                <div className="info-value">{student.roll_number}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Class</div>
                <div className="info-value">{student.class_name} - {student.section_name}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Date of Birth</div>
                <div className="info-value">{student.date_of_birth || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Gender</div>
                <div className="info-value">{student.gender || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Phone</div>
                <div className="info-value">{student.phone || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Address</div>
                <div className="info-value">{student.address || '-'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Admission Date</div>
                <div className="info-value">{student.admission_date}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Status</div>
                <div className="info-value">
                  <Badge variant={student.is_active ? 'success' : 'danger'}>
                    {student.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Attendance Summary</CardHeader>
          <CardBody>
            {summary ? (
              <>
                <div className="attendance-percentage" style={{
                  fontSize: 'var(--font-size-3xl)',
                  fontWeight: 700,
                  color: summary.is_below_threshold ? 'var(--color-danger-600)' : 'var(--color-success-600)',
                  marginBottom: 'var(--space-4)',
                }}>
                  {summary.attendance_percentage.toFixed(1)}%
                </div>
                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-label">Total Days</div>
                    <div className="info-value">{summary.total_days}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Present</div>
                    <div className="info-value" style={{ color: 'var(--color-present)' }}>{summary.present_days}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Absent</div>
                    <div className="info-value" style={{ color: 'var(--color-absent)' }}>{summary.absent_days}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Late</div>
                    <div className="info-value" style={{ color: 'var(--color-late)' }}>{summary.late_days}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Leave</div>
                    <div className="info-value" style={{ color: 'var(--color-leave)' }}>{summary.leave_days}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Status</div>
                    <div className="info-value">
                      <Badge variant={summary.is_below_threshold ? 'danger' : 'success'}>
                        {summary.is_below_threshold ? 'Below Threshold' : 'On Track'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-muted">No attendance data available</div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>Recent Attendance</CardHeader>
        <CardBody>
          {recentAttendance.length === 0 ? (
            <div className="text-muted">No recent attendance records</div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Arrival Time</th>
                    <th>Marked By</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.map(record => (
                    <tr key={record.id}>
                      <td>{record.date}</td>
                      <td>
                        <AttendanceBadge status={record.status}>{record.status}</AttendanceBadge>
                      </td>
                      <td>{record.arrival_time || '-'}</td>
                      <td>{record.marked_by_name}</td>
                      <td>{record.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
