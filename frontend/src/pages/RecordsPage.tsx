import { useState, useEffect } from 'react';
import { get_attendance_records, create_correction_request } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AttendanceRecordResponse, AttendanceRecordListParams, CorrectionRequestCreateRequest, AttendanceStatus, CorrectionType } from '../types';
import { ATTENDANCE_STATUS_OPTIONS, CORRECTION_TYPE_OPTIONS } from '../types';
function formatDuration(minutes: number | null): string {
  if (minutes === null) return '--';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}
function formatTime(dateStr: string | null): string {
  if (!dateStr) return '--:--';
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function getStatusPillClass(status: AttendanceStatus): string {
  switch (status) {
    case 'present': return 'pill pill-success';
    case 'late': return 'pill pill-warning';
    case 'early_checkout': return 'pill pill-orange';
    case 'absent': return 'pill pill-danger';
    default: return 'pill pill-gray';
  }
}
export default function RecordsPage() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceRecordListParams>({});
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecordResponse | null>(null);
  const [correctionForm, setCorrectionForm] = useState<Partial<CorrectionRequestCreateRequest>>({
    correction_type: 'check_in', reason: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const employeeId = localStorage.getItem('employee_id');
  const loadData = async (params: AttendanceRecordListParams) => {
    try {
      setLoading(true);
      const res = await get_attendance_records({ ...params, employee_id: employeeId || undefined, page });
      setRecords(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const openCorrectionModal = (record: AttendanceRecordResponse) => {
    setSelectedRecord(record);
    setCorrectionForm({ correction_type: 'check_in', reason: '', requested_time: '' });
    setShowCorrectionModal(true);
  };
  const handleCreateCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || !employeeId) return;
    setSaving(true);
    try {
      await create_correction_request({
        employee_id: employeeId,
        attendance_record_id: selectedRecord.id,
        correction_type: correctionForm.correction_type as CorrectionType,
        requested_time: correctionForm.requested_time || new Date().toISOString(),
        reason: correctionForm.reason || ''
      });
      setShowCorrectionModal(false);
      setToast({ type: 'success', message: 'Correction request submitted!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const columns: Column<AttendanceRecordResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'check_in_time', header: 'Check In', render: (v) => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: (v) => formatTime(v as string | null) },
    { key: 'duration_minutes', header: 'Duration', render: (v) => formatDuration(v as number | null) },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as AttendanceStatus)}>{v as string}</span> },
    { key: 'notes', header: 'Notes', render: (v) => (v as string | null) || '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openCorrectionModal(row)}>Request Correction</button>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1>Attendance History ({total})</h1>
      </div>
      <div className="filters">
        <div className="form-group">
          <label>From</label>
          <input
            type="date"
            value={filters.date_from || ''}
            onChange={(e) => { setFilters({ ...filters, date_from: e.target.value || undefined }); setPage(1); }}
          />
        </div>
        <div className="form-group">
          <label>To</label>
          <input
            type="date"
            value={filters.date_to || ''}
            onChange={(e) => { setFilters({ ...filters, date_to: e.target.value || undefined }); setPage(1); }}
          />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {ATTENDANCE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={records} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCorrectionModal && selectedRecord && (
        <div className="modal-overlay" onClick={() => setShowCorrectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Request Correction</h2>
              <button className="modal-close" onClick={() => setShowCorrectionModal(false)}>&times;</button>
            </div>
            <p style={{ marginBottom: '16px', color: 'var(--gray)' }}>For: {selectedRecord.date}</p>
            <form onSubmit={handleCreateCorrection}>
              <div className="form-group">
                <label>Correction Type *</label>
                <select
                  required
                  value={correctionForm.correction_type || ''}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, correction_type: e.target.value as CorrectionType })}
                >
                  {CORRECTION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Requested Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={correctionForm.requested_time || ''}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, requested_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={correctionForm.reason || ''}
                  onChange={(e) => setCorrectionForm({ ...correctionForm, reason: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCorrectionModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Submitting...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}