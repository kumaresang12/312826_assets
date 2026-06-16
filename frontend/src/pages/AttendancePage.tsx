import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_attendance, list_classes, update_attendance, delete_attendance, bulk_create_attendance, get_class_roster, list_students } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Attendance, AttendanceUpdate, AttendanceListParams, Class, BulkAttendanceCreate, BulkAttendanceRecord, EnrollmentWithStudent, Student } from '../types';
import { ATTENDANCE_STATUS_OPTIONS } from '../types';
import type { AttendanceStatus } from '../types';
export default function AttendancePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceListParams>({
    class_id: '',
    date: searchParams.get('date') || '',
    status: searchParams.get('status') as AttendanceStatus || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editRecord, setEditRecord] = useState<Attendance | null>(null);
  const [editForm, setEditForm] = useState<AttendanceUpdate>({});
  const [bulkForm, setBulkForm] = useState<BulkAttendanceCreate>({ class_id: '', date: '', records: [] });
  const [roster, setRoster] = useState<EnrollmentWithStudent[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadAttendance = useCallback(async (params: AttendanceListParams) => {
    setLoading(true);
    try {
      const [res, classesRes, studentsRes] = await Promise.all([
        list_attendance(params),
        list_classes(),
        list_students({ page_size: 100 })
      ]);
      setAttendance(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setClasses(classesRes.items);
      setStudents(studentsRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadAttendance(filters);
  }, [filters, loadAttendance]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleFilterChange = (key: keyof AttendanceListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openBulkModal = async () => {
    const firstClass = classes[0];
    if (!firstClass) { showToast('No classes available', 'error'); return; }
    const rosterData = await get_class_roster(firstClass.id);
    setRoster(rosterData);
    const records: BulkAttendanceRecord[] = rosterData.map(r => ({ student_id: r.student_id, status: 'Present' as AttendanceStatus }));
    setBulkForm({ class_id: firstClass.id, date: new Date().toISOString().split('T')[0], records });
    setShowModal(true);
  };
  const handleClassChange = async (classId: string) => {
    setBulkForm(f => ({ ...f, class_id: classId }));
    const rosterData = await get_class_roster(classId);
    setRoster(rosterData);
    const records: BulkAttendanceRecord[] = rosterData.map(r => ({ student_id: r.student_id, status: 'Present' as AttendanceStatus }));
    setBulkForm(f => ({ ...f, records }));
  };
  const updateBulkStatus = (studentId: string, status: AttendanceStatus) => {
    setBulkForm(f => ({
      ...f,
      records: f.records.map(r => r.student_id === studentId ? { ...r, status } : r)
    }));
  };
  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await bulk_create_attendance(bulkForm);
      setShowModal(false);
      showToast('Attendance recorded', 'success');
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openEditModal = (record: Attendance) => {
    setEditRecord(record);
    setEditForm({ status: record.status, notes: record.notes || '' });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRecord) return;
    setSaving(true);
    try {
      await update_attendance(editRecord.id, editForm);
      setShowEditModal(false);
      showToast('Attendance updated', 'success');
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (record: Attendance) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await delete_attendance(record.id);
      showToast('Attendance deleted', 'success');
      loadAttendance(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      Present: 'pill-green', Absent: 'pill-red', Late: 'pill-yellow', Leave: 'pill-blue'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getStudentName = (studentId: string) => {
    const s = students.find(st => st.id === studentId);
    return s ? `${s.first_name} ${s.last_name}` : studentId;
  };
  const getClassName = (classId: string) => classes.find(c => c.id === classId)?.name || classId;
  const getRosterStudentName = (studentId: string) => roster.find(r => r.student_id === studentId)?.student_name || '';
  const columns: Column<Attendance>[] = [
    { key: 'student_id', header: 'Student', render: (v) => <span style={{ cursor: 'pointer', color: 'var(--accent-primary)' }} onClick={(e) => { e.stopPropagation(); navigate(`/students/${v}`); }}>{getStudentName(v as string)}</span> },
    { key: 'class_id', header: 'Class', render: v => getClassName(v as string) },
    { key: 'date', header: 'Date' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'notes', header: 'Notes', render: v => v || '-' },
    { key: 'recorded_by', header: 'Recorded By', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions" onClick={e => e.stopPropagation()}>
        <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✎</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row)} title="Delete">×</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <button className="btn btn-primary" onClick={openBulkModal}>Mark Attendance</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select className="select" value={filters.class_id || ''} onChange={e => handleFilterChange('class_id', e.target.value)}>
                <option value="">All Classes</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input type="date" className="input" value={filters.date || ''} onChange={e => handleFilterChange('date', e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
                <option value="">All</option>
                {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <DataTable data={attendance} columns={columns} loading={loading} emptyMessage="No attendance records" emptyIcon="📋" />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {attendance.length} of {total} records</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleBulkSubmit}>
              <div className="modal-body">
                <div className="form-grid" style={{ marginBottom: '20px' }}>
                  <div className="form-group">
                    <label className="form-label">Class <span className="required">*</span></label>
                    <select className="form-select" required value={bulkForm.class_id} onChange={e => handleClassChange(e.target.value)}>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={bulkForm.date} onChange={e => setBulkForm({ ...bulkForm, date: e.target.value })} />
                  </div>
                </div>
                {roster.length === 0 ? (
                  <div className="empty-state"><p>No students in this class</p></div>
                ) : (
                  <table className="bulk-table">
                    <thead>
                      <tr><th>Student</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {bulkForm.records.map(r => (
                        <tr key={r.student_id}>
                          <td>{getRosterStudentName(r.student_id)}</td>
                          <td>
                            <select className="bulk-select" value={r.status} onChange={e => updateBulkStatus(r.student_id, e.target.value as AttendanceStatus)}>
                              {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || roster.length === 0}>{saving ? 'Saving...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && editRecord && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Attendance</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as AttendanceStatus })}>
                    {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}