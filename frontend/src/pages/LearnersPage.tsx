import { useState, useEffect } from 'react';
import { list_learners, create_learner, update_learner, delete_learner } from '../api-client';
import type { Learner, LearnerCreate, LearnerUpdate, LearnerListParams } from '../types';
import { POPULATION_OPTIONS, LEARNER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LearnersPage() {
  const [learners, setLearners] = useState<Learner[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LearnerListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Learner | null>(null);
  const [form, setForm] = useState<LearnerCreate>({ employee_id: '', first_name: '', last_name: '', email: '', department: '', job_title: '', population: 'general_employee', hire_date: '' });
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: LearnerListParams) => {
    setLoading(true);
    try { const res = await list_learners(p); setLearners(res.items); setTotal(res.total); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (v: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    setSearchTimeout(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ employee_id: '', first_name: '', last_name: '', email: '', department: '', job_title: '', population: 'general_employee', hire_date: '' }); setShowModal(true); };
  const openEdit = (item: Learner) => { setEditItem(item); setForm({ employee_id: item.employee_id, first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone, department: item.department, job_title: item.job_title, manager_id: item.manager_id, population: item.population, status: item.status, hire_date: item.hire_date, timezone: item.timezone }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) { await update_learner(editItem.id, form as LearnerUpdate); setToast('Learner updated'); }
      else { await create_learner(form); setToast('Learner created'); }
      setShowModal(false);
      loadData(filters);
    } catch (err) { setToast((err as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this learner?')) return;
    try { await delete_learner(id); setToast('Learner deleted'); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleStatusChange = async (item: Learner, status: string) => {
    try { await update_learner(item.id, { status: status as Learner['status'] }); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const statusPillClass = (s: string) => {
    if (s === 'active') return 'pill pill-green';
    if (s === 'inactive') return 'pill pill-gray';
    return 'pill pill-yellow';
  };
  const columns: Column<Learner>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'population', header: 'Population', render: v => <span className="chip">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={statusPillClass(String(v))} value={String(v)} onChange={e => handleStatusChange(row, e.target.value)} style={{ border: 'none', cursor: 'pointer' }}>
        {LEARNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'hire_date', header: 'Hire Date' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Learners</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Learner</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.population || ''} onChange={e => setFilters(f => ({ ...f, population: e.target.value as Learner['population'] || undefined, page: 1 }))}>
            <option value="">All Populations</option>
            {POPULATION_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Learner['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {LEARNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <p className="text-danger">{error}</p> : learners.length === 0 ? (
          <div className="empty-state"><p>No learners found.</p><button className="btn btn-primary" onClick={openCreate}>Add First Learner</button></div>
        ) : (
          <>
            <DataTable data={learners} columns={columns} keyField="id" actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {learners.length} of {total}</div>
              <div className="pagination-controls">
                <select className="filter-select" value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span>Page {filters.page}</span>
                <button className="btn btn-sm btn-secondary" disabled={learners.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Learner' : 'Add Learner'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Employee ID</label>
                <input className="form-input" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))} required disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Department</label>
                <input className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Job Title</label>
                <input className="form-input" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Population</label>
                <select className="form-select" value={form.population} onChange={e => setForm(f => ({ ...f, population: e.target.value as Learner['population'] }))} required>
                  {POPULATION_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as Learner['status'] }))}>
                    {LEARNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Hire Date</label>
                <input className="form-input" type="date" value={form.hire_date} onChange={e => setForm(f => ({ ...f, hire_date: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <input className="form-input" value={form.timezone || ''} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))} placeholder="UTC" />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}