import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Key, School, BookOpen } from 'lucide-react';
import { api } from '../../api-client';
import type { Teacher } from '../../types';
import { useToast } from '../../context/ToastContext';
import Avatar from '../../components/common/Avatar';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';

export default function TeacherProfilePage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => { if (id) fetchTeacher(id); }, [id]);

  const fetchTeacher = async (teacherId: string) => {
    setIsLoading(true);
    try {
      const data = await api.getTeacher(teacherId);
      setTeacher(data);
    } catch (error) {
      showToast('error', 'Error', 'Failed to load teacher data');
      navigate('/teachers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await api.deleteTeacher(id);
      showToast('success', 'Success', 'Teacher deleted');
      navigate('/teachers');
    } catch (error) {
      showToast('error', 'Error', 'Failed to delete teacher');
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleResetPassword = async () => {
    if (!id) return;
    setIsResetting(true);
    try {
      await api.resetTeacherPassword(id);
      showToast('success', 'Success', 'Password reset email sent');
    } catch (error) {
      showToast('error', 'Error', 'Failed to reset password');
    } finally {
      setIsResetting(false);
      setShowResetDialog(false);
    }
  };

  if (isLoading) return <div className="loading-container"><LoadingSpinner /></div>;
  if (!teacher) return null;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate('/teachers')}><ArrowLeft size={20} /></button>
          <div><h1 className="page-title">Teacher Profile</h1><p className="page-subtitle">View details</p></div>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={() => setShowResetDialog(true)}><Key size={16} />Reset Password</button>
          <Link to={`/teachers/${id}/edit`} className="btn btn-secondary"><Edit size={16} />Edit</Link>
          <button className="btn btn-danger" onClick={() => setShowDeleteDialog(true)}><Trash2 size={16} />Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="profile-header">
            <Avatar name={teacher.name} size="xl" />
            <div className="profile-info">
              <h2>{teacher.name}</h2>
              <p className="text-muted">{teacher.email}</p>
              <div className="profile-badges">
                <Badge variant={getStatusBadgeVariant(teacher.status)}>{teacher.status}</Badge>
                {teacher.department && <span className="text-sm text-muted">{teacher.department}</span>}
              </div>
            </div>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat-value">{teacher.submission_percentage?.toFixed(0) ?? 'N/A'}%</span>
                <span className="profile-stat-label">Submission Rate</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-6" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Contact Information</h3></div>
          <div className="card-body">
            <div className="detail-list">
              <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{teacher.email}</span></div>
              <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{teacher.phone || 'Not provided'}</span></div>
              <div className="detail-item"><span className="detail-label">Department</span><span className="detail-value">{teacher.department || 'Not assigned'}</span></div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title"><School size={20} />Assigned Classes</h3></div>
          <div className="card-body">
            {teacher.assigned_classes && teacher.assigned_classes.length > 0 ? (
              <div className="tag-list">{teacher.assigned_classes.map((cls, i) => <span key={i} className="tag">{cls}</span>)}</div>
            ) : <p className="text-muted">No classes assigned</p>}
          </div>
        </div>
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header"><h3 className="card-title"><BookOpen size={20} />Assigned Subjects</h3></div>
          <div className="card-body">
            {teacher.assigned_subjects && teacher.assigned_subjects.length > 0 ? (
              <div className="tag-list">{teacher.assigned_subjects.map((s, i) => <span key={i} className="tag tag-primary">{s}</span>)}</div>
            ) : <p className="text-muted">No subjects assigned</p>}
          </div>
        </div>
      </div>
      <ConfirmDialog isOpen={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} onConfirm={handleDelete} title="Delete Teacher" message={`Are you sure you want to delete ${teacher.name}?`} confirmText="Delete" isLoading={isDeleting} />
      <ConfirmDialog isOpen={showResetDialog} onClose={() => setShowResetDialog(false)} onConfirm={handleResetPassword} title="Reset Password" message={`Send password reset email to ${teacher.email}?`} confirmText="Send" variant="primary" isLoading={isResetting} />
    </div>
  );
}
