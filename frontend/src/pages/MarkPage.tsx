import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { get_attendance_record, mark_attendance, bulk_attendance_actions } from '../api-client';
import type { AttendanceRecordResponse, AttendanceMarkRequest } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, BULK_ACTION_OPTIONS } from '../types';

export default function MarkPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const recordId = id || searchParams.get('record_id') || '';
  
  const [record, setRecord] = useState<AttendanceRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [attendanceMarks, setAttendanceMarks] = useState<AttendanceMarkRequest['attendance_marks']>([]);

  const loadRecord = async () => {
    if (!recordId) return;
    try {
      setLoading(true);
      const data = await get_attendance_record(recordId);
      setRecord(data);
      setAttendanceMarks(
        data.attendance_details.map(detail => ({
          student_id: detail.student_id,
          status: detail.status,
          notes: detail.notes
        }))
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecord();
  }, [recordId]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleStatusChange = (studentId: string, status: string) => {
    setAttendanceMarks(prev =>
      prev.map(mark =>
        mark.student_id === studentId ? { ...mark, status: status as any } : mark
      )
    );
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceMarks(prev =>
      prev.map(mark =>
        mark.student_id === studentId ? { ...mark, notes: notes || null } : mark
      )
    );
  };

  const handleSubmitAttendance = async () => {
    try {
      setSaving(true);
      await mark_attendance({
        record_id: recordId,
        attendance_marks: attendanceMarks
      });
      setToast('Attendance submitted successfully');
      loadRecord();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAction = async (action: string) => {
    try {
      setSaving(true);
      await bulk_attendance_actions({
        record_id: recordId,
        action: action as any
      });
      setToast(`Bulk action "${action}" completed`);
      loadRecord();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading attendance record...</div>;
  }

  if (error) {
    return (
      <div className="page-header">
        <div className="toast toast-error">Error: {error}</div>
      </div>
    );
  }

  if (!record) {
    return <div className="empty-state">Attendance record not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">
          {new Date(record.date).toLocaleDateString()} • {record.attendance_details.length} students
        </p>
      </div>

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3>Bulk Actions</h3>
        </div>
        <div className="card-content">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-success"
              onClick={() => handleBulkAction('mark_all_present')}
              disabled={saving || record.submitted}
            >
              Mark All Present
            </button>
            <button
              className="btn btn-error"
              onClick={() => handleBulkAction('mark_all_absent')}
              disabled={saving || record.submitted}
            >
              Mark All Absent
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => handleBulkAction('clear_all')}
              disabled={saving || record.submitted}
            >
              Clear All
            </button>
            <button
              className="btn btn-warning"
              onClick={() => handleBulkAction('undo_last')}
              disabled={saving || record.submitted}
            >
              Undo Last
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Student Attendance</h3>
          {record.submitted && (
            <span className="pill pill-present">Submitted</span>
          )}
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gap: '1rem' }}>
            {record.attendance_details.map((detail, index) => {
              const mark = attendanceMarks.find(m => m.student_id === detail.student_id);
              return (
                <div key={detail.id} className="card">
                  <div className="card-content">
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr 2fr', gap: '1rem', alignItems: 'center' }}>
                      <div>
                        <h4>{detail.student?.first_name} {detail.student?.last_name}</h4>
                        <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                          {detail.student?.student_number}
                        </p>
                      </div>
                      <div className="radio-group">
                        {ATTENDANCE_STATUS_OPTIONS.map(status => (
                          <div key={status} className="radio-option">
                            <input
                              type="radio"
                              id={`${detail.student_id}-${status}`}
                              name={`status-${detail.student_id}`}
                              value={status}
                              checked={mark?.status === status}
                              onChange={(e) => handleStatusChange(detail.student_id, e.target.value)}
                              disabled={record.submitted}
                              className="radio-input"
                            />
                            <label htmlFor={`${detail.student_id}-${status}`}>
                              <span className={`pill pill-${status}`}>{status}</span>
                            </label>
                          </div>
                        ))}
                      </div>
                      <div>
                        <textarea
                          className="form-textarea"
                          placeholder="Notes..."
                          value={mark?.notes || ''}
                          onChange={(e) => handleNotesChange(detail.student_id, e.target.value)}
                          disabled={record.submitted}
                          style={{ minHeight: '60px' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!record.submitted && (
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button
            className="btn btn-primary"
            onClick={handleSubmitAttendance}
            disabled={saving}
            style={{ padding: '1rem 2rem', fontSize: '1rem' }}
          >
            {saving ? 'Submitting...' : 'Submit Attendance'}
          </button>
        </div>
      )}
    </div>
  );
}