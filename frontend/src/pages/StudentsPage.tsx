import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_students, create_student, update_student, delete_student, bulk_import_students, export_students } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { STUDENT_STATUS_OPTIONS } from '../types';
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams } from '../types';
export default function StudentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<StudentListParams>({
    search: searchParams.get('search') || '',
    status: searchParams.getAll('status') || [],
    program: searchParams.get('program') || '',
    enrollment_year: searchParams.get('enrollment_year') ? Number(searchParams.get('enrollment_year')) : undefined,
    sort_by: (searchParams.get('sort_by') as any) || 'last_name',
    order: (searchParams.get('order') as any) || 'asc',
    page,
    page_size: pageSize
  });
  const [formData, setFormData] = useState<StudentCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    program: '',
    enrollment_date: new Date().toISOString().split('T')[0],
    status: 'active'
  });
  const [editFormData, setEditFormData] = useState<StudentUpdateRequest>({});
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_students(filters);
      setStudents(response.items);
      setTotal(response.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.status && filters.status.length > 0) {
      filters.status.forEach(s => params.append('status', s));
    }
    if (filters.program) params.set('program', filters.program);
    if (filters.enrollment_year) params.set('enrollment_year', String(filters.enrollment_year));
    if (filters.sort_by) params.set('sort_by', filters.sort_by);
    if (filters.order) params.set('order', filters.order);
    if (filters.page && filters.page !== 1) params.set('page', String(filters.page));
    setSearchParams(params);
  }, [filters]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
      setPage(1);
    }, 500));
  };
  const handleStatusChange = (status: string) => {
    const newStatuses = filters.status?.includes(status)
      ? filters.status.filter(s => s !== status)
      : [...(filters.status || []), status];
    setFilters({ ...filters, status: newStatuses, page: 1 });
    setPage(1);
  };
  const handleProgramChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFilters({ ...filters, program: value, page: 1 });
    setPage(1);
  };
  const handleEnrollmentYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters({ ...filters, enrollment_year: value ? Number(value) : undefined, page: 1 });
      setPage(1);
    }, 500));
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_student(formData);
      setShowCreateModal(false);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        date_of_birth: '',
        program: '',
        enrollment_date: new Date().toISOString().split('T')[0],
        status: 'active'
      });
      setToast('Student created successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await update_student(editingStudent.id, editFormData);
      setShowEditModal(false);
      setEditingStudent(null);
      setEditFormData({});
      setToast('Student updated successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(id);
      setToast('Student deleted successfully');
      setTimeout(() => setToast(null), 3000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      middle_name: student.middle_name,
      email: student.email,
      phone: student.phone,
      address: student.address,
      city: student.city,
      state: student.state,
      zip_code: student.zip_code,
      program: student.program,
      status: student.status,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship,
      custom_fields: student.custom_fields
    });
    setShowEditModal(true);
  };
  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    try {
      const result = await bulk_import_students(importFile, false);
      setShowImportModal(false);
      setImportFile(null);
      setToast(`Import completed: ${result.successful} successful, ${result.failed} failed`);
      setTimeout(() => setToast(null), 5000);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    } finally {
      setImporting(false);
    }
  };
  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      const blob = await export_students(format, filters.status?.[0], filters.program);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_export.${format}`;
      a.click();
      window.URL.revokeObjectURL(url);
      setToast('Export started');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const getInitials = (first: string, last: string) => {
    return (first.charAt(0) + last.charAt(0)).toUpperCase();
  };
  const getAvatarColor = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = ['#6366f1', '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a855f7', '#f59e0b'];
    return colors[Math.abs(hash) % colors.length];
  };
  const columns: Column<StudentResponse>[] = [
    {
      key: 'student_id',
      header: 'Student ID',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
          <div className="avatar" style={{ background: getAvatarColor(row.first_name + row.last_name) }}>
            {getInitials(row.first_name, row.last_name)}
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.875rem' }}>{row.student_id}</span>
        </div>
      )
    },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${value}`}>{String(value)}</span>
    },
    {
      key: 'enrollment_date',
      header: 'Enrollment Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-icons">
          <button className="icon-button ghost" onClick={() => navigate(`/students/${row.id}`)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
          <button className="icon-button ghost" onClick={() => openEditModal(row)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button className="icon-button ghost" onClick={() => handleDelete(row.id)}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
        <h1 className="page-title">Students</h1>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          <button onClick={() => setShowImportModal(true)} className="secondary">Bulk Import</button>
          <div style={{ position: 'relative' }}>
            <button onClick={() => {
              const btn = document.getElementById('export-dropdown');
              if (btn) btn.style.display = btn.style.display === 'none' ? 'block' : 'none';
            }} className="secondary">Export</button>
            <div id="export-dropdown" style={{ display: 'none', position: 'absolute', top: '100%', right: 0, marginTop: 'var(--spacing-xs)', background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 100 }}>
              <button onClick={() => { handleExport('csv'); document.getElementById('export-dropdown')!.style.display = 'none'; }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: 'var(--spacing-sm) var(--spacing-md)', background: 'transparent', border: 'none', cursor: 'pointer' }}>CSV</button>
              <button onClick={() => { handleExport('xlsx'); document.getElementById('export-dropdown')!.style.display = 'none'; }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: 'var(--spacing-sm) var(--spacing-md)', background: 'transparent', border: 'none', cursor: 'pointer' }}>XLSX</button>
              <button onClick={() => { handleExport('pdf'); document.getElementById('export-dropdown')!.style.display = 'none'; }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: 'var(--spacing-sm) var(--spacing-md)', background: 'transparent', border: 'none', cursor: 'pointer' }}>PDF</button>
            </div>
          </div>
          <button onClick={() => setShowCreateModal(true)}>+ Add Student</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search by name, ID, or email" defaultValue={filters.search} onChange={handleSearchChange} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <div className="checkbox-group">
            {STUDENT_STATUS_OPTIONS.map(status => (
              <label key={status} className="checkbox-label">
                <input type="checkbox" checked={filters.status?.includes(status)} onChange={() => handleStatusChange(status)} />
                {status}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label>Program</label>
          <input type="text" placeholder="Filter by program" defaultValue={filters.program} onChange={handleProgramChange} />
        </div>
        <div className="filter-group">
          <label>Enrollment Year</label>
          <input type="number" placeholder="YYYY" min="2000" defaultValue={filters.enrollment_year || ''} onChange={handleEnrollmentYearChange} />
        </div>
      </div>
      <div className="table-container">
        <div className="table-header">
          <div>
            Showing {students.length} of {total} students
          </div>
        </div>
        {loading ? (
          <div style={{ padding: 'var(--spacing-xl)' }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton skeleton-row"></div>)}
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--spacing-xl)', color: 'var(--color-error)' }}>{error}</div>
        ) : (
          <>
            <DataTable data={students} columns={columns} />
            <div className="pagination">
              <button onClick={() => { setPage(1); setFilters({ ...filters, page: 1 }); }} disabled={page === 1}>First</button>
              <button onClick={() => { setPage(page - 1); setFilters({ ...filters, page: page - 1 }); }} disabled={page === 1}>Prev</button>
              <span style={{ padding: '0 var(--spacing-md)' }}>Page {page} of {Math.ceil(total / pageSize)}</span>
              <button onClick={() => { setPage(page + 1); setFilters({ ...filters, page: page + 1 }); }} disabled={page >= Math.ceil(total / pageSize)}>Next</button>
              <button onClick={() => { const last = Math.ceil(total / pageSize); setPage(last); setFilters({ ...filters, page: last }); }} disabled={page >= Math.ceil(total / pageSize)}>Last</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Student</h2>
              <button className="icon-button ghost" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>First Name *</label>
                    <input type="text" required value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Last Name *</label>
                    <input type="text" required value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Middle Name</label>
                  <input type="text" value={formData.middle_name || ''} onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="tel" value={formData.phone || ''} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Date of Birth *</label>
                  <input type="date" required value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input type="text" value={formData.address || ''} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>City</label>
                    <input type="text" value={formData.city || ''} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input type="text" value={formData.state || ''} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>ZIP</label>
                    <input type="text" value={formData.zip_code || ''} onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Program *</label>
                  <input type="text" required value={formData.program} onChange={(e) => setFormData({ ...formData, program: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Enrollment Date *</label>
                    <input type="date" required value={formData.enrollment_date} onChange={(e) => setFormData({ ...formData, enrollment_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}>
                      {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input type="text" value={formData.emergency_contact_name || ''} onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Phone</label>
                  <input type="tel" value={formData.emergency_contact_phone || ''} onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Relationship</label>
                  <input type="text" value={formData.emergency_contact_relationship || ''} onChange={(e) => setFormData({ ...formData, emergency_contact_relationship: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit">Create Student</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="icon-button ghost" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Student ID (read-only)</label>
                  <input type="text" readOnly value={editingStudent.student_id} style={{ background: 'var(--color-bg-tertiary)', cursor: 'not-allowed' }} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>First Name</label>
                    <input type="text" value={editFormData.first_name || ''} onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Last Name</label>
                    <input type="text" value={editFormData.last_name || ''} onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Middle Name</label>
                  <input type="text" value={editFormData.middle_name || ''} onChange={(e) => setEditFormData({ ...editFormData, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="tel" value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input type="text" value={editFormData.address || ''} onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>City</label>
                    <input type="text" value={editFormData.city || ''} onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input type="text" value={editFormData.state || ''} onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>ZIP</label>
                    <input type="text" value={editFormData.zip_code || ''} onChange={(e) => setEditFormData({ ...editFormData, zip_code: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Program</label>
                  <input type="text" value={editFormData.program || ''} onChange={(e) => setEditFormData({ ...editFormData, program: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={editFormData.status || editingStudent.status} onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as any })}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input type="text" value={editFormData.emergency_contact_name || ''} onChange={(e) => setEditFormData({ ...editFormData, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Phone</label>
                  <input type="tel" value={editFormData.emergency_contact_phone || ''} onChange={(e) => setEditFormData({ ...editFormData, emergency_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Relationship</label>
                  <input type="text" value={editFormData.emergency_contact_relationship || ''} onChange={(e) => setEditFormData({ ...editFormData, emergency_contact_relationship: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Bulk Import Students</h2>
              <button className="icon-button ghost" onClick={() => setShowImportModal(false)}>✕</button>
            </div>
            <form onSubmit={handleImport}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Select CSV or XLSX file</label>
                  <input type="file" accept=".csv,.xlsx" onChange={(e) => setImportFile(e.target.files?.[0] || null)} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary" onClick={() => setShowImportModal(false)}>Cancel</button>
                <button type="submit" disabled={importing || !importFile}>
                  {importing ? 'Importing...' : 'Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}