import React, { useState, useEffect } from 'react';
import { list_classes, list_class_students, create_bulk_attendance } from '../api-client';
import type { Class, Student, BulkAttendanceRecord, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
const BulkPage: React.FC = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceData, setAttendanceData] = useState<Record<string, BulkAttendanceRecord>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_classes({ page_size: 100, status: 'active' });
        setClasses(res.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  useEffect(() => {
    if (selectedClass) {
      loadStudents();
    }
  }, [selectedClass]);
  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await list_class_students(selectedClass);
      setStudents(res.items);
      const initial: Record<string, BulkAttendanceRecord> = {};
      res.items.forEach(s => {
        initial[s.id] = { student_id: s.id, status: 'present', check_in_time: null, notes: null };
      });
      setAttendanceData(initial);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSubmit = async () => {
    if (!selectedClass) return;
    setSubmitting(true);
    try {
      const result = await create_bulk_attendance({
        class_id: selectedClass,
        attendance_date: selectedDate,
        records: Object.values(attendanceData)
      });
      setToast(`Success: ${result.created_count} created, ${result.updated_count} updated`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Attendance Entry</h1>
          <p className="page-subtitle">Submit attendance for an entire class</p>
        </div>
        <button className="btn btn-primary" onClick={handleSubmit} disabled={!selectedClass || submitting}>
          {submitting ? <span className="loading-spinner" /> : 'Submit Bulk Attendance'}
        </button>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px' }}>
          <div className="input-group" style={{ flex: 1 }}>
            <label className="input-label">Class</label>
            <select className="input" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              <option value="">Select class...</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="input-group" style={{ flex: 1 }}>
            <label className="input-label">Date</label>
            <input type="date" className="input" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
          </div>
        </div>
      </div>
      {loading ? (
        <div className="loading-container"><span className="loading-spinner" /></div>
      ) : students.length > 0 ? (
        <div className="card">
          <div className="attendance-grid">
            {students.map(s => (
              <div key={s.id} className="attendance-row">
                <div className="student-info">
                  <div className="student-avatar">{s.first_name[0]}{s.last_name[0]}</div>
                  <div>
                    <div className="student-name">{s.first_name} {s.last_name}</div>
                    <div className="student-id">{s.student_number}</div>
                  </div>
                </div>
                <select className="input status-select" value={attendanceData[s.id]?.status || 'present'} onChange={(e) => setAttendanceData(prev => ({ ...prev, [s.id]: { ...prev[s.id], status: e.target.value as AttendanceStatus } }))}>
                  {ATTENDANCE_STATUS_OPTIONS.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      ) : selectedClass ? (
        <div className="card"><div className="empty-state"><div className="empty-state-title">No students in this class</div></div></div>
      ) : null}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default BulkPage;