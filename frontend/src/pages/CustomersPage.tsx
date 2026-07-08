import { useState, useEffect } from 'react'
import type { CustomerResponse, CreateCustomerInput, UpdateCustomerInput } from '../types'
import { create_customer, update_customer } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [formData, setFormData] = useState<CreateCustomerInput>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      // Since there's no list endpoint, we'll start with empty array
      setCustomers([])
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      const customer = await create_customer(formData)
      setCustomers(prev => [...prev, customer])
      setShowCreateModal(false)
      setFormData({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        phone: ''
      })
      setToast('Customer created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return
    
    try {
      setSubmitting(true)
      const updateData: UpdateCustomerInput = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone
      }
      const updated = await update_customer(editingCustomer.id, updateData)
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c))
      setEditingCustomer(null)
      setToast('Customer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setFormData({
      email: customer.email,
      password: '',
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone
    })
  }

  const columns: Column<CustomerResponse>[] = [
    { key: 'email', header: 'Email' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'phone', header: 'Phone' },
    { 
      key: 'created_at', 
      header: 'Created', 
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, customer) => (
        <button
          onClick={() => startEdit(customer)}
          className="btn btn-sm btn-secondary"
        >
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">Manage customer accounts</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Customers</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn"
          >
            Create Customer
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={customers}
            columns={columns}
            loading={loading}
            emptyMessage="No customers found. Create your first customer to get started."
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Customer</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    required
                    minLength={8}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.first_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.last_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingCustomer && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.first_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.last_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setEditingCustomer(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}