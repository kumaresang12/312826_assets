import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, update_customer } from '../api-client'
import type { CustomerResponse, CustomerRequest, EmploymentType } from '../types'
import { EMPLOYMENT_TYPE_OPTIONS } from '../types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updating, setUpdating] = useState(false)

  const [editForm, setEditForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    pan_number: '',
    aadhar_number: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    annual_income: undefined,
    employment_type: 'salaried',
    employer_name: ''
  })

  useEffect(() => {
    if (id) {
      loadCustomer(id)
    }
  }, [id])

  const loadCustomer = async (customerId: string) => {
    setLoading(true)
    try {
      const data = await get_customer(customerId)
      setCustomer(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const openEditModal = () => {
    if (!customer) return
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      pan_number: customer.pan_number,
      aadhar_number: customer.aadhar_number || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      annual_income: customer.annual_income,
      employment_type: customer.employment_type || 'salaried',
      employer_name: customer.employer_name || ''
    })
    setShowEditModal(true)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return
    
    setUpdating(true)
    try {
      const updatedCustomer = await update_customer(customer.id, editForm)
      setCustomer(updatedCustomer)
      setShowEditModal(false)
      setToast('Customer updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB')
  }

  const formatCurrency = (amount?: number) => {
    if (!amount) return '-'
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const getBadgeClass = (status: string) => {
    const statusMap: Record<string, string> = {
      active: 'badge-active',
      inactive: 'badge-inactive',
      pending: 'badge-pending',
      verified: 'badge-verified',
      rejected: 'badge-rejected'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="error">Error loading customer: {error}</div>
      </div>
    )
  }

  if (!customer) return null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{customer.first_name} {customer.last_name}</h1>
          <p className="page-subtitle">Customer #{customer.customer_number}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit Customer
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Customer Details</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Personal Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Name:</strong> {customer.first_name} {customer.last_name}
              </div>
              <div>
                <strong>Email:</strong> {customer.email}
              </div>
              <div>
                <strong>Phone:</strong> {customer.phone}
              </div>
              <div>
                <strong>Date of Birth:</strong> {formatDate(customer.date_of_birth)}
              </div>
              <div>
                <strong>PAN Number:</strong> {customer.pan_number}
              </div>
              {customer.aadhar_number && (
                <div>
                  <strong>Aadhar Number:</strong> {customer.aadhar_number}
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Address Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {customer.address && (
                <div>
                  <strong>Address:</strong> {customer.address}
                </div>
              )}
              {customer.city && (
                <div>
                  <strong>City:</strong> {customer.city}
                </div>
              )}
              {customer.state && (
                <div>
                  <strong>State:</strong> {customer.state}
                </div>
              )}
              {customer.pincode && (
                <div>
                  <strong>Pincode:</strong> {customer.pincode}
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Financial Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Annual Income:</strong> {formatCurrency(customer.annual_income)}
              </div>
              <div>
                <strong>Employment Type:</strong> {customer.employment_type?.replace('_', ' ') || '-'}
              </div>
              {customer.employer_name && (
                <div>
                  <strong>Employer:</strong> {customer.employer_name}
                </div>
              )}
              <div>
                <strong>Credit Score:</strong> {customer.credit_score || '-'}
              </div>
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Status Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Status:</strong> <span className={getBadgeClass(customer.status)}>{customer.status}</span>
              </div>
              <div>
                <strong>KYC Status:</strong> <span className={getBadgeClass(customer.kyc_status)}>{customer.kyc_status}</span>
              </div>
              <div>
                <strong>Created:</strong> {formatDate(customer.created_at)}
              </div>
              <div>
                <strong>Updated:</strong> {formatDate(customer.updated_at)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm({...editForm, date_of_birth: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.annual_income || ''}
                    onChange={(e) => setEditForm({...editForm, annual_income: e.target.value ? Number(e.target.value) : undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select
                    className="form-input"
                    value={editForm.employment_type}
                    onChange={(e) => setEditForm({...editForm, employment_type: e.target.value as EmploymentType})}
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.employer_name}
                    onChange={(e) => setEditForm({...editForm, employer_name: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}