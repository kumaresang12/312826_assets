import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types';
import { VENDOR_STATUS_OPTIONS, RISK_TIER_OPTIONS, BUSINESS_TYPE_OPTIONS, PAYMENT_TERMS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusClass(status: string): string {
  switch (status) {
    case 'DRAFT': return 'pill-gray';
    case 'SUBMITTED': return 'pill-blue';
    case 'UNDER_REVIEW': return 'pill-yellow';
    case 'APPROVED': return 'pill-green';
    case 'REJECTED': return 'pill-red';
    default: return 'pill-gray';
  }
}
function getRiskClass(tier: string | null): string {
  switch (tier) {
    case 'LOW': return 'pill-green';
    case 'MEDIUM': return 'pill-yellow';
    case 'HIGH': return 'pill-orange';
    case 'CRITICAL': return 'pill-red';
    default: return 'pill-gray';
  }
}
export default function VendorsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<VendorListParams>({
    search: '',
    status: (searchParams.get('status') as VendorListParams['status']) || undefined,
    risk_tier: undefined,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<VendorResponse | null>(null);
  const [formData, setFormData] = useState<VendorCreate>({
    company_name: '',
    tax_id: '',
    contact_name: '',
    contact_email: '',
    contact_phone: '',
    business_type: 'LLC',
    address_line_1: '',
    city: '',
    state: '',
    zip_code: '',
    industry: '',
    payment_terms: 'NET_30',
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadVendors = async (params: VendorListParams) => {
    setLoading(true);
    try {
      const res = await list_vendors(params);
      setVendors(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadVendors(filters);
  }, [filters.status, filters.risk_tier]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      loadVendors({ ...filters, search: value });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_vendor(formData);
      setShowCreate(false);
      setToast('Vendor created successfully');
      loadVendors(filters);
      setFormData({
        company_name: '', tax_id: '', contact_name: '', contact_email: '', contact_phone: '',
        business_type: 'LLC', address_line_1: '', city: '', state: '', zip_code: '', industry: '', payment_terms: 'NET_30',
      });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const updateData: VendorUpdate = {
        company_name: formData.company_name,
        contact_name: formData.contact_name,
        contact_email: formData.contact_email,
        contact_phone: formData.contact_phone,
        address_line_1: formData.address_line_1,
        city: formData.city,
        state: formData.state,
        zip_code: formData.zip_code,
        industry: formData.industry,
        payment_terms: formData.payment_terms,
      };
      await update_vendor(editItem.id, updateData);
      setShowEdit(false);
      setEditItem(null);
      setToast('Vendor updated successfully');
      loadVendors(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (vendor: VendorResponse) => {
    if (!window.confirm(`Delete vendor "${vendor.company_name}"?`)) return;
    try {
      await delete_vendor(vendor.id);
      setToast('Vendor deleted');
      loadVendors(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (vendor: VendorResponse) => {
    setEditItem(vendor);
    setFormData({
      company_name: vendor.company_name,
      tax_id: vendor.tax_id,
      contact_name: vendor.contact_name,
      contact_email: vendor.contact_email,
      contact_phone: vendor.contact_phone,
      business_type: vendor.business_type,
      address_line_1: vendor.address_line_1 || '',
      city: vendor.city || '',
      state: vendor.state || '',
      zip_code: vendor.zip_code || '',
      industry: vendor.industry || '',
      payment_terms: vendor.payment_terms,
    });
    setShowEdit(true);
  };
  const columns: Column<VendorResponse>[] = [
    { key: 'vendor_id', header: 'Vendor ID' },
    { key: 'company_name', header: 'Company Name' },
    { key: 'contact_name', header: 'Contact' },
    { key: 'business_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill ${getStatusClass(val as string)}`}>{val as string}</span> },
    { key: 'risk_tier', header: 'Risk', render: (val) => val ? <span className={`pill ${getRiskClass(val as string)}`}>{val as string}</span> : '-' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Vendor</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or tax ID..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as VendorListParams['status'] || undefined }))}
        >
          <option value="">All Status</option>
          {VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.risk_tier || ''}
          onChange={e => setFilters(f => ({ ...f, risk_tier: e.target.value as VendorListParams['risk_tier'] || undefined }))}
        >
          <option value="">All Risk Tiers</option>
          {RISK_TIER_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading vendors...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable<VendorResponse>
            data={vendors}
            columns={columns}
            actions={(row) => (
              <div className="actions-row">
                <button className="btn-icon" onClick={() => navigate(`/vendors/${row.id}`)} title="View">👁️</button>
                <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Vendor</h2>
              <button className="btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Company Name <span className="required">*</span></label>
                <input className="form-input" value={formData.company_name} onChange={e => setFormData(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Tax ID <span className="required">*</span></label>
                <input className="form-input" placeholder="XX-XXXXXXX" value={formData.tax_id} onChange={e => setFormData(f => ({ ...f, tax_id: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Name <span className="required">*</span></label>
                <input className="form-input" value={formData.contact_name} onChange={e => setFormData(f => ({ ...f, contact_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={formData.contact_email} onChange={e => setFormData(f => ({ ...f, contact_email: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Phone <span className="required">*</span></label>
                <input className="form-input" value={formData.contact_phone} onChange={e => setFormData(f => ({ ...f, contact_phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Business Type <span className="required">*</span></label>
                <select className="form-select" value={formData.business_type} onChange={e => setFormData(f => ({ ...f, business_type: e.target.value as VendorCreate['business_type'] }))}>
                  {BUSINESS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={formData.address_line_1 || ''} onChange={e => setFormData(f => ({ ...f, address_line_1: e.target.value }))} />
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
                <label className="form-label">ZIP Code</label>
                <input className="form-input" value={formData.zip_code || ''} onChange={e => setFormData(f => ({ ...f, zip_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input className="form-input" value={formData.industry || ''} onChange={e => setFormData(f => ({ ...f, industry: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Terms</label>
                <select className="form-select" value={formData.payment_terms || 'NET_30'} onChange={e => setFormData(f => ({ ...f, payment_terms: e.target.value as VendorCreate['payment_terms'] }))}>
                  {PAYMENT_TERMS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Vendor'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Vendor</h2>
              <button className="btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Company Name</label>
                <input className="form-input" value={formData.company_name} onChange={e => setFormData(f => ({ ...f, company_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Name</label>
                <input className="form-input" value={formData.contact_name} onChange={e => setFormData(f => ({ ...f, contact_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact Email</label>
                <input className="form-input" type="email" value={formData.contact_email} onChange={e => setFormData(f => ({ ...f, contact_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="form-input" value={formData.contact_phone} onChange={e => setFormData(f => ({ ...f, contact_phone: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={formData.address_line_1 || ''} onChange={e => setFormData(f => ({ ...f, address_line_1: e.target.value }))} />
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
                <label className="form-label">ZIP Code</label>
                <input className="form-input" value={formData.zip_code || ''} onChange={e => setFormData(f => ({ ...f, zip_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input className="form-input" value={formData.industry || ''} onChange={e => setFormData(f => ({ ...f, industry: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Terms</label>
                <select className="form-select" value={formData.payment_terms || 'NET_30'} onChange={e => setFormData(f => ({ ...f, payment_terms: e.target.value as VendorCreate['payment_terms'] }))}>
                  {PAYMENT_TERMS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}