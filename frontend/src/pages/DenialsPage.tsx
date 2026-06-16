import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_denials, create_denial, update_denial, file_appeal, list_claims } from '../api-client';
import type { DenialResponse, DenialCreate, DenialUpdate, DenialListParams, DenialStatus, DenialCategory, ClaimResponse, AppealRequest } from '../types';
import { DENIAL_STATUS_OPTIONS, DENIAL_CATEGORY_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export default function DenialsPage() {
  const navigate = useNavigate();
  const [denials, setDenials] = useState<DenialResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DenialListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [appealModalOpen, setAppealModalOpen] = useState(false);
  const [selectedDenial, setSelectedDenial] = useState<DenialResponse | null>(null);
  const [createForm, setCreateForm] = useState<DenialCreate>({ claim_id: '', denial_code: '', denial_reason: '', denied_amount: 0, denial_date: '' });
  const [editForm, setEditForm] = useState<DenialUpdate>({});
  const [appealForm, setAppealForm] = useState<AppealRequest>({ appeal_reason: '', supporting_documentation: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = useCallback(async (params: DenialListParams) => {
    setLoading(true);
    try {
      const res = await list_denials(params);
      setDenials(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClaims = async () => {
    try {
      const res = await list_claims({ page_size: 100 });
      setClaims(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { loadClaims(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300));
  };
  const openCreateModal = () => {
    setCreateForm({ claim_id: '', denial_code: '', denial_reason: '', denied_amount: 0, denial_date: new Date().toISOString().split('T')[0] });
    setCreateModalOpen(true);
  };
  const openEditModal = (d: DenialResponse) => {
    setSelectedDenial(d);
    setEditForm({ denial_reason: d.denial_reason, denial_category: d.denial_category, status: d.status, notes: d.notes });
    setEditModalOpen(true);
  };
  const openAppealModal = (d: DenialResponse) => {
    setSelectedDenial(d);
    setAppealForm({ appeal_reason: '', supporting_documentation: '' });
    setAppealModalOpen(true);
  };
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_denial(createForm);
      loadData(filters);
      setCreateModalOpen(false);
      setToast({ type: 'success', message: 'Denial recorded successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDenial) return;
    setSubmitting(true);
    try {
      const updated = await update_denial(selectedDenial.id, editForm);
      setDenials(ds => ds.map(d => d.id === updated.id ? updated : d));
      setEditModalOpen(false);
      setToast({ type: 'success', message: 'Denial updated successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDenial) return;
    setSubmitting(true);
    try {
      const updated = await file_appeal(selectedDenial.id, appealForm);
      setDenials(ds => ds.map(d => d.id === updated.id ? updated : d));
      setAppealModalOpen(false);
      setToast({ type: 'success', message: 'Appeal filed successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: DenialStatus) => {
    const map: Record<string, string> = { open: 'pill-danger', under_review: 'pill-warning', appealed: 'pill-orange', resolved: 'pill-success', written_off: 'pill-gray' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getCategoryPill = (cat?: DenialCategory) => {
    if (!cat) return '—';
    const map: Record<string, string> = { eligibility: 'pill-purple', authorization: 'pill-blue', coding: 'pill-cyan', timely_filing: 'pill-orange', medical_necessity: 'pill-pink', duplicate: 'pill-gray', other: 'pill-gray' };
    return <span className={`pill ${map[cat] || 'pill-gray'}`}>{cat.replace('_', ' ')}</span>;
  };
  const columns: Column<DenialResponse>[] = [
    { key: 'claim_number', header: 'Claim #', render: (v, r) => <span className="link" onClick={() => navigate(`/claims/${r.claim_id}`)}>{v}</span> },
    { key: 'patient_name', header: 'Patient' },
    { key: 'denial_code', header: 'Code' },
    { key: 'denial_category', header: 'Category', render: v => getCategoryPill(v as DenialCategory) },
    { key: 'denied_amount', header: 'Amount', render: v => <span className="amount amount-negative">{formatCurrency(v as number)}</span> },
    { key: 'denial_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'appeal_deadline', header: 'Appeal Deadline', render: (v, r) => {
      if (!v) return '—';
      const days = r.days_until_appeal_deadline;
      const cls = days !== undefined && days < 7 ? 'urgent-text' : days !== undefined && days < 14 ? 'warning-text' : '';
      return <span className={cls}>{formatDate(v as string)}{days !== undefined ? ` (${days}d)` : ''}</span>;
    }},
    { key: 'status', header: 'Status', render: v => getStatusPill(v as DenialStatus) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-icon" onClick={() => openEditModal(r)}>✏️</button>
        {r.status === 'open' && <button className="btn btn-sm btn-warning" style={{ background: 'var(--color-orange)', color: 'white' }} onClick={() => openAppealModal(r)}>Appeal</button>}
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Denials</h2>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Denial</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input input-search" placeholder="Claim # or code..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DenialStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {DENIAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ').charAt(0).toUpperCase() + s.replace('_', ' ').slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="select" value={filters.denial_category || ''} onChange={e => setFilters(f => ({ ...f, denial_category: e.target.value as DenialCategory || undefined, page: 1 }))}>
            <option value="">All</option>
            {DENIAL_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable data={denials} columns={columns} loading={loading} emptyMessage="No denials found" />
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {denials.length} of {total} denials</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Record Denial</h3><button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Claim <span className="required">*</span></label>
                  <select className="form-select" required value={createForm.claim_id} onChange={e => setCreateForm({ ...createForm, claim_id: e.target.value })}>
                    <option value="">Select claim...</option>
                    {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.patient_name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Denial Code <span className="required">*</span></label><input type="text" className="form-input" required maxLength={10} value={createForm.denial_code} onChange={e => setCreateForm({ ...createForm, denial_code: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Denied Amount <span className="required">*</span></label><input type="number" className="form-input" required min={0} step="0.01" value={createForm.denied_amount} onChange={e => setCreateForm({ ...createForm, denied_amount: Number(e.target.value) })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Denial Reason <span className="required">*</span></label><textarea className="form-textarea" required value={createForm.denial_reason} onChange={e => setCreateForm({ ...createForm, denial_reason: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={createForm.denial_category || ''} onChange={e => setCreateForm({ ...createForm, denial_category: e.target.value as DenialCategory || undefined })}><option value="">Select...</option>{DENIAL_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Denial Date <span className="required">*</span></label><input type="date" className="form-input" required value={createForm.denial_date} onChange={e => setCreateForm({ ...createForm, denial_date: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Appeal Deadline</label><input type="date" className="form-input" value={createForm.appeal_deadline || ''} onChange={e => setCreateForm({ ...createForm, appeal_deadline: e.target.value || undefined })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Record Denial'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editModalOpen && selectedDenial && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Denial</h3><button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button></div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Denial Reason</label><textarea className="form-textarea" value={editForm.denial_reason || ''} onChange={e => setEditForm({ ...editForm, denial_reason: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={editForm.denial_category || ''} onChange={e => setEditForm({ ...editForm, denial_category: e.target.value as DenialCategory || undefined })}><option value="">Select...</option>{DENIAL_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as DenialStatus || undefined })}>{DENIAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                </div>
                <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={e => setEditForm({ ...editForm, resolution_notes: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {appealModalOpen && selectedDenial && (
        <div className="modal-overlay" onClick={() => setAppealModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">File Appeal</h3><button className="modal-close" onClick={() => setAppealModalOpen(false)}>×</button></div>
            <form onSubmit={handleAppeal}>
              <div className="modal-body">
                <p style={{ marginBottom: '16px', color: 'var(--color-text-secondary)' }}>Filing appeal for denial on claim <strong>{selectedDenial.claim_number}</strong></p>
                <div className="form-group"><label className="form-label">Appeal Reason <span className="required">*</span></label><textarea className="form-textarea" required value={appealForm.appeal_reason} onChange={e => setAppealForm({ ...appealForm, appeal_reason: e.target.value })} placeholder="Explain why this denial should be overturned..." /></div>
                <div className="form-group"><label className="form-label">Supporting Documentation <span className="required">*</span></label><input type="text" className="form-input" required value={appealForm.supporting_documentation} onChange={e => setAppealForm({ ...appealForm, supporting_documentation: e.target.value })} placeholder="Reference to attached documents..." /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAppealModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'File Appeal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}