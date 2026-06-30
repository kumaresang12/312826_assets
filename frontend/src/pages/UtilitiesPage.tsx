import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_utilities, create_utility, update_utility, delete_utility } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { UtilityResponse, UtilityCreate, UtilityUpdate, UtilityListParams, UtilityStatus, RiskLevel } from '../types';
import { UTILITY_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';

export default function UtilitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<UtilityResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<UtilityResponse | null>(null);
  const [detailItem, setDetailItem] = useState<UtilityResponse | null>(null);
  const [filters, setFilters] = useState<UtilityListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as UtilityStatus) || undefined,
    risk_level: (searchParams.get('risk_level') as RiskLevel) || undefined,
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<UtilityCreate>({
    name: '',
    description: '',
    source_path: '',
    commands: [],
    flags: [],
    exit_codes: [],
    risk_level: 'low',
    priority: 5,
    dependencies: []
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: UtilityListParams) => {
    setLoading(true);
    try {
      const res = await list_utilities(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof UtilityListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    if (newFilters.search) params.set('search', newFilters.search);
    if (newFilters.status) params.set('status', newFilters.status);
    if (newFilters.risk_level) params.set('risk_level', newFilters.risk_level);
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => handleFilterChange('search', value), 300));
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', source_path: '', commands: [], flags: [], exit_codes: [], risk_level: 'low', priority: 5, dependencies: [] });
    setModalOpen(true);
  };

  const openEdit = (item: UtilityResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      source_path: item.source_path,
      commands: item.commands,
      flags: item.flags,
      exit_codes: item.exit_codes,
      risk_level: item.risk_level,
      priority: item.priority,
      dependencies: item.dependencies
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: UtilityUpdate = { ...form };
        await update_utility(editItem.id, updateData);
        setToast('Utility updated successfully');
      } else {
        await create_utility(form);
        setToast('Utility created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this utility?')) return;
    try {
      await delete_utility(id);
      setToast('Utility deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getStatusPill = (status: UtilityStatus) => {
    const colors: Record<UtilityStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', validated: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getRiskPill = (risk: RiskLevel) => {
    const colors: Record<RiskLevel, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${colors[risk]}`}>{risk}</span>;
  };

  const columns: Column<UtilityResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_path', header: 'Source Path', render: (v) => <code style={{ fontSize: '0.8rem' }}>{String(v)}</code> },
    { key: 'risk_level', header: 'Risk', render: (v) => getRiskPill(v as RiskLevel) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as UtilityStatus) },
    { key: 'priority', header: 'Priority' },
    { key: 'commands', header: 'Commands', render: (v) => (v as string[]).length },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon btn-sm" onClick={() => setDetailItem(row)} title="View">👁️</button>
        <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Utilities</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Utility</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {UTILITY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.risk_level || ''} onChange={e => handleFilterChange('risk_level', e.target.value)}>
          <option value="">All Risk Levels</option>
          {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {error && <div className="card"><div className="card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div>}
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination" style={{ padding: '1rem 1.5rem' }}>
              <span className="pagination-info">Showing {items.length} of {total} utilities</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Utility' : 'Add Utility'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Path *</label>
                <input className="form-input" value={form.source_path} onChange={e => setForm({ ...form, source_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Commands (comma-separated)</label>
                <input className="form-input" value={(form.commands || []).join(', ')} onChange={e => setForm({ ...form, commands: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Flags (comma-separated)</label>
                <input className="form-input" value={(form.flags || []).join(', ')} onChange={e => setForm({ ...form, flags: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Exit Codes (comma-separated numbers)</label>
                <input className="form-input" value={(form.exit_codes || []).join(', ')} onChange={e => setForm({ ...form, exit_codes: e.target.value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n)) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Risk Level *</label>
                <select className="form-select" value={form.risk_level} onChange={e => setForm({ ...form, risk_level: e.target.value as RiskLevel })}>
                  {RISK_LEVEL_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-10)</label>
                <input type="number" className="form-input" min={1} max={10} value={form.priority} onChange={e => setForm({ ...form, priority: parseInt(e.target.value) || 5 })} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies (comma-separated)</label>
                <input className="form-input" value={(form.dependencies || []).join(', ')} onChange={e => setForm({ ...form, dependencies: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {detailItem && (
        <div className="modal-overlay" onClick={() => setDetailItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Utility Details</h3>
              <button className="modal-close" onClick={() => setDetailItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{detailItem.name}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(detailItem.status)}</div></div>
                <div className="detail-item"><div className="detail-label">Risk Level</div><div className="detail-value">{getRiskPill(detailItem.risk_level)}</div></div>
                <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{detailItem.priority}</div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Source Path</div><div className="detail-value"><code>{detailItem.source_path}</code></div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{detailItem.description || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Commands</div><div className="detail-value">{detailItem.commands.length > 0 ? detailItem.commands.join(', ') : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Flags</div><div className="detail-value">{detailItem.flags.length > 0 ? detailItem.flags.join(', ') : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Exit Codes</div><div className="detail-value">{detailItem.exit_codes.length > 0 ? detailItem.exit_codes.join(', ') : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Dependencies</div><div className="detail-value">{detailItem.dependencies.length > 0 ? detailItem.dependencies.join(', ') : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(detailItem.created_at)}</div></div>
                <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(detailItem.updated_at)}</div></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailItem(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { openEdit(detailItem); setDetailItem(null); }}>Edit</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}