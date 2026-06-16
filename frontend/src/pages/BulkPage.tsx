import { useState, useEffect } from 'react';
import { list_classes, list_enrollments, create_bulk_attendance } from '../api-client';
import type { Class, Enrollment, AttendanceStatus, BulkAttendanceRecord } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function BulkPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_classes({ is_active: true, page_size: 100 });
        setClasses(res.items);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => {
    if (!selectedClass) { setEnrollments([]); return; }
    const load = async () => {
      try {
        const res = await list_enrollments({ class_id: selectedClass, status: 'Active', page_size: 100 });
        setEnrollments(res.items);
        const defaults: Record<string, AttendanceStatus> = {};
        res.items.forEach(e => { defaults[e.student_id] = 'Present'; });
        setStatuses(defaults);
      } catch (e) { console.error(e); }
    };
    load();
  }, [selectedClass]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSubmit = async () => {
    if (!selectedClass || !date) return;
    setSubmitting(true);
    try {
      const records: BulkAttendanceRecord[] = enrollments.map(e => ({
        student_id: e.student_id,
        status: statuses[e.student_id] || 'Present'
      }));
      await create_bulk_attendance({ class_id: selectedClass, date, records });
      setToast({ message: 'Bulk attendance saved', type: 'success' });
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Attendance</h1>
          <p className="page-subtitle">Record attendance for an entire class</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select className="select" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            <option value="">Select a class...</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        {selectedClass && enrollments.length > 0 && (
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting} style={{ alignSelf: 'flex-end' }}>
            {submitting ? 'Saving...' : 'Save Attendance'}
          </button>
        )}
      </div>
      {!selectedClass ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">Select a class</div>
          </div>
        </div>
      ) : enrollments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No active students</div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="attendance-grid">
            {enrollments.map(e => (
              <div key={e.student_id} className="attendance-row">
                <div className="student-info">
                  <div className="student-avatar">{e.student_name.charAt(0)}</div>
                  <div style={{ fontWeight: 500 }}>{e.student_name}</div>
                </div>
                <select className="status-select" value={statuses[e.student_id] || 'Present'} onChange={ev => setStatuses(s => ({ ...s, [e.student_id]: ev.target.value as AttendanceStatus }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
                <div />
              </div>
            ))}
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}