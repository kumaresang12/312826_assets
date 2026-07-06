import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  SellerResponse, 
  SellerRequest, 
  SellerListParams, 
  SellerStatus,
  VerificationStatus,
  BusinessType,
  SELLER_STATUS_OPTIONS,
  VERIFICATION_STATUS_OPTIONS,
  BUSINESS_TYPE_OPTIONS
} from '../types';
import { 
  get_sellers, 
  create_seller, 
  update_seller 
} from '../api-client';

export default function SellersPage() {
  const [sellers, setSellers] = useState<SellerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSeller, setEditingSeller] = useState<SellerResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SellerListParams>({});
  const [form, setForm] = useState<SellerRequest>({
    business_name: '',
    contact_email: '',
    contact_phone: '',
    business_type: 'individual',
    tax_id: '',
    address: '',
    commission_rate: 0.15,
    status: 'pending'
  });
  const [statusDropdowns, setStatusDropdowns] = useState<Record<string, boolean>>({});
  const [verificationDropdowns, setVerificationDropdowns] = useState<Record<string, boolean>>({});

  const loadSellers = async (params: SellerListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_sellers(params);
      setSellers(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSellers(filters);
  }, [filters]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSeller) {
        const updated = await update_seller(editingSeller.id, form);
        setSellers(sellers.map(s => s.id === updated.id ? updated : s));
        setToast('Seller updated successfully');
      } else {
        const created = await create_seller(form);
        setSellers([...sellers, created]);
        setToast('Seller created successfully');
      }
      setShowModal(false);
      setEditingSeller(null);
      setForm({
        business_name: '',
        contact_email: '',
        contact_phone: '',
        business_type: 'individual',
        tax_id: '',
        address: '',
        commission_rate: 0.15,
        status: 'pending'
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (seller: SellerResponse) => {
    setEditingSeller(seller);
    setForm({
      business_name: seller.business_name,
      contact_email: seller.contact_email,
      contact_phone: seller.contact_phone || '',
      business_type: seller.business_type,
      tax_id: seller.tax_id || '',
      address: seller.address || '',
      commission_rate: seller.commission_rate,
      status: seller.status
    });
    setShowModal(true);
  };

  const handleStatusChange = async (seller: SellerResponse, newStatus: SellerStatus) => {
    try {
      const updated = await update_seller(seller.id, { ...seller, status: newStatus });
      setSellers(sellers.map(s => s.id === updated.id ? updated : s));
      setStatusDropdowns({});
      setToast('Status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleVerificationChange = async (seller: SellerResponse, newStatus: VerificationStatus) => {
    try {
      const updated = await update_seller(seller.id, { ...seller });
      setSellers(sellers.map(s => s.id === updated.id ? { ...updated, verification_status: newStatus } : s));
      setVerificationDropdowns({});
      setToast('Verification status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<SellerResponse>[] = [
    { key: 'business_name', header: 'Business Name' },
    { key: 'contact_email', header: 'Email' },
    { key: 'business_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${value}`}
            onClick={() => setStatusDropdowns({ 
              ...statusDropdowns, 
              [row.id]: !statusDropdowns[row.id] 
            })}
          >
            {String(value)}
          </button>
          {statusDropdowns[row.id] && (
            <div className="dropdown-menu">
              {SELLER_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusChange(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'verification_status',
      header: 'Verification',
      render: (value, row) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${value}`}
            onClick={() => setVerificationDropdowns({ 
              ...verificationDropdowns, 
              [row.id]: !verificationDropdowns[row.id] 
            })}
          >
            {String(value)}
          </button>
          {verificationDropdowns[row.id] && (
            <div className="dropdown-menu">
              {VERIFICATION_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleVerificationChange(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { 
      key: 'commission_rate', 
      header: 'Commission',
      render: (value) => `${(Number(value) * 100).toFixed(1)}%`
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sellers</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Seller
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search sellers..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as SellerStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {SELLER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Verification Status</label>
          <select
            className="form-select"
            value={filters.verification_status || ''}
            onChange={(e) => setFilters({ ...filters, verification_status: e.target.value as VerificationStatus || undefined })}
          >
            <option value="">All Verification Statuses</option>
            {VERIFICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={sellers} 
        columns={columns} 
        loading={loading}
        emptyMessage="No sellers found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingSeller ? 'Edit Seller' : 'Create Seller'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingSeller(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Business Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.business_name}
                      onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={form.contact_email}
                      onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={form.contact_phone}
                      onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business Type *</label>
                    <select
                      className="form-select"
                      required
                      value={form.business_type}
                      onChange={(e) => setForm({ ...form, business_type: e.target.value as BusinessType })}
                    >
                      {BUSINESS_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tax ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.tax_id}
                      onChange={(e) => setForm({ ...form, tax_id: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Commission Rate *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      className="form-input"
                      required
                      value={form.commission_rate}
                      onChange={(e) => setForm({ ...form, commission_rate: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as SellerStatus })}
                    >
                      {SELLER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingSeller(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSeller ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}