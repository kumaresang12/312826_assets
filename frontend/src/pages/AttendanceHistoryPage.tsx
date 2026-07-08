import { useState, useEffect } from 'react';
import { list_classes, get_class_students, list_attendance_records, update_attendance_record } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, StudentResponse, AttendanceResponse, AttendanceStatus, AttendanceListParams, AttendanceUpdate } from '../types';

export default function AttendanceHistoryPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<AttendanceListParams>({ class_id: '', page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total_items: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState<AttendanceResponse | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present');
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_classes({ status: 'active', page_size: 100 });
        setClasses(res.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    };
    load();
  }, []);
  useEffect(() => {
    if (!filters.class_id) {
      setStudents([]);
      return;
    }
    const load = async () => {
      try {
        const res = await get_class_students(filters.class_id);
        setStudents(res.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    };
    load();
  }, [filters.class_id]);
  useEffect(() => {
    if (!filters.class_id) {
      setRecords([]);
      return;
    }
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_attendance_records(filters);
        setRecords(res.items);
        setMeta({ page: res.page, total_pages: res.total_pages, total_items: res.total });
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const setFilter = (key: keyof AttendanceListParams, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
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
      setFilters({ ...filters });
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_last_name', header: 'Student Name', render: (_, row) => `${row.student_last_name}, ${row.student_first_name}` },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: (val) => (
      <span className={`pill ${val === 'present' ? 'pill-success' : 'pill-danger'}`}>{String(val)}</span>
    )},
    { key: 'marked_at', header: 'Marked At', render: (val) => val ? new Date(String(val)).toLocaleString() : '' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={() => openEditModal(row)}>✏️</button>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Attendance History</h2>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Class (required)</label>
          <select className="form-select filter-input" value={filters.class_id} onChange={(e) => setFilter('class_id', e.target.value)}>
            <option value="">-- Select a class --</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Date From</label>
          <input type="date" className="form-input filter-input" value={filters.date_from || ''} onChange={(e) => setFilter('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Date To</label>
          <input type="date" className="form-input filter-input" value={filters.date_to || ''} onChange={(e) => setFilter('date_to', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Student</label>
          <select className="form-select filter-input" value={filters.student_id || ''} onChange={(e) => setFilter('student_id', e.target.value)} disabled={!filters.class_id}>
            <option value="">All Students</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="form-select filter-input" value={filters.status || ''} onChange={(e) => setFilter('status', e.target.value as AttendanceStatus | '')}>
            <option value="">All</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </select>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="empty-state"><div className="loading-spinner"></div><p>Loading...</p></div>
          ) : !filters.class_id ? (
            <div className="empty-state">
              <p className="empty-state-title">Select a class</p>
              <p className="empty-state-text">Choose a class to view attendance history.</p>
            </div>
          ) : records.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state-title">No records found</p>
              <p className="empty-state-text">No attendance records match your filters.</p>
            </div>
          ) : (
            <>
              <DataTable data={records} columns={columns} keyField="id" />
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={meta.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! - 1 }))}>Previous</button>
                <span className="pagination-info">Page {meta.page} of {meta.total_pages} ({meta.total_items} records)</span>
                <button className="btn btn-secondary btn-sm" disabled={meta.page >= meta.total_pages} onClick={() => setFilters((prev) => ({ ...prev, page: prev.page! + 1 }))}>Next</button>
              </div>
            </>
          )}
        </div>
      </div>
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