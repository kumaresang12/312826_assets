import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { get_class, list_students_by_class, get_attendance_draft, save_attendance_draft, create_attendance, get_attendance_by_class_date, update_attendance } from '../api-client';
import type { ClassResponse, StudentResponse, AttendanceRecordItem, AttendanceStatus, AttendanceResponse } from '../types';
export default function DraftPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dateParam = searchParams.get('date');
  const isEdit = searchParams.get('edit') === 'true';
  const [classInfo, setClassInfo] = useState<ClassResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [records, setRecords] = useState<Map<string, AttendanceStatus>>(new Map());
  const [existingAttendance, setExistingAttendance] = useState<AttendanceResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState(dateParam || new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (classId) loadData();
  }, [classId, selectedDate]);
  const loadData = async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const [cls, studs] = await Promise.all([get_class(classId), list_students_by_class(classId, { is_active: true })]);
      setClassInfo(cls);
      setStudents(studs);
      const newRecords = new Map<string, AttendanceStatus>();
      if (isEdit && dateParam) {
        try {
          const existing = await get_attendance_by_class_date(classId, selectedDate);
          setExistingAttendance(existing);
          existing.records.forEach((r) => newRecords.set(r.student_id, r.status));
        } catch {
          setExistingAttendance(null);
        }
      } else {
        try {
          const draft = await get_attendance_draft(classId, selectedDate);
          draft.records.forEach((r) => newRecords.set(r.student_id, r.status));
          setLastSaved(draft.last_saved_at);
        } catch {
          setLastSaved(null);
        }
      }
      setRecords(newRecords);
      setHasChanges(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    const newRecords = new Map(records);
    newRecords.set(studentId, status);
    setRecords(newRecords);
    setHasChanges(true);
    scheduleAutoSave(newRecords);
  };
  const scheduleAutoSave = useCallback((currentRecords: Map<string, AttendanceStatus>) => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    if (isEdit) return;
    autoSaveTimer.current = setTimeout(async () => {
      if (!classId) return;
      const recordsArray: AttendanceRecordItem[] = [];
      currentRecords.forEach((status, student_id) => {
        recordsArray.push({ student_id, status });
      });
      if (recordsArray.length === 0) return;
      try {
        const draft = await save_attendance_draft(classId, { date: selectedDate, records: recordsArray });
        setLastSaved(draft.last_saved_at);
      } catch (e) {
        console.error('Auto-save failed:', e);
      }
    }, 30000);
  }, [classId, selectedDate, isEdit]);
  const markAll = (status: AttendanceStatus) => {
    const newRecords = new Map<string, AttendanceStatus>();
    students.forEach((s) => newRecords.set(s.id, status));
    setRecords(newRecords);
    setHasChanges(true);
    scheduleAutoSave(newRecords);
  };
  const clearAll = () => {
    setRecords(new Map());
    setHasChanges(true);
  };
  const handleSubmit = async () => {
    if (!classId) return;
    const unmarked = students.filter((s) => !records.has(s.id));
    if (unmarked.length > 0) {
      showToast(`Please mark attendance for all students. ${unmarked.length} unmarked.`);
      return;
    }
    setShowConfirm(true);
  };
  const confirmSubmit = async () => {
    if (!classId) return;
    setSaving(true);
    try {
      const recordsArray: AttendanceRecordItem[] = [];
      records.forEach((status, student_id) => {
        recordsArray.push({ student_id, status });
      });
      if (isEdit && existingAttendance) {
        await update_attendance(existingAttendance.id, { records: recordsArray });
        showToast('Attendance updated successfully');
      } else {
        await create_attendance({ class_id: classId, date: selectedDate, records: recordsArray });
        showToast('Attendance submitted successfully');
      }
      setShowConfirm(false);
      navigate('/attendance');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleBack = () => {
    if (hasChanges && !window.confirm('You have unsaved changes. Leave anyway?')) return;
    navigate(`/classes/${classId}`);
  };
  const handleDateChange = (newDate: string) => {
    if (hasChanges && !window.confirm('You have unsaved changes. Change date anyway?')) return;
    setSelectedDate(newDate);
  };
  const presentCount = Array.from(records.values()).filter((s) => s === 'present').length;
  const absentCount = Array.from(records.values()).filter((s) => s === 'absent').length;
  const unmarkedCount = students.length - records.size;
  const isOldRecord = isEdit && existingAttendance && !existingAttendance.is_editable;
  if (loading) return <div className="loading">Loading...</div>;
  if (!classInfo) return <div className="card" style={{ color: 'var(--danger)' }}>Class not found</div>;
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={handleBack}>← Back to Class</button>
      {isEdit && existingAttendance && (
        <div className="warning-banner">
          ⚠️ You are editing attendance from {existingAttendance.date}. Changes will be tracked in the audit log.
        </div>
      )}
      {isOldRecord && (
        <div className="warning-banner" style={{ background: 'var(--danger-light)', borderColor: 'var(--danger)' }}>
          ❌ This attendance record is older than 7 days and cannot be edited.
        </div>
      )}
      <div className="card">
        <div className="detail-header">
          <div>
            <h1 className="page-title">{isEdit ? 'Edit' : 'Mark'} Attendance</h1>
            <p style={{ color: 'var(--gray-500)' }}>{classInfo.name} - {classInfo.section}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <input type="date" className="form-input" value={selectedDate} onChange={(e) => handleDateChange(e.target.value)} disabled={isEdit} />
            {lastSaved && !isEdit && <span className="auto-save">Last saved: {new Date(lastSaved).toLocaleTimeString()}</span>}
          </div>
        </div>
        <div className="summary-bar">
          <span className="summary-item present">Present: {presentCount}</span>
          <span className="summary-item absent">Absent: {absentCount}</span>
          <span className="summary-item unmarked">Unmarked: {unmarkedCount}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <button className="btn btn-sm btn-success" onClick={() => markAll('present')} disabled={isOldRecord ?? undefined}>Mark All Present</button>
          <button className="btn btn-sm btn-danger" onClick={() => markAll('absent')} disabled={isOldRecord ?? undefined}>Mark All Absent</button>
          <button className="btn btn-sm btn-secondary" onClick={clearAll} disabled={isOldRecord ?? undefined}>Clear All</button>
        </div>
        <div className="attendance-grid">
          {students.map((student) => {
            const status = records.get(student.id);
            return (
              <div key={student.id} className="attendance-row">
                <div className="student-info">
                  <span className="student-name">{student.name}</span>
                  <span className="student-roll">{student.roll_number}</span>
                </div>
                <div className="status-toggle">
                  <button className={`toggle-btn ${status === 'present' ? 'present' : ''}`} onClick={() => handleStatusChange(student.id, 'present')} disabled={isOldRecord ?? undefined}>Present</button>
                  <button className={`toggle-btn ${status === 'absent' ? 'absent' : ''}`} onClick={() => handleStatusChange(student.id, 'absent')} disabled={isOldRecord ?? undefined}>Absent</button>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || (isOldRecord ?? false) || unmarkedCount > 0}>
            {saving ? 'Submitting...' : isEdit ? 'Update Attendance' : 'Submit Attendance'}
          </button>
        </div>
      </div>
      {showConfirm && (
        <div className="modal-overlay" onClick={() => setShowConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Confirm Submission</h2>
            <p style={{ marginBottom: '1rem' }}>Are you sure you want to {isEdit ? 'update' : 'submit'} attendance for {classInfo.name} - {classInfo.section} on {selectedDate}?</p>
            <div className="summary-bar">
              <span className="summary-item present">Present: {presentCount}</span>
              <span className="summary-item absent">Absent: {absentCount}</span>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowConfirm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmSubmit} disabled={saving}>{saving ? 'Submitting...' : 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}