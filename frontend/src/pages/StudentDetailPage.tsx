import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student } from '../api-client';
import type { StudentResponse, StudentUpdate, GradeLevel, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<StudentUpdate>({});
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
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!student) return;
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      status: student.status,
      address: student.address || '',
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_student(id, formData);
      setStudent(updated);
      setModalOpen(false);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !student) return;
    if (!window.confirm(`Delete student ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(id);
      navigate('/students');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = { active: 'green', inactive: 'gray', graduated: 'blue', suspended: 'red' };
    return classes[status] || 'gray';
  };
  const getGradePillClass = (grade: string) => {
    const classes: Record<string, string> = { freshman: 'light-blue', sophomore: 'teal', junior: 'purple', senior: 'indigo' };
    return classes[grade] || 'gray';
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!student) return <div className="error">Student not found</div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)}>← Back</a>
      <div className="page-header">
        <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-section">
            <h3 className="detail-section-title">Basic Information</h3>
            <div className="detail-item"><div className="detail-label">Student Number</div><div className="detail-value">{student.student_number}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth}</div></div>
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Academic Information</h3>
            <div className="detail-item"><div className="detail-label">Grade Level</div><div className="detail-value"><span className={`pill ${getGradePillClass(student.grade_level)}`}>{student.grade_level}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPillClass(student.status)}`}>{student.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Enrollment Date</div><div className="detail-value">{student.enrollment_date}</div></div>
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Contact Information</h3>
            <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{student.address || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{student.emergency_contact_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Emergency Phone</div><div className="detail-value">{student.emergency_contact_phone || '-'}</div></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={formData.first_name || ''} onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={formData.last_name || ''} onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={formData.email || ''} onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={formData.phone || ''} onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={formData.date_of_birth || ''} onChange={(e) => setFormData((prev) => ({ ...prev, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <select className="form-select" value={formData.grade_level || ''} onChange={(e) => setFormData((prev) => ({ ...prev, grade_level: e.target.value as GradeLevel }))}>
                    {GRADE_LEVEL_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status || ''} onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as StudentStatus }))}>
                    {STUDENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={formData.address || ''} onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input type="text" className="form-input" value={formData.emergency_contact_name || ''} onChange={(e) => setFormData((prev) => ({ ...prev, emergency_contact_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input type="text" className="form-input" value={formData.emergency_contact_phone || ''} onChange={(e) => setFormData((prev) => ({ ...prev, emergency_contact_phone: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}