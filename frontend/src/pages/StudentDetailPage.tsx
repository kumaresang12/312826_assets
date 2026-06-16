import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_student, update_student, get_student_attendance_history, update_attendance } from '../api-client';
import type { StudentResponse, StudentUpdateRequest, AttendanceResponse, AttendanceUpdateRequest, AttendanceStatus, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [editAttendance, setEditAttendance] = useState<AttendanceResponse | null>(null);
  const [form, setForm] = useState<StudentUpdateRequest>({});
  const [attForm, setAttForm] = useState<AttendanceUpdateRequest>({ status: 'present', modification_reason: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [attPage, setAttPage] = useState(1);
  const [attTotal, setAttTotal] = useState(0);
  const [attTotalPages, setAttTotalPages] = useState(1);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [s, a] = await Promise.all([
          get_student(id),
          get_student_attendance_history(id, { page: attPage, page_size: 10 })
        ]);
        setStudent(s);
        setAttendance(a.items);
        setAttTotal(a.total);
        setAttTotalPages(a.total_pages);
      } catch (e) {
        setToast({ message: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, attPage]);
  const openEditModal = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      address: student.address || '',
      city: student.city || '',
      state: student.state || '',
      zip_code: student.zip_code || '',
      program: student.program || '',
      major: student.major || '',
      expected_graduation: student.expected_graduation || '',
      status: student.status,
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
      emergency_contact_relationship: student.emergency_contact_relationship || ''
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setShowEditModal(false);
      setToast({ message: 'Student updated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const openAttendanceModal = (att: AttendanceResponse) => {
    setEditAttendance(att);
    setAttForm({
      status: att.status,
      notes: att.notes || '',
      minutes_late: att.minutes_late || undefined,
      modification_reason: ''
    });
    setShowAttendanceModal(true);
  };
  const handleAttendanceUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAttendance) return;
    setSaving(true);
    try {
      await update_attendance(editAttendance.id, attForm);
      setShowAttendanceModal(false);
      setToast({ message: 'Attendance updated successfully', type: 'success' });
      if (id) {
        const a = await get_student_attendance_history(id, { page: attPage, page_size: 10 });
        setAttendance(a.items);
      }
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const attColumns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'course_code', header: 'Course' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v}`}>{v}</span> },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <button className="action-btn edit" onClick={() => openAttendanceModal(row)} title="Edit">✏️</button>
      )
    }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!student) return <div className="empty-state"><div className="empty-title">Student not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-info">
          <div className="detail-avatar">{student.first_name.charAt(0)}{student.last_name.charAt(0)}</div>
          <div>
            <h1 className="detail-title">{student.first_name} {student.last_name}</h1>
            <p className="detail-subtitle">{student.student_number} • {student.email}</p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Student</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3 className="detail-card-title">Personal Information</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${student.status}`}>{student.status}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{student.date_of_birth}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{student.address ? `${student.address}, ${student.city || ''} ${student.state || ''} ${student.zip_code || ''}`.trim() : '-'}</span></div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Academic Information</h3>
          <div className="detail-row"><span className="detail-label">Program</span><span className="detail-value">{student.program || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Major</span><span className="detail-value">{student.major || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Enrollment Date</span><span className="detail-value">{student.enrollment_date || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Expected Graduation</span><span className="detail-value">{student.expected_graduation || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Attendance Rate</span><span className="detail-value">{student.attendance_percentage !== null ? `${student.attendance_percentage.toFixed(1)}%` : '-'}</span></div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Emergency Contact</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{student.emergency_contact_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{student.emergency_contact_phone || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Relationship</span><span className="detail-value">{student.emergency_contact_relationship || '-'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Attendance History</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable data={attendance} columns={attColumns} emptyMessage="No attendance records" />
          {attTotalPages > 1 && (
            <div className="pagination" style={{ padding: '16px' }}>
              <div className="pagination-info">Showing {attendance.length} of {attTotal}</div>
              <div className="pagination-controls">
                <button className="pagination-btn" disabled={attPage <= 1} onClick={() => setAttPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {attPage} of {attTotalPages}</span>
                <button className="pagination-btn" disabled={attPage >= attTotalPages} onClick={() => setAttPage(p => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="text" className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as StudentStatus })}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <input type="text" className="form-input" value={form.program || ''} onChange={e => setForm({ ...form, program: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Major</label>
                    <input type="text" className="form-input" value={form.major || ''} onChange={e => setForm({ ...form, major: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Graduation</label>
                    <input type="date" className="form-input" value={form.expected_graduation || ''} onChange={e => setForm({ ...form, expected_graduation: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAttendanceModal && editAttendance && (
        <div className="modal-overlay" onClick={() => setShowAttendanceModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Attendance</h2>
              <button className="modal-close" onClick={() => setShowAttendanceModal(false)}>×</button>
            </div>
            <form onSubmit={handleAttendanceUpdate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" value={attForm.status} onChange={e => setAttForm({ ...attForm, status: e.target.value as AttendanceStatus })} required>
                      {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  {attForm.status === 'late' && (
                    <div className="form-group">
                      <label className="form-label">Minutes Late</label>
                      <input type="number" className="form-input" min="0" value={attForm.minutes_late || ''} onChange={e => setAttForm({ ...attForm, minutes_late: e.target.value ? Number(e.target.value) : undefined })} />
                    </div>
                  )}
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={attForm.notes || ''} onChange={e => setAttForm({ ...attForm, notes: e.target.value })} />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Modification Reason <span className="required">*</span></label>
                    <textarea className="form-textarea" required value={attForm.modification_reason} onChange={e => setAttForm({ ...attForm, modification_reason: e.target.value })} placeholder="Reason for modification..." />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAttendanceModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default StudentDetailPage;