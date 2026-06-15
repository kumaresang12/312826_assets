import { useState, useEffect } from 'react';
import { list_cohorts, create_cohort, update_cohort, delete_cohort, list_programs } from '../api-client';
import type { CohortResponse, CohortCreate, CohortListParams, ProgramResponse } from '../types';
import { COHORT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CohortsPage() {
  const [data, setData] = useState<CohortResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CohortListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CohortResponse | null>(null);
  const [form, setForm] = useState<CohortCreate>({ name: '', program_id: '', start_date: '', end_date: '', status: 'upcoming' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => { setLoading(true); try { const [res, p] = await Promise.all([list_cohorts(filters), list_programs({ page_size: 100 })]); setData(res.items); setTotal(res.total); setTotalPages(res.total_pages); setPrograms(p.items); } catch (e) { setToast((e as Error).message); } finally { setLoading(false); } };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ name: '', program_id: programs[0]?.id || '', start_date: '', end_date: '', status: 'upcoming' }); setModalOpen(true); };
  const handleEdit = (item: CohortResponse) => { setEditItem(item); setForm({ name: item.name, program_id: item.program_id, start_date: item.start_date, end_date: item.end_date, max_capacity: item.max_capacity || undefined, description: item.description || undefined, status: item.status }); setModalOpen(true); };
  const handleDelete = async (item: CohortResponse) => { if (window.confirm(`Delete ${item.name}?`)) { try { await delete_cohort(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_cohort(editItem.id, form); } else { await create_cohort(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<CohortResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'program_name', header: 'Program' },
    { key: 'start_date', header: 'Start', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'end_date', header: 'End', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'current_enrollment', header: 'Enrolled' },
    { key: 'max_capacity', header: 'Capacity', render: v => v ?? '∞' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'active' ? 'green' : v === 'completed' ? 'blue' : 'yellow'}`}>{String(v)}</span> },
  ];
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">Cohorts</h1><p className="page-subtitle">Manage student cohorts</p></div><button className="btn btn-primary" onClick={handleCreate}><svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>Add Cohort</button></div>
      <div className="filters-bar">
        <div className="filter-group search-input"><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><input className="input" placeholder="Search cohorts..." value={filters.search || ''} onChange={e => setFilters({...filters, search: e.target.value, page: 1})} /></div>
        <div className="filter-group"><label className="filter-label">Program</label><select className="select" value={filters.program_id || ''} onChange={e => setFilters({...filters, program_id: e.target.value || undefined, page: 1})}><option value="">All</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="select" value={filters.status || ''} onChange={e => setFilters({...filters, status: e.target.value as CohortListParams['status'] || undefined, page: 1})}><option value="">All</option>{COHORT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm btn-icon" onClick={() => handleEdit(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button><button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(row)}><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></>)} />
      <div className="pagination"><span className="pagination-info">Showing {data.length} of {total}</span><div className="pagination-btns"><button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({...filters, page: (filters.page || 1) - 1})}>Previous</button><button className="pagination-btn active">{filters.page}</button><button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({...filters, page: (filters.page || 1) + 1})}>Next</button></div></div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Cohort' : 'Add Cohort'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
          <div className="modal-body">
            <div className="form-row"><div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div><div className="form-group"><label className="form-label required">Program</label><select className="form-select" value={form.program_id} onChange={e => setForm({...form, program_id: e.target.value})}>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label required">Start Date</label><input className="form-input" type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div><div className="form-group"><label className="form-label required">End Date</label><input className="form-input" type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div></div>
            <div className="form-row"><div className="form-group"><label className="form-label">Max Capacity</label><input className="form-input" type="number" value={form.max_capacity || ''} onChange={e => setForm({...form, max_capacity: Number(e.target.value) || undefined})} /></div><div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value as CohortCreate['status']})}>{COHORT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}