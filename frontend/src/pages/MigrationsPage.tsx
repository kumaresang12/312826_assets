import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_migrations, create_migration, update_migration, delete_migration, list_applications } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TASK_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';
import type { Migration, MigrationCreate, MigrationUpdate, MigrationListParams, Application } from '../types';
export default function MigrationsPage() {
  const [searchParams] = useSearchParams();
  const [migrations, setMigrations] = useState<Migration[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationListParams>({
    application_id: searchParams.get('application_id') || undefined,
    task_type: (searchParams.get('task_type') as MigrationListParams['task_type']) || undefined,
    status: (searchParams.get('status') as MigrationListParams['status']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMig, setEditingMig] = useState<Migration | null>(null);
  const [form, setForm] = useState<MigrationCreate>({ application_id: '', task_name: '', task_type: 'database', source_system: '', target_system: '', data_transferred_gb: 0 });
  const [editForm, setEditForm] = useState<MigrationUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadApps = async () => {
      try {
        const res = await list_applications({ page_size: 100 });
        setApps(res.items);
      } catch (e) { console.error(e); }
    };
    loadApps();
  }, []);
  const loadMigrations = async (params: MigrationListParams) => {
    setLoading(true);
    try {
      const res = await list_migrations(params);
      setMigrations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadMigrations(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof MigrationListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const openCreate = () => {
    setEditingMig(null);
    setForm({ application_id: '', task_name: '', task_type: 'database', source_system: '', target_system: '', data_transferred_gb: 0 });
    setModalOpen(true);
  };
  const openEdit = (mig: Migration) => {
    setEditingMig(mig);
    setEditForm({ task_name: mig.task_name, status: mig.status, progress_percent: mig.progress_percent, data_transferred_gb: mig.data_transferred_gb, error_message: mig.error_message });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingMig) {
        const updated = await update_migration(editingMig.id, editForm);
        setMigrations(m => m.map(x => x.id === updated.id ? updated : x));
        setToast('Migration updated');
      } else {
        await create_migration(form);
        loadMigrations(filters);
        setToast('Migration created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (mig: Migration) => {
    if (!window.confirm(`Delete "${mig.task_name}"?`)) return;
    try {
      await delete_migration(mig.id);
      setMigrations(m => m.filter(x => x.id !== mig.id));
      setToast('Migration deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', completed: 'green', failed: 'red', rollback: 'orange' };
  const columns: Column<Migration>[] = [
    { key: 'task_name', header: 'Task Name' },
    { key: 'task_type', header: 'Type', render: v => <span className="pill pill-blue">{v as string}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'progress_percent', header: 'Progress', render: v => {
      const p = v as number;
      const cls = p <= 25 ? 'progress-red' : p <= 50 ? 'progress-orange' : p <= 75 ? 'progress-yellow' : 'progress-green';
      return <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '80px' }}><div className={`progress-fill ${cls}`} style={{ width: `${p}%` }} /></div><span>{p}%</span></div>;
    }},
    { key: 'source_system', header: 'Source' },
    { key: 'target_system', header: 'Target' },
    { key: 'data_transferred_gb', header: 'Data (GB)', render: v => (v as number).toFixed(1) },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migrations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Migration</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" value={filters.application_id ?? ''} onChange={e => handleFilterChange('application_id', e.target.value)}>
            <option value="">All</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Task Type</label>
          <select className="filter-select" value={filters.task_type ?? ''} onChange={e => handleFilterChange('task_type', e.target.value)}>
            <option value="">All</option>
            {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status ?? ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<Migration> data={migrations} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
          <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
          <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingMig ? 'Edit Migration' : 'New Migration'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              {editingMig ? (
                <>
                  <div className="form-group"><label className="form-label required">Task Name</label><input className="form-input" value={editForm.task_name || ''} onChange={e => setEditForm(f => ({ ...f, task_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as MigrationUpdate['status'] }))}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Progress (%)</label><input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent ?? 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Data Transferred (GB)</label><input type="number" className="form-input" value={editForm.data_transferred_gb ?? 0} onChange={e => setEditForm(f => ({ ...f, data_transferred_gb: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Error Message</label><textarea className="form-textarea" value={editForm.error_message || ''} onChange={e => setEditForm(f => ({ ...f, error_message: e.target.value || null }))} /></div>
                </>
              ) : (
                <>
                  <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select...</option>{apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label required">Task Name</label><input className="form-input" value={form.task_name} onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Task Type</label><select className="form-select" value={form.task_type} onChange={e => setForm(f => ({ ...f, task_type: e.target.value as MigrationCreate['task_type'] }))}>{TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                  <div className="form-group"><label className="form-label required">Source System</label><input className="form-input" value={form.source_system} onChange={e => setForm(f => ({ ...f, source_system: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label required">Target System</label><input className="form-input" value={form.target_system} onChange={e => setForm(f => ({ ...f, target_system: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Data Transferred (GB)</label><input type="number" className="form-input" value={form.data_transferred_gb || 0} onChange={e => setForm(f => ({ ...f, data_transferred_gb: Number(e.target.value) }))} /></div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || (editingMig ? !editForm.task_name : (!form.application_id || !form.task_name || !form.source_system || !form.target_system))}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}