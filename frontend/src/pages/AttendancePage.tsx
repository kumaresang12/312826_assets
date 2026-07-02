import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, list_attendance_records, update_attendance, export_attendance_csv } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, AttendanceResponse, AttendanceListParams, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
export default function AttendanceHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({ start_date: '', end_date: '', status: '' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, a] = await Promise.all([get_class(id), list_attendance_records(id, filters)]);
      setClassData(c);
      setRecords(a.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id, filters]);
  const handleStatusChange = async (record: AttendanceResponse, newStatus: AttendanceStatus) => {
    try {
      const updated = await update_attendance(record.id, { status: newStatus, notes: record.notes });
      setRecords(records.map((r) => (r.id === updated.id ? updated : r)));
      setEditingId(null);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleExport = async () => {
    if (!id) return;
    try {
      const blob = await export_attendance_csv(id, filters.start_date, filters.end_date);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'student_name', header: 'Student', render: (v) => v || '—' },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => editingId === row.id ? (
        <select
          className="inline-select"
          value={String(v)}
          onChange={(e) => handleStatusChange(row, e.target.value as AttendanceStatus)}
          onBlur={() => setEditingId(null)}
          autoFocus
        >
          {ATTENDANCE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      ) : (
        <span className={`pill pill-${v}`} onClick={() => setEditingId(row.id)} style={{ cursor: 'pointer' }}>
          {String(v)}
        </span>
      )
    },
    { key: 'notes', header: 'Notes', render: (v) => v || '—' }
  ];
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate(`/classes/${id}`)}>←</button>
        <div className="detail-info">
          <h1 className="detail-title">Attendance History</h1>
          <p className="detail-meta">{classData?.name}</p>
        </div>
        <button className="btn btn-secondary" onClick={handleExport}>Export CSV</button>
      </div>
      <div className="filters">
        <input
          type="date"
          className="filter-input"
          value={filters.start_date || ''}
          onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
        />
        <input
          type="date"
          className="filter-input"
          value={filters.end_date || ''}
          onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Status</option>
          {ATTENDANCE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={records} columns={columns} loading={loading} />
        {!loading && records.length === 0 && (
          <div className="empty-state">
            <p>No attendance records found.</p>
          </div>
        )}
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}