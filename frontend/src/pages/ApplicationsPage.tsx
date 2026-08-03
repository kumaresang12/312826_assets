import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    wave: searchParams.get('wave') ? Number(searchParams.get('wave')) : undefined,
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', description: '', wave: 1 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', wave: 1, status: 'not_started', progress: 0 });
    setShowModal(true);
  };

  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      wave: item.wave,
      status: item.status,
      progress: item.progress,
      owner: item.owner,
      target_date: item.target_date,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        showToast('Application updated', 'success');
      } else {
        const created = await create_application(form);
        setItems((prev) => [...prev, created]);
        setTotal((t) => t + 1);
        showToast('Application created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_application(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      showToast('Application deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (item: ApplicationResponse, status: ApplicationStatus) => {
    try {
      const updated = await update_application(item.id, { status });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setStatusDropdown(null);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const statusColors: Record<string, string> = {
    not_started: 'pill-gray',
    in_progress: 'pill-blue',
    testing: 'pill-yellow',
    deployed: 'pill-purple',
    completed: 'pill-green',
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => `Wave ${v}` },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill ${statusColors[row.status]}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
            style={{ cursor: 'pointer' }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {APPLICATION_STATUS_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (v) => (
        <div>
          <div className="progress-bar" style={{ width: 80 }}>
            <div className="progress-fill" style={{ width: `${v}%` }} />
          </div>
          <span className="progress-text">{v}%</span>
        </div>
      ),
    },
    { key: 'owner', header: 'Owner' },
    { key: 'target_date', header: 'Target Date', render: (v) => (v ? new Date(String(v)).toLocaleDateString() : '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input
          className="filter-input"
          type="text"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.wave ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, wave: e.target.value ? Number(e.target.value) : undefined }))}
        >
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map((w) => (
            <option key={w} value={w}>Wave {w}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined }))}
        >
          <option value="">All Status</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable<ApplicationResponse>
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/applications/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Add Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={form.wave} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) })}>
                  {WAVE_OPTIONS.map((w) => (
                    <option key={w} value={w}>Wave {w}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input className="form-input" type="date" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}