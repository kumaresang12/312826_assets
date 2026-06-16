import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, update_class, get_class_roster, bulk_create_attendance, list_students, create_enrollment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Class, ClassUpdate, EnrollmentWithStudent, EnrollmentCreate, Student, BulkAttendanceCreate, BulkAttendanceRecord } from '../types';
import { ENROLLMENT_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
import type { AttendanceStatus } from '../types';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<Class | null>(null);
  const [roster, setRoster] = useState<EnrollmentWithStudent[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showEditClass, setShowEditClass] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [classForm, setClassForm] = useState<ClassUpdate>({});
  const [attendanceForm, setAttendanceForm] = useState<BulkAttendanceCreate>({ class_id: '', date: '', records: [] });
  const [enrollForm, setEnrollForm] = useState<EnrollmentCreate>({ student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrollment_date: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      try {
        const [cls, rosterData, studentsRes] = await Promise.all([
          get_class(id),
          get_class_roster(id, statusFilter || undefined),
          list_students({ page_size: 100 })
        ]);
        setClassData(cls);
        setRoster(rosterData);
        setAllStudents(studentsRes.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, statusFilter]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadRoster = async () => {
    if (!id) return;
    const data = await get_class_roster(id, statusFilter || undefined);
    setRoster(data);
  };
  const openEditClass = () => {
    if (!classData) return;
    setClassForm({
      name: classData.name,
      grade_level: classData.grade_level,
      academic_year: classData.academic_year,
      teacher_name: classData.teacher_name || undefined,
      room_number: classData.room_number || undefined,
      capacity: classData.capacity,
      is_active: classData.is_active
    });
    setShowEditClass(true);
  };
  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_class(id, classForm);
      setClassData(updated);
      setShowEditClass(false);
      showToast('Class updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openAttendanceModal = () => {
    if (!id) return;
    const records: BulkAttendanceRecord[] = roster.map(r => ({ student_id: r.student_id, status: 'Present' as AttendanceStatus }));
    setAttendanceForm({
      class_id: id,
      date: new Date().toISOString().split('T')[0],
      records
    });
    setShowAttendance(true);
  };
  const updateAttendanceStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceForm(f => ({
      ...f,
      records: f.records.map(r => r.student_id === studentId ? { ...r, status } : r)
    }));
  };
  const handleSubmitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await bulk_create_attendance(attendanceForm);
      setShowAttendance(false);
      showToast('Attendance recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openEnrollModal = () => {
    if (!id || !classData) return;
    setEnrollForm({
      student_id: '',
      class_id: id,
      academic_year: classData.academic_year,
      status: 'Enrolled',
      enrollment_date: new Date().toISOString().split('T')[0]
    });
    setShowEnrollModal(true);
  };
  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_enrollment(enrollForm);
      setShowEnrollModal(false);
      showToast('Student enrolled', 'success');
      loadRoster();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green',
      Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getStudentName = (studentId: string) => roster.find(r => r.student_id === studentId)?.student_name || '';
  const rosterColumns: Column<EnrollmentWithStudent>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'student_name', header: 'Student Name' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'enrollment_date', header: 'Enrolled' }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!classData) return <div className="card"><div className="card-body">Class not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-avatar">📚</div>
          <div className="detail-info">
            <h1>{classData.name}</h1>
            <p className="detail-subtitle">{classData.grade_level} • {classData.academic_year} • {classData.enrolled_count}/{classData.capacity} students</p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/classes')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditClass}>Edit Class</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header"><h2 className="card-title">Class Information</h2></div>
        <div className="card-body">
          <div className="info-grid">
            <div className="info-item"><span className="info-label">Teacher</span><span className="info-value">{classData.teacher_name || '-'}</span></div>
            <div className="info-item"><span className="info-label">Room</span><span className="info-value">{classData.room_number || '-'}</span></div>
            <div className="info-item"><span className="info-label">Status</span><span className="info-value">{classData.is_active ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span>}</span></div>
            <div className="info-item"><span className="info-label">Capacity</span><span className="info-value">{classData.enrolled_count}/{classData.capacity}</span></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Class Roster</h2>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-sm btn-secondary" onClick={openAttendanceModal}>Mark Attendance</button>
            <button className="btn btn-sm btn-primary" onClick={openEnrollModal}>+ Enroll Student</button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="">All</option>
                {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <DataTable data={roster} columns={rosterColumns} onRowClick={(row) => navigate(`/students/${row.student_id}`)} emptyMessage="No students in roster" emptyIcon="👥" />
        </div>
      </div>
      {showEditClass && (
        <div className="modal-overlay" onClick={() => setShowEditClass(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Class</h2>
              <button className="modal-close" onClick={() => setShowEditClass(false)}>×</button>
            </div>
            <form onSubmit={handleUpdateClass}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Name</label>
                    <input type="text" className="form-input" value={classForm.name || ''} onChange={e => setClassForm({ ...classForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <input type="text" className="form-input" value={classForm.grade_level || ''} onChange={e => setClassForm({ ...classForm, grade_level: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Year</label>
                    <input type="text" className="form-input" value={classForm.academic_year || ''} onChange={e => setClassForm({ ...classForm, academic_year: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teacher</label>
                    <input type="text" className="form-input" value={classForm.teacher_name || ''} onChange={e => setClassForm({ ...classForm, teacher_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Room</label>
                    <input type="text" className="form-input" value={classForm.room_number || ''} onChange={e => setClassForm({ ...classForm, room_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity</label>
                    <input type="number" className="form-input" min={1} value={classForm.capacity || 0} onChange={e => setClassForm({ ...classForm, capacity: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <div className="form-checkbox-group">
                      <input type="checkbox" className="form-checkbox" checked={classForm.is_active ?? true} onChange={e => setClassForm({ ...classForm, is_active: e.target.checked })} />
                      <label className="form-label">Active</label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditClass(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showAttendance && (
        <div className="modal-overlay" onClick={() => setShowAttendance(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowAttendance(false)}>×</button>
            </div>
            <form onSubmit={handleSubmitAttendance}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: '20px' }}>
                  <label className="form-label">Date</label>
                  <input type="date" className="form-input" value={attendanceForm.date} onChange={e => setAttendanceForm({ ...attendanceForm, date: e.target.value })} required />
                </div>
                <table className="bulk-table">
                  <thead>
                    <tr><th>Student</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {attendanceForm.records.map(r => (
                      <tr key={r.student_id}>
                        <td>{getStudentName(r.student_id)}</td>
                        <td>
                          <select className="bulk-select" value={r.status} onChange={e => updateAttendanceStatus(r.student_id, e.target.value as AttendanceStatus)}>
                            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAttendance(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student</h2>
              <button className="modal-close" onClick={() => setShowEnrollModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnrollSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Student <span className="required">*</span></label>
                    <select className="form-select" required value={enrollForm.student_id} onChange={e => setEnrollForm({ ...enrollForm, student_id: e.target.value })}>
                      <option value="">Select Student</option>
                      {allStudents.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={enrollForm.status} onChange={e => setEnrollForm({ ...enrollForm, status: e.target.value as EnrollmentCreate['status'] })}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Date</label>
                    <input type="date" className="form-input" value={enrollForm.enrollment_date} onChange={e => setEnrollForm({ ...enrollForm, enrollment_date: e.target.value })} required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Enroll'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}