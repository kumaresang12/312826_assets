import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student } from '../api-client';
import { STUDENT_STATUS_OPTIONS } from '../types';
import type { StudentResponse, StudentUpdate, StudentStatus } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_student(id);
        setStudent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_student(id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted');
      navigate('/students');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = () => {
    if (!student) return;
    setEditForm({ email: student.email, status: student.status });
    setShowEditModal(true);
  };
  const getStatusPill = (status: StudentStatus) => {
    const cls = status === 'pending' ? 'pill-yellow' : status === 'verified' ? 'pill-green' : status === 'rejected' ? 'pill-red' : 'pill-gray';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!student) return null;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/students')}>← Back to Students</button>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">ID</div>
            <div className="detail-value">{student.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(student.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email Verified</div>
            <div className="detail-value">{student.email_verified ? '✅ Yes' : '❌ No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Failed Login Attempts</div>
            <div className="detail-value">{student.failed_login_attempts}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>
                  {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}