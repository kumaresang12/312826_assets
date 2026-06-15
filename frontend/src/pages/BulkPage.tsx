import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_classes, list_class_students, bulk_mark_attendance } from '../api-client';
import type { ClassResponse, StudentResponse, AttendanceStatus, BulkAttendanceRecord } from '../types';

export default function BulkPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('class_id') || '');
  const [date, setDate] = useState(searchParams.get('date') || new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100 });
      setClasses(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const loadStudents = async (classId: string) => {
    setLoading(true);
    try {
      const res = await list_class_students(classId, { page_size: 100 });
      setStudents(res.items);
      const defaultAttendance: Record<string, AttendanceStatus> = {};
      res.items.forEach(s => { defaultAttendance[s.id] = 'present'; });
      setAttendance(defaultAttendance);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadClasses(); }, []);
  useEffect(() => { if (selectedClassId) loadStudents(selectedClassId); }, [selectedClassId]);

  const setAllStatus = (status: AttendanceStatus) => {
    const updated: Record<string, AttendanceStatus> = {};
    students.forEach(s => { updated[s.id] = status; });
    setAttendance(updated);
  };

  const handleSave = async () => {
    if (!selectedClassId) return;
    setSaving(true);
    try {
      const records: BulkAttendanceRecord[] = Object.entries(attendance).map(([student_id, status]) => ({
        student_id,
        status
      }));
      const res = await bulk_mark_attendance({ class_id: selectedClassId, date, attendance_records: records });
      setToast(`Marked ${res.marked_count} students: ${res.present_count} present, ${res.absent_count} absent, ${res.late_count} late, ${res.leave_count} leave`);
      setTimeout(() => navigate('/attendance'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const statusButtons: { status: AttendanceStatus; label: string }[] = [
    { status: 'present', label: 'P' },
    { status: 'absent', label: 'A' },
    { status: 'late', label: 'L' },
    { status: 'leave', label: 'V' }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Attendance Entry</h1>
          <p className="page-subtitle">Mark attendance for an entire class</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>← Back</button>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <div className="form-row">
            <div className="form-group mb-0">
              <label className="form-label">Class</label>
              <select className="form-select" value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.grade_level})</option>)}
              </select>
            </div>
            <div className="form-group mb-0">
              <label className="form-label">Date</label>
              <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {selectedClassId && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{students.length} Students</h3>
            <div className="flex gap-1">
              <button className="btn btn-sm btn-secondary" onClick={() => setAllStatus('present')}>All Present</button>
              <button className="btn btn-sm btn-secondary" onClick={() => setAllStatus('absent')}>All Absent</button>
            </div>
          </div>
          <div className="card-body">
            {loading ? (
              <div className="loading-container"><div className="loading-spinner" /></div>
            ) : students.length === 0 ? (
              <p className="text-muted text-center">No students in this class</p>
            ) : (
              <div className="attendance-grid">
                {students.map(s => (
                  <div key={s.id} className="attendance-row">
                    <div className="attendance-student">
                      <span>{s.full_name}</span>
                      <span className="text-muted text-sm" style={{ marginLeft: '8px' }}>{s.student_id_number}</span>
                    </div>
                    <div className="attendance-buttons">
                      {statusButtons.map(btn => (
                        <button
                          key={btn.status}
                          className={`attendance-btn ${btn.status} ${attendance[s.id] === btn.status ? 'active' : ''}`}
                          onClick={() => setAttendance({ ...attendance, [s.id]: btn.status })}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {students.length > 0 && (
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}