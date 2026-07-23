import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  BookOpen,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { PageHeader } from '../../components/layout/PageHeader';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { LoadingState } from '../../components/ui/Spinner';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import api from '../../api-client';
import {
  AdminDashboard,
  TeacherDashboard,
  StudentDashboard,
  ParentDashboard,
} from '../../types';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null);
  const [teacherData, setTeacherData] = useState<TeacherDashboard | null>(null);
  const [studentData, setStudentData] = useState<StudentDashboard | null>(null);
  const [parentData, setParentData] = useState<ParentDashboard | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        switch (user?.role) {
          case 'ADMIN':
            setAdminData(await api.dashboard.admin());
            break;
          case 'TEACHER':
            setTeacherData(await api.dashboard.teacher());
            break;
          case 'STUDENT':
            setStudentData(await api.dashboard.student());
            break;
          case 'PARENT':
            setParentData(await api.dashboard.parent());
            break;
        }
      } catch {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDashboard();
    }
  }, [user]);

  if (loading) return <LoadingState />;
  if (error) return <div className="error-state">{error}</div>;

  const renderAdminDashboard = () => (
    <>
      <div className="stats-grid">
        <StatCard
          label="Total Students"
          value={adminData?.total_students || 0}
          icon={<Users size={24} />}
          variant="primary"
        />
        <StatCard
          label="Total Teachers"
          value={adminData?.total_teachers || 0}
          icon={<GraduationCap size={24} />}
          variant="success"
        />
        <StatCard
          label="Total Classes"
          value={adminData?.total_classes || 0}
          icon={<BookOpen size={24} />}
          variant="warning"
        />
        <StatCard
          label="Today's Attendance"
          value={`${(adminData?.today_attendance_percentage || 0).toFixed(1)}%`}
          icon={<TrendingUp size={24} />}
          variant="primary"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)' }}>
        <Card>
          <CardHeader
            title="Today's Attendance Overview"
            actions={
              <Button variant="outline" size="sm" onClick={() => navigate('/attendance')}>
                View Details
              </Button>
            }
          />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'bold', color: 'var(--color-success-500)' }}>
                  {adminData?.present_today || 0}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Present</div>
              </div>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'bold', color: 'var(--color-error-500)' }}>
                  {adminData?.absent_today || 0}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Absent</div>
              </div>
              <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
                <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'bold', color: 'var(--color-warning-500)' }}>
                  {adminData?.late_today || 0}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Late</div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Quick Actions" />
          <CardBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <Button variant="outline" onClick={() => navigate('/attendance/mark')} style={{ justifyContent: 'flex-start' }}>
                <CheckCircle size={18} /> Mark Attendance
              </Button>
              <Button variant="outline" onClick={() => navigate('/students/new')} style={{ justifyContent: 'flex-start' }}>
                <Users size={18} /> Add Student
              </Button>
              <Button variant="outline" onClick={() => navigate('/leaves/pending')} style={{ justifyContent: 'flex-start' }}>
                <FileText size={18} /> Pending Leaves ({adminData?.pending_leave_requests || 0})
              </Button>
              <Button variant="outline" onClick={() => navigate('/reports')} style={{ justifyContent: 'flex-start' }}>
                <TrendingUp size={18} /> View Reports
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );

  const renderTeacherDashboard = () => (
    <>
      <div className="stats-grid">
        <StatCard
          label="Assigned Classes"
          value={teacherData?.assigned_classes || 0}
          icon={<BookOpen size={24} />}
          variant="primary"
        />
        <StatCard
          label="Today's Periods"
          value={teacherData?.today_periods || 0}
          icon={<Clock size={24} />}
          variant="success"
        />
        <StatCard
          label="Attendance Pending"
          value={teacherData?.attendance_pending || 0}
          icon={<AlertTriangle size={24} />}
          variant="warning"
        />
        <StatCard
          label="Submission Rate"
          value={`${(teacherData?.submission_percentage || 0).toFixed(1)}%`}
          icon={<TrendingUp size={24} />}
          variant="primary"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
        <Card>
          <CardHeader
            title="Today's Schedule"
            actions={
              <Button variant="outline" size="sm" onClick={() => navigate('/timetable')}>
                Full Timetable
              </Button>
            }
          />
          <CardBody>
            {teacherData?.attendance_pending && teacherData.attendance_pending > 0 ? (
              <div style={{ padding: 'var(--space-4)', background: 'var(--color-warning-50)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
                <p style={{ color: 'var(--color-warning-700)', fontWeight: 500 }}>
                  You have {teacherData.attendance_pending} classes with pending attendance
                </p>
                <Button variant="primary" size="sm" onClick={() => navigate('/attendance/mark')} style={{ marginTop: 'var(--space-2)' }}>
                  Mark Attendance Now
                </Button>
              </div>
            ) : (
              <p style={{ color: 'var(--color-text-secondary)' }}>All attendance marked for today!</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Quick Actions" />
          <CardBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <Button variant="outline" onClick={() => navigate('/attendance/mark')} style={{ justifyContent: 'flex-start' }}>
                <CheckCircle size={18} /> Mark Attendance
              </Button>
              <Button variant="outline" onClick={() => navigate('/students')} style={{ justifyContent: 'flex-start' }}>
                <Users size={18} /> View Students
              </Button>
              <Button variant="outline" onClick={() => navigate('/leaves')} style={{ justifyContent: 'flex-start' }}>
                <FileText size={18} /> Leave Requests
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );

  const renderStudentDashboard = () => (
    <>
      <div className="stats-grid">
        <StatCard
          label="Attendance"
          value={`${(studentData?.attendance_percentage || 0).toFixed(1)}%`}
          icon={<TrendingUp size={24} />}
          variant={studentData && studentData.attendance_percentage >= 75 ? 'success' : 'warning'}
        />
        <StatCard
          label="Present Days"
          value={studentData?.present_days || 0}
          icon={<CheckCircle size={24} />}
          variant="success"
        />
        <StatCard
          label="Absent Days"
          value={studentData?.absent_days || 0}
          icon={<XCircle size={24} />}
          variant="error"
        />
        <StatCard
          label="Late Days"
          value={studentData?.late_days || 0}
          icon={<Clock size={24} />}
          variant="warning"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
        <Card>
          <CardHeader title="Today's Status" />
          <CardBody>
            <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
              {studentData?.today_status ? (
                <>
                  <StatusBadge status={studentData.today_status} />
                  <p style={{ marginTop: 'var(--space-2)', color: 'var(--color-text-secondary)' }}>
                    Your attendance has been marked for today
                  </p>
                </>
              ) : (
                <p style={{ color: 'var(--color-text-muted)' }}>Attendance not yet marked</p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Leave Status" />
          <CardBody>
            <div style={{ display: 'flex', gap: 'var(--space-6)', justifyContent: 'center', padding: 'var(--space-4)' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-warning-500)' }}>
                  {studentData?.pending_leaves || 0}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Pending</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-success-500)' }}>
                  {studentData?.approved_leaves || 0}
                </div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Approved</div>
              </div>
            </div>
            <Button variant="outline" onClick={() => navigate('/leaves/new')} style={{ width: '100%' }}>
              Apply for Leave
            </Button>
          </CardBody>
        </Card>
      </div>
    </>
  );

  const renderParentDashboard = () => (
    <>
      {parentData?.children.map((child) => (
        <Card key={child.id} style={{ marginBottom: 'var(--space-4)' }}>
          <CardHeader
            title={child.name}
            actions={
              <Button variant="outline" size="sm" onClick={() => navigate(`/reports/student/${child.id}`)}>
                View Details
              </Button>
            }
          />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
              <div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Class</div>
                <div style={{ fontWeight: 500 }}>{child.class_name} - {child.section_name}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Attendance</div>
                <div style={{ fontWeight: 500, color: child.attendance_percentage >= 75 ? 'var(--color-success-600)' : 'var(--color-error-600)' }}>
                  {child.attendance_percentage.toFixed(1)}%
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Today</div>
                {child.today_status ? (
                  <StatusBadge status={child.today_status} />
                ) : (
                  <span style={{ color: 'var(--color-text-muted)' }}>Not marked</span>
                )}
              </div>
            </div>
          </CardBody>
        </Card>
      ))}
    </>
  );

  return (
    <>
      <PageHeader
        title={`Welcome back${user?.email ? ', ' + user.email.split('@')[0] : ''}!`}
        description={`Here's what's happening with your ${user?.role === 'ADMIN' ? 'school' : 'classes'} today.`}
      />

      {user?.role === 'ADMIN' && renderAdminDashboard()}
      {user?.role === 'TEACHER' && renderTeacherDashboard()}
      {user?.role === 'STUDENT' && renderStudentDashboard()}
      {user?.role === 'PARENT' && renderParentDashboard()}
    </>
  );
}
