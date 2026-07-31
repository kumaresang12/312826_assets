import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_programs, create_program, update_program, delete_program } from '../api-client';
import type { ProgramResponse, ProgramListParams, CreateProgramRequest, UpdateProgramRequest, DegreeType } from '../types';
import { DEGREE_TYPE_OPTIONS } from '../types';
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProgramListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<ProgramResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateProgramRequest>({
    name: '',
    code: '',
    department: '',
    degree_type: 'bachelor',
    duration_months: 24,
    credits_required: 120,
    is_active: true,
  });
  const [editForm, setEditForm] = useState<UpdateProgramRequest>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ProgramListParams) => {
    setLoading(true);
    try {
      const res = await list_programs({ ...params, page, page_size: 20 });
      setPrograms(res.items);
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
  const handleDeptChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({ ...prev, department: value || undefined }));
    }, 300);
    setDebounce(timeout);
  };
  const handleDegreeChange = (value: string) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, degree_type: (value || undefined) as DegreeType | undefined }));
  };
  const resetCreateForm = () => {
    setCreateForm({
      name: '',
      code: '',
      department: '',
      degree_type: 'bachelor',
      duration_months: 24,
      credits_required: 120,
      is_active: true,
    });
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_program(createForm);
      setPrograms((prev) => [created, ...prev]);
      setCreateModal(false);
      resetCreateForm();
      setToast({ msg: 'Program created successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (program: ProgramResponse) => {
    setEditModal(program);
    setEditForm({
      name: program.name,
      description: program.description || '',
      department: program.department,
      degree_type: program.degree_type,
      duration_months: program.duration_months,
      credits_required: program.credits_required,
      is_active: program.is_active,
    });
  };
  const handleUpdate = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      const updated = await update_program(editModal.id, editForm);
      setPrograms((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditModal(null);
      setToast({ msg: 'Program updated successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this program?')) return;
    try {
      await delete_program(id);
      setPrograms((prev) => prev.filter((p) => p.id !== id));
      setToast({ msg: 'Program deleted successfully', type: 'success' });
    } catch (err) {
      setToast({ msg: (err as Error).message, type: 'error' });
    }
  };
  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'degree_type', header: 'Degree', render: (v) => <span className="pill pill-info">{String(v)}</span> },
    { key: 'duration_months', header: 'Duration', render: (v) => `${v} months` },
    { key: 'credits_required', header: 'Credits' },
    {
      key: 'is_active',
      header: 'Status',
      render: (v) => <span className={`pill ${v ? 'pill-verified' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span>,
    },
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
        <h1 className="page-title">Programs</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Program</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search programs..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by department..."
          onChange={(e) => handleDeptChange(e.target.value)}
        />
        <select className="filter-select" onChange={(e) => handleDegreeChange(e.target.value)}>
          <option value="">All Degrees</option>
          {DEGREE_TYPE_OPTIONS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>
      <DataTable data={programs} columns={columns} loading={loading} emptyMessage="No programs found." />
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
              <h2 className="modal-title">Add Program</h2>
              <button className="btn btn-icon" onClick={() => setCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Code *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.code}
                  onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.department}
                  onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Degree Type *</label>
                <select
                  className="form-select"
                  value={createForm.degree_type}
                  onChange={(e) => setCreateForm({ ...createForm, degree_type: e.target.value as DegreeType })}
                >
                  {DEGREE_TYPE_OPTIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (months) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.duration_months}
                  onChange={(e) => setCreateForm({ ...createForm, duration_months: Number(e.target.value) })}
                  min={1}
                  max={120}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Credits Required *</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.credits_required}
                  onChange={(e) => setCreateForm({ ...createForm, credits_required: Number(e.target.value) })}
                  min={1}
                  max={500}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={createForm.is_active}
                    onChange={(e) => setCreateForm({ ...createForm, is_active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.name || !createForm.code || !createForm.department}>
                {saving ? 'Creating...' : 'Create Program'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Program</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Degree Type</label>
                <select
                  className="form-select"
                  value={editForm.degree_type || ''}
                  onChange={(e) => setEditForm({ ...editForm, degree_type: e.target.value as DegreeType })}
                >
                  {DEGREE_TYPE_OPTIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (months)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.duration_months || ''}
                  onChange={(e) => setEditForm({ ...editForm, duration_months: Number(e.target.value) })}
                  min={1}
                  max={120}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Credits Required</label>
                <input
                  type="number"
                  className="form-input"
                  value={editForm.credits_required || ''}
                  onChange={(e) => setEditForm({ ...editForm, credits_required: Number(e.target.value) })}
                  min={1}
                  max={500}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={editForm.is_active ?? true}
                    onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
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