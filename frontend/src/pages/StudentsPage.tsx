import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_students, update_student, delete_student, update_student_status, export_students } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { StudentResponse, StudentListParams, StudentUpdateRequest, StudentStatusUpdateRequest, Status } from '../types';
import { STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as Status) || undefined,
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
    page: Number(searchParams.get('page')) || 1,
    page_size: Number(searchParams.get('page_size')) || 20
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [editModal, setEditModal] = useState<StudentResponse | null>(null);
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [statusModal, setStatusModal] = useState<StudentResponse | null>(null);
  const [statusForm, setStatusForm] = useState<StudentStatusUpdateRequest>({ status: 'pending', status_reason: '' });
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const loadStudents = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const cleanParams: StudentListParams = {};
      if (params.search) cleanParams.search = params.search;
      if (params.status) cleanParams.status = params.status;
      if (params.date_from) cleanParams.date_from = params.date_from;
      if (params.date_to) cleanParams.date_to = params.date_to;
      cleanParams.page = params.page || 1;
      cleanParams.page_size = params.page_size || 20;
      const data = await list_students(cleanParams);
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadStudents(filters); }, [filters, loadStudents]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
      setSearchParams(p => { value ? p.set('search', value) : p.delete('search'); p.set('page', '1'); return p; });
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    setSearchParams(p => { value ? p.set(key, value) : p.delete(key); p.set('page', '1'); return p; });
  };
  const clearFilters = () => {
    setFilters({ page: 1, page_size: 20 });
    setSearchParams({});
  };
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
    setSearchParams(p => { p.set('page', String(page)); return p; });
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students({ status: filters.status, date_from: filters.date_from, date_to: filters.date_to });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('success', 'Export completed');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditForm({ name: student.name, email: student.email, phone: student.phone, date_of_birth: student.date_of_birth, notes: student.notes || '' });
    setEditModal(student);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal) return;
    setEditSubmitting(true);
    try {
      const updated = await update_student(editModal.id, editForm);
      setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
      setEditModal(null);
      showToast('success', 'Student updated successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setEditSubmitting(false);
    }
  };
  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${student.name}?`)) return;
    try {
      await delete_student(student.id);
      setStudents(prev => prev.filter(s => s.id !== student.id));
      setTotal(prev => prev - 1);
      showToast('success', 'Student deleted successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openStatusModal = (student: StudentResponse) => {
    setStatusForm({ status: student.status, status_reason: student.status_reason || '' });
    setStatusModal(student);
  };
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModal) return;
    setStatusSubmitting(true);
    try {
      const updated = await update_student_status(statusModal.id, statusForm);
      setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
      setStatusModal(null);
      showToast('success', 'Status updated successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setStatusSubmitting(false);
    }
  };
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #', render: (v) => <span className="student-number">{String(v)}</span> },
    { key: 'name', header: 'Name', render: (_, row) => <span className="clickable" onClick={() => navigate(`/students/${row.id}`)}>{row.name}</span> },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => formatDate(String(v)) },
    { key: 'age', header: 'Age', render: (v) => <span>{v} years</span> },
    { key: 'status', header: 'Status', render: (_, row) => <span className={`status-pill ${row.status}`} onClick={() => openStatusModal(row)}>{row.status}</span> },
    { key: 'created_at', header: 'Registered At', render: (v) => formatDateTime(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" title="View" onClick={() => navigate(`/students/${row.id}`)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="btn btn-icon btn-sm" title="Edit" onClick={() => openEditModal(row)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="btn btn-icon btn-sm" title="Delete" onClick={() => handleDelete(row)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student registrations</p>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or email..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={filters.date_from || ''} onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={filters.date_to || ''} onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
        <button className="btn btn-secondary" onClick={clearFilters}>Clear</button>
        <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {total} students</div>
          <div className="pagination-controls">
            <button disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const page = i + 1;
              return <button key={page} className={filters.page === page ? 'active' : ''} onClick={() => handlePageChange(page)}>{page}</button>;
            })}
            {totalPages > 5 && <span>...</span>}
            <button disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Student</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(null)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-required">Name</label>
                  <input type="text" value={editForm.name || ''} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Email</label>
                  <input type="email" value={editForm.email || ''} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Phone</label>
                  <input type="tel" value={editForm.phone || ''} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-required">Date of Birth</label>
                  <input type="date" value={editForm.date_of_birth || ''} onChange={e => setEditForm(p => ({ ...p, date_of_birth: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={editSubmitting}>{editSubmitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {statusModal && (
        <div className="modal-overlay" onClick={() => setStatusModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Status</h2>
              <button className="btn btn-icon" onClick={() => setStatusModal(null)}>×</button>
            </div>
            <form onSubmit={handleStatusSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-required">Status</label>
                  <select value={statusForm.status} onChange={e => setStatusForm(p => ({ ...p, status: e.target.value as Status }))} required>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Reason</label>
                  <textarea value={statusForm.status_reason || ''} onChange={e => setStatusForm(p => ({ ...p, status_reason: e.target.value }))} placeholder="Optional reason for status change" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setStatusModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={statusSubmitting}>{statusSubmitting ? 'Updating...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}