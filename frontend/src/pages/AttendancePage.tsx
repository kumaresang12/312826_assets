import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_attendance, list_classes, mark_attendance, update_attendance } from '../api-client';
import type { AttendanceResponse, AttendanceListParams, AttendanceStatus, ClassResponse, AttendanceUpdateRequest } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AttendancePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({
    class_id: searchParams.get('class_id') || '',
    date: searchParams.get('date') || new Date().toISOString().split('T')[0],
    status: (searchParams.get('status') as AttendanceStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceResponse | null>(null);
  const [correctionForm, setCorrectionForm] = useState<AttendanceUpdateRequest>({
    status: 'present',
    correction_reason: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const res = await list_classes({ page_size: 100 });
      setClasses(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const loadAttendance = async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const res = await list_attendance(params);
      setAttendance(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadClasses(); }, []);
  useEffect(() => { loadAttendance({ ...filters, page }); }, [filters.class_id, filters.date, filters.status, page]);

  const handleCorrection = async () => {
    if (!selectedAttendance || !correctionForm.correction_reason) return;
    try {
      await update_attendance(selectedAttendance.id, correctionForm);
      setToast('Attendance corrected');
      setShowCorrectionModal(false);
      loadAttendance({ ...filters, page });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openCorrectionModal = (att: AttendanceResponse) => {
    setSelectedAttendance(att);
    setCorrectionForm({ status: att.status, correction_reason: '', notes: att.notes || '' });
    setShowCorrectionModal(true);
  };

  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'student_id_number', header: 'Student ID' },
    { key: 'class_name', header: 'Class' },
    { key: 'status', header: 'Status', render: v => {
      const colors: Record<string, string> = { present: 'badge-green', absent: 'badge-red', late: 'badge-yellow', leave: 'badge-blue' };
      return <span className={`badge ${colors[String(v)] || 'badge-gray'}`}>{String(v)}</span>;
    }},
    { key: 'arrival_time', header: 'Arrival', render: v => String(v || '-') },
    { key: 'notes', header: 'Notes', render: v => <span className="truncate" style={{ maxWidth: '150px', display: 'block' }}>{String(v || '-')}</span> },
    { key: 'is_corrected', header: 'Corrected', render: v => v ? '✓' : '' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => openCorrectionModal(row)} title="Correct">✏️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">{filters.date}</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/attendance/bulk')}>📋 Bulk Entry</button>
      </div>

      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="form-input" value={filters.date || ''} onChange={e => setFilters({ ...filters, date: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select className="form-select" value={filters.class_id || ''} onChange={e => setFilters({ ...filters, class_id: e.target.value })}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value as AttendanceStatus) || undefined })}>
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <button className="btn btn-secondary" onClick={() => loadAttendance({ ...filters, page })}>🔄 Refresh</button>
        </div>
      </div>

      <div className="card">
        <DataTable data={attendance} columns={columns} keyField="id" loading={loading} emptyMessage="No attendance records found." />
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {showCorrectionModal && selectedAttendance && (
        <div className="modal-overlay" onClick={() => setShowCorrectionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Correct Attendance</h2>
              <button className="modal-close" onClick={() => setShowCorrectionModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="mb-2">Correcting attendance for <strong>{selectedAttendance.student_name}</strong></p>
              <div className="form-group">
                <label className="form-label">New Status *</label>
                <select className="form-select" value={correctionForm.status} onChange={e => setCorrectionForm({ ...correctionForm, status: e.target.value as AttendanceStatus })}>
                  {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={correctionForm.notes || ''} onChange={e => setCorrectionForm({ ...correctionForm, notes: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Correction Reason *</label>
                <textarea className="form-textarea" value={correctionForm.correction_reason} onChange={e => setCorrectionForm({ ...correctionForm, correction_reason: e.target.value })} placeholder="Explain why this correction is needed..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCorrectionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCorrection} disabled={!correctionForm.correction_reason}>Save Correction</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}