import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_waves, create_migration_wave, update_migration_wave, delete_migration_wave } from '../api-client';
import type { MigrationWaveResponse, MigrationWaveCreate, MigrationWaveUpdate, MigrationWaveListParams, WaveStatus, RiskLevel } from '../types';
import { WAVE_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: WaveStatus) => {
  switch (s) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-orange';
  }
};
const riskPillClass = (r: RiskLevel) => {
  switch (r) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
  }
};
export default function MigrationWavesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [waves, setWaves] = useState<MigrationWaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<MigrationWaveListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as WaveStatus) || undefined,
    risk_level: (searchParams.get('risk_level') as RiskLevel) || undefined,
    page: 1,
    page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationWaveResponse | null>(null);
  const [formData, setFormData] = useState<MigrationWaveCreate>({ name: '', start_date: '', target_end_date: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: MigrationWaveListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_waves(params);
      setWaves(res.items);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
      setSearchParams(p => { if (value) p.set('search', value); else p.delete('search'); return p; });
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: 'status' | 'risk_level', value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(p => { if (value) p.set(key, value); else p.delete(key); return p; });
  };
  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ name: '', start_date: '', target_end_date: '', status: 'planned', risk_level: 'medium' });
    setModalOpen(true);
  };
  const openEditModal = (item: MigrationWaveResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      start_date: item.start_date,
      target_end_date: item.target_end_date,
      status: item.status,
      risk_level: item.risk_level
    });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditItem(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_migration_wave(editItem.id, formData as MigrationWaveUpdate);
        setWaves(ws => ws.map(w => w.id === updated.id ? updated : w));
        showToast('Wave updated', 'success');
      } else {
        const created = await create_migration_wave(formData);
        setWaves(ws => [created, ...ws]);
        showToast('Wave created', 'success');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this migration wave?')) return;
    try {
      await delete_migration_wave(id);
      setWaves(ws => ws.filter(w => w.id !== id));
      showToast('Wave deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<MigrationWaveResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="table-link" onClick={() => navigate(`/migration-waves/${row.id}`)}>{row.name}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={statusPillClass(v as WaveStatus)}>{String(v).replace('_', ' ')}</span> },
    { key: 'risk_level', header: 'Risk Level', render: (v) => <span className={riskPillClass(v as RiskLevel)}>{String(v)}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'target_end_date', header: 'Target End' },
    { key: 'component_count', header: 'Components' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search waves..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.risk_level || ''} onChange={e => handleFilterChange('risk_level', e.target.value)}>
          <option value="">All Risk Levels</option>
          {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={waves} columns={columns} keyField="id" loading={loading} emptyMessage="No migration waves found." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {waves.length} of {total} items</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Wave' : 'Create Wave'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={formData.name} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input type="date" className="form-input" value={formData.start_date} onChange={e => setFormData(f => ({ ...f, start_date: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Target End Date</label>
                  <input type="date" className="form-input" value={formData.target_end_date} onChange={e => setFormData(f => ({ ...f, target_end_date: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status || 'planned'} onChange={e => setFormData(f => ({ ...f, status: e.target.value as WaveStatus }))}>
                    {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Risk Level</label>
                  <select className="form-select" value={formData.risk_level || 'medium'} onChange={e => setFormData(f => ({ ...f, risk_level: e.target.value as RiskLevel }))}>
                    {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}