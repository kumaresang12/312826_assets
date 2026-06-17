import { useState, useEffect } from 'react';
import { get_my_attendance_records } from '../api-client';
import type { AttendanceRecord, MyRecordsParams, AttendanceStatus } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MyRecordsPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MyRecordsParams>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    try {
      const res = await get_my_attendance_records(filters);
      setRecords(res.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const formatTime = (dt: string | null) => {
    if (!dt) return '-';
    return new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };
  const getStatusPill = (status: AttendanceStatus) => {
    const colors: Record<AttendanceStatus, string> = {
      present: 'green', absent: 'red', late: 'yellow', half_day: 'orange', on_leave: 'blue'
    };
    return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { key: 'check_in_time', header: 'Check In', render: (v) => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: (v) => formatTime(v as string | null) },
    { key: 'total_hours', header: 'Hours', render: (v) => v ? `${Number(v).toFixed(2)}h` : '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as AttendanceStatus) }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Attendance Records</h1>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">From</label>
            <input type="date" value={filters.date_from || ''} onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To</label>
            <input type="date" value={filters.date_to || ''} onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })} />
          </div>
        </div>
        {records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>No attendance records found for this period</p>
          </div>
        ) : (
          <DataTable data={records} columns={columns} keyField="id" />
        )}
      </div>
      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}