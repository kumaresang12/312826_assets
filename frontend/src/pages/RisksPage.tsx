import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_risks, create_risk, update_risk, delete_risk } from '../api-client';
import type { RiskResponse, RiskCreate, RiskUpdate, RiskType, RiskSeverity, RiskStatus, RiskListParams } from '../types';
import { RISK_TYPE_OPTIONS, RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const typeColors: Record<RiskType, string> = { risk: 'pill-orange', assumption: 'pill-blue', issue: 'pill-red', dependency: 'pill-purple' };
const severityColors: Record<RiskSeverity, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
const statusColors: Record<RiskStatus, string> = { open: 'pill-red', mitigated: 'pill-yellow', closed: 'pill-green', accepted: 'pill-blue' };
export default function RisksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [risks, setRisks] = useState<RiskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RiskListParams>({ type: searchParams.get('type') || '', severity: searchParams.get('severity') || '', status: searchParams.get('status') || '', search: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskResponse | null>(null);
  const [form, setForm] = useState<RiskCreate>({ title: '', type: 'risk', severity: 'medium', status: 'open' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [severityDropdown, setSeverityDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: number = page) => {
    try {
      setLoading(true);
      const params: RiskListParams = { ...filters, page: p, page_size: pageSize };
      const data = await list_risks(params);
      setRisks(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setPage(data.page);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof RiskListParams, value: string) => {
    if (key === 'search') {
      if (debounceTimer) clearTimeout(debounceTimer);
      setDebounceTimer(setTimeout(() => setFilters(prev => ({ ...prev, [key]: value })), 300));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
      setSearchParams(sp => { if (value) sp.set(key, value); else sp.delete(key); return sp; });
    }
  };
  const openCreate = () => { setEditingRisk(null); setForm({ title: '', type: 'risk', severity: 'medium', status: 'open' }); setModalOpen(true); };
  const openEdit = (r: RiskResponse) => { setEditingRisk(r); setForm({ title: r.title, description: r.description || undefined, type: r.type, severity: r.severity, status: r.status, owner: r.owner || undefined, impact: r.impact || undefined, mitigation_plan: r.mitigation_plan || undefined }); setModalOpen(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRisk) {
        const updated = await update_risk(editingRisk.id, form as RiskUpdate);
        setRisks(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Entry updated');
      } else {
        await create_risk(form);
        loadData(1);
        setToast('Entry created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_risk(id);
      setRisks(prev => prev.filter(r => r.id !== id));
      setToast('Entry deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (r: RiskResponse, newStatus: RiskStatus) => {
    try {
      const updated = await update_risk(r.id, { status: newStatus });
      setRisks(prev => prev.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSeverityChange = async (r: RiskResponse, newSeverity: RiskSeverity) => {
    try {
      const updated = await update_risk(r.id, { severity: newSeverity });
      setRisks(prev => prev.map(x => x.id === updated.id ? updated : x));
      setSeverityDropdown(null);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<RiskResponse>[] = [
    { key: 'risk_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'type', header: 'Type', render: (_, row) => <span className={`pill ${typeColors[row.type]}`}>{row.type}</span> },
    { key: 'severity', header: 'Severity', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${severityColors[row.severity]}`} onClick={() => setSeverityDropdown(severityDropdown === row.id ? null : row.id)}>{row.severity}</span>
        {severityDropdown === row.id && (
          <div className="pill-dropdown">{RISK_SEVERITY_OPTIONS.map(s => <div key={s} className="pill-option" onClick={() => handleSeverityChange(row, s)}>{s}</div>)}</div>
        )}
      </div>
    )},
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${statusColors[row.status]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status}</span>
        {statusDropdown === row.id && (
          <div className="pill-dropdown">{RISK_STATUS_OPTIONS.map(s => <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s}</div>)}</div>
        )}
      </div>
    )},
    { key: 'owner', header: 'Owner', render: v => v || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">RAID Log</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Entry</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.type || ''} onChange={e => handleFilterChange('type', e.target.value)}>
            <option value="">All</option>
            {RISK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="filter-select" value={filters.severity || ''} onChange={e => handleFilterChange('severity', e.target.value)}>
            <option value="">All</option>
            {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {RISK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search entries..." onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : (
          <DataTable data={risks} columns={columns} keyField="id" actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next →</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingRisk ? 'Edit Entry' : 'Create Entry'}</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as RiskType })} required>
                      {RISK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Severity <span className="required">*</span></label>
                    <select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as RiskSeverity })} required>
                      {RISK_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as RiskStatus })}>
                      {RISK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Owner</label>
                    <input type="text" className="form-input" value={form.owner || ''} onChange={e => setForm({ ...form, owner: e.target.value })} maxLength={100} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Impact</label>
                  <textarea className="form-textarea" value={form.impact || ''} onChange={e => setForm({ ...form, impact: e.target.value })} maxLength={1000} placeholder="Describe the potential impact..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Mitigation Plan</label>
                  <textarea className="form-textarea" value={form.mitigation_plan || ''} onChange={e => setForm({ ...form, mitigation_plan: e.target.value })} maxLength={2000} placeholder="Describe mitigation strategies..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingRisk ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}