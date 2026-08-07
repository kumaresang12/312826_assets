import { useState, useEffect } from 'react';
import { list_programs, create_program, update_program, delete_program } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ProgramResponse, ProgramListParams, ProgramCreateRequest, ProgramUpdateRequest } from '../types';
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProgramListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<ProgramResponse | null>(null);
  const [createForm, setCreateForm] = useState<ProgramCreateRequest>({ code: '', name: '', is_active: true });
  const [editForm, setEditForm] = useState<ProgramUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadPrograms = async (params: ProgramListParams) => {
    setLoading(true);
    try {
      const res = await list_programs({ ...params, page });
      setPrograms(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPrograms(filters);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_program(createForm);
      setShowCreateModal(false);
      setCreateForm({ code: '', name: '', is_active: true });
      setToast('Program created');
      loadPrograms(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (program: ProgramResponse) => {
    setSelectedProgram(program);
    setEditForm({
      name: program.name,
      description: program.description,
      min_age: program.min_age,
      max_age: program.max_age,
      min_gpa: program.min_gpa,
      capacity: program.capacity,
      allowed_citizenship_statuses: program.allowed_citizenship_statuses,
      is_active: program.is_active
    });
    setShowEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!selectedProgram) return;
    setSubmitting(true);
    try {
      await update_program(selectedProgram.id, editForm);
      setShowEditModal(false);
      setSelectedProgram(null);
      setToast('Program updated');
      loadPrograms(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this program?')) return;
    try {
      await delete_program(id);
      setPrograms(programs.filter(p => p.id !== id));
      setToast('Program deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'capacity', header: 'Capacity', render: v => v !== null ? String(v) : '-' },
    { key: 'current_enrollment', header: 'Current Enrollment' },
    { key: 'min_gpa', header: 'Min GPA', render: v => v !== null ? String(v) : '-' },
    { key: 'is_active', header: 'Active', render: v => <span className={v ? 'pill pill-active' : 'pill pill-inactive'}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Programs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Program</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.is_active === undefined ? '' : filters.is_active ? 'true' : 'false'}
            onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder="Search programs..."
          />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : programs.length === 0 ? (
            <div className="empty-state">No programs configured</div>
          ) : (
            <>
              <DataTable
                data={programs}
                columns={columns}
                actions={row => (
                  <>
                    <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                  </>
                )}
              />
              <div className="pagination">
                <div className="pagination-info">Showing {programs.length} of {total}</div>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Program</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Code <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.code} onChange={e => setCreateForm({ ...createForm, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value || null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Min Age</label>
                  <input type="number" className="form-input" value={createForm.min_age ?? ''} onChange={e => setCreateForm({ ...createForm, min_age: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Age</label>
                  <input type="number" className="form-input" value={createForm.max_age ?? ''} onChange={e => setCreateForm({ ...createForm, max_age: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Min GPA</label>
                  <input type="number" step="0.01" className="form-input" value={createForm.min_gpa ?? ''} onChange={e => setCreateForm({ ...createForm, min_gpa: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" value={createForm.capacity ?? ''} onChange={e => setCreateForm({ ...createForm, capacity: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allowed Citizenship Statuses</label>
                <input type="text" className="form-input" value={createForm.allowed_citizenship_statuses || ''} onChange={e => setCreateForm({ ...createForm, allowed_citizenship_statuses: e.target.value || null })} placeholder="e.g., citizen,permanent_resident" />
              </div>
              <div className="form-checkbox">
                <input type="checkbox" id="create-active" checked={createForm.is_active ?? true} onChange={e => setCreateForm({ ...createForm, is_active: e.target.checked })} />
                <label htmlFor="create-active">Active</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.code || !createForm.name || submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedProgram && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Program</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Code</label>
                <input type="text" className="form-input" value={selectedProgram.code} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Min Age</label>
                  <input type="number" className="form-input" value={editForm.min_age ?? ''} onChange={e => setEditForm({ ...editForm, min_age: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Age</label>
                  <input type="number" className="form-input" value={editForm.max_age ?? ''} onChange={e => setEditForm({ ...editForm, max_age: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Min GPA</label>
                  <input type="number" step="0.01" className="form-input" value={editForm.min_gpa ?? ''} onChange={e => setEditForm({ ...editForm, min_gpa: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" value={editForm.capacity ?? ''} onChange={e => setEditForm({ ...editForm, capacity: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Allowed Citizenship Statuses</label>
                <input type="text" className="form-input" value={editForm.allowed_citizenship_statuses || ''} onChange={e => setEditForm({ ...editForm, allowed_citizenship_statuses: e.target.value || null })} />
              </div>
              <div className="form-checkbox">
                <input type="checkbox" id="edit-active" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                <label htmlFor="edit-active">Active</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}