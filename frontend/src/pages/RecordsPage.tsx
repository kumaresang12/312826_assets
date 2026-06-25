import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, update_attendance_record, list_classes, list_students } from '../api-client';
import type { AttendanceRecordResponse, AttendanceRecordUpdate, AttendanceRecordListParams, ClassResponse, StudentResponse } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
function AttendanceRecordsPage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceRecordListParams>({
    page: 1,
    page_size: 20,
    student_id: searchParams.get('student_id') || undefined,
    class_id: searchParams.get('class_id') || undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecordResponse | null>(null);
  const [form, setForm] = useState<AttendanceRecordUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [classRes, studentRes] = await Promise.all([
          list_classes({ page_size: 100 }),
          list_students({ page_size: 100 })
        ]);
        setClasses(classRes.items);
        setStudents(studentRes.items);
      } catch (e) { console.error(e); }
    };
    loadOptions();
  }, []);
  useEffect(() => {
    loadRecords();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadRecords = async () => {
    setLoading(true);
    try {
      const res = await list_attendance_records(filters);
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleEdit = (record: AttendanceRecordResponse) => {
    setEditingRecord(record);
    setForm({
      status: record.status,
      check_in_time: record.check_in_time || undefined,
      check_out_time: record.check_out_time || undefined,
      notes: record.notes || undefined,
      edit_reason: ''
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    setSaving(true);
    try {
      await update_attendance_record(editingRecord.id, form);
      setToast({ message: 'Record updated', type: 'success' });
      setShowModal(false);
      loadRecords();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();
  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const formatDateTimeLocal = (dateStr: string | null) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toISOString().slice(0, 16);
  };
  const columns: Column<AttendanceRecordResponse>[] = [
    { key: 'date', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'check_in_time', header: 'Check In', render: v => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: v => formatTime(v as string | null) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={e => setFilters({ ...filters, class_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select
            className="select"
            value={filters.student_id || ''}
            onChange={e => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input
            type="date"
            className="input"
            value={filters.date || ''}
            onChange={e => setFilters({ ...filters, date: e.target.value || undefined, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as AttendanceRecordListParams['status'] || undefined, page: 1 })}
          >
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={e => setFilters({ ...filters, start_date: e.target.value || undefined, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={e => setFilters({ ...filters, end_date: e.target.value || undefined, page: 1 })}
          />
        </div>
      </div>
      <div className="card">
        <DataTable
          data={records}
          columns={columns}
          loading={loading}
          emptyMessage="No attendance records found."
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button
              className="pagination-btn"
              disabled={filters.page === totalPages}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        )}
      </div>
      {showModal && editingRecord && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance Record</h3>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '16px', padding: '12px', background: 'var(--gray-100)', borderRadius: 'var(--radius)' }}>
                  <strong>{editingRecord.student_name}</strong> - {editingRecord.class_name}<br />
                  <span style={{ color: 'var(--gray-500)', fontSize: '14px' }}>{formatDate(editingRecord.date)}</span>
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-select"
                    value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as AttendanceRecordUpdate['status'] })}
                    required
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check In Time</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formatDateTimeLocal(form.check_in_time || null)}
                    onChange={e => setForm({ ...form, check_in_time: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Check Out Time</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formatDateTimeLocal(form.check_out_time || null)}
                    onChange={e => setForm({ ...form, check_out_time: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={e => setForm({ ...form, notes: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Edit Reason</label>
                  <textarea
                    className="form-textarea"
                    value={form.edit_reason || ''}
                    onChange={e => setForm({ ...form, edit_reason: e.target.value })}
                    required
                    placeholder="Reason for editing this record..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.edit_reason}>
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default AttendanceRecordsPage;