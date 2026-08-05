import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams, VendorStatus, RiskTier, BusinessType, PaymentTerms } from '../types';
import { VENDOR_STATUS_OPTIONS, RISK_TIER_OPTIONS, BUSINESS_TYPE_OPTIONS, PAYMENT_TERMS_OPTIONS } from '../types';
export default function VendorsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<VendorListParams>({
    search: '',
    status: (searchParams.get('status') as VendorStatus) || undefined,
    risk_tier: (searchParams.get('risk_tier') as RiskTier) || undefined,
    page: 1,
    page_size: 20,
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState<VendorResponse | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<VendorCreate>({
    legal_name: '',
    tax_id: '',
    business_type: 'LLC',
    country: 'US',
    primary_contact_name: '',
    primary_contact_email: '',
    primary_contact_phone: '',
    risk_tier: 'MEDIUM',
    payment_terms: 'NET_30',
  });
  const [editForm, setEditForm] = useState<VendorUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadVendors = async (params: VendorListParams) => {
    setLoading(true);
    try {
      const res = await list_vendors(params);
      setVendors(res.items);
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
    loadVendors(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreateSubmit = async () => {
    setSubmitting(true);
    try {
      await create_vendor(createForm);
      showToast('Vendor created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({
        legal_name: '',
        tax_id: '',
        business_type: 'LLC',
        country: 'US',
        primary_contact_name: '',
        primary_contact_email: '',
        primary_contact_phone: '',
        risk_tier: 'MEDIUM',
        payment_terms: 'NET_30',
      });
      loadVendors(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditClick = (vendor: VendorResponse) => {
    setEditingVendor(vendor);
    setEditForm({
      dba_name: vendor.dba_name,
      state: vendor.state,
      city: vendor.city,
      address_line_1: vendor.address_line_1,
      address_line_2: vendor.address_line_2,
      postal_code: vendor.postal_code,
      primary_contact_name: vendor.primary_contact_name,
      primary_contact_email: vendor.primary_contact_email,
      primary_contact_phone: vendor.primary_contact_phone,
      bank_name: vendor.bank_name,
      risk_tier: vendor.risk_tier,
      payment_terms: vendor.payment_terms,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!editingVendor) return;
    setSubmitting(true);
    try {
      await update_vendor(editingVendor.id, editForm);
      showToast('Vendor updated successfully', 'success');
      setShowEditModal(false);
      setEditingVendor(null);
      loadVendors(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (vendor: VendorResponse) => {
    if (!window.confirm(`Delete vendor "${vendor.legal_name}"? This action cannot be undone.`)) return;
    try {
      await delete_vendor(vendor.id);
      showToast('Vendor deleted', 'success');
      loadVendors(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: VendorStatus) => {
    const styles: Record<VendorStatus, string> = {
      DRAFT: 'pill-gray',
      PENDING_REVIEW: 'pill-blue',
      PENDING_APPROVAL: 'pill-yellow',
      APPROVED: 'pill-green',
      REJECTED: 'pill-red',
      BLOCKED: 'pill-dark-red',
    };
    return <span className={`pill ${styles[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const getRiskPill = (tier: RiskTier) => {
    const styles: Record<RiskTier, string> = { HIGH: 'pill-red', MEDIUM: 'pill-orange', LOW: 'pill-green' };
    return <span className={`pill ${styles[tier]}`}>{tier}</span>;
  };
  const getProgressBar = (percent: number) => {
    const cls = percent < 50 ? 'progress-low' : percent < 80 ? 'progress-medium' : 'progress-high';
    return (
      <div className="progress-bar">
        <div className={`progress-fill ${cls}`} style={{ width: `${percent}%` }} />
      </div>
    );
  };
  const columns: Column<VendorResponse>[] = [
    { key: 'vendor_id', header: 'Vendor ID' },
    { key: 'legal_name', header: 'Legal Name' },
    { key: 'business_type', header: 'Type' },
    { key: 'risk_tier', header: 'Risk', render: (v) => getRiskPill(v as RiskTier) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as VendorStatus) },
    { key: 'primary_contact_email', header: 'Contact Email' },
    { key: 'document_completion_percent', header: 'Docs', render: (v) => getProgressBar(v as number) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/vendors/${row.id}`)}>View</button>
          <button className="btn-icon" onClick={() => handleEditClick(row)}>✏️</button>
          {row.status === 'DRAFT' && <button className="btn-icon" onClick={() => handleDelete(row)}>🗑️</button>}
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Vendor</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search by name or ID..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value || undefined) as VendorStatus | undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {VENDOR_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Risk Tier</label>
          <select className="filter-select" value={filters.risk_tier || ''} onChange={(e) => setFilters((prev) => ({ ...prev, risk_tier: (e.target.value || undefined) as RiskTier | undefined, page: 1 }))}>
            <option value="">All Risk Tiers</option>
            {RISK_TIER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <DataTable<VendorResponse> data={vendors} columns={columns} keyField="id" loading={loading} emptyMessage="No vendors found." />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {vendors.length} of {total} vendors (Page {page} of {totalPages})</div>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Vendor</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Legal Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={createForm.legal_name} onChange={(e) => setCreateForm({ ...createForm, legal_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">DBA Name</label>
                  <input type="text" className="form-input" value={createForm.dba_name || ''} onChange={(e) => setCreateForm({ ...createForm, dba_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tax ID <span className="required">*</span></label>
                  <input type="text" className="form-input" value={createForm.tax_id} onChange={(e) => setCreateForm({ ...createForm, tax_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Business Type <span className="required">*</span></label>
                  <select className="form-select" value={createForm.business_type} onChange={(e) => setCreateForm({ ...createForm, business_type: e.target.value as BusinessType })}>
                    {BUSINESS_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Business Reg. Number</label>
                  <input type="text" className="form-input" value={createForm.business_registration_number || ''} onChange={(e) => setCreateForm({ ...createForm, business_registration_number: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country <span className="required">*</span></label>
                  <input type="text" className="form-input" maxLength={2} value={createForm.country} onChange={(e) => setCreateForm({ ...createForm, country: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input type="text" className="form-input" value={createForm.state || ''} onChange={(e) => setCreateForm({ ...createForm, state: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input type="text" className="form-input" value={createForm.city || ''} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value || null })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Address Line 1</label>
                  <input type="text" className="form-input" value={createForm.address_line_1 || ''} onChange={(e) => setCreateForm({ ...createForm, address_line_1: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={createForm.address_line_2 || ''} onChange={(e) => setCreateForm({ ...createForm, address_line_2: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input type="text" className="form-input" value={createForm.postal_code || ''} onChange={(e) => setCreateForm({ ...createForm, postal_code: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={createForm.primary_contact_name} onChange={(e) => setCreateForm({ ...createForm, primary_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={createForm.primary_contact_email} onChange={(e) => setCreateForm({ ...createForm, primary_contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone <span className="required">*</span></label>
                  <input type="text" className="form-input" value={createForm.primary_contact_phone} onChange={(e) => setCreateForm({ ...createForm, primary_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input type="text" className="form-input" value={createForm.bank_name || ''} onChange={(e) => setCreateForm({ ...createForm, bank_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Account #</label>
                  <input type="text" className="form-input" value={createForm.bank_account_number || ''} onChange={(e) => setCreateForm({ ...createForm, bank_account_number: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Routing #</label>
                  <input type="text" className="form-input" value={createForm.bank_routing_number || ''} onChange={(e) => setCreateForm({ ...createForm, bank_routing_number: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Risk Tier <span className="required">*</span></label>
                  <select className="form-select" value={createForm.risk_tier} onChange={(e) => setCreateForm({ ...createForm, risk_tier: e.target.value as RiskTier })}>
                    {RISK_TIER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Terms <span className="required">*</span></label>
                  <select className="form-select" value={createForm.payment_terms} onChange={(e) => setCreateForm({ ...createForm, payment_terms: e.target.value as PaymentTerms })}>
                    {PAYMENT_TERMS_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateSubmit} disabled={submitting}>{submitting ? 'Creating...' : 'Create Vendor'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingVendor && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Vendor</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">DBA Name</label>
                  <input type="text" className="form-input" value={editForm.dba_name || ''} onChange={(e) => setEditForm({ ...editForm, dba_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input type="text" className="form-input" value={editForm.state || ''} onChange={(e) => setEditForm({ ...editForm, state: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input type="text" className="form-input" value={editForm.city || ''} onChange={(e) => setEditForm({ ...editForm, city: e.target.value || null })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Address Line 1</label>
                  <input type="text" className="form-input" value={editForm.address_line_1 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_1: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={editForm.address_line_2 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_2: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input type="text" className="form-input" value={editForm.postal_code || ''} onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Name</label>
                  <input type="text" className="form-input" value={editForm.primary_contact_name || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input type="email" className="form-input" value={editForm.primary_contact_email || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input type="text" className="form-input" value={editForm.primary_contact_phone || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input type="text" className="form-input" value={editForm.bank_name || ''} onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Risk Tier</label>
                  <select className="form-select" value={editForm.risk_tier || ''} onChange={(e) => setEditForm({ ...editForm, risk_tier: e.target.value as RiskTier })}>
                    {RISK_TIER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <select className="form-select" value={editForm.payment_terms || ''} onChange={(e) => setEditForm({ ...editForm, payment_terms: e.target.value as PaymentTerms })}>
                    {PAYMENT_TERMS_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}