import { useState, useEffect } from 'react';
import { list_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, list_students, list_courses } from '../api-client';
import type { AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams, AttendanceStatus, StudentResponse, CourseResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceResponse | null>(null);
  const [formData, setFormData] = useState<AttendanceCreate>({
    student_id: '',
    course_id: '',
    attendance_date: new Date().toISOString().split('T')[0],
    status: 'present',
    check_in_time: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [recordsData, studentsData, coursesData] = await Promise.all([
        list_attendance_records(filters),
        list_students({ page_size: 100 }),
        list_courses({ page_size: 100 }),
      ]);
      setRecords(recordsData.items);
      setTotal(recordsData.total);
      setTotalPages(recordsData.total_pages);
      setStudents(studentsData.items);
      setCourses(coursesData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditRecord(null);
    setFormData({
      student_id: '',
      course_id: '',
      attendance_date: new Date().toISOString().split('T')[0],
      status: 'present',
      check_in_time: '',
      notes: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (record: AttendanceResponse) => {
    setEditRecord(record);
    setFormData({
      student_id: record.student_id,
      course_id: record.course_id,
      attendance_date: record.attendance_date,
      status: record.status,
      check_in_time: record.check_in_time || '',
      notes: record.notes || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editRecord) {
        const updateData: AttendanceUpdate = {
          status: formData.status,
          check_in_time: formData.check_in_time || null,
          notes: formData.notes || null,
        };
        const updated = await update_attendance_record(editRecord.id, updateData);
        setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setToast('Attendance updated successfully');
      } else {
        const created = await create_attendance_record(formData);
        setRecords((prev) => [created, ...prev]);
        setToast('Attendance recorded successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (record: AttendanceResponse) => {
    if (!window.confirm(`Delete this attendance record?`)) return;
    try {
      await delete_attendance_record(record.id);
      setRecords((prev) => prev.filter((r) => r.id !== record.id));
      setToast('Attendance deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = {
      present: 'green',
      absent: 'red',
      late: 'orange',
      excused: 'blue',
    };
    return classes[status] || 'gray';
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(String(val))}`}>{String(val)}</span>,
    },
    { key: 'check_in_time', header: 'Check-in', render: (val) => val || '-' },
    { key: 'notes', header: 'Notes', render: (val) => val || '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Attendance</button>
      </div>
      <div className="card">
        <div className="filters">
          <select
            className="filter-select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, student_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.course_id || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, course_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.course_name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as AttendanceStatus || undefined, page: 1 }))}
          >
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="date"
            className="filter-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined, page: 1 }))}
            placeholder="From"
          />
          <input
            type="date"
            className="filter-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined, page: 1 }))}
            placeholder="To"
          />
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <>
            <DataTable
              data={records}
              columns={columns}
              keyExtractor={(row) => row.id}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editRecord ? 'Edit Attendance' : 'Record Attendance'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData((prev) => ({ ...prev, student_id: e.target.value }))}
                    disabled={!!editRecord}
                  >
                    <option value="">Select student</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Course <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={formData.course_id}
                    onChange={(e) => setFormData((prev) => ({ ...prev, course_id: e.target.value }))}
                    disabled={!!editRecord}
                  >
                    <option value="">Select course</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.course_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date <span className="required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.attendance_date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, attendance_date: e.target.value }))}
                    disabled={!!editRecord}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select
                    className="form-select"
                    required
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value as AttendanceStatus }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.check_in_time || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, check_in_time: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editRecord ? 'Update' : 'Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}