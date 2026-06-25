import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_attendance_records, list_classes, get_attendance, get_attendance_audit_logs } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, ClassResponse, AuditLogResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AttendancePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceListParams>({
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as AttendanceListParams['status'] || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [showDetail, setShowDetail] = useState(false);
  useEffect(() => {
    loadClasses();
  }, []);
  useEffect(() => {
    loadRecords();
  }, [filters]);
  const loadClasses = async () => {
    try {
      const data = await list_classes();
      setClasses(data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadRecords = async () => {
    setLoading(true);
    try {
      const data = await list_attendance_records(filters);
      setRecords(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openDetail = async (record: AttendanceResponse) => {
    try {
      const [full, logs] = await Promise.all([get_attendance(record.id), get_attendance_audit_logs(record.id)]);
      setSelectedRecord(full);
      setAuditLogs(logs);
      setShowDetail(true);
    } catch (e) {
      console.error(e);
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'class_name', header: 'Class' },
    { key: 'present_count', header: 'Present', render: (v) => <span style={{ color: 'var(--success)' }}>✓ {String(v)}</span> },
    { key: 'absent_count', header: 'Absent', render: (v) => <span style={{ color: 'var(--danger)' }}>✗ {String(v)}</span> },
    { key: 'total_count', header: 'Total' },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${v === 'submitted' ? 'badge-success' : 'badge-warning'}`}>{String(v)}</span> },
    { key: 'submitted_at', header: 'Submitted', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
      </div>
      <div className="filters">
        <select className="form-select" value={filters.class_id || ''} onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name} - {c.section}</option>)}
        </select>
        <input className="form-input" type="date" value={filters.date_from || ''} onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        <input className="form-input" type="date" value={filters.date_to || ''} onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as AttendanceListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">No attendance records found.</div>
        ) : (
          <>
            <DataTable<AttendanceResponse>
              data={records}
              columns={columns}
              onRowClick={openDetail}
              actions={(row) => (
                <div className="actions">
                  {row.is_editable && (
                    <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/attendance/mark/${row.class_id}?date=${row.date}&edit=true`); }}>Edit</button>
                  )}
                </div>
              )}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.875rem' }}>
              <span>Showing {records.length} of {total} records</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0.375rem 0.75rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showDetail && selectedRecord && (
        <div className="modal-overlay" onClick={() => setShowDetail(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <h2 className="modal-title">Attendance Details</h2>
            <div className="detail-info">
              <div className="detail-item"><label>Class</label><p>{selectedRecord.class_name}</p></div>
              <div className="detail-item"><label>Date</label><p>{selectedRecord.date}</p></div>
              <div className="detail-item"><label>Status</label><p><span className={`badge ${selectedRecord.status === 'submitted' ? 'badge-success' : 'badge-warning'}`}>{selectedRecord.status}</span></p></div>
            </div>
            <div className="summary-bar">
              <span className="summary-item present">Present: {selectedRecord.present_count}</span>
              <span className="summary-item absent">Absent: {selectedRecord.absent_count}</span>
              <span className="summary-item">Total: {selectedRecord.total_count}</span>
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Student Records</h3>
            <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '1rem' }}>
              {selectedRecord.records.map((r) => (
                <div key={r.student_id} className="attendance-row">
                  <div className="student-info">
                    <span className="student-name">{r.student_name}</span>
                    <span className="student-roll">{r.roll_number}</span>
                  </div>
                  <span className={`badge ${r.status === 'present' ? 'badge-success' : 'badge-danger'}`}>{r.status}</span>
                </div>
              ))}
            </div>
            {auditLogs.length > 0 && (
              <>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Edit History</h3>
                <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                  {auditLogs.map((log) => (
                    <div key={log.id} style={{ padding: '0.5rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', marginBottom: '0.5rem', fontSize: '0.75rem' }}>
                      <div style={{ fontWeight: 500 }}>{log.action_type} - {new Date(log.created_at).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDetail(false)}>Close</button>
              {selectedRecord.is_editable && (
                <button className="btn btn-primary" onClick={() => { setShowDetail(false); navigate(`/attendance/mark/${selectedRecord.class_id}?date=${selectedRecord.date}&edit=true`); }}>Edit Attendance</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}