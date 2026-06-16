import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_classes, list_class_enrollments, create_attendance_records_batch } from '../api-client';
import type { ClassResponse, EnrollmentResponse, AttendanceBatchRecord, AttendanceStatus, ReasonCode } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, REASON_CODE_OPTIONS } from '../types';
export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(searchParams.get('class_id') || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<Record<string, AttendanceBatchRecord>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await list_classes({ page_size: 100 });
        setClasses(data.items);
      } catch (e) {
        setToast((e as Error).message);
      }
    };
    load();
  }, []);
  useEffect(() => {
    if (selectedClassId) loadEnrollments();
  }, [selectedClassId]);
  const loadEnrollments = async () => {
    if (!selectedClassId) return;
    setLoading(true);
    try {
      const data = await list_class_enrollments(selectedClassId);
      setEnrollments(data.items);
      const initialRecords: Record<string, AttendanceBatchRecord> = {};
      data.items.forEach(e => {
        initialRecords[e.student_id] = { student_id: e.student_id, status: 'present' };
      });
      setRecords(initialRecords);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const updateRecord = (studentId: string, updates: Partial<AttendanceBatchRecord>) => {
    setRecords(r => ({ ...r, [studentId]: { ...r[studentId], ...updates } }));
  };
  const markAllPresent = () => {
    setRecords(r => {
      const updated = { ...r };
      Object.keys(updated).forEach(k => {
        updated[k] = { ...updated[k], status: 'present', reason_code: null };
      });
      return updated;
    });
  };
  const clearForm = () => {
    const initialRecords: Record<string, AttendanceBatchRecord> = {};
    enrollments.forEach(e => {
      initialRecords[e.student_id] = { student_id: e.student_id, status: 'present' };
    });
    setRecords(initialRecords);
  };
  const handleSubmit = async () => {
    if (!selectedClassId || Object.keys(records).length === 0) return;
    setSubmitting(true);
    try {
      await create_attendance_records_batch({
        class_id: selectedClassId,
        date,
        records: Object.values(records)
      });
      setToast('Attendance submitted successfully');
      clearForm();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const selectedClass = classes.find(c => c.id === selectedClassId);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Take Attendance</h1>
          <p className="page-subtitle">Record daily attendance for a class</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select className="input" value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
            <option value="">Select a class...</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.class_name} - Period {c.period}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        {selectedClassId && (
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={markAllPresent}>✅ Mark All Present</button>
            <button className="btn btn-secondary" onClick={clearForm}>🔄 Clear Form</button>
          </div>
        )}
      </div>
      {selectedClass && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ marginBottom: '4px' }}>{selectedClass.class_name}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                {selectedClass.subject} • Period {selectedClass.period} • {selectedClass.teacher_name || 'No teacher'} • Room {selectedClass.room_number}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '24px', fontWeight: 700 }}>{enrollments.length}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Students</div>
            </div>
          </div>
        </div>
      )}
      {loading ? (
        <div className="card">
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton skeleton-row" />)}
        </div>
      ) : enrollments.length === 0 ? (
        selectedClassId ? (
          <div className="card empty-state">
            <div className="empty-state-icon">📭</div>
            <div className="empty-state-title">No Students Enrolled</div>
            <div className="empty-state-text">This class has no enrolled students.</div>
          </div>
        ) : (
          <div className="card empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">Select a Class</div>
            <div className="empty-state-text">Choose a class from the dropdown above to take attendance.</div>
          </div>
        )
      ) : (
        <>
          <div className="card">
            <div className="attendance-grid">
              <div className="attendance-row" style={{ background: 'var(--bg-secondary)', fontWeight: 600, fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                <div>Student</div>
                <div>Status</div>
                <div>Reason</div>
                <div>Notes</div>
              </div>
              {enrollments.map(enrollment => {
                const record = records[enrollment.student_id];
                const showReason = record && ['absent', 'late', 'excused', 'unexcused'].includes(record.status);
                return (
                  <div key={enrollment.id} className="attendance-row">
                    <div>
                      <div className="attendance-student">{enrollment.student_name}</div>
                      <div className="attendance-student-id">{enrollment.student_number}</div>
                    </div>
                    <select
                      className="input"
                      style={{ minWidth: '120px' }}
                      value={record?.status || 'present'}
                      onChange={e => updateRecord(enrollment.student_id, { status: e.target.value as AttendanceStatus })}
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select
                      className="input"
                      style={{ minWidth: '140px' }}
                      value={record?.reason_code || ''}
                      onChange={e => updateRecord(enrollment.student_id, { reason_code: e.target.value as ReasonCode || null })}
                      disabled={!showReason}
                    >
                      <option value="">No reason</option>
                      {REASON_CODE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </select>
                    <input
                      className="input"
                      style={{ minWidth: '150px' }}
                      placeholder="Add notes..."
                      value={record?.notes || ''}
                      onChange={e => updateRecord(enrollment.student_id, { notes: e.target.value || null })}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : '✅ Submit Attendance'}
            </button>
          </div>
        </>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}