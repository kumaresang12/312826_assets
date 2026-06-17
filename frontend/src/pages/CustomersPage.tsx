import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerStatus, EmploymentStatus } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const CustomersPage = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState<CustomerResponse | null>(null);
  const [formData, setFormData] = useState<CustomerCreate>({
    full_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '',
    annual_income: 0, employment_status: 'employed'
  });
  const [editFormData, setEditFormData] = useState<CustomerUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_customers({ ...params, page, page_size: 20 });
      setCustomers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value as CustomerStatus | '' }));
    setPage(1);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_customer(formData);
      setToast({ message: 'Customer created successfully', type: 'success' });
      setShowCreateModal(false);
      setFormData({ full_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '', annual_income: 0, employment_status: 'employed' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = (customer: CustomerResponse) => {
    setEditCustomer(customer);
    setEditFormData({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      address_line1: customer.address_line1 || '',
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      zip_code: customer.zip_code || '',
      annual_income: customer.annual_income,
      employment_status: customer.employment_status,
      employer_name: customer.employer_name || '',
      status: customer.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editCustomer) return;
    setSubmitting(true);
    try {
      await update_customer(editCustomer.id, editFormData);
      setToast({ message: 'Customer updated successfully', type: 'success' });
      setShowEditModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      setToast({ message: 'Customer deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const statusPill = (status: CustomerStatus) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_status', header: 'Employment', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'annual_income', header: 'Annual Income', render: (v) => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(v as CustomerStatus) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Customers ({total})</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Customer</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" type="text" placeholder="Search by name or email..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => handleStatusFilter(e.target.value)}>
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <>
          <DataTable
            data={customers}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" title="View" onClick={() => navigate(`/customers/${row.id}`)}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </button>
                <button className="btn btn-icon btn-sm" title="Edit" onClick={() => openEdit(row)}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button className="btn btn-icon btn-sm" title="Delete" onClick={() => handleDelete(row.id)}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Customer</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input className="form-input" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="form-input" type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN Last 4 <span className="required">*</span></label>
                  <input className="form-input" maxLength={4} value={formData.ssn_last_four} onChange={(e) => setFormData({ ...formData, ssn_last_four: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={formData.address_line1 || ''} onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={formData.address_line2 || ''} onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={formData.city || ''} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={formData.state || ''} onChange={(e) => setFormData({ ...formData, state: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Zip Code</label>
                <input className="form-input" value={formData.zip_code || ''} onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Income <span className="required">*</span></label>
                  <input className="form-input" type="number" value={formData.annual_income} onChange={(e) => setFormData({ ...formData, annual_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status <span className="required">*</span></label>
                  <select className="form-input" value={formData.employment_status} onChange={(e) => setFormData({ ...formData, employment_status: e.target.value as EmploymentStatus })}>
                    {EMPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Employer Name</label>
                <input className="form-input" value={formData.employer_name || ''} onChange={(e) => setFormData({ ...formData, employer_name: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input className="form-input" value={editFormData.full_name || ''} onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input className="form-input" value={editFormData.address_line1 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line1: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input className="form-input" value={editFormData.address_line2 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line2: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={editFormData.city || ''} onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={editFormData.state || ''} onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Zip Code</label>
                <input className="form-input" value={editFormData.zip_code || ''} onChange={(e) => setEditFormData({ ...editFormData, zip_code: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Income <span className="required">*</span></label>
                  <input className="form-input" type="number" value={editFormData.annual_income || 0} onChange={(e) => setEditFormData({ ...editFormData, annual_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status <span className="required">*</span></label>
                  <select className="form-input" value={editFormData.employment_status || ''} onChange={(e) => setEditFormData({ ...editFormData, employment_status: e.target.value as EmploymentStatus })}>
                    {EMPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Employer Name</label>
                <input className="form-input" value={editFormData.employer_name || ''} onChange={(e) => setEditFormData({ ...editFormData, employer_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editFormData.status || ''} onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as CustomerStatus })}>
                  {CUSTOMER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default CustomersPage;