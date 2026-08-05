import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, delete_customer, update_customer, list_countries } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { CustomerProfileResponse, CustomerListParams, CustomerStatus, CustomerUpdateRequest, CountryItem } from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';

export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20, total_pages: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [editModal, setEditModal] = useState<CustomerProfileResponse | null>(null);
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async (params: CustomerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
      setPagination({ total: res.total, page: res.page, page_size: res.page_size, total_pages: res.total_pages });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const ctry = await list_countries();
        setCountries(ctry.items);
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, []);

  useEffect(() => {
    loadCustomers(filters);
  }, [filters, loadCustomers]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ ...prev, status: status as CustomerStatus || undefined, page: 1 }));
  };

  const handleCountryFilter = (country: string) => {
    setFilters(prev => ({ ...prev, country: country || undefined, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleView = (customer: CustomerProfileResponse) => {
    navigate(`/customers/${customer.id}`);
  };

  const handleEdit = (customer: CustomerProfileResponse) => {
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      address_line_1: customer.address_line_1 || '',
      city: customer.city || '',
      postal_code: customer.postal_code || '',
      country: customer.country || '',
      status: customer.status
    });
    setEditModal(customer);
  };

  const handleDelete = async (customer: CustomerProfileResponse) => {
    if (!window.confirm(`Delete customer ${customer.first_name} ${customer.last_name}?`)) return;
    try {
      await delete_customer(customer.id);
      setCustomers(prev => prev.filter(c => c.id !== customer.id));
      showToast('Customer deleted successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleSaveEdit = async () => {
    if (!editModal) return;
    setSaving(true);
    try {
      const updated = await update_customer(editModal.id, editForm);
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
      setEditModal(null);
      showToast('Customer updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const getStatusClass = (status: CustomerStatus) => {
    if (status === 'Active') return 'status-active';
    if (status === 'Inactive') return 'status-inactive';
    return 'status-locked';
  };

  const columns: Column<CustomerProfileResponse>[] = [
    { key: 'customer_id', header: 'Customer ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile_number', header: 'Mobile' },
    { key: 'country', header: 'Country', render: (v) => String(v || '-') },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={`status-pill ${getStatusClass(v as CustomerStatus)}`}>{String(v)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (v) => new Date(String(v)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleView(row)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">Manage customer profiles</p>
      </div>
      <div className="card">
        <div className="filters">
          <input
            type="text"
            className="form-input filter-input"
            placeholder="Search by name, email, or ID..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: '150px' }}
            value={filters.status || ''}
            onChange={e => handleStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {CUSTOMER_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ width: '150px' }}
            value={filters.country || ''}
            onChange={e => handleCountryFilter(e.target.value)}
          >
            <option value="">All Countries</option>
            {countries.map(c => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>
        {error && <p className="form-error">{error}</p>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable<CustomerProfileResponse> data={customers} columns={columns} keyField="id" />
            {pagination.total_pages > 1 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {(pagination.page - 1) * pagination.page_size + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total}
                </div>
                <div className="pagination-buttons">
                  <button
                    className="btn btn-sm btn-secondary"
                    disabled={pagination.page === 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-sm btn-secondary"
                    disabled={pagination.page === pagination.total_pages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setEditModal(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.address_line_1 || ''}
                  onChange={e => setEditForm(prev => ({ ...prev, address_line_1: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.city || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.postal_code || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, postal_code: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <select
                    className="form-select"
                    value={editForm.country || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, country: e.target.value }))}
                  >
                    <option value="">Select country</option>
                    {countries.map(c => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm(prev => ({ ...prev, status: e.target.value as CustomerStatus }))}
                  >
                    {CUSTOMER_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}