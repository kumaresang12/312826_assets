import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_workloads, create_workload, update_workload, delete_workload } from '../api-client';
import { WAVE_OPTIONS, WORKLOAD_STATUS_OPTIONS, MIGRATION_PATTERN_OPTIONS } from '../types';
import type { WorkloadResponse, WorkloadCreate, WorkloadUpdate, WorkloadListParams, Wave, WorkloadStatus, MigrationPattern } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPill(status: WorkloadStatus) {
  const colors: Record<WorkloadStatus, string> = { pending: 'gray', in_progress: 'blue', validating: 'yellow', completed: 'green', failed: 'red' };
  return <span className={`pill pill-${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getWavePill(wave: Wave) {
  const colors: Record<Wave, string> = { wave_1: 'green', wave_2: 'blue', wave_3: 'orange', wave_4: 'purple' };
  return <span className={`pill pill-${colors[wave]}`}>{wave.replace('_', ' ')}</span>;
}
function getPatternPill(pattern: MigrationPattern) {
  const colors: Record<MigrationPattern, string> = { rehost: 'blue', replatform: 'purple', refactor: 'teal', rearchitect: 'indigo' };
  return <span className={`pill pill-${colors[pattern]}`}>{pattern}</span>;
}
export default function WorkloadsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [workloads, setWorkloads] = useState<WorkloadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<WorkloadListParams>({
    search: '',
    wave: (searchParams.get('wave') as Wave) || undefined,
    status: (searchParams.get('status') as WorkloadStatus) || undefined,
    migration_pattern: undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkloadResponse | null>(null);
  const [form, setForm] = useState<WorkloadCreate>({ name: '', wave: 'wave_1', migration_pattern: 'rehost', source_system: '', target_service: '', target_region: 'us-east-1' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: WorkloadListParams) => {
    setLoading(true);
    try {
      const res = await list_workloads(params);
      setWorkloads(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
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
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditingItem(null);
    setForm({ name: '', wave: 'wave_1', migration_pattern: 'rehost', source_system: '', target_service: '', target_region: 'us-east-1' });
    setModalOpen(true);
  };
  const openEdit = (item: WorkloadResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      wave: item.wave,
      migration_pattern: item.migration_pattern,
      source_system: item.source_system,
      source_details: item.source_details || '',
      target_service: item.target_service,
      target_region: item.target_region,
      target_date: item.target_date || '',
      assigned_team: item.assigned_team || '',
      notes: item.notes || '',
    });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const updateData: WorkloadUpdate = { ...form, status: (document.getElementById('edit-status') as HTMLSelectElement)?.value as WorkloadStatus };
        await update_workload(editingItem.id, updateData);
        showToast('Workload updated', 'success');
      } else {
        await create_workload(form);
        showToast('Workload created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this workload?')) return;
    try {
      await delete_workload(id);
      showToast('Workload deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<WorkloadResponse>[] = [
    { key: 'workload_number', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: (v) => getWavePill(v as Wave) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as WorkloadStatus) },
    { key: 'migration_pattern', header: 'Pattern', render: (v) => getPatternPill(v as MigrationPattern) },
    { key: 'source_system', header: 'Source' },
    { key: 'target_service', header: 'Target' },
    { key: 'target_date', header: 'Target Date', render: (v) => v ? String(v) : '-' },
    { key: 'validation_count', header: 'Validations', render: (v) => String(v) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workloads</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Workload</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: e.target.value as Wave || undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as WorkloadStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {WORKLOAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_pattern || ''} onChange={e => setFilters(f => ({ ...f, migration_pattern: e.target.value as MigrationPattern || undefined, page: 1 }))}>
          <option value="">All Patterns</option>
          {MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <DataTable
        data={workloads}
        columns={columns}
        loading={loading}
        emptyMessage="No workloads found. Click +Add Workload to create one."
        actions={(row) => (
          <>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/workloads/${row.id}`)}>View</button>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingItem ? 'Edit Workload' : 'Add Workload'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select className="form-select" value={form.wave} onChange={e => setForm({ ...form, wave: e.target.value as Wave })}>
                    {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Migration Pattern</label>
                  <select className="form-select" value={form.migration_pattern} onChange={e => setForm({ ...form, migration_pattern: e.target.value as MigrationPattern })}>
                    {MIGRATION_PATTERN_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              {editingItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select id="edit-status" className="form-select" defaultValue={editingItem.status}>
                    {WORKLOAD_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Source System</label>
                  <input type="text" className="form-input" value={form.source_system} onChange={e => setForm({ ...form, source_system: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target Service</label>
                  <input type="text" className="form-input" value={form.target_service} onChange={e => setForm({ ...form, target_service: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Source Details</label>
                <input type="text" className="form-input" value={form.source_details || ''} onChange={e => setForm({ ...form, source_details: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Region</label>
                  <input type="text" className="form-input" value={form.target_region || ''} onChange={e => setForm({ ...form, target_region: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date</label>
                  <input type="date" className="form-input" value={form.target_date || ''} onChange={e => setForm({ ...form, target_date: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input type="text" className="form-input" value={form.assigned_team || ''} onChange={e => setForm({ ...form, assigned_team: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}