import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_migrations, get_migration_stats, create_migration, update_migration, delete_migration } from '../api-client';
import type { MigrationResponse, MigrationListParams, MigrationStats, MigrationCreate, MigrationUpdate } from '../types';
import { MIGRATION_STATUS_OPTIONS, MIGRATION_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getCoverageClass(v: number | null) {
  if (v === null) return '';
  if (v < 70) return 'coverage-red';
  if (v < 85) return 'coverage-yellow';
  return 'coverage-green';
}
export default function MigrationsPage() {
  const navigate = useNavigate();
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [stats, setStats] = useState<MigrationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MigrationListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<MigrationCreate>({ application_name: '', migration_type: 'automated', source_framework: '', target_framework: '' });
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<MigrationUpdate>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadData(); loadStats(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_migrations(filters);
      setMigrations(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadStats = async () => {
    try { const s = await get_migration_stats(); setStats(s); }
    catch (e) { console.error(e); }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_migration(createForm);
      setCreateModal(false);
      setCreateForm({ application_name: '', migration_type: 'automated', source_framework: '', target_framework: '' });
      setToast('Migration created');
      loadData();
      loadStats();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = (row: MigrationResponse) => {
    setEditId(row.id);
    setEditForm({
      application_name: row.application_name,
      description: row.description,
      status: row.status,
      target_completion_date: row.target_completion_date,
      estimated_cost_savings: row.estimated_cost_savings,
      actual_cost_savings: row.actual_cost_savings ?? undefined,
      code_coverage_percentage: row.code_coverage_percentage ?? undefined,
      performance_variance_percentage: row.performance_variance_percentage ?? undefined,
      uptime_percentage: row.uptime_percentage ?? undefined,
    });
    setEditModal(true);
  };
  const submitEdit = async () => {
    if (!editId) return;
    setSubmitting(true);
    try {
      await update_migration(editId, editForm);
      setEditModal(false);
      setToast('Migration updated');
      loadData();
      loadStats();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (row: MigrationResponse) => {
    if (!window.confirm('Delete this migration?')) return;
    try {
      await delete_migration(row.id);
      setToast('Migration deleted');
      loadData();
      loadStats();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleView = (row: MigrationResponse) => navigate(`/migrations/${row.id}`);
  const columns: Column<MigrationResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'migration_type', header: 'Type', render: v => <span className={`pill ${v === 'automated' ? 'pill-purple' : 'pill-teal'}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => {
      const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-green', rolled_back: 'pill-red' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v).replace('_', ' ')}</span>;
    }},
    { key: 'source_framework', header: 'Source' },
    { key: 'target_framework', header: 'Target' },
    { key: 'code_coverage_percentage', header: 'Coverage', render: v => v !== null ? <span className={getCoverageClass(v as number)}>{v}%</span> : '-' },
    { key: 'target_completion_date', header: 'Target Date', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h2>Migrations</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ New Migration</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card"><div className="label">Total Migrations</div><div className="value">{stats.total_migrations}</div></div>
          <div className="stat-card"><div className="label">Deployed</div><div className="value">{stats.by_status.deployed}</div><div className="sub">{stats.by_status.in_progress} in progress</div></div>
          <div className="stat-card"><div className="label">Avg Coverage</div><div className="value"><span className={getCoverageClass(stats.avg_code_coverage)}>{stats.avg_code_coverage?.toFixed(1) || 0}%</span></div></div>
          <div className="stat-card"><div className="label">Total Savings</div><div className="value">${stats.total_cost_savings?.toLocaleString() || 0}</div></div>
        </div>
      )}
      <div className="card">
        <div className="filters">
          <input placeholder="Search applications..." onChange={e => handleSearch(e.target.value)} />
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select value={filters.migration_type || ''} onChange={e => setFilters({ ...filters, migration_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Types</option>
            {MIGRATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <DataTable data={migrations} columns={columns} loading={loading} onView={handleView} onEdit={handleEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = i + 1;
              return <button key={p} className={filters.page === p ? 'active' : ''} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            {totalPages > 5 && <span>...</span>}
            <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>New Migration</h3><button className="icon-btn" onClick={() => setCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Application Name</label><input value={createForm.application_name} onChange={e => setCreateForm({...createForm, application_name: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={createForm.description || ''} onChange={e => setCreateForm({...createForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Migration Type</label><select value={createForm.migration_type} onChange={e => setCreateForm({...createForm, migration_type: e.target.value as any})}>{MIGRATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label>Target Date</label><input type="date" value={createForm.target_completion_date || ''} onChange={e => setCreateForm({...createForm, target_completion_date: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Source Framework</label><input value={createForm.source_framework} onChange={e => setCreateForm({...createForm, source_framework: e.target.value})} placeholder="e.g. Java 8, Spring Boot" /></div>
                <div className="form-group"><label className="required">Target Framework</label><input value={createForm.target_framework} onChange={e => setCreateForm({...createForm, target_framework: e.target.value})} placeholder="e.g. Python 3.11, FastAPI" /></div>
              </div>
              <div className="form-group"><label>Estimated Cost Savings</label><input type="number" min="0" value={createForm.estimated_cost_savings || ''} onChange={e => setCreateForm({...createForm, estimated_cost_savings: Number(e.target.value)})} placeholder="$" /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.application_name || !createForm.source_framework || !createForm.target_framework}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Migration</h3><button className="icon-btn" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Application Name</label><input value={editForm.application_name || ''} onChange={e => setEditForm({...editForm, application_name: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as any})}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label>Target Date</label><input type="date" value={editForm.target_completion_date || ''} onChange={e => setEditForm({...editForm, target_completion_date: e.target.value})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Est. Cost Savings</label><input type="number" value={editForm.estimated_cost_savings || ''} onChange={e => setEditForm({...editForm, estimated_cost_savings: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Actual Cost Savings</label><input type="number" value={editForm.actual_cost_savings || ''} onChange={e => setEditForm({...editForm, actual_cost_savings: Number(e.target.value)})} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Code Coverage %</label><input type="number" min="0" max="100" value={editForm.code_coverage_percentage || ''} onChange={e => setEditForm({...editForm, code_coverage_percentage: Number(e.target.value)})} /></div>
                <div className="form-group"><label>Perf. Variance %</label><input type="number" value={editForm.performance_variance_percentage || ''} onChange={e => setEditForm({...editForm, performance_variance_percentage: Number(e.target.value)})} /></div>
              </div>
              <div className="form-group"><label>Uptime %</label><input type="number" min="0" max="100" value={editForm.uptime_percentage || ''} onChange={e => setEditForm({...editForm, uptime_percentage: Number(e.target.value)})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}