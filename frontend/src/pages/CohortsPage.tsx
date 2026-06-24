import { useState, useEffect } from 'react';
import { list_cohorts, create_cohort, update_cohort, delete_cohort } from '../api-client';
import type { CohortResponse, CohortCreate, CohortUpdate, CohortListParams } from '../types';
import { COHORT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CohortsPage() {
  const [cohorts, setCohorts] = useState<CohortResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CohortListParams>({ search: '', status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingCohort, setEditingCohort] = useState<CohortResponse | null>(null);
  const [form, setForm] = useState<CohortCreate>({ name: '', description: '', start_date: '', end_date: '', capacity: undefined, canvas_course_id: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadCohorts();
  }, [filters]);
  const loadCohorts = async () => {
    setLoading(true);
    setError(null);
    try {
      const cleanFilters: CohortListParams = {};
      if (filters.search) cleanFilters.search = filters.search;
      if (filters.status) cleanFilters.status = filters.status;
      cleanFilters.page = filters.page;
      cleanFilters.page_size = filters.page_size;
      const res = await list_cohorts(cleanFilters);
      setCohorts(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setEditingCohort(null);
    setForm({ name: '', description: '', start_date: '', end_date: '', capacity: undefined, canvas_course_id: '' });
    setShowModal(true);
  };
  const openEditModal = (cohort: CohortResponse) => {
    setEditingCohort(cohort);
    setForm({
      name: cohort.name,
      description: cohort.description || '',
      start_date: cohort.start_date,
      end_date: cohort.end_date,
      capacity: cohort.capacity || undefined,
      canvas_course_id: cohort.canvas_course_id || '',
    });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: CohortCreate | CohortUpdate = {
        name: form.name,
        description: form.description || undefined,
        start_date: form.start_date,
        end_date: form.end_date,
        capacity: form.capacity || undefined,
        canvas_course_id: form.canvas_course_id || undefined,
      };
      if (editingCohort) {
        await update_cohort(editingCohort.id, payload);
        showToast('Cohort updated');
      } else {
        await create_cohort(payload as CohortCreate);
        showToast('Cohort created');
      }
      setShowModal(false);
      loadCohorts();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (cohort: CohortResponse) => {
    if (!window.confirm(`Delete cohort "${cohort.name}"?`)) return;
    try {
      await delete_cohort(cohort.id);
      showToast('Cohort deleted');
      loadCohorts();
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<CohortResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'start_date', header: 'Start', render: (v) => formatDate(String(v)) },
    { key: 'end_date', header: 'End', render: (v) => formatDate(String(v)) },
    { key: 'capacity', header: 'Capacity', render: (v) => v || '—' },
    { key: 'enrolled_count', header: 'Enrolled' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cohorts</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Cohort</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search cohorts..."
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as CohortListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Statuses</option>
          {COHORT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading cohorts...</div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={cohorts}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn-icon" title="Delete" onClick={() => handleDelete(row)}>🗑</button>
              </>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {cohorts.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-secondary" disabled={cohorts.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCohort ? 'Edit Cohort' : 'Add Cohort'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input className="form-input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">End Date</label>
                <input className="form-input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input className="form-input" type="number" value={form.capacity || ''} onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Canvas Course ID</label>
                <input className="form-input" value={form.canvas_course_id || ''} onChange={(e) => setForm({ ...form, canvas_course_id: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.start_date || !form.end_date}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}