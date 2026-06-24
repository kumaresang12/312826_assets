import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, Priority } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass = (status: ApplicationStatus) => {
  const map: Record<ApplicationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red' };
  return map[status] || 'pill-gray';
};
const priorityPillClass = (p: Priority) => {
  const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    priority: undefined,
    page: 1,
    page_size: 20
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<ApplicationCreate>({ name: '', java_loc: 0, priority: 'medium', test_coverage_target: 85 });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (p: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(p);
      setData(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };

  const handleCreate = async () => {
    try {
      await create_application(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', java_loc: 0, priority: 'medium', test_coverage_target: 85 });
      setToast('Application created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_application(editItem.id, editForm);
      setEditItem(null);
      setToast('Application updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description || '',
      status: item.status,
      priority: item.priority,
      target_completion_date: item.target_completion_date || '',
      assigned_team: item.assigned_team || '',
      test_coverage_target: item.test_coverage_target,
      current_test_coverage: item.current_test_coverage ?? undefined,
      python_loc: item.python_loc ?? undefined
    });
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as ApplicationStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as Priority)}`}>{String(v)}</span> },
    { key: 'java_loc', header: 'Java LOC', render: (v) => Number(v).toLocaleString() },
    { key: 'current_test_coverage', header: 'Test Coverage', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'target_completion_date', header: 'Target Date', render: (v) => v ? String(v) : '-' },
    { key: 'assigned_team', header: 'Team', render: (v) => v || '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Application</button>
      </div>
      <div className="filters">
        <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: (e.target.value as Priority) || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
                  <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                  <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
                </div>
              )}
            />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
                <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Application</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Java LOC</label><input className="form-input" type="number" value={createForm.java_loc} onChange={e => setCreateForm(f => ({ ...f, java_loc: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={createForm.priority} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as Priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Target Date</label><input className="form-input" type="date" value={createForm.target_completion_date || ''} onChange={e => setCreateForm(f => ({ ...f, target_completion_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Team</label><input className="form-input" value={createForm.assigned_team || ''} onChange={e => setCreateForm(f => ({ ...f, assigned_team: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Coverage Target (%)</label><input className="form-input" type="number" value={createForm.test_coverage_target || 85} onChange={e => setCreateForm(f => ({ ...f, test_coverage_target: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Application</h2><button className="modal-close" onClick={() => setEditItem(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Target Date</label><input className="form-input" type="date" value={editForm.target_completion_date || ''} onChange={e => setEditForm(f => ({ ...f, target_completion_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Team</label><input className="form-input" value={editForm.assigned_team || ''} onChange={e => setEditForm(f => ({ ...f, assigned_team: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Coverage Target (%)</label><input className="form-input" type="number" value={editForm.test_coverage_target ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage_target: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Current Coverage (%)</label><input className="form-input" type="number" value={editForm.current_test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, current_test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Python LOC</label><input className="form-input" type="number" value={editForm.python_loc ?? ''} onChange={e => setEditForm(f => ({ ...f, python_loc: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}