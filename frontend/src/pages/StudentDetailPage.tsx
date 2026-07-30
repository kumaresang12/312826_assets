import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentUpdate } from '../types';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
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
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const validateForm = (form: StudentUpdate): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (form.full_name !== undefined && form.full_name.trim().length < 2) errors.full_name = 'Name must be at least 2 characters';
    if (form.full_name && !/^[a-zA-Z\s]+$/.test(form.full_name)) errors.full_name = 'Name must contain only letters and spaces';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Invalid email format';
    if (form.phone_number && !/^[0-9]{10,15}$/.test(form.phone_number)) errors.phone_number = 'Phone must be 10-15 digits';
    return errors;
  };

  const openEditModal = () => {
    if (!student) return;
    setEditForm({ full_name: student.full_name, email: student.email, phone_number: student.phone_number });
    setFormErrors({});
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    const errors = validateForm(editForm);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      const updated = await update_student(id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast({ message: 'Student updated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast({ message: 'Student deleted', type: 'success' });
      setTimeout(() => navigate('/students'), 500);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  if (loading) return <div className="loading">Loading student...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>;
  if (!student) return <div className="card">Student not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Student ID</div>
            <div className="detail-value mono">{student.student_id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Full Name</div>
            <div className="detail-value">{student.full_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone Number</div>
            <div className="detail-value">{student.phone_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Registered At</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Last Updated</div>
            <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="input" type="text" value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} />
                {formErrors.full_name && <div className="form-error">{formErrors.full_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="input" type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
                {formErrors.email && <div className="form-error">{formErrors.email}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="input" type="tel" value={editForm.phone_number || ''} onChange={e => setEditForm({ ...editForm, phone_number: e.target.value })} />
                {formErrors.phone_number && <div className="form-error">{formErrors.phone_number}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}