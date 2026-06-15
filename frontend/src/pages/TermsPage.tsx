import { useState, useEffect } from 'react';
import { list_terms, create_term, update_term, delete_term } from '../api-client';
import type { TermResponse, TermCreateRequest, TermListParams } from '../types';
import { TERM_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TermsPage() {
  const [terms, setTerms] = useState<TermResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TermListParams>({ page: 1, page_size: 20 });
  const [meta, setMeta] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TermResponse | null>(null);
  const [form, setForm] = useState<TermCreateRequest>({ name: '', academic_year: '', term_type: 'fall', start_date: '', end_date: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_terms(filters); setTerms(res.items); setMeta(res.meta); }
    catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try { await create_term(form); setModalOpen(false); setToast('Term created'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try { await update_term(editItem.id, form); setModalOpen(false); setToast('Term updated'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this term?')) return;
    try { await delete_term(id); setToast('Term deleted'); loadData(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: TermResponse) => {
    setEditItem(item);
    setForm({ name: item.name, academic_year: item.academic_year, term_type: item.term_type, start_date: item.start_date, end_date: item.end_date, is_active: item.is_active });
    setModalOpen(true);
  };
  const columns: Column<TermResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'academic_year', header: 'Year' },
    { key: 'term_type', header: 'Type', render: v => <span className="status-badge">{String(v)}</span> },
    { key: 'start_date', header: 'Start' },
    { key: 'end_date', header: 'End' },
    { key: 'registration_phase', header: 'Phase', render: v => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: v => <span className={`status-badge status-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={e => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Academic Terms</h1><p className="page-subtitle">Manage semesters and terms</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', academic_year: '', term_type: 'fall', start_date: '', end_date: '' }); setModalOpen(true); }}>+ Add Term</button>
      </div>
      <div className="card">
        <div className="filter-bar">
          <input className="form-input" placeholder="Academic Year (e.g., 2024-2025)..." value={filters.academic_year || ''} onChange={e => setFilters({ ...filters, academic_year: e.target.value, page: 1 })} />
          <select className="form-select" value={filters.term_type || ''} onChange={e => setFilters({ ...filters, term_type: e.target.value as TermListParams['term_type'], page: 1 })}>
            <option value="">All Types</option>
            {TERM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <DataTable data={terms} columns={columns} loading={loading} emptyMessage="No terms found." />
        <div className="pagination">
          <div className="pagination-info">Showing {terms.length} of {meta.total_items}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={meta.page <= 1} onClick={() => setFilters({ ...filters, page: meta.page - 1 })}>Previous</button>
            <span className="pagination-btn active">{meta.page}</span>
            <button className="pagination-btn" disabled={meta.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: meta.page + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit' : 'Add'} Term</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Academic Year *</label><input className="form-input" placeholder="2024-2025" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Term Type *</label>
                  <select className="form-select" value={form.term_type} onChange={e => setForm({ ...form, term_type: e.target.value as TermCreateRequest['term_type'] })}>
                    {TERM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Start Date *</label><input className="form-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">End Date *</label><input className="form-input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}