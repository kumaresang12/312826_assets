import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_students,
  create_student,
  update_student,
  delete_student,
} from '../api-client';
import type { StudentResponse, StudentCreate, StudentUpdate, StudentListParams } from '../types';

function StudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadStudents = useCallback(async (params: StudentListParams) => {
    setLoading(true);
    try {
      const res = await list_students(params);
      setStudents(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total: res.total });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents(filters);
  }, [filters, loadStudents]);

  const setFilter = (key: keyof StudentListParams, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilter('search', value || undefined), 300);
    setSearchDebounce(t);
  };

  const handleActiveChange = (value: string) => {
    if (value === '') setFilter('is_active', undefined);
    else setFilter('is_active', value === 'true');
  };

  const handleSort = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: key as StudentListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleCreate = async (data: StudentCreate) => {
    try {
      await create_student(data);
      showToast('Student created successfully', 'success');
      setShowCreateModal(false);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleUpdate = async (data: StudentUpdate) => {
    if (!editingStudent) return;
    try {
      await update_student(editingStudent.id, data);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
      setEditingStudent(null);
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (stu: StudentResponse) => {
    if (!window.confirm('Delete this student?')) return;
    try {
      await delete_student(stu.id);
      showToast('Student deleted successfully', 'success');
      loadStudents(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEdit = (stu: StudentResponse) => {
    setEditingStudent(stu);
    setShowEditModal(true);
  };

  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student Number', sortable: true },
    { key: 'last_name', header: 'Last Name', sortable: true },
    { key: 'first_name', header: 'First Name', sortable: true },
    { key: 'email', header: 'Email', render: (v) => v || '—' },
    {
      key: 'is_active',
      header: 'Status',
      render: (v) => (
        <span className={`status-pill ${v ? 'active' : 'inactive'}`}>
          {v ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="btn-icon"
            onClick={(e) => { e.stopPropagation(); openEdit(row); }}
            title="Edit"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            className="btn-icon"
            onClick={(e) => { e.stopPropagation(); handleDelete(row); }}
            title="Delete"
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Student
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name or number"
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => handleActiveChange(e.target.value)}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No students found</h3>
            <p className="empty-state-text">Get started by adding your first student.</p>
          </div>
        ) : (
          <>
            <DataTable
              data={students}
              columns={columns}
              onRowClick={(row) => navigate(`/students/${row.id}`)}
              sortBy={filters.sort_by}
              sortOrder={filters.order}
              onSort={handleSort}
              keyExtractor={(row) => row.id}
            />
            <div className="pagination">
              <span className="pagination-info">
                Page {meta.page} of {meta.total_pages} ({meta.total} items)
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handlePageChange(meta.page - 1)}
                  disabled={meta.page === 1}
                >
                  Previous
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handlePageChange(meta.page + 1)}
                  disabled={meta.page >= meta.total_pages}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <StudentFormModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          isEdit={false}
        />
      )}
      {showEditModal && editingStudent && (
        <StudentFormModal
          studentData={editingStudent}
          onClose={() => { setShowEditModal(false); setEditingStudent(null); }}
          onSubmit={handleUpdate}
          isEdit={true}
        />
      )}
    </div>
  );
}

interface StudentFormModalPropsCreate {
  studentData?: undefined;
  onClose: () => void;
  onSubmit: (data: StudentCreate) => void;
  isEdit: false;
}

interface StudentFormModalPropsEdit {
  studentData: StudentResponse;
  onClose: () => void;
  onSubmit: (data: StudentUpdate) => void;
  isEdit: true;
}

type StudentFormModalProps = StudentFormModalPropsCreate | StudentFormModalPropsEdit;

function StudentFormModal({ studentData, onClose, onSubmit, isEdit }: StudentFormModalProps) {
  const [form, setForm] = useState<StudentCreate & { is_active?: boolean }>({
    student_number: studentData?.student_number ?? '',
    first_name: studentData?.first_name ?? '',
    last_name: studentData?.last_name ?? '',
    email: studentData?.email ?? '',
    date_of_birth: studentData?.date_of_birth ?? '',
    is_active: studentData?.is_active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...form,
      email: form.email || null,
      date_of_birth: form.date_of_birth || null,
    };
    if (isEdit) {
      onSubmit(payload as StudentUpdate);
    } else {
      onSubmit(payload as StudentCreate);
    }
    setSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{studentData ? 'Edit Student' : 'Add Student'}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Student Number</label>
              <input
                type="text"
                className="form-input"
                value={form.student_number}
                onChange={(e) => setForm({ ...form, student_number: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">First Name</label>
              <input
                type="text"
                className="form-input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Last Name</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={form.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth ?? ''}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            </div>
            {studentData && (
              <div className="form-group">
                <div className="form-checkbox-group">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    id="student_is_active"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <label htmlFor="student_is_active">Active</label>
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : studentData ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StudentsPage;