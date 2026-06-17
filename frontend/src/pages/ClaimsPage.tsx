import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_claims, list_policyholders, create_claim, update_claim, delete_claim } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PolicyholderResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') as ClaimListParams['status'] || undefined;
  const [data, setData] = useState<ClaimResponse[]>([]);
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClaimListParams>({ page: 1, page_size: 20, status: initialStatus });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({ policyholder_id: '', claim_type: 'outpatient', service_date: '', diagnosis_code: '', procedure_code: '', billed_amount: 0, provider_name: '', provider_npi: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [saving, setSaving] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { loadPolicyholders(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_claims(filters); setData(res.items); setTotal(res.total); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadPolicyholders = async () => {
    try { const res = await list_policyholders({ page_size: 100 }); setPolicyholders(res.items); }
    catch (e) { console.error(e); }
  };
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast(msg); setToastType(type); };
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ policyholder_id: '', claim_type: 'outpatient', service_date: '', diagnosis_code: '', procedure_code: '', billed_amount: 0, provider_name: '', provider_npi: '' });
    setShowModal(true);
  };
  const handleEdit = (item: ClaimResponse) => {
    setEditItem(item);
    setForm({ policyholder_id: item.policyholder_id, claim_type: item.claim_type, service_date: item.service_date, diagnosis_code: item.diagnosis_code, diagnosis_description: item.diagnosis_description, procedure_code: item.procedure_code, procedure_description: item.procedure_description, billed_amount: item.billed_amount, provider_name: item.provider_name, provider_npi: item.provider_npi, facility_name: item.facility_name, notes: item.notes });
    setShowModal(true);
  };
  const handleDelete = async (item: ClaimResponse) => {
    if (!window.confirm(`Delete claim ${item.claim_number}?`)) return;
    try { await delete_claim(item.id); showToast('Claim deleted'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ClaimUpdate = { diagnosis_code: form.diagnosis_code, diagnosis_description: form.diagnosis_description, procedure_code: form.procedure_code, procedure_description: form.procedure_description, billed_amount: form.billed_amount, provider_name: form.provider_name, provider_npi: form.provider_npi, facility_name: form.facility_name, notes: form.notes };
        await update_claim(editItem.id, updateData);
        showToast('Claim updated');
      } else {
        await create_claim(form);
        showToast('Claim created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US') : '';
  const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { submitted: 'pill-gray', in_review: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  const getTypePill = (t: string) => {
    const c: Record<string, string> = { inpatient: 'pill-blue', outpatient: 'pill-green', pharmacy: 'pill-orange', dental: 'pill-teal', vision: 'pill-purple' };
    return <span className={`pill ${c[t] || 'pill-gray'}`}>{t}</span>;
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: (v) => getTypePill(v as string) },
    { key: 'service_date', header: 'Service Date', render: (v) => formatDate(v as string) },
    { key: 'billed_amount', header: 'Billed', render: (v) => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'approved_amount', header: 'Approved', render: (v) => v !== null ? <span className="amount">{formatCurrency(v as number)}</span> : '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'submitted_at', header: 'Submitted', render: (v) => formatDate(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Claim</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Claim # or Diagnosis..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select value={filters.claim_type || ''} onChange={e => setFilters(f => ({ ...f, claim_type: e.target.value as ClaimListParams['claim_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No claims found"
          actions={(row) => (
            <div className="actions">
              <button className="icon-btn" title="View" onClick={() => navigate(`/claims/${row.id}`)}>👁️</button>
              <button className="icon-btn" title="Edit" onClick={() => handleEdit(row)}>✏️</button>
              <button className="icon-btn" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
            </div>
          )}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} - {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Policyholder <span className="required">*</span></label>
                  <select className="form-input" required value={form.policyholder_id} onChange={e => setForm(f => ({ ...f, policyholder_id: e.target.value }))}>
                    <option value="">Select...</option>
                    {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.member_id})</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Claim Type <span className="required">*</span></label>
                  <select className="form-input" required value={form.claim_type} onChange={e => setForm(f => ({ ...f, claim_type: e.target.value as ClaimCreate['claim_type'] }))}>
                    {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Service Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={form.service_date} onChange={e => setForm(f => ({ ...f, service_date: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Diagnosis Code <span className="required">*</span></label>
                <input className="form-input" required value={form.diagnosis_code} onChange={e => setForm(f => ({ ...f, diagnosis_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis Description</label>
                <input className="form-input" value={form.diagnosis_description || ''} onChange={e => setForm(f => ({ ...f, diagnosis_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Code <span className="required">*</span></label>
                <input className="form-input" required value={form.procedure_code} onChange={e => setForm(f => ({ ...f, procedure_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Description</label>
                <input className="form-input" value={form.procedure_description || ''} onChange={e => setForm(f => ({ ...f, procedure_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Billed Amount <span className="required">*</span></label>
                <input className="form-input" type="number" step="0.01" min="0.01" required value={form.billed_amount} onChange={e => setForm(f => ({ ...f, billed_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Provider Name <span className="required">*</span></label>
                <input className="form-input" required value={form.provider_name} onChange={e => setForm(f => ({ ...f, provider_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Provider NPI <span className="required">*</span></label>
                <input className="form-input" required value={form.provider_npi} onChange={e => setForm(f => ({ ...f, provider_npi: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Facility Name</label>
                <input className="form-input" value={form.facility_name || ''} onChange={e => setForm(f => ({ ...f, facility_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastType}`}>{toast}</div>}
    </div>
  );
}