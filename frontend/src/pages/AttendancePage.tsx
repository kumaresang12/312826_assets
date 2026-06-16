import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, record_attendance, update_attendance, delete_attendance, list_students, list_courses } from '../api-client';
import type { AttendanceResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams, StudentResponse, CourseResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pages, setPages] = useState(0);
  const [filters, setFilters] = useState<AttendanceListParams>({});
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [createForm, setCreateForm] = useState<AttendanceCreateRequest>({
    student_id: '',
    course_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    notes: ''
  });
  const [editForm, setEditForm] = useState<AttendanceUpdateRequest>({ status: 'present', notes: '' });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  useEffect(() => {
    loadStudents();
    loadCourses();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const result = await list_attendance_records({ ...filters, page, page_size: pageSize });
      setRecords(result.items);
      setTotal(result.total);
      setPages(result.pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStudents = async () => {
    try {
      const result = await list_students({ page_size: 100 });
      setStudents(result.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadCourses = async () => {
    try {
      const result = await list_courses({ page_size: 100 });
      setCourses(result.items);
    } catch (e) {
      console.error(e);
    }
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await record_attendance(createForm);
      setShowCreateModal(false);
      setCreateForm({
        student_id: '',
        course_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present',
        notes: ''
      });
      setToast('Attendance recorded successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setLoading(true);
    try {
      await update_attendance(selectedRecord.id, editForm);
      setShowEditModal(false);
      setSelectedRecord(null);
      setToast('Attendance updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return;
    setLoading(true);
    try {
      await delete_attendance(id);
      setToast('Attendance deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEditModal = (record: AttendanceResponse) => {
    setSelectedRecord(record);
    setEditForm({
      status: record.status,
      notes: record.notes
    });
    setShowEditModal(true);
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    {
      key: 'notes',
      header: 'Notes',
      render: (val) => val ? String(val).substring(0, 50) + (String(val).length > 50 ? '...' : '') : '—'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-button" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-button icon-button-danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>+ Record Attendance</button>
      </div>
      <div className="filters-bar">
        <div className="form-field">
          <label className="form-label">Student</label>
          <select className="form-select" onChange={(e) => setFilters({ ...filters, student_id: e.target.value })}>
            <option value="">All</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Course</label>
          <select className="form-select" onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}>
            <option value="">All</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Date From</label>
          <input type="date" className="form-input" onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Date To</label>
          <input type="date" className="form-input" onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Status</label>
          <select className="form-select" onChange={(e) => setFilters({ ...filters, status: e.target.value as AttendanceListParams['status'] })}>
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <DataTable
          data={records}
          columns={columns}
          page={page}
          pageSize={pageSize}
          total={total}
          pages={pages}
          onPageChange={setPage}
        />
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Attendance</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                    required
                  >
                    <option value="">Select student</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Course *</label>
                  <select
                    className="form-select"
                    value={createForm.course_id}
                    onChange={(e) => setCreateForm({ ...createForm, course_id: e.target.value })}
                    required
                  >
                    <option value="">Select course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as AttendanceCreateRequest['status'] })}
                    required
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && selectedRecord && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as AttendanceUpdateRequest['status'] })}
                    required
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    maxLength={1000}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}