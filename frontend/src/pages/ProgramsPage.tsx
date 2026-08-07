import { useState, useEffect } from 'react';
import { list_programs, create_program, update_program, delete_program } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProgramResponse, ProgramListParams, ProgramCreateRequest, ProgramUpdateRequest, ProgramLevel } from '../types';
import { PROGRAM_LEVEL_OPTIONS } from '../types';
function formatCurrency(val: number | null): string {
  if (val === null) return '-';
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function getLevelPill(level: ProgramLevel): string {
  const map: Record<ProgramLevel, string> = {
    UNDERGRADUATE: 'pill-blue', GRADUATE: 'pill-purple',
    DOCTORAL: 'pill-indigo', CERTIFICATE: 'pill-teal'
  };
  return map[level] || 'pill-gray';
}
export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ProgramListParams>({ page: 1, page_size: 20 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ProgramResponse | null>(null);
  const [form, setForm] = useState<ProgramCreateRequest>({
    code: '', name: '', level: 'UNDERGRADUATE', duration_months: 12, is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_programs(filters);
      setPrograms(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ code: '', name: '', level: 'UNDERGRADUATE', duration_months: 12, is_active: true });
    setShowModal(true);
  };
  const openEdit = (item: ProgramResponse) => {
    setEditItem(item);
    setForm({
      code: item.code,
      name: item.name,
      description: item.description || undefined,
      level: item.level,
      duration_months: item.duration_months,
      tuition_fee: item.tuition_fee || undefined,
      is_active: item.is_active
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ProgramUpdateRequest = {
          name: form.name,
          description: form.description,
          level: form.level,
          duration_months: form.duration_months,
          tuition_fee: form.tuition_fee,
          is_active: form.is_active
        };
        await update_program(editItem.id, updateData);
        showToast('Program updated', 'success');
      } else {
        await create_program(form);
        showToast('Program created', 'success');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this program?')) return;
    try {
      await delete_program(id);
      showToast('Program deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'level', header: 'Level', render: (v) => <span className={`pill ${getLevelPill(v as ProgramLevel)}`}>{v}</span> },
    { key: 'duration_months', header: 'Duration', render: (v) => `${v} months` },
    { key: 'tuition_fee', header: 'Tuition', render: (v) => formatCurrency(v as number | null) },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Programs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Program</button>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="filter-input"
            placeholder="Search..."
            onChange={e => handleSearch(e.target.value)}
          />
          <select
            className="filter-select"
            value={filters.level || ''}
            onChange={e => setFilters(f => ({ ...f, level: e.target.value as ProgramLevel || undefined, page: 1 }))}
          >
            <option value="">All Levels</option>
            {PROGRAM_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <select
            className="filter-select"
            value={filters.is_active === undefined ? '' : String(filters.is_active)}
            onChange={e => {
              const val = e.target.value;
              setFilters(f => ({ ...f, is_active: val === '' ? undefined : val === 'true', page: 1 }));
            }}
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={programs}
              columns={columns}
              actions={row => (
                <div className="actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row.id)}>Delete</button>
                </div>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">
                Showing {programs.length} of {total} programs
              </div>
              <div className="pagination-btns">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
                >Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
                >Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Program' : 'New Program'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Code</label>
                    <input className="form-input" required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} disabled={!!editItem} maxLength={20} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={255} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Level</label>
                    <select className="form-select" required value={form.level} onChange={e => setForm({ ...form, level: e.target.value as ProgramLevel })}>
                      {PROGRAM_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Duration (months)</label>
                    <input className="form-input" type="number" required min={1} max={120} value={form.duration_months} onChange={e => setForm({ ...form, duration_months: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tuition Fee ($)</label>
                    <input className="form-input" type="number" min={0} step="0.01" value={form.tuition_fee || ''} onChange={e => setForm({ ...form, tuition_fee: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <label className="form-checkbox">
                      <input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                      Active
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}