import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_claims, create_claim, update_claim, delete_claim, update_claim_status, get_policyholders } from '../api-client';
import type { Claim, ClaimCreate, ClaimUpdate, ClaimStatusUpdate, ClaimListParams, ClaimStatus, ClaimType, Policyholder } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Claim[]>([]);
  const [policyholders, setPolicyholders] = useState<Policyholder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [editItem, setEditItem] = useState<Claim | null>(null);
  const [formData, setFormData] = useState<ClaimCreate>({ policyholder_id: '', claim_type: 'medical', description: '', incident_date: '', amount: 0 });
  const [statusForm, setStatusForm] = useState<ClaimStatusUpdate>({ status: 'submitted' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadPh = async () => {
      try {
        const res = await get_policyholders({ page_size: 100 });
        setPolicyholders(res.items);
      } catch (e) { console.error(e); }
    };
    loadPh();
  }, []);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_claims(filters);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: val || undefined, page: 1 })); }, 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_claim(formData);
      setShowCreate(false);
      setFormData({ policyholder_id: '', claim_type: 'medical', description: '', incident_date: '', amount: 0 });
      setToast('Claim created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: ClaimUpdate = { claim_type: formData.claim_type, description: formData.description, incident_date: formData.incident_date, amount: formData.amount };
      await update_claim(editItem.id, updateData);
      setShowEdit(false);
      setEditItem(null);
      setToast('Claim updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_claim_status(editItem.id, statusForm);
      setShowStatus(false);
      setEditItem(null);
      setToast('Status updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: Claim) => {
    if (item.status !== 'submitted') { setToast('Only submitted claims can be deleted'); return; }
    if (!window.confirm(`Delete claim ${item.claim_number}?`)) return;
    try { await delete_claim(item.id); setToast('Claim deleted'); loadData(); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: Claim) => {
    setEditItem(item);
    setFormData({ policyholder_id: item.policyholder_id, claim_type: item.claim_type, description: item.description, incident_date: item.incident_date, amount: item.amount });
    setShowEdit(true);
  };
  const openStatus = (item: Claim) => {
    setEditItem(item);
    setStatusForm({ status: item.status, approved_amount: item.approved_amount, reviewer_notes: item.reviewer_notes });
    setShowStatus(true);
  };
  const getStatusPill = (status: ClaimStatus) => {
    const cls = status === 'submitted' ? 'pill-blue' : status === 'under_review' ? 'pill-orange' : status === 'approved' ? 'pill-green' : status === 'rejected' ? 'pill-red' : 'pill-purple';
    return <span className={`pill ${cls}`} style={{ cursor: 'pointer' }}>{status.replace('_', ' ')}</span>;
  };
  const truncate = (str: string, len: number) => str.length > len ? str.slice(0, len) + '...' : str;
  const columns: Column<Claim>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type' },
    { key: 'description', header: 'Description', render: (v) => truncate(v as string, 50) },
    { key: 'amount', header: 'Amount', render: (v) => `$${(v as number).toFixed(2)}` },
    { key: 'status', header: 'Status', render: (v, row) => <span onClick={(e) => { e.stopPropagation(); openStatus(row); }}>{getStatusPill(v as ClaimStatus)}</span> },
    { key: 'submitted_at', header: 'Submitted', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => { setFormData({ policyholder_id: '', claim_type: 'medical', description: '', incident_date: '', amount: 0 }); setShowCreate(true); }}>+ New Claim</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by claim # or description..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.claim_type || ''} onChange={e => setFilters(f => ({ ...f, claim_type: e.target.value as ClaimType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state"><p>No claims found.</p><button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create Claim</button></div>
        ) : (
          <>
            <DataTable<Claim> data={items} columns={columns} onRowClick={(row) => navigate(`/claims/${row.id}`)} actions={(row) => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Claim</h2><button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Policyholder</label>
                <select className="form-select" value={formData.policyholder_id} onChange={e => setFormData(f => ({ ...f, policyholder_id: e.target.value }))}>
                  <option value="">Select policyholder...</option>
                  {policyholders.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Claim Type</label>
                <select className="form-select" value={formData.claim_type} onChange={e => setFormData(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Incident Date</label>
                <input className="form-input" type="date" value={formData.incident_date} onChange={e => setFormData(f => ({ ...f, incident_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input className="form-input" type="number" step="0.01" min="0" value={formData.amount} onChange={e => setFormData(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Claim Type</label>
                <select className="form-select" value={formData.claim_type} onChange={e => setFormData(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description} onChange={e => setFormData(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Incident Date</label>
                <input className="form-input" type="date" value={formData.incident_date} onChange={e => setFormData(f => ({ ...f, incident_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input className="form-input" type="number" step="0.01" min="0" value={formData.amount} onChange={e => setFormData(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showStatus && (
        <div className="modal-overlay" onClick={() => setShowStatus(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Status</h2><button className="btn btn-icon" onClick={() => setShowStatus(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={statusForm.status} onChange={e => setStatusForm(f => ({ ...f, status: e.target.value as ClaimStatus }))}>
                  {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              {statusForm.status === 'approved' && (
                <div className="form-group">
                  <label className="form-label">Approved Amount</label>
                  <input className="form-input" type="number" step="0.01" min="0" value={statusForm.approved_amount ?? ''} onChange={e => setStatusForm(f => ({ ...f, approved_amount: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Reviewer Notes</label>
                <textarea className="form-textarea" value={statusForm.reviewer_notes ?? ''} onChange={e => setStatusForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatus(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStatusUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}