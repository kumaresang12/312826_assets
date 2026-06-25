import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_student, get_student_attendance_history, update_student } from '../api-client';
import type { StudentResponse, StudentUpdate, AttendanceRecordResponse, AttendanceHistoryParams } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [history, setHistory] = useState<AttendanceRecordResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceHistoryParams>({ page: 1, page_size: 20 });
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const loadStudent = async () => {
      setLoading(true);
      try {
        const res = await get_student(id);
        setStudent(res);
        setForm({
          first_name: res.first_name,
          last_name: res.last_name,
          email: res.email || undefined,
          grade_level: res.grade_level || undefined,
          status: res.status
        });
      } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
      finally { setLoading(false); }
    };
    loadStudent();
  }, [id]);
  useEffect(() => {
    if (!id) return;
    loadHistory();
  }, [id, filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadHistory = async () => {
    if (!id) return;
    setHistoryLoading(true);
    try {
      const res = await get_student_attendance_history(id, filters);
      setHistory(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setHistoryLoading(false); }
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const res = await update_student(id, form);
      setStudent(res);
      setShowEditModal(false);
      setToast({ message: 'Student updated', type: 'success' });
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSaving(false); }
  };
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString();
  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<AttendanceRecordResponse>[] = [
    { key: 'date', header: 'Date', render: v => formatDate(String(v)) },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'check_in_time', header: 'Check In', render: v => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: v => formatTime(v as string | null) },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!student) return <div className="empty-state">Student not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Student</button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Student Details</h3>
          <span className={`pill pill-${student.status}`}>{student.status}</span>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Student Number</span>
            <span className="detail-value">{student.student_number}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Grade Level</span>
            <span className="detail-value">{student.grade_level || '-'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span className="detail-value">{student.email || '-'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDate(student.created_at)}</span>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Attendance History</h3>
        </div>
        <div className="filters">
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
        <DataTable
          data={history}
          columns={columns}
          loading={historyLoading}
          emptyMessage="No attendance history found."
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={filters.page === 1}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
            >Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages}</span>
            <button
              className="pagination-btn"
              disabled={filters.page === totalPages}
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
            >Next</button>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name || ''}
                    onChange={e => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name || ''}
                    onChange={e => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.grade_level || ''}
                    onChange={e => setForm({ ...form, grade_level: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'active'}
                    onChange={e => setForm({ ...form, status: e.target.value as StudentUpdate['status'] })}
                  >
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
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
export default StudentDetailPage;