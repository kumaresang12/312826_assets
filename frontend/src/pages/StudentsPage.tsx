import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_students, update_student } from '../api-client';
import type { StudentResponse, StudentListParams, UpdateStudentRequest, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState<StudentResponse | null>(null);
  const [editForm, setEditForm] = useState<UpdateStudentRequest>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students({ ...params, page, page_size: 20 });
      setStudents(res.items);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({ ...prev, search: value || undefined }));
    }, 300);
    setDebounce(timeout);
  };
  const handleStatusChange = (value: string) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, status: (value || undefined) as StudentStatus | undefined }));
  };
  const openEdit = (student: StudentResponse) => {
    setEditModal(student);
    setEditForm({
      first_name: student.first_name || '',
      last_name: student.last_name || '',
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
    });
  };
  const handleSave = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      const updated = await update_student(editModal.id, editForm);
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditModal(null);
      setToast({ msg: 'Student updated successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: StudentStatus) => {
    const cls = status === 'verified' ? 'pill-verified' : status === 'pending' ? 'pill-pending' : 'pill-suspended';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<StudentResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name', render: (v) => String(v || '-') },
    { key: 'last_name', header: 'Last Name', render: (v) => String(v || '-') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as StudentStatus) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" onChange={(e) => handleStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {STUDENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}