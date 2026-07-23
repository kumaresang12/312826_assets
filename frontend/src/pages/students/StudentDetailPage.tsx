import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { LoadingState } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../contexts/ToastContext';
import api from '../../api-client';
import { Student, Attendance, Leave } from '../../types';

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [studentData, attendanceData, leavesData] = await Promise.all([
          api.students.get(id),
          api.students.getAttendance(id),
          api.students.getLeaves(id),
        ]);
        setStudent(studentData);
        setAttendance(attendanceData);
        setLeaves(leavesData);
      } catch {
        showToast('error', 'Error', 'Failed to load student data');
        navigate('/students');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, navigate, showToast]);

  const handleDelete = async () => {
    if (!id) return;
    try {
      await api.students.delete(id);
      showToast('success', 'Student deleted', 'The student has been removed from the system');
      navigate('/students');
    } catch {
      showToast('error', 'Error', 'Failed to delete student');
    }
    setDeleteModalOpen(false);
  };

  if (loading) return <LoadingState />;
  if (!student) return null;

  const attendanceStats = {
    present: attendance.filter((a) => a.status === 'PRESENT').length,
    absent: attendance.filter((a) => a.status === 'ABSENT').length,
    late: attendance.filter((a) => a.status === 'LATE').length,
    leave: attendance.filter((a) => a.status === 'LEAVE').length,
  };

  return (
    <>
      <PageHeader
        title={`${student.first_name} ${student.last_name}`}
        description={`Student ID: ${student.student_id} | Roll No: ${student.roll_number}`}
        breadcrumbs={[
          { label: 'Students', path: '/students' },
          { label: `${student.first_name} ${student.last_name}` },
        ]}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/students')}>
              <ArrowLeft size={18} /> Back
            </Button>
            <Button variant="outline" onClick={() => navigate(`/students/${id}/edit`)}>
              <Edit size={18} /> Edit
            </Button>
            <Button variant="danger" onClick={() => setDeleteModalOpen(true)}>
              <Trash2 size={18} /> Delete
            </Button>
          </>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
        <Card>
          <CardHeader title="Personal Information" />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <InfoItem label="Full Name" value={`${student.first_name} ${student.last_name}`} />
              <InfoItem label="Gender" value={student.gender} />
              <InfoItem label="Date of Birth" value={student.date_of_birth} />
              <InfoItem label="Admission Number" value={student.admission_number} />
              <InfoItem label="Admission Date" value={student.admission_date} />
              <InfoItem label="Status" value={<StatusBadge status={student.status} />} />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Academic Information" />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <InfoItem label="Class" value={student.class_name || '-'} />
              <InfoItem label="Section" value={student.section_name || '-'} />
              <InfoItem label="Roll Number" value={student.roll_number} />
              <InfoItem label="Academic Year" value={student.academic_year} />
              <InfoItem 
                label="Attendance" 
                value={
                  <span style={{ color: student.attendance_percentage >= 75 ? 'var(--color-success-600)' : 'var(--color-error-600)' }}>
                    {student.attendance_percentage.toFixed(1)}%
                  </span>
                } 
              />
            </div>
          </CardBody>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
        <Card>
          <CardHeader title="Parent/Guardian Information" />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <InfoItem label="Father's Name" value={student.father_name} />
              <InfoItem label="Mother's Name" value={student.mother_name || '-'} />
              <InfoItem label="Contact Number" value={student.parent_contact} />
              <InfoItem label="Email" value={student.parent_email || '-'} />
              <InfoItem label="Emergency Contact" value={student.emergency_contact || '-'} />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Address" />
          <CardBody>
            <p>{student.address}</p>
            <p>{student.city}, {student.state} - {student.pincode}</p>
          </CardBody>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
        <Card>
          <CardHeader 
            title="Attendance Summary" 
            actions={
              <Button variant="outline" size="sm" onClick={() => navigate(`/reports/student/${id}`)}>
                View Report
              </Button>
            }
          />
          <CardBody>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-4)', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-success-500)' }}>
                  {attendanceStats.present}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Present</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-error-500)' }}>
                  {attendanceStats.absent}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Absent</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-warning-500)' }}>
                  {attendanceStats.late}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Late</div>
              </div>
              <div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'bold', color: 'var(--color-primary-500)' }}>
                  {attendanceStats.leave}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>Leave</div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent Leaves" />
          <CardBody>
            {leaves.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-4)' }}>
                No leave requests found
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {leaves.slice(0, 5).map((leave) => (
                  <div key={leave.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-2)', borderBottom: '1px solid var(--color-border)' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{leave.reason}</div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                        {leave.start_date} to {leave.end_date}
                      </div>
                    </div>
                    <StatusBadge status={leave.status} />
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Student"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </>
        }
      >
        <p>Are you sure you want to delete this student? This action cannot be undone.</p>
      </Modal>
    </>
  );
}

function InfoItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-1)' }}>
        {label}
      </div>
      <div style={{ fontWeight: 500 }}>{value}</div>
    </div>
  );
}
