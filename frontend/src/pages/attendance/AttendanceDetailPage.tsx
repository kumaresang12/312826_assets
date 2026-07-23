import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Lock } from 'lucide-react';
import { AttendanceStatusBadge, Badge } from '../../components/Badge';
import { getAttendanceRecord, updateAttendance } from '../../api-client';
import { AttendanceRecord, AttendanceStatus } from '../../types';
import { useNotification } from '../../context/NotificationContext';
import { Modal } from '../../components/Modal';

export function AttendanceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<{
    student_id: string;
    student_name: string;
    status: AttendanceStatus;
    remarks: string | null;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (id) {
      loadRecord();
    }
  }, [id]);

  async function loadRecord() {
    setIsLoading(true);
    try {
      const data = await getAttendanceRecord(id!);
      setRecord(data);
    } catch (error) {
      showNotification('Failed to load attendance record', 'error');
      navigate('/attendance/history');
    } finally {
      setIsLoading(false);
    }
  }

  const handleEditEntry = (entry: typeof editingEntry) => {
    if (record?.is_locked) {
      showNotification('Attendance is locked and cannot be edited', 'error');
      return;
    }
    setEditingEntry(entry);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingEntry || !record) return;

    setIsSaving(true);
    try {
      const updatedEntries = record.entries.map((e) =>
        e.student_id === editingEntry.student_id
          ? { ...e, status: editingEntry.status, remarks: editingEntry.remarks ?? null }
          : e
      );

      await updateAttendance(record.id, { entries: updatedEntries });
      showNotification('Attendance updated successfully', 'success');
      setEditModalOpen(false);
      setEditingEntry(null);
      loadRecord();
    } catch (error) {
      showNotification('Failed to update attendance', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!record) {
    return null;
  }

  const presentCount = record.entries.filter((e) => e.status === 'present').length;
  const absentCount = record.entries.filter((e) => e.status === 'absent').length;
  const lateCount = record.entries.filter((e) => e.status === 'late').length;

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate('/attendance/history')}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Attendance Details</h1>
            <p className="page-subtitle">
              {record.class_name} - {record.section} | {record.subject_name} |{' '}
              {new Date(record.date).toLocaleDateString()}
            </p>
          </div>
        </div>
        {record.is_locked && (
          <Badge variant="gray">
            <Lock size={14} />
            Locked
          </Badge>
        )}
      </div>

      <div className="dashboard-grid mb-6">
        <div className="metric-card">
          <div className="metric-card-value">{record.entries.length}</div>
          <div className="metric-card-label">Total Students</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-value" style={{ color: 'var(--color-success-600)' }}>
            {presentCount}
          </div>
          <div className="metric-card-label">Present</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-value" style={{ color: 'var(--color-error-600)' }}>
            {absentCount}
          </div>
          <div className="metric-card-label">Absent</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-value" style={{ color: 'var(--color-warning-600)' }}>
            {lateCount}
          </div>
          <div className="metric-card-label">Late</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Student-wise Attendance</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>#</th>
                <th>Student</th>
                <th>Status</th>
                <th>Remarks</th>
                {!record.is_locked && <th style={{ width: 80 }}>Action</th>}
              </tr>
            </thead>
            <tbody>
              {record.entries.map((entry, index) => (
                <tr key={entry.student_id}>
                  <td>{index + 1}</td>
                  <td>{entry.student_id}</td>
                  <td>
                    <AttendanceStatusBadge status={entry.status} />
                  </td>
                  <td>{entry.remarks || '-'}</td>
                  {!record.is_locked && (
                    <td>
                      <button
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() =>
                          handleEditEntry({
                            student_id: entry.student_id,
                            student_name: entry.student_id,
                            status: entry.status,
                            remarks: entry.remarks ?? null,
                          })
                        }
                      >
                        <Edit size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6">
        <div className="card-header">
          <h3 className="card-title">Submission Details</h3>
        </div>
        <div className="card-body">
          <div className="profile-info-grid">
            <div className="profile-info-item">
              <div className="profile-info-label">Submitted By</div>
              <div className="profile-info-value">{record.submitted_by}</div>
            </div>
            <div className="profile-info-item">
              <div className="profile-info-label">Submitted At</div>
              <div className="profile-info-value">
                {new Date(record.submitted_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Attendance"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setEditModalOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </>
        }
      >
        {editingEntry && (
          <div>
            <div className="form-group">
              <label className="form-label">Student</label>
              <div>{editingEntry.student_name}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={editingEntry.status}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    status: e.target.value as AttendanceStatus,
                  })
                }
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
                <option value="leave">Leave</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Remarks</label>
              <input
                type="text"
                className="form-input"
                value={editingEntry.remarks || ''}
                onChange={(e) =>
                  setEditingEntry({
                    ...editingEntry,
                    remarks: e.target.value || null,
                  })
                }
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
