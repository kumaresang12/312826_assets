import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_class, update_class, list_students, create_student, update_student, delete_student,
  import_students_csv, export_students_csv, mark_attendance
} from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type {
  ClassResponse, ClassUpdateRequest, StudentResponse, StudentCreateRequest,
  StudentUpdateRequest, StudentListParams, AttendanceStatus
} from '../types';
import { CLASS_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ search: '' });
  const [tab, setTab] = useState<'students' | 'attendance'>('students');
  const [modalOpen, setModalOpen] = useState(false);
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentResponse | null>(null);
  const [studentForm, setStudentForm] = useState<StudentCreateRequest>({ first_name: '', last_name: '', student_number: '', email: '' });
  const [classForm, setClassForm] = useState<ClassUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, s] = await Promise.all([get_class(id), list_students(id, filters)]);
      setClassData(c);
      setStudents(s.items);
      const map: Record<string, AttendanceStatus> = {};
      s.items.forEach((st) => { map[st.id] = 'present'; });
      setAttendanceMap(map);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id, filters]);
  const openCreateStudent = () => {
    setEditStudent(null);
    setStudentForm({ first_name: '', last_name: '', student_number: '', email: '' });
    setModalOpen(true);
  };
  const openEditStudent = (s: StudentResponse) => {
    setEditStudent(s);
    setStudentForm({ first_name: s.first_name, last_name: s.last_name, student_number: s.student_number || '', email: s.email || '' });
    setModalOpen(true);
  };
  const handleSaveStudent = async () => {
    if (!id) return;
    setSaving(true);
    try {
      if (editStudent) {
        const updated = await update_student(editStudent.id, studentForm as StudentUpdateRequest);
        setStudents(students.map((s) => (s.id === updated.id ? updated : s)));
        showToast('Student updated', 'success');
      } else {
        const created = await create_student(id, studentForm);
        setStudents([...students, created]);
        setAttendanceMap({ ...attendanceMap, [created.id]: 'present' });
        showToast('Student added', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteStudent = async (s: StudentResponse) => {
    if (!window.confirm(`Remove "${s.first_name} ${s.last_name}"?`)) return;
    try {
      await delete_student(s.id);
      setStudents(students.filter((st) => st.id !== s.id));
      showToast('Student removed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditClass = () => {
    if (!classData) return;
    setClassForm({ name: classData.name, subject: classData.subject || '', room: classData.room || '', description: classData.description || '', status: classData.status });
    setClassModalOpen(true);
  };
  const handleSaveClass = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_class(id, classForm);
      setClassData(updated);
      setClassModalOpen(false);
      showToast('Class updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files?.[0]) return;
    try {
      const result = await import_students_csv(id, e.target.files[0]);
      showToast(`Imported ${result.imported_count} students${result.failed_count > 0 ? `, ${result.failed_count} failed` : ''}`, result.failed_count > 0 ? 'error' : 'success');
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
    e.target.value = '';
  };
  const handleExport = async () => {
    if (!id) return;
    try {
      const blob = await export_students_csv(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const toggleAttendance = (studentId: string, status: AttendanceStatus) => {
    setAttendanceMap({ ...attendanceMap, [studentId]: status });
  };
  const markAllAs = (status: AttendanceStatus) => {
    const newMap: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { newMap[s.id] = status; });
    setAttendanceMap(newMap);
  };
  const handleSaveAttendance = async () => {
    if (!id) return;
    setSavingAttendance(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const records = students.map((s) => ({ student_id: s.id, status: attendanceMap[s.id] || 'present' }));
      await mark_attendance(id, { date: today, records });
      showToast('Attendance saved', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSavingAttendance(false);
    }
  };
  const getRateClass = (rate: number | null) => {
    if (rate === null) return '';
    if (rate >= 90) return 'rate-good';
    if (rate >= 70) return 'rate-warning';
    return 'rate-danger';
  };
  const studentColumns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'ID', render: (v) => v || '—' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email', render: (v) => v || '—' },
    {
      key: 'attendance_rate',
      header: 'Attendance',
      render: (v) => v !== null ? <span className={getRateClass(v as number)}>{(v as number).toFixed(1)}%</span> : '—'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditStudent(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDeleteStudent(row)} title="Remove">🗑️</button>
        </div>
      )
    }
  ];
  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 40, width: 200, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 300 }} />
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate('/classes')}>←</button>
        <div className="detail-info">
          <h1 className="detail-title">{classData?.name}</h1>
          <p className="detail-meta">
            {classData?.subject && `${classData.subject} • `}
            {classData?.room && `Room ${classData.room} • `}
            {classData?.student_count} students
            <span className={`pill pill-${classData?.status}`} style={{ marginLeft: 8 }}>{classData?.status}</span>
          </p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEditClass}>Edit Class</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/classes/${id}/attendance`)}>View History</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/classes/${id}/reports`)}>View Report</button>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'students' ? 'active' : ''}`} onClick={() => setTab('students')}>Students</button>
        <button className={`tab ${tab === 'attendance' ? 'active' : ''}`} onClick={() => setTab('attendance')}>Take Attendance</button>
      </div>
      {tab === 'students' && (
        <>
          <div className="page-header">
            <input
              type="text"
              className="filter-input"
              placeholder="Search students..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary" onClick={openCreateStudent}>+ Add Student</button>
              <input type="file" accept=".csv" ref={fileInputRef} style={{ display: 'none' }} onChange={handleImport} />
              <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>Import CSV</button>
              <button className="btn btn-secondary" onClick={handleExport}>Export CSV</button>
            </div>
          </div>
          <div className="card">
            <DataTable data={students} columns={studentColumns} loading={false} />
            {students.length === 0 && (
              <div className="empty-state">
                <p>No students in this class.</p>
                <button className="btn btn-primary" onClick={openCreateStudent}>+ Add Student</button>
              </div>
            )}
          </div>
        </>
      )}
      {tab === 'attendance' && (
        <>
          <div className="bulk-actions">
            <button className="btn btn-success btn-sm" onClick={() => markAllAs('present')}>Mark All Present</button>
            <button className="btn btn-danger btn-sm" onClick={() => markAllAs('absent')}>Mark All Absent</button>
            <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={savingAttendance}>
              {savingAttendance ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
          <div className="card">
            {students.length === 0 ? (
              <div className="empty-state">
                <p>No students to mark attendance for.</p>
              </div>
            ) : (
              <div className="attendance-grid">
                {students.map((s) => (
                  <div key={s.id} className="attendance-row">
                    <span className="student-name">{s.last_name}, {s.first_name}</span>
                    <div className="attendance-toggle">
                      {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                        <button
                          key={status}
                          className={`toggle-btn ${status} ${attendanceMap[s.id] === status ? 'active' : ''}`}
                          onClick={() => toggleAttendance(s.id, status)}
                        >
                          {status === 'present' ? '✓' : '✗'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editStudent ? 'Edit Student' : 'Add Student'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={studentForm.first_name} onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={studentForm.last_name} onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Student Number</label>
                <input className="form-input" value={studentForm.student_number || ''} onChange={(e) => setStudentForm({ ...studentForm, student_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={studentForm.email || ''} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveStudent} disabled={saving || !studentForm.first_name || !studentForm.last_name}>
                {saving ? 'Saving...' : editStudent ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
      {classModalOpen && (
        <div className="modal-overlay" onClick={() => setClassModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setClassModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={classForm.name || ''} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input className="form-input" value={classForm.subject || ''} onChange={(e) => setClassForm({ ...classForm, subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Room</label>
                <input className="form-input" value={classForm.room || ''} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={classForm.description || ''} onChange={(e) => setClassForm({ ...classForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={classForm.status || ''} onChange={(e) => setClassForm({ ...classForm, status: e.target.value as ClassUpdateRequest['status'] })}>
                  {CLASS_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setClassModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveClass} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}