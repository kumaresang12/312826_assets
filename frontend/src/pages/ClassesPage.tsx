import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_classes,
  create_class,
  update_class,
  delete_class,
} from '../api-client';
import type { ClassResponse, ClassCreate, ClassUpdate, ClassListParams } from '../types';

function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, total_pages: 1, total: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [yearDebounce, setYearDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadClasses = useCallback(async (params: ClassListParams) => {
    setLoading(true);
    try {
      const res = await list_classes(params);
      setClasses(res.items);
      setMeta({ page: res.page, total_pages: res.total_pages, total: res.total });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses(filters);
  }, [filters, loadClasses]);

  const setFilter = (key: keyof ClassListParams, val: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilter('search', value || undefined), 300);
    setSearchDebounce(t);
  };

  const handleYearChange = (value: string) => {
    if (yearDebounce) clearTimeout(yearDebounce);
    const t = setTimeout(() => setFilter('academic_year', value || undefined), 300);
    setYearDebounce(t);
  };

  const handleActiveChange = (value: string) => {
    if (value === '') setFilter('is_active', undefined);
    else setFilter('is_active', value === 'true');
  };

  const handleSort = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: key as ClassListParams['sort_by'],
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleCreate = async (data: ClassCreate) => {
    try {
      await create_class(data);
      showToast('Class created successfully', 'success');
      setShowCreateModal(false);
      loadClasses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleUpdate = async (data: ClassUpdate) => {
    if (!editingClass) return;
    try {
      await update_class(editingClass.id, data);
      showToast('Class updated successfully', 'success');
      setShowEditModal(false);
      setEditingClass(null);
      loadClasses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (cls: ClassResponse) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await delete_class(cls.id);
      showToast('Class deleted successfully', 'success');
      loadClasses(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openEdit = (cls: ClassResponse) => {
    setEditingClass(cls);
    setShowEditModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'code', header: 'Code', sortable: true },
    { key: 'schedule', header: 'Schedule', render: (v) => v || '—' },
    { key: 'student_count', header: 'Students' },
    { key: 'academic_year', header: 'Academic Year' },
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
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Class
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name or code"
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
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input
            type="text"
            className="filter-input"
            placeholder="e.g. 2024-2025"
            onChange={(e) => handleYearChange(e.target.value)}
          />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : classes.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No classes found</h3>
            <p className="empty-state-text">Get started by adding your first class.</p>
          </div>
        ) : (
          <>
            <DataTable
              data={classes}
              columns={columns}
              onRowClick={(row) => navigate(`/classes/${row.id}`)}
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
        <ClassFormModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          isEdit={false}
        />
      )}
      {showEditModal && editingClass && (
        <ClassFormModal
          classData={editingClass}
          onClose={() => { setShowEditModal(false); setEditingClass(null); }}
          onSubmit={handleUpdate}
          isEdit={true}
        />
      )}
    </div>
  );
}

interface ClassFormModalPropsCreate {
  classData?: undefined;
  onClose: () => void;
  onSubmit: (data: ClassCreate) => void;
  isEdit: false;
}

interface ClassFormModalPropsEdit {
  classData: ClassResponse;
  onClose: () => void;
  onSubmit: (data: ClassUpdate) => void;
  isEdit: true;
}

type ClassFormModalProps = ClassFormModalPropsCreate | ClassFormModalPropsEdit;

function ClassFormModal({ classData, onClose, onSubmit, isEdit }: ClassFormModalProps) {
  const [form, setForm] = useState<ClassCreate & { is_active?: boolean }>({
    name: classData?.name ?? '',
    code: classData?.code ?? '',
    academic_year: classData?.academic_year ?? '',
    description: classData?.description ?? '',
    schedule: classData?.schedule ?? '',
    capacity: classData?.capacity ?? undefined,
    is_active: classData?.is_active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    if (isEdit) {
      onSubmit(form as ClassUpdate);
    } else {
      onSubmit(form as ClassCreate);
    }
    setSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{classData ? 'Edit Class' : 'Add Class'}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Code</label>
              <input
                type="text"
                className="form-input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Academic Year</label>
              <input
                type="text"
                className="form-input"
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                placeholder="e.g. 2024-2025"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={form.description ?? ''}
                onChange={(e) => setForm({ ...form, description: e.target.value || null })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Schedule</label>
              <input
                type="text"
                className="form-input"
                value={form.schedule ?? ''}
                onChange={(e) => setForm({ ...form, schedule: e.target.value || null })}
                placeholder="e.g. Mon/Wed/Fri 9:00-10:00"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Capacity</label>
              <input
                type="number"
                className="form-input"
                value={form.capacity ?? ''}
                onChange={(e) => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })}
                min={1}
                max={100}
              />
            </div>
            {classData && (
              <div className="form-group">
                <div className="form-checkbox-group">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    id="is_active"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <label htmlFor="is_active">Active</label>
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : classData ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ClassesPage;