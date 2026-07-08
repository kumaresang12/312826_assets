import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_classes, get_class_students, list_attendance_records, create_bulk_attendance, update_attendance_record } from '../api-client';
import type { ClassResponse, StudentResponse, AttendanceResponse, AttendanceStatus, AttendanceUpdate } from '../types';

export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const initialClassId = searchParams.get('class_id') || '';
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(initialClassId);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [existingRecords, setExistingRecords] = useState<AttendanceResponse[]>([]);
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState<AttendanceResponse | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present');
  const today = new Date().toISOString().split('T')[0];
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ status: 'active', page_size: 100 });
        setClasses(res.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (!selectedClassId) {
      setStudents([]);
      setExistingRecords([]);
      setAttendance({});
      return;
    }
    const loadClassData = async () => {
      setLoading(true);
      try {
        const [studentsRes, attendanceRes] = await Promise.all([
          get_class_students(selectedClassId),
          list_attendance_records({ class_id: selectedClassId, date: today, page_size: 100 })
        ]);
        setStudents(studentsRes.items);
        setExistingRecords(attendanceRes.items);
        const att: Record<string, AttendanceStatus> = {};
        studentsRes.items.forEach((s) => {
          const record = attendanceRes.items.find((r) => r.student_id === s.id);
          att[s.id] = record ? record.status : 'present';
        });
        setAttendance(att);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadClassData();
  }, [selectedClassId, today]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const toggleStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };
  const markAllPresent = () => {
    const att: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { att[s.id] = 'present'; });
    setAttendance(att);
  };
  const markAllAbsent = () => {
    const att: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { att[s.id] = 'absent'; });
    setAttendance(att);
  };
  const submitAttendance = async () => {
    if (!selectedClassId) return;
    setSubmitting(true);
    try {
      const records = Object.entries(attendance).map(([student_id, status]) => ({ student_id, status }));
      await create_bulk_attendance({ class_id: selectedClassId, date: today, records });
      showToast('Attendance submitted successfully!', 'success');
      const attendanceRes = await list_attendance_records({ class_id: selectedClassId, date: today, page_size: 100 });
      setExistingRecords(attendanceRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditModal(record);
    setEditStatus(record.status);
  };
  const handleEditSubmit = async () => {
    if (!editModal) return;
    try {
      const data: AttendanceUpdate = { status: editStatus };
      await update_attendance_record(editModal.id, data);
      showToast('Attendance updated!', 'success');
      setEditModal(null);
      if (selectedClassId) {
        const attendanceRes = await list_attendance_records({ class_id: selectedClassId, date: today, page_size: 100 });
        setExistingRecords(attendanceRes.items);
        const att: Record<string, AttendanceStatus> = { ...attendance };
        att[editModal.student_id] = editStatus;
        setAttendance(att);
      }
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const hasExistingRecords = existingRecords.length > 0;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Mark Attendance</h2>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Select Class</label>
          <select
            className="form-select filter-input"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <option value="">-- Select a class --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.grade_level})</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Date</label>
          <input type="date" className="form-input filter-input" value={today} readOnly />
        </div>
      </div>
      {selectedClass && (
        <div className="class-header">
          <div className="class-info">
            <h3>{selectedClass.name}</h3>
            <p>Grade: {selectedClass.grade_level} • {students.length} students</p>
          </div>
          {hasExistingRecords && <span className="pill pill-success">✓ Attendance Marked</span>}
        </div>
      )}
      {loading ? (
        <div className="empty-state"><div className="loading-spinner"></div><p>Loading students...</p></div>
      ) : selectedClassId && students.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No students in this class</p>
          <p className="empty-state-text">Add students to this class to mark attendance.</p>
        </div>
      ) : selectedClassId && students.length > 0 ? (
        <>
          <div className="bulk-actions">
            <button className="btn btn-secondary" onClick={markAllPresent}>Mark All Present</button>
            <button className="btn btn-secondary" onClick={markAllAbsent}>Mark All Absent</button>
          </div>
          <div className="attendance-grid">
            {students
              .sort((a, b) => a.last_name.localeCompare(b.last_name))
              .map((student) => {
                const existingRecord = existingRecords.find((r) => r.student_id === student.id);
                return (
                  <div className="attendance-row" key={student.id}>
                    <div className="attendance-student-name">
                      {student.last_name}, {student.first_name}
                    </div>
                    <div className="attendance-toggle">
                      <button
                        className={`toggle-btn present ${attendance[student.id] === 'present' ? 'active' : ''}`}
                        onClick={() => toggleStatus(student.id, 'present')}
                      >Present</button>
                      <button
                        className={`toggle-btn absent ${attendance[student.id] === 'absent' ? 'active' : ''}`}
                        onClick={() => toggleStatus(student.id, 'absent')}
                      >Absent</button>
                      {existingRecord && (
                        <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(existingRecord)}>✏️</button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
          <div style={{ marginTop: 'var(--spacing-lg)', textAlign: 'center' }}>
            <button className="btn btn-primary" onClick={submitAttendance} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Attendance'}
            </button>
          </div>
        </>
      ) : (
        <div className="empty-state">
          <p className="empty-state-title">Select a class</p>
          <p className="empty-state-text">Choose a class from the dropdown to mark attendance.</p>
        </div>
      )}
      {editModal && (
        <div className="modal-backdrop" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance</h3>
              <button className="modal-close" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p>Student: {editModal.student_first_name} {editModal.student_last_name}</p>
              <p>Date: {editModal.date}</p>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editStatus} onChange={(e) => setEditStatus(e.target.value as AttendanceStatus)}>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}