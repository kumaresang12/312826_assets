import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_attendance_records, create_attendance_record, update_attendance_record, delete_attendance_record, list_classes, list_students, export_attendance } from '../api-client';
import type { AttendanceRecordResponse, AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceListParams, ClassResponse, StudentResponse, AttendanceStatus } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';

export default function AttendancePage() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AttendanceListParams>({
    date: searchParams.get('date') || new Date().toISOString().split('T')[0],
    class_id: searchParams.get('class_id') || undefined,
    status: searchParams.get('status') as AttendanceStatus || undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AttendanceRecordResponse | null>(null);
  const [form, setForm] = useState<AttendanceRecordCreate>({ student_id: '', class_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
  const [correctionForm, setCorrectionForm] = useState<AttendanceRecordUpdate>({ correction_reason: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [recordsData, classesData, studentsData] = await Promise.all([
        list_attendance_records({ ...filters, page, page_size: 50 }),
        list_classes({ page_size: 100 }),
        list_students({ page_size: 100 })
      ]);
      setRecords(recordsData.items);
      setTotal(recordsData.total);
      setClasses(classesData.items);
      setStudents(studentsData.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (showModal || showCorrectionModal) return;
    const record = records[selectedIndex];
    if (!record) return;

    const updateStatus = async (status: AttendanceStatus) => {
      try {
        await update_attendance_record(record.id, { status, correction_reason: 'Quick status update' });
        loadData();
      } catch (err) {
        setToast({ message: (err as Error).message, type: 'error' });
      }
    };

    switch (e.key.toLowerCase()) {
      case 'p': updateStatus('present'); break;
      case 'a': updateStatus('absent'); break;
      case 'l': updateStatus('late'); break;
      case 'e': updateStatus('excused'); break;
      case 'arrowdown': setSelectedIndex(i => Math.min(i + 1, records.length - 1)); break;
      case 'arrowup': setSelectedIndex(i => Math.max(i - 1, 0)); break;
    }
  }, [records, selectedIndex, showModal, showCorrectionModal, loadData]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleSubmit = async () => {
    try {
      await create_attendance_record(form);
      setToast({ message: 'Attendance recorded', type: 'success' });
      setShowModal(false);
      setForm({ student_id: '', class_id: '', date: new Date().toISOString().split('T')[0], status: 'present' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleCorrection = async () => {
    if (!editRecord || !correctionForm.correction_reason) return;
    try {
      await update_attendance_record(editRecord.id, correctionForm);
      setToast({ message: 'Attendance corrected', type: 'success' });
      setShowCorrectionModal(false);
      setEditRecord(null);
      setCorrectionForm({ correction_reason: '' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance_record(id);
      setToast({ message: 'Record deleted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleExport = async () => {
    if (!filters.date) return;
    try {
      const blob = await export_attendance({
        format: 'csv',
        start_date: filters.date,
        end_date: filters.date,
        class_id: filters.class_id
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${filters.date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const openCorrection = (record: AttendanceRecordResponse) => {
    setEditRecord(record);
    setCorrectionForm({ status: record.status, correction_reason: '' });
    setShowCorrectionModal(true);
  };

  const getStudentName = (id: string) => {
    const s = students.find(st => st.id === id);
    return s ? `${s.first_name} ${s.last_name}` : id;
  };

  const getClassName = (id: string) => {
    const c = classes.find(cl => cl.id === id);
    return c ? c.name : id;
  };

  const columns: Column<AttendanceRecordResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_id', header: 'Student', render: (v) => getStudentName(v as string) },
    { key: 'class_id', header: 'Class', render: (v) => getClassName(v as string) },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn-icon" onClick={() => openCorrection(row)} title="Correct">✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  const totalPages = Math.ceil(total / 50);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Attendance</h1>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleExport}>Export CSV</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Attendance</button>
        </div>
      </div>
      <div className="keyboard-hints">
        <span>Keyboard: <strong>P</strong>=Present <strong>A</strong>=Absent <strong>L</strong>=Late <strong>E</strong>=Excused ↑↓=Navigate</span>
      </div>
      <div className="filters">
        <input type="date" value={filters.date || ''} onChange={e => setFilters({ ...filters, date: e.target.value })} />
        <select value={filters.class_id || ''} onChange={e => setFilters({ ...filters, class_id: e.target.value || undefined })}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as AttendanceStatus | undefined })}>
          <option value="">All Statuses</option>
          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : records.length === 0 ? <div className="empty-state">No attendance records found.</div> : (
        <>
          <div className="data-table-wrapper">
            <DataTable<AttendanceRecordResponse> data={records} columns={columns} keyField="id" onRowClick={(row) => setSelectedIndex(records.indexOf(row))} />
            {records.map((record, index) => (
              <div key={record.id} className={index === selectedIndex ? 'selected-row' : ''} style={{ display: 'none' }} />
            ))}
          </div>
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Record Attendance</h2>
            <div className="form-group">
              <label>Student</label>
              <select value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} required>
                <option value="">Select Student</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Class</label>
              <select value={form.class_id} onChange={e => setForm({ ...form, class_id: e.target.value })} required>
                <option value="">Select Class</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as AttendanceStatus })}>
                {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {showCorrectionModal && editRecord && (
        <div className="modal-overlay" onClick={() => setShowCorrectionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Correct Attendance</h2>
            <p>Student: {getStudentName(editRecord.student_id)}</p>
            <p>Current Status: {editRecord.status}</p>
            <div className="form-group">
              <label>New Status</label>
              <select value={correctionForm.status || editRecord.status} onChange={e => setCorrectionForm({ ...correctionForm, status: e.target.value as AttendanceStatus })}>
                {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Correction Reason *</label>
              <textarea value={correctionForm.correction_reason || ''} onChange={e => setCorrectionForm({ ...correctionForm, correction_reason: e.target.value })} required />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowCorrectionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCorrection} disabled={!correctionForm.correction_reason}>Save Correction</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.message}
        </div>
      )}
    </div>
  );
}