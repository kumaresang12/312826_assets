import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_applications, create_application, update_application, delete_application, get_waves } from '../api-client';
import type { ApplicationResponse, ApplicationCreateRequest, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const statusColors: Record<string, string> = { not_started: 'badge-gray', in_progress: 'badge-blue', migrated: 'badge-green', decommissioned: 'badge-purple' };
const priorityColors: Record<string, string> = { critical: 'badge-red', high: 'badge-orange', medium: 'badge-yellow', low: 'badge-gray' };

function ApplicationsPage() {
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [waveFilter, setWaveFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreateRequest>({ name: '', priority: 'medium' });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [appsRes, wavesRes] = await Promise.all([
        get_applications({ search: search || undefined, wave_id: waveFilter || undefined, status: statusFilter || undefined, priority: priorityFilter || undefined, page }),
        get_waves()
      ]);
      setData(appsRes.items);
      setTotalPages(appsRes.total_pages);
      setWaves(wavesRes);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, waveFilter, statusFilter, priorityFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setData([...data, created]);
        setToast('Application created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', priority: 'medium' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_application(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Application deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, repository_url: item.repository_url, wave_id: item.wave_id, priority: item.priority, lines_of_code: item.lines_of_code, owner_name: item.owner_name });
    setModalOpen(true);
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`badge ${priorityColors[v as string]}`}>{v as string}</span> },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'lines_of_code', header: 'LOC', render: (v) => (Number(v) / 1000).toFixed(1) + 'k' },
    { key: 'progress_percent', header: 'Progress', render: (v) => <><div className="progress-bar" style={{ width: 80 }}><div className="progress-bar-fill green" style={{ width: `${v}%` }} /></div><span style={{ marginLeft: 8 }}>{v}%</span></> },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Applications</h1><p className="page-subtitle">Manage applications in migration scope</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', priority: 'medium' }); setModalOpen(true); }}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group input-search">
          <span className="input-search-icon">🔍</span>
          <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="input" value={waveFilter} onChange={e => setWaveFilter(e.target.value)}>
            <option value="">All</option>
            {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="input" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} actions={(row) => (
        <>
          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
          {Array.from({ length: totalPages }, (_, i) => (
            <button key={i + 1} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
          ))}
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>→</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Application' : 'Create Application'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-input" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || null })}>
                    <option value="">None</option>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority<span className="required">*</span></label>
                  <select className="form-input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as typeof form.priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Repository URL</label>
                  <input className="form-input" value={form.repository_url || ''} onChange={e => setForm({ ...form, repository_url: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lines of Code</label>
                  <input type="number" className="form-input" value={form.lines_of_code || ''} onChange={e => setForm({ ...form, lines_of_code: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input className="form-input" value={form.owner_name || ''} onChange={e => setForm({ ...form, owner_name: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default ApplicationsPage;