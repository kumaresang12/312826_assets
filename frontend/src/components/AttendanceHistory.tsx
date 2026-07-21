import { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  History,
  Calendar,
  Edit2,
  X,
} from 'lucide-react';
import { AttendanceRecord, AttendanceStatus, Class, Student, AttendanceUpdate } from '../types';
import { getAttendance, getClasses, getStudents, updateAttendance } from '../api-client';

function AttendanceHistory() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Filter options
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Filters
  const [classFilter, setClassFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;

  // Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('PRESENT');
  const [editArrivalTime, setEditArrivalTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load filter options
  useEffect(() => {
    Promise.all([
      getClasses({ is_active: true, page_size: 100 }),
      getStudents({ status: 'ACTIVE', page_size: 100 }),
    ]).then(([classesRes, studentsRes]) => {
      setClasses(classesRes.items);
      setStudents(studentsRes.items);
    }).catch(console.error);
  }, []);

  // Fetch attendance records
  useEffect(() => {
    async function fetchRecords() {
      try {
        setLoading(true);
        const result = await getAttendance({
          class_id: classFilter || undefined,
          student_id: studentFilter || undefined,
          status: statusFilter as AttendanceStatus || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          page_size: pageSize,
        });
        setRecords(result.items);
        setTotalPages(result.total_pages);
        setTotal(result.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load attendance records');
      } finally {
        setLoading(false);
      }
    }

    const debounce = setTimeout(fetchRecords, 300);
    return () => clearTimeout(debounce);
  }, [classFilter, studentFilter, statusFilter, dateFrom, dateTo, page]);

  const handleClearFilters = () => {
    setClassFilter('');
    setStudentFilter('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleOpenEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setEditStatus(record.status);
    setEditArrivalTime(record.arrival_time || '');
    setEditNotes(record.notes || '');
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditingRecord(null);
    setEditStatus('PRESENT');
    setEditArrivalTime('');
    setEditNotes('');
  };

  const handleSubmitEdit = async () => {
    if (!editingRecord) return;

    try {
      setSubmitting(true);
      setError(null);

      const updateData: AttendanceUpdate = {
        status: editStatus,
        arrival_time: editStatus === 'LATE' ? editArrivalTime : undefined,
        notes: editNotes || undefined,
      };

      await updateAttendance(editingRecord.id, updateData);
      setSuccess('Attendance record updated successfully');

      // Refresh records
      const result = await getAttendance({
        class_id: classFilter || undefined,
        student_id: studentFilter || undefined,
        status: statusFilter as AttendanceStatus || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        page_size: pageSize,
      });
      setRecords(result.items);

      handleCloseEditModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update attendance record');
    } finally {
      setSubmitting(false);
    }
  };

  // Clear messages after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const hasActiveFilters = classFilter || studentFilter || statusFilter || dateFrom || dateTo;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Attendance History</h1>
        <p className="page-subtitle">View and edit historical attendance records</p>
      </div>
      <div className="page-content">
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        {/* Filters */}
        <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div className="form-group" style={{ marginBottom: 0, minWidth: '200px', flex: 1 }}>
                <label className="form-label">Class</label>
                <select
                  className="form-select"
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Classes</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.class_code} - {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0, minWidth: '200px', flex: 1 }}>
                <label className="form-label">Student</label>
                <select
                  className="form-select"
                  value={studentFilter}
                  onChange={(e) => {
                    setStudentFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Students</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0, minWidth: '140px' }}>
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All Status</option>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="EXCUSED">Excused</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
                <label className="form-label">Date From</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
                <label className="form-label">Date To</label>
                <input
                  type="date"
                  className="form-input"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              {hasActiveFilters && (
                <button className="btn btn-secondary" onClick={handleClearFilters}>
                  <X size={16} />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Records Table */}
        <div className="card">
          <div className="table-container">
            {loading ? (
              <div className="loading-container">
                <div className="loading-spinner" />
                <p className="loading-text">Loading attendance records...</p>
              </div>
            ) : records.length === 0 ? (
              <div className="empty-state">
                <History className="empty-state-icon" />
                <h3 className="empty-state-title">No Records Found</h3>
                <p className="empty-state-text">
                  {hasActiveFilters
                    ? 'Try adjusting your filters'
                    : 'No attendance records have been recorded yet'}
                </p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Arrival Time</th>
                    <th>Notes</th>
                    <th>Marked At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <Calendar size={14} style={{ color: 'var(--color-gray-400)' }} />
                          {record.date}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {record.student_name}
                        </span>
                      </td>
                      <td>{record.class_name}</td>
                      <td>
                        <span className={`badge ${record.status.toLowerCase()}`}>
                          {record.status}
                        </span>
                      </td>
                      <td>{record.arrival_time || '-'}</td>
                      <td>
                        <span className="truncate" style={{ maxWidth: '150px', display: 'inline-block' }}>
                          {record.notes || '-'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                          {new Date(record.marked_at).toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenEditModal(record)}
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total} records
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Edit Modal */}
        {showEditModal && editingRecord && (
          <div className="modal-overlay" onClick={handleCloseEditModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Attendance Record</h2>
                <button className="modal-close" onClick={handleCloseEditModal}>
                  <X size={20} />
                </button>
              </div>
              <div className="modal-body">
                <div style={{ marginBottom: 'var(--spacing-4)', padding: 'var(--spacing-4)', background: 'var(--color-gray-50)', borderRadius: 'var(--radius-lg)' }}>
                  <div style={{ fontWeight: 'var(--font-weight-medium)', marginBottom: 'var(--spacing-1)' }}>
                    {editingRecord.student_name}
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)' }}>
                    {editingRecord.class_name} • {editingRecord.date}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <div className="attendance-status-group">
                    {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`attendance-status-btn ${editStatus === status ? `selected ${status.toLowerCase()}` : ''}`}
                        onClick={() => setEditStatus(status)}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {editStatus === 'LATE' && (
                  <div className="form-group">
                    <label className="form-label">Arrival Time</label>
                    <input
                      type="time"
                      className="form-input"
                      value={editArrivalTime}
                      onChange={(e) => setEditArrivalTime(e.target.value)}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add a note about this change..."
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseEditModal}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmitEdit}
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default AttendanceHistory;
