import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder, verify_policyholder_eligibility } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderStatus, CoverageType, EligibilityResult } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS, COVERAGE_TYPE_OPTIONS } from '../types';

function formatDate(d: string): string {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US');
}

function getStatusPill(status: PolicyholderStatus): string {
  const map: Record<PolicyholderStatus, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
  return map[status] || 'pill-gray';
}

export default function PolicyholdersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<PolicyholderResponse | null>(null);
  const [formData, setFormData] = useState<PolicyholderCreate>({ first_name: '', last_name: '', date_of_birth: '', email: '', coverage_type: 'individual' });
  const [editData, setEditData] = useState<PolicyholderUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const load = async (p: PolicyholderListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_policyholders(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_policyholder(formData);
      setShowCreate(false);
      setFormData({ first_name: '', last_name: '', date_of_birth: '', email: '', coverage_type: 'individual' });
      setToast({ msg: 'Policyholder created', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!showEdit) return;
    setSaving(true);
    try {
      await update_policyholder(showEdit.id, editData);
      setShowEdit(null);
      setToast({ msg: 'Policyholder updated', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_policyholder(id);
      setToast({ msg: 'Policyholder deleted', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };

  const handleVerify = async (id: string) => {
    setVerifying(id);
    try {
      const res = await verify_policyholder_eligibility(id);
      setEligibility(res);
      setToast({ msg: res.eligible ? 'Eligible for coverage' : 'Not eligible', type: res.eligible ? 'success' : 'error' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setVerifying(null);
    }
  };

  const openEdit = (row: PolicyholderResponse) => {
    setShowEdit(row);
    setEditData({
      first_name: row.first_name, last_name: row.last_name, email: row.email, phone: row.phone,
      address_line1: row.address_line1, city: row.city, state: row.state, postal_code: row.postal_code,
      status: row.status, plan_name: row.plan_name, deductible_amount: row.deductible_amount, out_of_pocket_max: row.out_of_pocket_max
    });
  };

  const columns: Column<PolicyholderResponse>[] = [
    { key: 'member_id', header: 'Member ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'coverage_type', header: 'Coverage' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as PolicyholderStatus)}`}>{v as string}</span> },
    { key: 'effective_date', header: 'Effective', render: (v) => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-primary" onClick={() => handleVerify(row.id)} disabled={verifying === row.id}>
          {verifying === row.id ? '...' : 'Verify'}
        </button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    )}
  ];

  const pageCount = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Policyholder</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name or member ID..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PolicyholderStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/policyholders/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {pageCount || 1}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === pageCount || pageCount === 0} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Policyholder</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input className="form-input" value={formData.first_name} onChange={e => setFormData(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input className="form-input" value={formData.last_name} onChange={e => setFormData(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={formData.date_of_birth} onChange={e => setFormData(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={formData.email} onChange={e => setFormData(f => ({ ...f, email: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={formData.phone || ''} onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Coverage Type</label>
                <select className="form-select" value={formData.coverage_type} onChange={e => setFormData(f => ({ ...f, coverage_type: e.target.value as CoverageType }))}>
                  {COVERAGE_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" placeholder="Address Line 1" value={formData.address_line1 || ''} onChange={e => setFormData(f => ({ ...f, address_line1: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={formData.city || ''} onChange={e => setFormData(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={formData.state || ''} onChange={e => setFormData(f => ({ ...f, state: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input className="form-input" value={formData.postal_code || ''} onChange={e => setFormData(f => ({ ...f, postal_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <input className="form-input" value={formData.plan_name || ''} onChange={e => setFormData(f => ({ ...f, plan_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Effective Date</label>
                <input type="date" className="form-input" value={formData.effective_date || ''} onChange={e => setFormData(f => ({ ...f, effective_date: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Deductible Amount</label>
                <input type="number" step="0.01" className="form-input" value={formData.deductible_amount || ''} onChange={e => setFormData(f => ({ ...f, deductible_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Out of Pocket Max</label>
                <input type="number" step="0.01" className="form-input" value={formData.out_of_pocket_max || ''} onChange={e => setFormData(f => ({ ...f, out_of_pocket_max: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Policyholder</h2>
              <button className="modal-close" onClick={() => setShowEdit(null)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editData.first_name || ''} onChange={e => setEditData(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editData.last_name || ''} onChange={e => setEditData(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editData.email || ''} onChange={e => setEditData(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editData.phone || ''} onChange={e => setEditData(f => ({ ...f, phone: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editData.status || ''} onChange={e => setEditData(f => ({ ...f, status: e.target.value as PolicyholderStatus }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Plan Name</label>
                <input className="form-input" value={editData.plan_name || ''} onChange={e => setEditData(f => ({ ...f, plan_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" placeholder="Address Line 1" value={editData.address_line1 || ''} onChange={e => setEditData(f => ({ ...f, address_line1: e.target.value }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={editData.city || ''} onChange={e => setEditData(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={editData.state || ''} onChange={e => setEditData(f => ({ ...f, state: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input className="form-input" value={editData.postal_code || ''} onChange={e => setEditData(f => ({ ...f, postal_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Deductible Amount</label>
                <input type="number" step="0.01" className="form-input" value={editData.deductible_amount || ''} onChange={e => setEditData(f => ({ ...f, deductible_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Out of Pocket Max</label>
                <input type="number" step="0.01" className="form-input" value={editData.out_of_pocket_max || ''} onChange={e => setEditData(f => ({ ...f, out_of_pocket_max: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}

      {eligibility && (
        <div className="modal-overlay" onClick={() => setEligibility(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Eligibility Verification</h2>
              <button className="modal-close" onClick={() => setEligibility(null)}>&times;</button>
            </div>
            <div className="detail-item">
              <div className="detail-label">Eligible</div>
              <div className="detail-value">{eligibility.eligible ? 'Yes' : 'No'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Coverage Type</div>
              <div className="detail-value">{eligibility.coverage_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Effective Date</div>
              <div className="detail-value">{formatDate(eligibility.effective_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Remaining Deductible</div>
              <div className="detail-value">${eligibility.remaining_deductible.toFixed(2)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Out of Pocket Max</div>
              <div className="detail-value">${eligibility.out_of_pocket_max.toFixed(2)}</div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}