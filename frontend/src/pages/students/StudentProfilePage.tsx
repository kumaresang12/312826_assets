import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Calendar, FileText, TrendingUp } from 'lucide-react';
import { api } from '../../api-client';
import type { Student, StudentAttendanceRecord, LeaveRequest, StudentAttendanceSummary } from '../../types';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/common/Avatar';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<StudentAttendanceSummary | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'attendance' | 'leaves'>('overview');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchData(id);
    }
  }, [id]);

  const fetchData = async (studentId: string) => {
    setIsLoading(true);
    try {
      const [studentData, attendanceData, leaveData] = await Promise.all([
        api.getStudent(studentId),
        api.getStudentAttendance(studentId, {}),
        api.getStudentLeaveRequests(studentId, {}),
      ]);
      setStudent(studentData);
      setAttendance(attendanceData);
      setLeaves(leaveData.items || []);
    } catch (error) {
      showToast('error', 'Error', 'Failed to load student data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await api.deleteStudent(id);
      showToast('success', 'Success', 'Student deleted successfully');
      window.location.href = '/students';
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete student');
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <p>Student not found</p>
          <Link to="/students" className="btn btn-primary mt-4">
            Back to Students
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <Link to="/students" className="btn btn-ghost">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="page-title">Student Profile</h1>
            <p className="page-subtitle">View and manage student information</p>
          </div>
        </div>
        <div className="page-actions">
          <Link to={`/students/${id}/edit`} className="btn btn-secondary">
            <Edit size={16} />
            Edit
          </Link>
          <button className="btn btn-danger" onClick={() => setShowDeleteDialog(true)}>
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-body">
          <div className="profile-header">
            <Avatar name={student.name} size="xl" />
            <div className="profile-info">
              <h2>{student.name}</h2>
              <p className="text-muted">
                {student.class_name || 'N/A'} - {student.section_name || 'N/A'} | Roll: {student.roll_number || 'N/A'}
              </p>
              <div className="profile-badges">
                <Badge variant={getStatusBadgeVariant(student.status)}>{student.status}</Badge>
                <span className="text-sm text-muted">Admission: {student.admission_number}</span>
              </div>
            </div>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat-value">
                  {attendance?.attendance_percentage?.toFixed(0) || 0}%
                </span>
                <span className="profile-stat-label">Attendance</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-value">{attendance?.present_days || 0}</span>
                <span className="profile-stat-label">Present Days</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-value">{attendance?.absent_days || 0}</span>
                <span className="profile-stat-label">Absent Days</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendance')}
        >
          <Calendar size={16} /> Attendance
        </button>
        <button
          className={`tab ${activeTab === 'leaves' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaves')}
        >
          <FileText size={16} /> Leave History
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Personal Information</h3>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-item">
                  <span className="detail-label">Full Name</span>
                  <span className="detail-value">{student.name}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Gender</span>
                  <span className="detail-value capitalize">{student.gender || 'Not specified'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Date of Birth</span>
                  <span className="detail-value">{student.dob || 'Not specified'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Email</span>
                  <span className="detail-value">{student.email || 'Not provided'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Address</span>
                  <span className="detail-value">{student.address || 'Not provided'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Parent/Guardian Information</h3>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-item">
                  <span className="detail-label">Parent Name</span>
                  <span className="detail-value">{student.parent_name || 'Not provided'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Contact Number</span>
                  <span className="detail-value">{student.parent_contact || 'Not provided'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="card-header">
              <h3 className="card-title">
                <TrendingUp size={20} /> Attendance Summary
              </h3>
            </div>
            <div className="card-body">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon success">
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Present Days</div>
                    <div className="stat-value">{attendance?.present_days || 0}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon danger">
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Absent Days</div>
                    <div className="stat-value">{attendance?.absent_days || 0}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon warning">
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Late Days</div>
                    <div className="stat-value">{attendance?.late_days || 0}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon info">
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Leave Days</div>
                    <div className="stat-value">{attendance?.leave_days || 0}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Records</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {attendance?.records && attendance.records.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Subject</th>
                      <th>Status</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.records.map((record: StudentAttendanceRecord, i: number) => (
                      <tr key={i}>
                        <td>{record.date}</td>
                        <td>{record.subject_name || '-'}</td>
                        <td>
                          <Badge variant={getStatusBadgeVariant(record.status)}>
                            {record.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td>{record.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <p>No attendance records found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'leaves' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Leave History</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {leaves.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Reason</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.map((leave) => (
                      <tr key={leave.id}>
                        <td className="capitalize">{leave.leave_type}</td>
                        <td>{leave.start_date}</td>
                        <td>{leave.end_date}</td>
                        <td className="max-w-200 truncate">{leave.reason}</td>
                        <td>
                          <Badge variant={getStatusBadgeVariant(leave.status)}>
                            {leave.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <p>No leave requests found</p>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Student"
        message={`Are you sure you want to delete ${student.name}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
