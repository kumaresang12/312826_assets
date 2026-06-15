import React, { useState, useEffect } from 'react';
import { list_classes, list_class_students, validate_attendance_submission } from '../api-client';
import type { Class, Student, BulkAttendanceRecord, ValidationResult, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
const ValidatePage: React.FC = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceData, setAttendanceData] = useState<Record<string, BulkAttendanceRecord>>({});
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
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
      setResult(null);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  const handleValidate = async () => {
    if (!selectedClass) return;
    setValidating(true);
    try {
      const res = await validate_attendance_submission({
        class_id: selectedClass,
        attendance_date: selectedDate,
        records: Object.values(attendanceData)
      });
      setResult(res);
    } catch (e) { console.error(e); }
    finally { setValidating(false); }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Validate Attendance</h1>
          <p className="page-subtitle">Pre-validate attendance data before submission</p>
        </div>
        <button className="btn btn-primary" onClick={handleValidate} disabled={!selectedClass || validating}>
          {validating ? <span className="loading-spinner" /> : 'Run Validation'}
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
      {result && (
        <div className="card" style={{ marginBottom: '24px', borderColor: result.is_valid ? 'var(--color-success)' : 'var(--color-error)' }}>
          <h3 style={{ marginBottom: '16px', color: result.is_valid ? 'var(--color-success)' : 'var(--color-error)' }}>
            {result.is_valid ? '✓ Validation Passed' : '✗ Validation Failed'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '16px' }}>
            <div><strong>Total Students:</strong> {result.total_students_in_class}</div>
            <div><strong>Records Provided:</strong> {result.records_provided}</div>
            <div><strong>Missing:</strong> {result.missing_students.length}</div>
          </div>
          {result.errors.length > 0 && (
            <div>
              <strong>Errors:</strong>
              <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
                {result.errors.map((e, i) => <li key={i} style={{ color: 'var(--color-error)' }}>{e}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
      {loading ? (
        <div className="loading-container"><span className="loading-spinner" /></div>
      ) : students.length > 0 && (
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
      )}
    </div>
  );
};
export default ValidatePage;