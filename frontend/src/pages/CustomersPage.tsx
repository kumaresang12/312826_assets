import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_customers, update_customer, delete_customer, export_customer_data } from '../api-client'
import type { CustomerResponse, CustomerListParams, CustomerUpdateRequest } from '../types'
import { CUSTOMER_STATUS_OPTIONS, SORT_BY_OPTIONS } from '../types'

export default function CustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({})
  const [loadingAction, setLoadingAction] = useState<string | null>(null)

  const [filters, setFilters] = useState<CustomerListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  })

  const loadCustomers = async (params: CustomerListParams = filters) => {
    setLoading(true)
    try {
      const response = await get_customers(params)
      setCustomers(response.customers)
      setTotalPages(response.total_pages)
      setTotal(response.total)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const handleFilterChange = (key: keyof CustomerListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    loadCustomers(newFilters)
  }

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      street_address: customer.street_address || '',
      city: customer.city || '',
      state_province: customer.state_province || '',
      postal_code: customer.postal_code || '',
      country: customer.country || '',
      date_of_birth: customer.date_of_birth || '',
      company_name: customer.company_name || '',
      job_title: customer.job_title || '',
      status: customer.status
    })
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return

    setLoadingAction('edit')
    try {
      await update_customer(editingCustomer.id, editForm)
      setToast('Customer updated successfully')
      setEditingCustomer(null)
      loadCustomers()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const handleDelete = async (customer: CustomerResponse) => {
    if (!window.confirm(`Delete customer ${customer.first_name} ${customer.last_name}?`)) return

    setLoadingAction(`delete-${customer.id}`)
    try {
      await delete_customer(customer.id)
      setToast('Customer deleted successfully')
      loadCustomers()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const handleExport = async (customer: CustomerResponse) => {
    setLoadingAction(`export-${customer.id}`)
    try {
      const data = await export_customer_data(customer.id, 'json')
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `customer-${customer.customer_id}-export.json`
      a.click()
      URL.revokeObjectURL(url)
      setToast('Customer data exported successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const columns: Column<CustomerResponse>[] = [
    {
      key: 'customer_id',
      header: 'Customer ID',
      render: (value) => <span style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{value}</span>
    },
    {
      key: 'first_name',
      header: 'First Name'
    },
    {
      key: 'last_name',
      header: 'Last Name'
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'phone_number',
      header: 'Phone'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'email_verified',
      header: 'Email Verified',
      render: (value) => (
        <span style={{ color: value ? 'var(--success-color)' : 'var(--text-secondary)' }}>
          {value ? '✓' : '✗'}
        </span>
      )
    },
    {
      key: 'company_name',
      header: 'Company',
      render: (value) => String(value || '-')
    },
    {
      key: 'country',
      header: 'Country',
      render: (value) => String(value || '-')
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, customer) => (
        <div className="data-table-actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => navigate(`/customers/${customer.id}`)}
          >
            View
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(customer)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleExport(customer)}
            disabled={loadingAction === `export-${customer.id}`}
          >
            {loadingAction === `export-${customer.id}` ? '...' : 'Export'}
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(customer)}
            disabled={loadingAction === `delete-${customer.id}`}
          >
            {loadingAction === `delete-${customer.id}` ? '...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">Manage customer accounts and profiles</p>
      </div>

      <div className="filters-section">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Name, email, company..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Email Verified</label>
          <select
            className="form-select"
            value={filters.email_verified === true ? 'true' : filters.email_verified === false ? 'false' : ''}
            onChange={(e) => handleFilterChange('email_verified', e.target.value === '' ? undefined : e.target.value === 'true')}
          >
            <option value="">All</option>
            <option value="true">Verified</option>
            <option value="false">Unverified</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Country</label>
          <select
            className="form-select"
            value={filters.country || ''}
            onChange={(e) => handleFilterChange('country', e.target.value || undefined)}
          >
            <option value="">All</option>
            <option value="US">US</option>
            <option value="CA">CA</option>
            <option value="GB">GB</option>
            <option value="DE">DE</option>
            <option value="FR">FR</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'created_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            {SORT_BY_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Order</label>
          <select
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <div className="form-group">
          <button
            className="btn btn-primary"
            onClick={() => navigate('/send-otp')}
          >
            Add Customer
          </button>
        </div>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found"
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {customers.length} of {total} customers
        </div>
        <div className="pagination-controls">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={!filters.page || filters.page <= 1}
          >
            Previous
          </button>
          <span style={{ padding: '0 1rem', color: 'var(--text-secondary)' }}>
            Page {filters.page || 1} of {totalPages}
          </span>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
            disabled={!filters.page || filters.page >= totalPages}
          >
            Next
          </button>
        </div>
      </div>

      {editingCustomer && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button onClick={() => setEditingCustomer(null)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Street Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.street_address || ''}
                      onChange={(e) => setEditForm({...editForm, street_address: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.city || ''}
                      onChange={(e) => setEditForm({...editForm, city: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State/Province</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.state_province || ''}
                      onChange={(e) => setEditForm({...editForm, state_province: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Postal Code</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.postal_code || ''}
                      onChange={(e) => setEditForm({...editForm, postal_code: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Country</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.country || ''}
                      onChange={(e) => setEditForm({...editForm, country: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm({...editForm, date_of_birth: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.company_name || ''}
                      onChange={(e) => setEditForm({...editForm, company_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.job_title || ''}
                      onChange={(e) => setEditForm({...editForm, job_title: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as 'active' | 'suspended'})}
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingCustomer(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loadingAction === 'edit'}
                >
                  {loadingAction === 'edit' ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
        </div>
      )}
    </div>
  )
}