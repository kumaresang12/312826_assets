import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { list_classes, list_class_students, list_attendance_records, create_bulk_attendance, validate_attendance_submission, update_attendance_record } from '../api-client';
import type { Class, Student, AttendanceRecord, BulkAttendanceRecord, AttendanceStatus, AttendanceUpdate, ValidationResult } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
const AttendancePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [existingRecords, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [selectedClass, setSelectedClass] = useState(searchParams.get('class_id') || '');
  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [attendanceData, setAttendanceData] = useState<Record<string, BulkAttendanceRecord>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState<AttendanceRecord | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdate>({});
  useEffect(() => {
    loadClasses();
  }, []);
  useEffect(() => {
    if (selectedClass && selectedDate) {
      loadStudentsAndRecords();
    }
  }, [selectedClass, selectedDate]);
  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100, status: 'active' });
      setClasses(res.items);
    } catch (e) { console.error(e); }
  };
  const loadStudentsAndRecords = async () => {
    setLoading(true);
    try {
      const [studentsRes, recordsRes] = await Promise.all([
        list_class_students(selectedClass),
        list_attendance_records({ class_id: selectedClass, date: selectedDate, page_size: 100 })
      ]);
      setStudents(studentsRes.items);
      setExistingRecords(recordsRes.items);
      const initialData: Record<string, BulkAttendanceRecord> = {};
      studentsRes.items.forEach(s => {
        const existing = recordsRes.items.find(r => r.student_id === s.id);
        initialData[s.id] = {
          student_id: s.id,
          status: existing?.status || 'present',
          check_in_time: existing?.check_in_time || null,
          notes: existing?.notes || null
        };
      });
      setAttendanceData(initialData);
      setValidationResult(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const updateAttendance = (studentId: string, field: keyof BulkAttendanceRecord, value: string | null) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value }
    }));
  };
  const markAllPresent = () => {
    const updated: Record<string, BulkAttendanceRecord> = {};
    students.forEach(s => {
      updated[s.id] = { ...attendanceData[s.id], status: 'present' };
    });
    setAttendanceData(updated);
  };
  const handleValidate = async () => {
    if (!selectedClass) return;
    setValidating(true);
    try {
      const result = await validate_attendance_submission({
        class_id: selectedClass,
        attendance_date: selectedDate,
        records: Object.values(attendanceData)
      });
      setValidationResult(result);
      if (result.is_valid) {
        showToast('Validation passed! Ready to submit.', 'success');
      } else {
        showToast(`Validation failed: ${result.errors.join(', ')}`, 'error');
      }
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setValidating(false);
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
      if (result.success) {
        showToast(`Attendance saved: ${result.created_count} created, ${result.updated_count} updated`, 'success');
        loadStudentsAndRecords();
      }
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = (record: AttendanceRecord) => {
    setEditModal(record);
    setEditForm({
      status: record.status,
      check_in_time: record.check_in_time,
      check_out_time: record.check_out_time,
      notes: record.notes,
      version: record.version
    });
  };
  const handleEditSubmit = async () => {
    if (!editModal) return;
    try {
      await update_attendance_record(editModal.id, editForm);
      showToast('Record updated successfully', 'success');
      setEditModal(null);
      loadStudentsAndRecords();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const filteredStudents = statusFilter
    ? students.filter(s => attendanceData[s.id]?.status === statusFilter)
    : students;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Attendance</h1>
          <p className="page-subtitle">Record and manage student attendance</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={markAllPresent} disabled={!selectedClass || loading}>Mark All Present</button>
          <button className="btn btn-secondary" onClick={handleValidate} disabled={!selectedClass || validating}>
            {validating ? <span className="loading-spinner" /> : 'Validate'}
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={!selectedClass || submitting}>
            {submitting ? <span className="loading-spinner" /> : 'Submit Attendance'}
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="input-group">
          <label className="input-label">Class <span className="required">*</span></label>
          <select className="input" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} style={{ minWidth: '250px' }}>
            <option value="">Select a class...</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.class_code})</option>)}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label">Date</label>
          <input type="date" className="input" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
        <div className="input-group">
          <label className="input-label">Filter by Status</label>
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {validationResult && !validationResult.is_valid && (
        <div className="card" style={{ marginBottom: '24px', borderColor: 'var(--color-error)' }}>
          <h4 style={{ color: 'var(--color-error)', marginBottom: '12px' }}>Validation Errors</h4>
          <ul style={{ paddingLeft: '20px', color: 'var(--color-text-secondary)' }}>
            {validationResult.errors.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
          {validationResult.missing_students.length > 0 && (
            <p style={{ marginTop: '8px' }}>Missing students: {validationResult.missing_students.length}</p>
          )}
        </div>
      )}
      {!selectedClass ? (
        <div className="card">
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
            <div className="empty-state-title">Select a Class</div>
            <p>Choose a class from the dropdown above to start taking attendance</p>
          </div>
        </div>
      ) : loading ? (
        <div className="loading-container"><span className="loading-spinner" style={{ width: '40px', height: '40px' }} /></div>
      ) : (
        <div className="card">
          <div className="card-header">
            <span>{filteredStudents.length} students</span>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
              {existingRecords.length > 0 ? `${existingRecords.length} records already saved` : 'No records for this date'}
            </span>
          </div>
          <div className="attendance-grid">
            {filteredStudents.map(student => {
              const data = attendanceData[student.id];
              const existingRecord = existingRecords.find(r => r.student_id === student.id);
              return (
                <div key={student.id} className="attendance-row">
                  <div className="student-info">
                    <div className="student-avatar">{student.first_name[0]}{student.last_name[0]}</div>
                    <div>
                      <div className="student-name">{student.first_name} {student.last_name}</div>
                      <div className="student-id">{student.student_number}</div>
                    </div>
                  </div>
                  <select className="input status-select" value={data?.status || 'present'} onChange={(e) => updateAttendance(student.id, 'status', e.target.value as AttendanceStatus)}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="text" className="input notes-input" placeholder="Notes..." value={data?.notes || ''} onChange={(e) => updateAttendance(student.id, 'notes', e.target.value || null)} />
                  {existingRecord && (
                    <button className="btn btn-ghost btn-icon sm" onClick={() => openEditModal(existingRecord)} title="Edit Record">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance Record</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditModal(null)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="input-group" style={{ marginBottom: '16px' }}>
                <label className="input-label">Status</label>
                <select className="input" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as AttendanceStatus })}>
                  {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="input-group" style={{ marginBottom: '16px' }}>
                <label className="input-label">Check-in Time</label>
                <input type="time" className="input" value={editForm.check_in_time || ''} onChange={(e) => setEditForm({ ...editForm, check_in_time: e.target.value || null })} />
              </div>
              <div className="input-group" style={{ marginBottom: '16px' }}>
                <label className="input-label">Check-out Time</label>
                <input type="time" className="input" value={editForm.check_out_time || ''} onChange={(e) => setEditForm({ ...editForm, check_out_time: e.target.value || null })} />
              </div>
              <div className="input-group">
                <label className="input-label">Notes</label>
                <textarea className="input" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default AttendancePage;