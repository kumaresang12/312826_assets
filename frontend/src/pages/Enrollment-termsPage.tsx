import { useState, useEffect } from 'react';
import { list_enrollment_terms, create_enrollment_term, update_enrollment_term, delete_enrollment_term } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { EnrollmentTermResponse, EnrollmentTermListParams, EnrollmentTermCreateRequest, EnrollmentTermUpdateRequest } from '../types';
export default function EnrollmentTermsPage() {
  const [terms, setTerms] = useState<EnrollmentTermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentTermListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<EnrollmentTermResponse | null>(null);
  const [createForm, setCreateForm] = useState<EnrollmentTermCreateRequest>({ code: '', name: '', start_date: '', end_date: '', registration_deadline: '', is_active: true });
  const [editForm, setEditForm] = useState<EnrollmentTermUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const loadTerms = async (params: EnrollmentTermListParams) => {
    setLoading(true);
    try {
      const res = await list_enrollment_terms({ ...params, page });
      setTerms(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTerms(filters);
  }, [filters, page]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_enrollment_term(createForm);
      setShowCreateModal(false);
      setCreateForm({ code: '', name: '', start_date: '', end_date: '', registration_deadline: '', is_active: true });
      setToast('Enrollment term created');
      loadTerms(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (term: EnrollmentTermResponse) => {
    setSelectedTerm(term);
    setEditForm({
      name: term.name,
      start_date: term.start_date,
      end_date: term.end_date,
      registration_deadline: term.registration_deadline,
      is_active: term.is_active
    });
    setShowEditModal(true);
  };
  const handleSaveEdit = async () => {
    if (!selectedTerm) return;
    setSubmitting(true);
    try {
      await update_enrollment_term(selectedTerm.id, editForm);
      setShowEditModal(false);
      setSelectedTerm(null);
      setToast('Enrollment term updated');
      loadTerms(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this enrollment term?')) return;
    try {
      await delete_enrollment_term(id);
      setTerms(terms.filter(t => t.id !== id));
      setToast('Enrollment term deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<EnrollmentTermResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'registration_deadline', header: 'Registration Deadline' },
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
        <h1 className="page-title">Enrollment Terms</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Term</button>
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
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : terms.length === 0 ? (
            <div className="empty-state">No enrollment terms configured</div>
          ) : (
            <>
              <DataTable
                data={terms}
                columns={columns}
                actions={row => (
                  <>
                    <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                  </>
                )}
              />
              <div className="pagination">
                <div className="pagination-info">Showing {terms.length} of {total}</div>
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
              <h2 className="modal-title">Add Enrollment Term</h2>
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
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.start_date} onChange={e => setCreateForm({ ...createForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.end_date} onChange={e => setCreateForm({ ...createForm, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Registration Deadline <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.registration_deadline} onChange={e => setCreateForm({ ...createForm, registration_deadline: e.target.value })} />
              </div>
              <div className="form-checkbox">
                <input type="checkbox" id="create-term-active" checked={createForm.is_active ?? true} onChange={e => setCreateForm({ ...createForm, is_active: e.target.checked })} />
                <label htmlFor="create-term-active">Active</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.code || !createForm.name || !createForm.start_date || !createForm.end_date || !createForm.registration_deadline || submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedTerm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Enrollment Term</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Code</label>
                <input type="text" className="form-input" value={selectedTerm.code} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={editForm.start_date || ''} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={editForm.end_date || ''} onChange={e => setEditForm({ ...editForm, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Registration Deadline <span className="required">*</span></label>
                <input type="date" className="form-input" value={editForm.registration_deadline || ''} onChange={e => setEditForm({ ...editForm, registration_deadline: e.target.value })} />
              </div>
              <div className="form-checkbox">
                <input type="checkbox" id="edit-term-active" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                <label htmlFor="edit-term-active">Active</label>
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