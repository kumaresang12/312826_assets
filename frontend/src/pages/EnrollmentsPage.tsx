import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_enrollments, create_enrollment, update_enrollment, delete_enrollment, list_students, list_programs } from '../api-client';
import type { EnrollmentResponse, EnrollmentListParams, CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentStatus, StudentResponse, ProgramResponse } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EnrollmentListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<EnrollmentResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [createForm, setCreateForm] = useState<CreateEnrollmentRequest>({
    student_id: '',
    program_id: '',
    notes: '',
  });
  const [editForm, setEditForm] = useState<UpdateEnrollmentRequest>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: EnrollmentListParams) => {
    setLoading(true);
    try {
      const res = await list_enrollments({ ...params, page, page_size: 20 });
      setEnrollments(res.items);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  const loadDropdowns = async () => {
    try {
      const [studentsRes, programsRes] = await Promise.all([
        list_students({ status: 'verified', page_size: 100 }),
        list_programs({ page_size: 100 }),
      ]);
      setStudents(studentsRes.items);
      setPrograms(programsRes.items.filter((p) => p.is_active));
    } catch (err) {
      console.error('Failed to load dropdowns', err);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    loadDropdowns();
  }, []);
  const handleStatusChange = (value: string) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, status: (value || undefined) as EnrollmentStatus | undefined }));
  };
  const resetCreateForm = () => {
    setCreateForm({ student_id: '', program_id: '', notes: '' });
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_enrollment(createForm);
      setEnrollments((prev) => [created, ...prev]);
      setCreateModal(false);
      resetCreateForm();
      setToast({ msg: 'Enrollment created successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (enrollment: EnrollmentResponse) => {
    setEditModal(enrollment);
    setEditForm({
      status: enrollment.status,
      started_at: enrollment.started_at || '',
      completed_at: enrollment.completed_at || '',
      notes: enrollment.notes || '',
    });
  };
  const handleUpdate = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      const updated = await update_enrollment(editModal.id, editForm);
      setEnrollments((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setEditModal(null);
      setToast({ msg: 'Enrollment updated successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this enrollment?')) return;
    try {
      await delete_enrollment(id);
      setEnrollments((prev) => prev.filter((e) => e.id !== id));
      setToast({ msg: 'Enrollment deleted successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    }
  };
  const getStatusPill = (status: EnrollmentStatus) => {
    const cls = status === 'active' ? 'pill-info' : status === 'completed' ? 'pill-completed' : status === 'pending' ? 'pill-pending' : 'pill-gray';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<EnrollmentResponse>[] = [
    { key: 'student_email', header: 'Student' },
    { key: 'program_name', header: 'Program' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as EnrollmentStatus) },
    { key: 'enrolled_at', header: 'Enrolled', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Enrollment</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" onChange={(e) => handleStatusChange(e.target.value)}>
          <option value="">All Statuses</option>
          {ENROLLMENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <DataTable data={enrollments} columns={columns} loading={loading} emptyMessage="No enrollments found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Enrollment</h2>
              <button className="btn btn-icon" onClick={() => setCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select
                  className="form-select"
                  value={createForm.student_id}
                  onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                >
                  <option value="">Select a student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.email}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Program *</label>
                <select
                  className="form-select"
                  value={createForm.program_id}
                  onChange={(e) => setCreateForm({ ...createForm, program_id: e.target.value })}
                >
                  <option value="">Select a program</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.notes || ''}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.student_id || !createForm.program_id}>
                {saving ? 'Creating...' : 'Create Enrollment'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Enrollment</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as EnrollmentStatus })}
                >
                  {ENROLLMENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Started At</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={editForm.started_at ? editForm.started_at.slice(0, 16) : ''}
                  onChange={(e) => setEditForm({ ...editForm, started_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Completed At</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={editForm.completed_at ? editForm.completed_at.slice(0, 16) : ''}
                  onChange={(e) => setEditForm({ ...editForm, completed_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.notes || ''}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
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