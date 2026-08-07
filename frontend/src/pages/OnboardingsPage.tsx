import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_onboardings, create_onboarding, update_onboarding, delete_onboarding } from '../api-client';
import type { OnboardingResponse, OnboardingCreate, OnboardingUpdate, OnboardingListParams } from '../types';
import { ONBOARDING_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (status: string) => {
  const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
};
export default function OnboardingsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<OnboardingResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<OnboardingListParams>({
    status: searchParams.get('status') || '',
    department: '',
    search: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<OnboardingResponse | null>(null);
  const [form, setForm] = useState<OnboardingCreate>({
    employee_name: '', employee_email: '', department: '', job_title: '',
    start_date: '', location: '', manager_name: '', manager_email: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: OnboardingListParams) => {
    setLoading(true);
    try {
      const res = await list_onboardings(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ employee_name: '', employee_email: '', department: '', job_title: '', start_date: '', location: '', manager_name: '', manager_email: '' });
    setShowModal(true);
  };
  const openEdit = (item: OnboardingResponse) => {
    setEditItem(item);
    setForm({
      employee_name: item.employee_name, employee_email: item.employee_email,
      department: item.department, job_title: item.job_title, job_family: item.job_family,
      start_date: item.start_date, location: item.location,
      manager_name: item.manager_name, manager_email: item.manager_email, notes: item.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_onboarding(editItem.id, form as OnboardingUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Onboarding updated');
      } else {
        const created = await create_onboarding(form);
        setItems([created, ...items]);
        showToast('Onboarding created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this onboarding?')) return;
    try {
      await delete_onboarding(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Onboarding deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (item: OnboardingResponse, newStatus: string) => {
    try {
      const updated = await update_onboarding(item.id, { status: newStatus as OnboardingResponse['status'] });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<OnboardingResponse>[] = [
    { key: 'onboarding_number', header: 'ID' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="filter-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value)} onClick={e => e.stopPropagation()}>
        {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
    )},
    { key: 'exceptions_count', header: 'Exceptions', render: (v) => <span className={Number(v) > 0 ? 'overdue' : ''}>{String(v)}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Onboardings</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Onboarding</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
          <option value="">All Status</option>
          {ONBOARDING_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Department" value={filters.department || ''} onChange={e => setFilters(f => ({ ...f, department: e.target.value, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/onboardings/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" title="View" onClick={() => navigate(`/onboardings/${row.id}`)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
            )}
          />
        )}
        {!loading && total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Onboarding' : 'New Onboarding'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Employee Name</label>
                <input className="form-input" value={form.employee_name} onChange={e => setForm({ ...form, employee_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Employee Email</label>
                <input type="email" className="form-input" value={form.employee_email} onChange={e => setForm({ ...form, employee_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Department</label>
                <input className="form-input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Job Title</label>
                <input className="form-input" value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Job Family</label>
                <input className="form-input" value={form.job_family || ''} onChange={e => setForm({ ...form, job_family: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Location</label>
                <input className="form-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Manager Name</label>
                <input className="form-input" value={form.manager_name} onChange={e => setForm({ ...form, manager_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Manager Email</label>
                <input type="email" className="form-input" value={form.manager_email} onChange={e => setForm({ ...form, manager_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}