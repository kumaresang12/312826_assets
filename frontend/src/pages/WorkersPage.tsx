import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_workers, create_worker, update_worker, delete_worker } from '../api-client';
import type { Worker, WorkerCreate, WorkerUpdate, WorkerListParams } from '../types';
import { WORKER_TYPE_OPTIONS, WORKER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'Not Started': return 'pill-gray';
    case 'In Progress': return 'pill-blue';
    case 'At Risk': return 'pill-orange';
    case 'Blocked': return 'pill-red';
    case 'Complete': return 'pill-green';
    default: return 'pill-gray';
  }
}
export default function WorkersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WorkerListParams>({
    search: '',
    worker_type: undefined,
    status: searchParams.get('status') as WorkerListParams['status'] || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [form, setForm] = useState<WorkerCreate>({
    name: '',
    email: '',
    worker_type: 'FTE',
    start_date: '',
    manager_name: '',
    manager_email: '',
    department: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadWorkers = async (params: WorkerListParams) => {
    setLoading(true);
    try {
      const res = await list_workers(params);
      setWorkers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadWorkers(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditWorker(null);
    setForm({ name: '', email: '', worker_type: 'FTE', start_date: '', manager_name: '', manager_email: '', department: '' });
    setModalOpen(true);
  };
  const openEditModal = (worker: Worker) => {
    setEditWorker(worker);
    setForm({
      name: worker.name,
      email: worker.email,
      worker_type: worker.worker_type,
      start_date: worker.start_date,
      manager_name: worker.manager_name,
      manager_email: worker.manager_email,
      department: worker.department || ''
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editWorker) {
        const updateData: WorkerUpdate = { ...form };
        await update_worker(editWorker.id, updateData);
        setToast('Worker updated');
      } else {
        await create_worker(form);
        setToast('Worker created');
      }
      setModalOpen(false);
      loadWorkers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (worker: Worker) => {
    if (!window.confirm(`Delete ${worker.name}?`)) return;
    try {
      await delete_worker(worker.id);
      setToast('Worker deleted');
      loadWorkers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<Worker>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'worker_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'department', header: 'Department', render: v => String(v || '-') },
    { key: 'start_date', header: 'Start Date' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'progress_percent', header: 'Progress', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${Number(v)}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v)}%</span>
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workers</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Worker</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="form-input"
          placeholder="Search by name or email..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="form-select"
          value={filters.worker_type || ''}
          onChange={e => setFilters(f => ({ ...f, worker_type: e.target.value as WorkerListParams['worker_type'] || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {WORKER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="form-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as WorkerListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {WORKER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading workers...</div>
        ) : (
          <>
            <DataTable<Worker>
              data={workers}
              columns={columns}
              keyField="id"
              onRowClick={(row) => navigate(`/workers/${row.id}`)}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {workers.length} of {total} workers</span>
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editWorker ? 'Edit Worker' : 'Add Worker'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input-full" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input-full" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Worker Type</label>
                <select className="form-select-full" value={form.worker_type} onChange={e => setForm(f => ({ ...f, worker_type: e.target.value as WorkerCreate['worker_type'] }))}>
                  {WORKER_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-input-full" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Manager Name</label>
                <input className="form-input-full" value={form.manager_name} onChange={e => setForm(f => ({ ...f, manager_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Manager Email</label>
                <input type="email" className="form-input-full" value={form.manager_email} onChange={e => setForm(f => ({ ...f, manager_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="form-input-full" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}