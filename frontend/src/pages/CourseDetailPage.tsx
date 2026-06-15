import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_course, update_course, list_attendance_records, create_bulk_attendance, list_students } from '../api-client';
import type { CourseResponse, CourseUpdate, AttendanceResponse, StudentResponse, AttendanceStatus, AttendanceMethod, BulkAttendanceRecord } from '../types';
import { COURSE_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS, ATTENDANCE_METHOD_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', archived: 'pill-orange' };
const attStatusPillClass: Record<string, string> = { present: 'pill-green', absent: 'pill-red', late: 'pill-yellow', excused: 'pill-blue' };
function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [form, setForm] = useState<CourseUpdate>({});
  const [bulkMethod, setBulkMethod] = useState<AttendanceMethod>('manual');
  const [bulkRecords, setBulkRecords] = useState<{ student_id: string; student_name: string; checked: boolean; status: AttendanceStatus }[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [courseRes, attendanceRes, studentsRes] = await Promise.all([
          get_course(id),
          list_attendance_records({ course_id: id, page_size: 50 }),
          list_students({ page_size: 100 })
        ]);
        setCourse(courseRes);
        setAttendance(attendanceRes.items);
        setStudents(studentsRes.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!course) return;
    setForm({ name: course.name, description: course.description, instructor_name: course.instructor_name, start_date: course.start_date, end_date: course.end_date, schedule: course.schedule, room: course.room, capacity: course.capacity, status: course.status });
    setModalOpen(true);
  };
  const openBulk = () => {
    setBulkMethod('manual');
    setBulkRecords(students.map(s => ({ student_id: s.id, student_name: `${s.first_name} ${s.last_name}`, checked: false, status: 'present' as AttendanceStatus })));
    setBulkModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_course(id, form);
      setCourse(updated);
      showToast('Course updated', 'success');
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleBulkSubmit = async () => {
    if (!id) return;
    const records: BulkAttendanceRecord[] = bulkRecords.filter(r => r.checked).map(r => ({ student_id: r.student_id, status: r.status }));
    if (records.length === 0) {
      showToast('Select at least one student', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_bulk_attendance({ course_id: id, method: bulkMethod, records });
      const attendanceRes = await list_attendance_records({ course_id: id, page_size: 50 });
      setAttendance(attendanceRes.items);
      showToast(`${records.length} records created`, 'success');
      setBulkModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const attColumns: Column<AttendanceResponse>[] = [
    { key: 'recorded_at', header: 'Date', render: v => new Date(v as string).toLocaleString() },
    { key: 'student_name', header: 'Student' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${attStatusPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'method', header: 'Method', render: v => String(v).replace('_', ' ') },
    { key: 'notes', header: 'Notes', render: v => v || '-' }
  ];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!course) return <div className="card"><p>Course not found</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '16px' }}>← Back</button>
          <h1 className="page-title">{course.name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{course.course_code}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openBulk}>+ Record Attendance</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit Course</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="detail-section-title">Course Information</h3>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{course.description || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Instructor</span><span className="detail-value">{course.instructor_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{course.schedule || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Room</span><span className="detail-value">{course.room || '-'}</span></div>
        </div>
        <div className="card">
          <h3 className="detail-section-title">Schedule & Capacity</h3>
          <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{course.start_date}</span></div>
          <div className="detail-row"><span className="detail-label">End Date</span><span className="detail-value">{course.end_date}</span></div>
          <div className="detail-row"><span className="detail-label">Capacity</span><span className="detail-value">{course.capacity || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Enrolled</span><span className="detail-value">{course.enrolled_count ?? '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill ${statusPillClass[course.status]}`}>{course.status}</span></span></div>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Attendance History</h3>
        <DataTable data={attendance} columns={attColumns} keyExtractor={r => r.id} emptyMessage="No attendance records" />
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Course</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Instructor</label><input className="form-input" value={form.instructor_name || ''} onChange={e => setForm({ ...form, instructor_name: e.target.value })} /></div>
              </div>
              <div className="form-row-full"><div className="form-group"><label className="form-label">Description</label><textarea className="form-input form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date</label><input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">End Date</label><input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Schedule</label><input className="form-input" value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Room</label><input className="form-input" value={form.room || ''} onChange={e => setForm({ ...form, room: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Capacity</label><input className="form-input" type="number" value={form.capacity || ''} onChange={e => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as CourseUpdate['status'] })}>{COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {bulkModalOpen && (
        <div className="modal-overlay" onClick={() => setBulkModalOpen(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Attendance for {course.name}</h3>
              <button className="modal-close" onClick={() => setBulkModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Method</label><select className="form-select" value={bulkMethod} onChange={e => setBulkMethod(e.target.value as AttendanceMethod)}>{ATTENDANCE_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="bulk-grid">
                {bulkRecords.map((r, i) => (
                  <div key={r.student_id} className="bulk-item">
                    <input type="checkbox" className="bulk-checkbox" checked={r.checked} onChange={e => { const arr = [...bulkRecords]; arr[i].checked = e.target.checked; setBulkRecords(arr); }} />
                    <span className="bulk-name">{r.student_name}</span>
                    <select className="form-select bulk-select" value={r.status} onChange={e => { const arr = [...bulkRecords]; arr[i].status = e.target.value as AttendanceStatus; setBulkRecords(arr); }}>{ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkSubmit} disabled={saving}>{saving ? 'Saving...' : `Save ${bulkRecords.filter(r => r.checked).length} Records`}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default CourseDetailPage;