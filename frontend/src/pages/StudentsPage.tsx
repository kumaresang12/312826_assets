import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, create_student, update_student, delete_student, import_students_csv, export_students_csv } from '../api-client';
import type { StudentResponse, StudentListParams, StudentCreate, StudentUpdate, ImportResult } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20, sort_by: 'created_at', order: 'desc' });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [createForm, setCreateForm] = useState<StudentCreate>({ full_name: '', email: '', phone_number: '' });
  const [editForm, setEditForm] = useState<StudentUpdate>({ full_name: '', email: '', phone_number: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [exporting, setExporting] = useState(false);

  const loadStudents = async (params: StudentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_students(params);
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: keyof StudentResponse) => {
    const sortableKeys = ['full_name', 'student_id', 'email', 'created_at'];
    if (!sortableKeys.includes(key as string)) return;
    setFilters(f => ({
      ...f,
      sort_by: key as StudentListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const validateForm = (form: StudentCreate | StudentUpdate, isCreate: boolean): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (isCreate || form.full_name !== undefined) {
      if (!form.full_name || form.full_name.trim().length < 2) errors.full_name = 'Name must be at least 2 characters';
      else if (!/^[a-zA-Z\s]+$/.test(form.full_name)) errors.full_name = 'Name must contain only letters and spaces';
    }
    if (isCreate || form.email !== undefined) {
      if (!form.email) errors.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Invalid email format';
    }
    if (isCreate || form.phone_number !== undefined) {
      if (!form.phone_number) errors.phone_number = 'Phone number is required';
      else if (!/^[0-9]{10,15}$/.test(form.phone_number)) errors.phone_number = 'Phone must be 10-15 digits';
    }
    return errors;
  };

  const handleCreate = async () => {
    const errors = validateForm(createForm, true);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await create_student(createForm);
      setShowCreateModal(false);
      setCreateForm({ full_name: '', email: '', phone_number: '' });
      setFormErrors({});
      setToast({ message: 'Student registered successfully', type: 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editingStudent) return;
    const errors = validateForm(editForm, false);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await update_student(editingStudent.id, editForm);
      setShowEditModal(false);
      setEditingStudent(null);
      setFormErrors({});
      setToast({ message: 'Student updated successfully', type: 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await delete_student(student.id);
      setToast({ message: 'Student deleted successfully', type: 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student);
    setEditForm({ full_name: student.full_name, email: student.email, phone_number: student.phone_number });
    setFormErrors({});
    setShowEditModal(true);
  };

  const handleImport = async () => {
    if (!importFile) return;
    setSubmitting(true);
    try {
      const result = await import_students_csv(importFile);
      setImportResult(result);
      setToast({ message: `Imported ${result.successful} of ${result.total_rows} students`, type: result.failed > 0 ? 'error' : 'success' });
      loadStudents(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students_csv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast({ message: 'Export downloaded', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID', sortable: true, render: v => <span className="mono">{String(v)}</span> },
    { key: 'full_name', header: 'Full Name', sortable: true },
    { key: 'email', header: 'Email', sortable: true },
    { key: 'phone_number', header: 'Phone' },
    { key: 'created_at', header: 'Registered', sortable: true, render: v => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon btn-sm" onClick={() => navigate(`/students/${row.id}`)} title="View">👁</button>
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => { setShowImportModal(true); setImportFile(null); setImportResult(null); }}>Import CSV</button>
          <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>{exporting ? 'Exporting...' : 'Export CSV'}</button>
          <button className="btn btn-primary" onClick={() => { setShowCreateModal(true); setFormErrors({}); setCreateForm({ full_name: '', email: '', phone_number: '' }); }}>+ Register Student</button>
        </div>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group" style={{ flex: 1, maxWidth: 300 }}>
            <label className="filter-label">Search</label>
            <input className="input" type="text" placeholder="Search by name, email, or ID..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading students...</div>
        ) : error ? (
          <div style={{ color: 'var(--color-danger)', padding: '1rem' }}>Error: {error}</div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <p>No students registered yet</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Register First Student</button>
          </div>
        ) : (
          <>
            <DataTable data={students} columns={columns} onSort={handleSort} sortBy={filters.sort_by} sortOrder={filters.order} />
            <div className="pagination">
              <div className="pagination-info">Showing {students.length} of {total} students</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Register New Student</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="input" type="text" value={createForm.full_name} onChange={e => setCreateForm({ ...createForm, full_name: e.target.value })} />
                {formErrors.full_name && <div className="form-error">{formErrors.full_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input className="input" type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
                {formErrors.email && <div className="form-error">{formErrors.email}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input className="input" type="tel" value={createForm.phone_number} onChange={e => setCreateForm({ ...createForm, phone_number: e.target.value })} placeholder="10-15 digits" />
                {formErrors.phone_number && <div className="form-error">{formErrors.phone_number}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Registering...' : 'Register'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="input" type="text" value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} />
                {formErrors.full_name && <div className="form-error">{formErrors.full_name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="input" type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
                {formErrors.email && <div className="form-error">{formErrors.email}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="input" type="tel" value={editForm.phone_number || ''} onChange={e => setEditForm({ ...editForm, phone_number: e.target.value })} />
                {formErrors.phone_number && <div className="form-error">{formErrors.phone_number}</div>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showImportModal && (
        <div className="modal-overlay" onClick={() => setShowImportModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Import Students from CSV</h2>
              <button className="btn btn-icon" onClick={() => setShowImportModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">CSV File *</label>
                <input className="input" type="file" accept=".csv" onChange={e => setImportFile(e.target.files?.[0] || null)} />
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>CSV columns: full_name, email, phone_number</p>
              </div>
              {importResult && (
                <div className="import-result">
                  <h4>Import Result</h4>
                  <p>Total: {importResult.total_rows} | Success: {importResult.successful} | Failed: {importResult.failed}</p>
                  {importResult.errors.length > 0 && (
                    <div className="import-errors">
                      {importResult.errors.map((err, i) => (
                        <div key={i} className="import-error-item">Row {err.row}: {err.field} - {err.message}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowImportModal(false)}>Close</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={!importFile || submitting}>{submitting ? 'Importing...' : 'Import'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}