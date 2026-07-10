import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  get_class,
  update_class,
  get_class_roster,
  enroll_student_in_class,
  remove_student_from_class,
  get_class_attendance,
  submit_class_attendance,
  get_class_attendance_history,
  list_students,
} from '../api-client';
import type {
  ClassResponse,
  ClassUpdate,
  EnrollmentResponse,
  ClassAttendanceResponse,
  AttendanceStatus,
  DailyAttendanceSummary,
  StudentResponse,
} from '../types';

type TabType = 'roster' | 'attendance' | 'history';

function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('attendance');
  const [roster, setRoster] = useState<EnrollmentResponse[]>([]);
  const [attendance, setAttendance] = useState<ClassAttendanceResponse | null>(null);
  const [attendanceState, setAttendanceState] = useState<Record<string, AttendanceStatus>>({});
  const [history, setHistory] = useState<DailyAttendanceSummary[]>([]);
  const [historyFilters, setHistoryFilters] = useState<{ start_date?: string; end_date?: string }>({});
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadClass = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_class(id);
      setClassData(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id]);

  const loadRoster = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_class_roster(id, { page_size: 100 });
      setRoster(data.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id]);

  const loadAttendance = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_class_attendance(id);
      setAttendance(data);
      const state: Record<string, AttendanceStatus> = {};
      data.records.forEach((r) => { state[r.student_id] = r.status; });
      setAttendanceState(state);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id]);

  const loadHistory = useCallback(async () => {
    if (!id) return;
    try {
      const data = await get_class_attendance_history(id, { ...historyFilters, page_size: 30 });
      setHistory(data.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  }, [id, historyFilters]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await loadClass();
      setLoading(false);
    };
    load();
  }, [loadClass]);

  useEffect(() => {
    if (activeTab === 'roster') loadRoster();
    else if (activeTab === 'attendance') loadAttendance();
    else if (activeTab === 'history') loadHistory();
  }, [activeTab, loadRoster, loadAttendance, loadHistory]);

  const handleUpdate = async (data: ClassUpdate) => {
    if (!id) return;
    try {
      const updated = await update_class(id, data);
      setClassData(updated);
      showToast('Class updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleEnroll = async (studentId: string) => {
    if (!id) return;
    try {
      await enroll_student_in_class(id, { student_id: studentId });
      showToast('Student enrolled successfully', 'success');
      setShowEnrollModal(false);
      loadRoster();
      loadClass();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!id || !window.confirm('Remove student from class?')) return;
    try {
      await remove_student_from_class(id, studentId);
      showToast('Student removed successfully', 'success');
      loadRoster();
      loadClass();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceState((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllPresent = () => {
    const newState: Record<string, AttendanceStatus> = {};
    roster.forEach((e) => { newState[e.student_id] = 'PRESENT'; });
    setAttendanceState(newState);
  };

  const handleSubmitAttendance = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const records = Object.entries(attendanceState).map(([student_id, status]) => ({
        student_id,
        status,
      }));
      const today = new Date().toISOString().split('T')[0];
      await submit_class_attendance(id, { date: today, records });
      showToast('Attendance submitted successfully', 'success');
      loadAttendance();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const rosterColumns: Column<EnrollmentResponse>[] = [
    { key: 'student', header: 'Student Number', render: (_, row) => row.student.student_number },
    { key: 'student', header: 'Name', render: (_, row) => `${row.student.last_name}, ${row.student.first_name}` },
    { key: 'enrolled_date', header: 'Enrolled Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn-icon"
          onClick={() => handleRemoveStudent(row.student_id)}
          title="Remove"
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      ),
    },
  ];

  const historyColumns: Column<DailyAttendanceSummary>[] = [
    { key: 'date', header: 'Date' },
    { key: 'present_count', header: 'Present' },
    { key: 'absent_count', header: 'Absent' },
    { key: 'total_students', header: 'Total' },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      render: (v) => `${Number(v).toFixed(1)}%`,
    },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!classData) return <div className="empty-state"><h3>Class not found</h3></div>;

  const presentCount = Object.values(attendanceState).filter((s) => s === 'PRESENT').length;
  const absentCount = Object.values(attendanceState).filter((s) => s === 'ABSENT').length;

  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <button className="back-link" onClick={() => navigate('/classes')}>
        ← Back to Classes
      </button>
      <div className="detail-header">
        <div>
          <h1 className="page-title">{classData.name}</h1>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--spacing-xs)' }}>
            {classData.code}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>
          Edit Class
        </button>
      </div>
      <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
        <div className="card-body">
          <div className="detail-info">
            <div className="detail-item">
              <span className="detail-label">Academic Year</span>
              <span className="detail-value">{classData.academic_year}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Schedule</span>
              <span className="detail-value">{classData.schedule || '—'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Capacity</span>
              <span className="detail-value">{classData.capacity || '—'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Students</span>
              <span className="detail-value">{classData.student_count}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <span className={`status-pill ${classData.is_active ? 'active' : 'inactive'}`}>
                {classData.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            {classData.description && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <span className="detail-label">Description</span>
                <span className="detail-value">{classData.description}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendance')}
        >
          Take Attendance
        </button>
        <button
          className={`tab ${activeTab === 'roster' ? 'active' : ''}`}
          onClick={() => setActiveTab('roster')}
        >
          Roster
        </button>
        <button
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History
        </button>
      </div>
      {activeTab === 'attendance' && (
        <div className="card">
          <div className="card-body">
            <div className="attendance-actions">
              <div className="attendance-summary">
                <div className="summary-item">
                  <span className="summary-dot present" />
                  <span>Present: {presentCount}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-dot absent" />
                  <span>Absent: {absentCount}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <button className="btn btn-secondary" onClick={handleMarkAllPresent}>
                  Mark All Present
                </button>
                <button
                  className="btn btn-success"
                  onClick={handleSubmitAttendance}
                  disabled={submitting || attendance?.is_submitted}
                >
                  {submitting ? 'Submitting...' : attendance?.is_submitted ? 'Already Submitted' : 'Submit Attendance'}
                </button>
              </div>
            </div>
            {roster.length === 0 ? (
              <div className="empty-state">
                <h3 className="empty-state-title">No students enrolled</h3>
                <p className="empty-state-text">Enroll students in the Roster tab first.</p>
              </div>
            ) : (
              <div className="attendance-grid">
                {roster.sort((a, b) => a.student.last_name.localeCompare(b.student.last_name)).map((enrollment) => {
                  const status = attendanceState[enrollment.student_id];
                  return (
                    <div
                      key={enrollment.id}
                      className={`attendance-row ${status === 'PRESENT' ? 'present' : status === 'ABSENT' ? 'absent' : ''}`}
                    >
                      <div className="attendance-student">
                        <span className="attendance-student-name">
                          {enrollment.student.last_name}, {enrollment.student.first_name}
                        </span>
                        <span className="attendance-student-number">
                          {enrollment.student.student_number}
                        </span>
                      </div>
                      <div className="attendance-buttons">
                        <button
                          className={`attendance-btn present-btn ${status === 'PRESENT' ? 'active' : ''}`}
                          onClick={() => handleStatusChange(enrollment.student_id, 'PRESENT')}
                        >
                          Present
                        </button>
                        <button
                          className={`attendance-btn absent-btn ${status === 'ABSENT' ? 'active' : ''}`}
                          onClick={() => handleStatusChange(enrollment.student_id, 'ABSENT')}
                        >
                          Absent
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {activeTab === 'roster' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Students ({roster.length})</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowEnrollModal(true)}>
              + Enroll Student
            </button>
          </div>
          {roster.length === 0 ? (
            <div className="empty-state">
              <h3 className="empty-state-title">No students enrolled</h3>
              <p className="empty-state-text">Click "Enroll Student" to add students to this class.</p>
            </div>
          ) : (
            <DataTable
              data={roster}
              columns={rosterColumns}
              keyExtractor={(row) => row.id}
            />
          )}
        </div>
      )}
      {activeTab === 'history' && (
        <div className="card">
          <div className="card-body">
            <div className="filters-bar">
              <div className="filter-group">
                <label className="filter-label">Start Date</label>
                <input
                  type="date"
                  className="filter-input"
                  value={historyFilters.start_date || ''}
                  onChange={(e) => setHistoryFilters((p) => ({ ...p, start_date: e.target.value || undefined }))}
                />
              </div>
              <div className="filter-group">
                <label className="filter-label">End Date</label>
                <input
                  type="date"
                  className="filter-input"
                  value={historyFilters.end_date || ''}
                  onChange={(e) => setHistoryFilters((p) => ({ ...p, end_date: e.target.value || undefined }))}
                />
              </div>
            </div>
            {history.length === 0 ? (
              <div className="empty-state">
                <h3 className="empty-state-title">No attendance history</h3>
                <p className="empty-state-text">Attendance records will appear here once submitted.</p>
              </div>
            ) : (
              <DataTable
                data={history}
                columns={historyColumns}
                keyExtractor={(row) => row.date}
              />
            )}
          </div>
        </div>
      )}
      {showEditModal && (
        <EditClassModal
          classData={classData}
          onClose={() => setShowEditModal(false)}
          onSubmit={handleUpdate}
        />
      )}
      {showEnrollModal && (
        <EnrollStudentModal
          classId={id!}
          enrolledStudentIds={roster.map((r) => r.student_id)}
          onClose={() => setShowEnrollModal(false)}
          onEnroll={handleEnroll}
        />
      )}
    </div>
  );
}

interface EditClassModalProps {
  classData: ClassResponse;
  onClose: () => void;
  onSubmit: (data: ClassUpdate) => void;
}

function EditClassModal({ classData, onClose, onSubmit }: EditClassModalProps) {
  const [form, setForm] = useState<ClassUpdate>({
    name: classData.name,
    code: classData.code,
    academic_year: classData.academic_year,
    description: classData.description,
    schedule: classData.schedule,
    capacity: classData.capacity ?? undefined,
    is_active: classData.is_active,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onSubmit(form);
    setSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Edit Class</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={form.name ?? ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Code</label>
              <input
                type="text"
                className="form-input"
                value={form.code ?? ''}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Academic Year</label>
              <input
                type="text"
                className="form-input"
                value={form.academic_year ?? ''}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={form.description ?? ''}
                onChange={(e) => setForm({ ...form, description: e.target.value || null })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Schedule</label>
              <input
                type="text"
                className="form-input"
                value={form.schedule ?? ''}
                onChange={(e) => setForm({ ...form, schedule: e.target.value || null })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Capacity</label>
              <input
                type="number"
                className="form-input"
                value={form.capacity ?? ''}
                onChange={(e) => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })}
                min={1}
                max={100}
              />
            </div>
            <div className="form-group">
              <div className="form-checkbox-group">
                <input
                  type="checkbox"
                  className="form-checkbox"
                  id="edit_is_active"
                  checked={form.is_active ?? true}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                <label htmlFor="edit_is_active">Active</label>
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

interface EnrollStudentModalProps {
  classId: string;
  enrolledStudentIds: string[];
  onClose: () => void;
  onEnroll: (studentId: string) => void;
}

function EnrollStudentModal({ enrolledStudentIds, onClose, onEnroll }: EnrollStudentModalProps) {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_students({ is_active: true, page_size: 100, search: search || undefined });
        setStudents(res.items.filter((s) => !enrolledStudentIds.includes(s.id)));
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [search, enrolledStudentIds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    await onEnroll(selected);
    setSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Enroll Student</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Search Student</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or student number"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Select Student</label>
              {loading ? (
                <p>Loading...</p>
              ) : students.length === 0 ? (
                <p>No available students found</p>
              ) : (
                <select
                  className="form-select"
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  required
                >
                  <option value="">-- Select a student --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.last_name}, {s.first_name} ({s.student_number})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !selected}>
              {submitting ? 'Enrolling...' : 'Enroll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ClassDetailPage;