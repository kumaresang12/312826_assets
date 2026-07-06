import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, export_customer_data, update_customer, delete_customer } from '../api-client'
import type { CustomerResponse, CustomerUpdateRequest } from '../types'

export default function ExportPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({})
  const [loadingAction, setLoadingAction] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      navigate('/customers')
      return
    }

    const loadCustomer = async () => {
      try {
        const response = await get_customer(id)
        setCustomer(response)
      } catch (error) {
        setToast((error as Error).message)
        setTimeout(() => navigate('/customers'), 3000)
      } finally {
        setLoading(false)
      }
    }

    loadCustomer()
  }, [id, navigate])

  const handleEdit = () => {
    if (!customer) return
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
    if (!customer) return

    setLoadingAction('edit')
    try {
      const updated = await update_customer(customer.id, editForm)
      setCustomer(updated)
      setEditingCustomer(null)
      setToast('Customer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const handleExport = async (format: 'json' | 'csv') => {
    if (!customer) return

    setLoadingAction(`export-${format}`)
    try {
      const data = await export_customer_data(customer.id, format)
      const blob = new Blob([JSON.stringify(data, null, 2)], { 
        type: format === 'json' ? 'application/json' : 'text/csv' 
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `customer-${customer.customer_id}-export.${format}`
      a.click()
      URL.revokeObjectURL(url)
      setToast(`Customer data exported as ${format.toUpperCase()}`)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  const handleDelete = async () => {
    if (!customer) return
    if (!window.confirm(`Delete customer ${customer.first_name} ${customer.last_name}? This action cannot be undone.`)) return

    setLoadingAction('delete')
    try {
      await delete_customer(customer.id)
      setToast('Customer deleted successfully')
      setTimeout(() => navigate('/customers'), 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoadingAction(null)
    }
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="skeleton" style={{ height: '2rem', width: '200px', marginBottom: '0.5rem' }}></div>
          <div className="skeleton" style={{ height: '1rem', width: '300px' }}></div>
        </div>
        <div className="card">
          <div className="card-content">
            <div className="skeleton" style={{ height: '1rem', width: '100%', marginBottom: '1rem' }}></div>
            <div className="skeleton" style={{ height: '1rem', width: '80%', marginBottom: '1rem' }}></div>
            <div className="skeleton" style={{ height: '1rem', width: '60%' }}></div>
          </div>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Customer Not Found</h1>
        </div>
        <div className="card">
          <div className="card-content">
            <p>The requested customer could not be found.</p>
            <button className="btn btn-primary" onClick={() => navigate('/customers')}>
              Back to Customers
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Details</h1>
        <p className="page-subtitle">
          {customer.first_name} {customer.last_name} - ID: {customer.customer_id}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/customers')}>
          ← Back to Customers
        </button>
        <button className="btn btn-primary" onClick={handleEdit}>
          Edit Customer
        </button>
        <button 
          className="btn btn-secondary" 
          onClick={() => handleExport('json')}
          disabled={loadingAction === 'export-json'}
        >
          {loadingAction === 'export-json' ? 'Exporting...' : 'Export JSON'}
        </button>
        <button 
          className="btn btn-secondary" 
          onClick={() => handleExport('csv')}
          disabled={loadingAction === 'export-csv'}
        >
          {loadingAction === 'export-csv' ? 'Exporting...' : 'Export CSV'}
        </button>
        <button 
          className="btn btn-danger" 
          onClick={handleDelete}
          disabled={loadingAction === 'delete'}
        >
          {loadingAction === 'delete' ? 'Deleting...' : 'Delete Account'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Personal Information</h3>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <strong>Name:</strong> {customer.first_name} {customer.last_name}
              </div>
              <div>
                <strong>Email:</strong> {customer.email}
                <span style={{ marginLeft: '0.5rem', color: customer.email_verified ? 'var(--success-color)' : 'var(--text-secondary)' }}>
                  {customer.email_verified ? '✓ Verified' : '✗ Unverified'}
                </span>
              </div>
              <div>
                <strong>Phone:</strong> {customer.phone_number}
              </div>
              <div>
                <strong>Date of Birth:</strong> {customer.date_of_birth || '-'}
              </div>
              <div>
                <strong>Status:</strong>
                <span className={`status-pill status-${customer.status}`} style={{ marginLeft: '0.5rem' }}>
                  {customer.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Address & Company</h3>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <strong>Address:</strong><br />
                {customer.street_address && (
                  <>
                    {customer.street_address}<br />
                    {customer.city && `${customer.city}, `}
                    {customer.state_province} {customer.postal_code}<br />
                    {customer.country}
                  </>
                )}
                {!customer.street_address && '-'}
              </div>
              <div>
                <strong>Company:</strong> {customer.company_name || '-'}
              </div>
              <div>
                <strong>Job Title:</strong> {customer.job_title || '-'}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Account Information</h3>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <strong>Customer ID:</strong> 
                <span style={{ fontFamily: 'monospace', marginLeft: '0.5rem' }}>
                  {customer.customer_id}
                </span>
              </div>
              <div>
                <strong>Internal ID:</strong>
                <span style={{ fontFamily: 'monospace', marginLeft: '0.5rem', fontSize: '0.75rem' }}>
                  {customer.id}
                </span>
              </div>
              <div>
                <strong>Created:</strong> {new Date(customer.created_at).toLocaleString()}
              </div>
              <div>
                <strong>Updated:</strong> {new Date(customer.updated_at).toLocaleString()}
              </div>
              {customer.email_verified_at && (
                <div>
                  <strong>Email Verified:</strong> {new Date(customer.email_verified_at).toLocaleString()}
                </div>
              )}
            </div>
          </div>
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