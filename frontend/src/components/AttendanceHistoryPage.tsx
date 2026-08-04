import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  UserCheck,
  UserX,
} from 'lucide-react';
import { getClassroom, getAttendanceHistory, getAttendance } from '../api-client';
import type {
  ClassroomDetail,
  AttendanceHistoryItem,
  AttendanceRecordDetail,
} from '../types';

export default function AttendanceHistoryPage() {
  const { classroomId } = useParams<{ classroomId: string }>();
  const [classroom, setClassroom] = useState<ClassroomDetail | null>(null);
  const [history, setHistory] = useState<AttendanceHistoryItem[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecordDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Date filters - default to last 30 days
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [startDate, setStartDate] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);

  const fetchHistory = useCallback(async () => {
    if (!classroomId) return;

    setLoading(true);
    try {
      const [classroomData, historyData] = await Promise.all([
        getClassroom(classroomId),
        getAttendanceHistory(classroomId, startDate, endDate),
      ]);

      setClassroom(classroomData);
      setHistory(historyData.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance history');
    } finally {
      setLoading(false);
    }
  }, [classroomId, startDate, endDate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleViewDetail = async (date: string) => {
    if (!classroomId) return;

    setDetailLoading(true);
    try {
      const detail = await getAttendance(classroomId, date);
      setSelectedRecord(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (dateTimeString: string | null) => {
    if (!dateTimeString) return 'N/A';
    return new Date(dateTimeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Classroom Not Found</div>
        <Link to="/" className="btn btn-primary mt-4">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            <Link to={`/classrooms/${classroomId}/attendance`} className="btn btn-ghost btn-icon">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="page-title">Attendance History</h1>
              <p className="page-subtitle">{classroom.name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="page-body">
        {error && (
          <div className="login-alert error" style={{ marginBottom: 'var(--spacing-4)' }}>
            {error}
          </div>
        )}

        {/* Date Filters */}
        <div className="history-filters">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              max={endDate}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate}
              max={today.toISOString().split('T')[0]}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: selectedRecord ? '1fr 1fr' : '1fr', gap: 'var(--spacing-6)' }}>
          {/* History List */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Calendar size={20} style={{ marginRight: '8px', display: 'inline' }} />
                Attendance Records
              </h2>
            </div>
            {history.length === 0 ? (
              <div className="empty-state">
                <Calendar size={48} className="empty-state-icon" />
                <div className="empty-state-title">No Records Found</div>
                <p className="empty-state-description">
                  No attendance records found for the selected date range.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((record) => (
                      <tr
                        key={record.attendanceId}
                        style={{
                          cursor: 'pointer',
                          backgroundColor:
                            selectedRecord?.attendanceId === record.attendanceId
                              ? 'var(--color-primary-50)'
                              : undefined,
                        }}
                        onClick={() => handleViewDetail(record.date)}
                      >
                        <td>
                          <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            {formatDate(record.date)}
                          </span>
                        </td>
                        <td>
                          <span className="text-success" style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            {record.presentCount}
                          </span>
                        </td>
                        <td>
                          <span className="text-error" style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            {record.absentCount}
                          </span>
                        </td>
                        <td>
                          {record.status === 'SUBMITTED' ? (
                            <span className="badge badge-success">
                              <CheckCircle size={12} style={{ marginRight: '4px' }} />
                              Submitted
                            </span>
                          ) : (
                            <span className="badge badge-warning">
                              <Clock size={12} style={{ marginRight: '4px' }} />
                              Draft
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetail(record.date);
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detail View */}
          {selectedRecord && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  {formatDate(selectedRecord.date)}
                </h2>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedRecord(null)}
                >
                  <XCircle size={16} />
                </button>
              </div>
              {detailLoading ? (
                <div className="loading-container" style={{ padding: 'var(--spacing-8)' }}>
                  <div className="loading-spinner" />
                </div>
              ) : (
                <>
                  {/* Summary */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 'var(--spacing-4)',
                      padding: 'var(--spacing-4) var(--spacing-6)',
                      borderBottom: '1px solid var(--color-gray-200)',
                      backgroundColor: 'var(--color-gray-50)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                      <Users size={16} className="text-muted" />
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>
                        <strong>{selectedRecord.totalStudents}</strong> Total
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                      <UserCheck size={16} className="text-success" />
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>
                        <strong>{selectedRecord.presentCount}</strong> Present
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                      <UserX size={16} className="text-error" />
                      <span style={{ fontSize: 'var(--font-size-sm)' }}>
                        <strong>{selectedRecord.absentCount}</strong> Absent
                      </span>
                    </div>
                  </div>

                  {/* Submission Info */}
                  {selectedRecord.submittedAt && (
                    <div
                      style={{
                        padding: 'var(--spacing-3) var(--spacing-6)',
                        borderBottom: '1px solid var(--color-gray-200)',
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--color-gray-500)',
                      }}
                    >
                      Submitted by <strong>{selectedRecord.submittedByName || 'Unknown'}</strong> at{' '}
                      {formatTime(selectedRecord.submittedAt)}
                    </div>
                  )}

                  {/* Student List */}
                  <div className="table-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th style={{ width: '100px' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedRecord.entries.map((entry) => (
                          <tr key={entry.studentId}>
                            <td>
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {entry.lastName}, {entry.firstName}
                                </div>
                                <div
                                  style={{
                                    fontSize: 'var(--font-size-xs)',
                                    color: 'var(--color-gray-500)',
                                    fontFamily: 'monospace',
                                  }}
                                >
                                  {entry.studentCode}
                                </div>
                              </div>
                            </td>
                            <td>
                              {entry.status === 'PRESENT' ? (
                                <span className="badge badge-success">Present</span>
                              ) : entry.status === 'ABSENT' ? (
                                <span className="badge badge-error">Absent</span>
                              ) : (
                                <span className="badge badge-neutral">Unmarked</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
