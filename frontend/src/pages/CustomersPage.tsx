import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_customers, create_customer, update_customer, delete_customer, update_kyc_status } from '../api-client';
import type { CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams, KYCUpdateRequest } from '../types';
import { KYC_STATUS_OPTIONS, RISK_CATEGORY_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CustomerListParams>({
    search: '', kyc_status: searchParams.get('kyc_status') as any || undefined, risk_category: undefined, page: 1, page_size: 20
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showKycModal, setShowKycModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({ full_name: '', email: '', phone_number: '', date_of_birth: '' });
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [kycForm, setKycForm] = useState<KYCUpdateRequest>({ kyc_status: 'PENDING' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300);
    setDebounce(t);
  };
  const getKycPillClass = (status?: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'IN_PROGRESS': return 'pill pill-in-progress';
      case 'VERIFIED': return 'pill pill-verified';
      case 'REJECTED': return 'pill pill-rejected';
      default: return 'pill';
    }
  };
  const getRiskPillClass = (risk?: string) => {
    switch (risk) {
      case 'LOW': return 'pill pill-low';
      case 'MEDIUM': return 'pill pill-medium';
      case 'HIGH': return 'pill pill-high';
      default: return 'pill';
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone_number', header: 'Phone' },
    { key: 'kyc_status', header: 'KYC Status', render: (v, row) => (
      <span className={getKycPillClass(row.kyc_status)} onClick={e => { e.stopPropagation(); setSelectedCustomer(row); setKycForm({ kyc_status: row.kyc_status || 'PENDING' }); setShowKycModal(true); }} style={{ cursor: 'pointer' }}>{row.kyc_status || 'N/A'}</span>
    )},
    { key: 'risk_category', header: 'Risk', render: (_, row) => <span className={getRiskPillClass(row.risk_category)}>{row.risk_category || 'N/A'}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" title="Edit" onClick={() => { setSelectedCustomer(row); setEditForm({ full_name: row.full_name, phone_number: row.phone_number, employment_type: row.employment_type, annual_income: row.annual_income, address_line1: row.address_line1, city: row.city, state: row.state, postal_code: row.postal_code, risk_category: row.risk_category }); setShowEditModal(true); }}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_customer(createForm);
      setShowCreateModal(false);
      setCreateForm({ full_name: '', email: '', phone_number: '', date_of_birth: '' });
      loadData(filters);
      setToast('Customer created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!selectedCustomer) return;
    setSaving(true);
    try {
      await update_customer(selectedCustomer.id, editForm);
      setShowEditModal(false);
      loadData(filters);
      setToast('Customer updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      loadData(filters);
      setToast('Customer deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleKycUpdate = async () => {
    if (!selectedCustomer) return;
    setSaving(true);
    try {
      await update_kyc_status(selectedCustomer.id, kycForm);
      setShowKycModal(false);
      loadData(filters);
      setToast('KYC status updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Customer</button>
      </div>
      <div className="card">
        <div className="filters">
          <input placeholder="Search name, email, phone..." onChange={e => handleSearchChange(e.target.value)} />
          <select value={filters.kyc_status || ''} onChange={e => setFilters({ ...filters, kyc_status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All KYC Status</option>
            {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filters.risk_category || ''} onChange={e => setFilters({ ...filters, risk_category: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Risk</option>
            {RISK_CATEGORY_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={customers} columns={columns} keyField="id" onRowClick={row => navigate(`/customers/${row.id}`)} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add Customer</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Full Name</label><input value={createForm.full_name} onChange={e => setCreateForm({ ...createForm, full_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">Email</label><input type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="required">Phone</label><input value={createForm.phone_number} onChange={e => setCreateForm({ ...createForm, phone_number: e.target.value })} /></div>
              <div className="form-group"><label className="required">Date of Birth</label><input type="date" value={createForm.date_of_birth} onChange={e => setCreateForm({ ...createForm, date_of_birth: e.target.value })} /></div>
              <div className="form-group"><label>Employment Type</label><select value={createForm.employment_type || ''} onChange={e => setCreateForm({ ...createForm, employment_type: e.target.value as any || undefined })}><option value="">Select...</option>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label>Annual Income</label><input type="number" value={createForm.annual_income || ''} onChange={e => setCreateForm({ ...createForm, annual_income: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Address</label><input value={createForm.address_line1 || ''} onChange={e => setCreateForm({ ...createForm, address_line1: e.target.value })} /></div>
              <div className="form-group"><label>City</label><input value={createForm.city || ''} onChange={e => setCreateForm({ ...createForm, city: e.target.value })} /></div>
              <div className="form-group"><label>State</label><input value={createForm.state || ''} onChange={e => setCreateForm({ ...createForm, state: e.target.value })} /></div>
              <div className="form-group"><label>Postal Code</label><input value={createForm.postal_code || ''} onChange={e => setCreateForm({ ...createForm, postal_code: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Customer</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Full Name</label><input value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">Phone</label><input value={editForm.phone_number || ''} onChange={e => setEditForm({ ...editForm, phone_number: e.target.value })} /></div>
              <div className="form-group"><label>Employment Type</label><select value={editForm.employment_type || ''} onChange={e => setEditForm({ ...editForm, employment_type: e.target.value as any || undefined })}><option value="">Select...</option>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label>Annual Income</label><input type="number" value={editForm.annual_income || ''} onChange={e => setEditForm({ ...editForm, annual_income: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Address</label><input value={editForm.address_line1 || ''} onChange={e => setEditForm({ ...editForm, address_line1: e.target.value })} /></div>
              <div className="form-group"><label>City</label><input value={editForm.city || ''} onChange={e => setEditForm({ ...editForm, city: e.target.value })} /></div>
              <div className="form-group"><label>State</label><input value={editForm.state || ''} onChange={e => setEditForm({ ...editForm, state: e.target.value })} /></div>
              <div className="form-group"><label>Postal Code</label><input value={editForm.postal_code || ''} onChange={e => setEditForm({ ...editForm, postal_code: e.target.value })} /></div>
              <div className="form-group"><label>Risk Category</label><select value={editForm.risk_category || ''} onChange={e => setEditForm({ ...editForm, risk_category: e.target.value as any || undefined })}><option value="">Select...</option>{RISK_CATEGORY_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showKycModal && selectedCustomer && (
        <div className="modal-overlay" onClick={() => setShowKycModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Update KYC Status</h2><button className="modal-close" onClick={() => setShowKycModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">KYC Status</label><select value={kycForm.kyc_status} onChange={e => setKycForm({ ...kycForm, kyc_status: e.target.value as any })}>{KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Notes</label><textarea value={kycForm.verification_notes || ''} onChange={e => setKycForm({ ...kycForm, verification_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowKycModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleKycUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}