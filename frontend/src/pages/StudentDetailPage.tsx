import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, delete_student, list_departments } from '../api-client';
import type { StudentResponse, StudentUpdate, DepartmentResponse } from '../types';
import { STUDENT_STATUS_OPTIONS, ACADEMIC_STANDING_OPTIONS } from '../types';
const StudentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [studentData, deptData] = await Promise.all([
          get_student(id!),
          list_departments({ page_size: 100 })
        ]);
        setStudent(studentData);
        setDepartments(deptData.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      address: student.address,
      department_id: student.department_id,
      status: student.status,
      academic_standing: student.academic_standing,
      gpa: student.gpa
    });
    setEditModalOpen(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await update_student(id!, form);
      setStudent(updated);
      setEditModalOpen(false);
      showToast('Student updated successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(id!);
      showToast('Student deleted', 'success');
      navigate('/students');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'green', inactive: 'gray', graduated: 'blue', suspended: 'red' };
    return <span className={`pill ${colors[status] || 'gray'}`}>{status}</span>;
  };
  const getStandingPill = (standing: string) => {
    const colors: Record<string, string> = { good: 'green', probation: 'yellow', warning: 'orange', dismissed: 'red' };
    return <span className={`pill ${colors[standing] || 'gray'}`}>{standing}</span>;
  };
  if (loading) {
    return (
      <div>
        <div className="loading-skeleton" style={{ width: '200px', height: '24px', marginBottom: '24px' }}></div>
        <div className="detail-grid">
          <div className="detail-section">
            <div className="loading-skeleton" style={{ width: '100%', height: '300px' }}></div>
          </div>
        </div>
      </div>
    );
  }
  if (!student) {
    return <div className="card">Student not found</div>;
  }
  const attendanceClass = student.attendance_rate >= 0.9 ? 'high' : student.attendance_rate >= 0.75 ? 'medium' : 'low';
  const gpaClass = student.gpa >= 3.5 ? 'high' : student.gpa >= 2.5 ? 'medium' : 'low';
  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Students</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{student.full_name}</h1>
          <p className="page-subtitle">Student ID: {student.student_number}</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Personal Information</h3>
          <div className="detail-item"><span className="detail-label">Full Name</span><span className="detail-value">{student.full_name}</span></div>
          <div className="detail-item"><span className="detail-label">Email</span><span className="detail-value">{student.email}</span></div>
          <div className="detail-item"><span className="detail-label">Phone</span><span className="detail-value">{student.phone || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Date of Birth</span><span className="detail-value">{student.date_of_birth}</span></div>
          <div className="detail-item"><span className="detail-label">Address</span><span className="detail-value">{student.address || 'N/A'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Academic Information</h3>
          <div className="detail-item"><span className="detail-label">Department</span><span className="detail-value">{student.department_name}</span></div>
          <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(student.status)}</span></div>
          <div className="detail-item"><span className="detail-label">Academic Standing</span><span className="detail-value">{getStandingPill(student.academic_standing)}</span></div>
          <div className="detail-item"><span className="detail-label">GPA</span><span className={`detail-value gpa-value ${gpaClass}`}>{student.gpa?.toFixed(2) || 'N/A'}</span></div>
          <div className="detail-item"><span className="detail-label">Attendance Rate</span><span className={`detail-value attendance-rate ${attendanceClass}`}>{(student.attendance_rate * 100).toFixed(1)}%</span></div>
          <div className="detail-item"><span className="detail-label">Enrollment Date</span><span className="detail-value">{student.enrollment_date}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">System Information</h3>
          <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{new Date(student.created_at).toLocaleString()}</span></div>
          <div className="detail-item"><span className="detail-label">Updated</span><span className="detail-value">{new Date(student.updated_at).toLocaleString()}</span></div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="tel" className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-input" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-input" value={form.department_id || ''} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentUpdate['status'] }))}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Standing</label>
                    <select className="form-input" value={form.academic_standing || ''} onChange={e => setForm(f => ({ ...f, academic_standing: e.target.value as StudentUpdate['academic_standing'] }))}>
                      {ACADEMIC_STANDING_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA</label>
                  <input type="number" step="0.01" min="0" max="4" className="form-input" value={form.gpa ?? ''} onChange={e => setForm(f => ({ ...f, gpa: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default StudentDetailPage;