import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  get_student,
  update_student,
  get_student_attendance_history,
  list_classes,
} from '../api-client';
import type {
  StudentResponse,
  StudentUpdate,
  AttendanceRecordResponse,
  AttendanceHistoryResponse,
  ClassResponse,
} from '../types';

function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [attendanceData, setAttendanceData] = useState<AttendanceHistoryResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [filters, setFilters] = useState<{ class_id?: string; start_date?: string; end_date?: string }>({});
  const [showEditModal, setShowEditModal] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadStudent = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_student(id);
      setStudent(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id]);

  const loadAttendance = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_student_attendance_history(id, { ...filters, page_size: 100 });
      setAttendanceData(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id, filters]);

  const loadClasses = useCallback(async () => {
    try {
      const res = await list_classes({ page_size: 100 });
      setClasses(res.items);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([loadStudent(), loadClasses()]);
      setLoading(false);
    };
    load();
  }, [loadStudent, loadClasses]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handleUpdate = async (data: StudentUpdate) => {
    if (!id) return;
    try {
      const updated = await update_student(id, data);
      setStudent(updated);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const attendanceColumns: Column<AttendanceRecordResponse>[] = [
    { key: 'date', header: 'Date' },
    {
      key: 'class_id',
      header: 'Class',
      render: (v) => {
        const cls = classes.find((c) => c.id === v);
        return cls ? cls.name : String(v);
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => (
        <span className={`status-pill ${String(v).toLowerCase()}`}>
          {String(v)}
        </span>
      ),
    },
    { key: 'notes', header: 'Notes', render: (v) => v || '—' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!student) return <div className="empty-state"><h3>Student not found</h3></div>;

  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <button className="back-link" onClick={() => navigate('/students')}>
        ← Back to Students
      </button>
      <div className="detail-header">
        <div>
          <h1 className="page-title">{student.last_name}, {student.first_name}</h1>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-xs)' }}>
            {student.student_number}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>
          Edit Student
        </button>
      </div>
      <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
        <div className="card-body">
          <div className="detail-info">
            <div className="detail-item">
              <span className="detail-label">Student Number</span>
              <span className="detail-value">{student.student_number}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">First Name</span>
              <span className="detail-value">{student.first_name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Last Name</span>
              <span className="detail-value">{student.last_name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email</span>
              <span className="detail-value">{student.email || '—'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth</span>
              <span className="detail-value">{student.date_of_birth || '—'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <span className={`status-pill ${student.is_active ? 'active' : 'inactive'}`}>
                {student.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Attendance History</span>
          {attendanceData && (
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
              Attendance: {attendanceData.attendance_percentage.toFixed(1)}%
            </span>
          )}
        </div>
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select
                className="filter-select"
                value={filters.class_id || ''}
                onChange={(e) => setFilters((p) => ({ ...p, class_id: e.target.value || undefined }))}
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Start Date</label>
              <input
                type="date"
                className="filter-input"
                value={filters.start_date || ''}
                onChange={(e) => setFilters((p) => ({ ...p, start_date: e.target.value || undefined }))}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">End Date</label>
              <input
                type="date"
                className="filter-input"
                value={filters.end_date || ''}
                onChange={(e) => setFilters((p) => ({ ...p, end_date: e.target.value || undefined }))}
              />
            </div>
          </div>
          {attendanceData && (
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{attendanceData.total}</div>
                <div className="stat-label">Total Records</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: 'var(--color-present)' }}>
                  {attendanceData.present_count}
                </div>
                <div className="stat-label">Present</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: 'var(--color-absent)' }}>
                  {attendanceData.absent_count}
                </div>
                <div className="stat-label">Absent</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{attendanceData.attendance_percentage.toFixed(1)}%</div>
                <div className="stat-label">Attendance Rate</div>
              </div>
            </div>
          )}
          {!attendanceData || attendanceData.items.length === 0 ? (
            <div className="empty-state">
              <h3 className="empty-state-title">No attendance records</h3>
              <p className="empty-state-text">Attendance records will appear here once submitted.</p>
            </div>
          ) : (
            <DataTable
              data={attendanceData.items}
              columns={attendanceColumns}
              keyExtractor={(row) => row.id}
            />
          )}
        </div>
      </div>
      {showEditModal && (
        <EditStudentModal
          studentData={student}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}

interface EditStudentModalProps {
  studentData: StudentResponse;
  onClose: () => void;
  onSubmit: (data: StudentUpdate) => void;
}

function EditStudentModal({ studentData, onClose, onSubmit }: EditStudentModalProps) {
  const [form, setForm] = useState<StudentUpdate>({
    student_number: studentData.student_number,
    first_name: studentData.first_name,
    last_name: studentData.last_name,
    email: studentData.email,
    date_of_birth: studentData.date_of_birth,
    is_active: studentData.is_active,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...form,
      email: form.email || null,
      date_of_birth: form.date_of_birth || null,
    };
    await onSubmit(payload);
    setSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Edit Student</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Student Number</label>
              <input
                type="text"
                className="form-input"
                value={form.student_number ?? ''}
                onChange={(e) => setForm({ ...form, student_number: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">First Name</label>
              <input
                type="text"
                className="form-input"
                value={form.first_name ?? ''}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Last Name</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name ?? ''}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={form.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth ?? ''}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            </div>
            <div className="form-group">
              <div className="form-checkbox-group">
                <input
                  type="checkbox"
                  className="form-checkbox"
                  id="edit_student_is_active"
                  checked={form.is_active ?? true}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <label htmlFor="edit_student_is_active">Active</label>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentDetailPage;