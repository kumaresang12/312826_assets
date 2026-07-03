import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_lab_orders, create_lab_order, update_lab_order, get_patients, get_users } from '../api-client'
import type { LabOrderResponse, LabOrderRequest, LabOrderListParams, PatientResponse, UserResponse } from '../types'
import { LAB_ORDER_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function LabOrdersPage() {
  const [labOrders, setLabOrders] = useState<LabOrderResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<LabOrderListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedLabOrder, setSelectedLabOrder] = useState<LabOrderResponse | null>(null)
  const [createForm, setCreateForm] = useState<LabOrderRequest>({
    patient_id: '',
    test_name: '',
    ordered_by: '',
    priority: 'routine',
    status: 'pending'
  })
  const [editForm, setEditForm] = useState<LabOrderRequest | null>(null)

  const loadData = async (params: LabOrderListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [ordersData, patientsData, usersData] = await Promise.all([
        get_lab_orders(params),
        get_patients(),
        get_users()
      ])
      setLabOrders(ordersData.items)
      setPatients(patientsData.items)
      setUsers(usersData.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newLabOrder = await create_lab_order(createForm)
      setLabOrders([...labOrders, newLabOrder])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        test_name: '',
        ordered_by: '',
        priority: 'routine',
        status: 'pending'
      })
      setToast('Lab order created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedLabOrder || !editForm) return
    try {
      const updatedLabOrder = await update_lab_order(selectedLabOrder.id, editForm)
      setLabOrders(labOrders.map(o => o.id === selectedLabOrder.id ? updatedLabOrder : o))
      setShowEditModal(false)
      setSelectedLabOrder(null)
      setEditForm(null)
      setToast('Lab order updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (labOrder: LabOrderResponse) => {
    setSelectedLabOrder(labOrder)
    setEditForm({
      patient_id: labOrder.patient_id,
      test_name: labOrder.test_name,
      test_code: labOrder.test_code,
      ordered_by: labOrder.ordered_by,
      priority: labOrder.priority,
      clinical_notes: labOrder.clinical_notes,
      collection_date: labOrder.collection_date,
      status: labOrder.status
    })
    setShowEditModal(true)
  }

  const columns: Column<LabOrderResponse>[] = [
    { key: 'order_number', header: 'Order Number' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'test_name', header: 'Test Name' },
    { 
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { 
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'ordering_physician', header: 'Ordered By' },
    { 
      key: 'collection_date',
      header: 'Collection Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Lab Orders</h1>
        <p className="page-description">Manage laboratory test orders and results</p>
      </div>

      <div className="filters">
        <div className="filter-row">
          <div className="filter-group">
            <label className="filter-label">Patient</label>
            <select
              className="filter-select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters({ ...filters, patient_id: e.target.value })}
            >
              <option value="">All Patients</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.first_name} {patient.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All</option>
              {LAB_ORDER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <select
              className="filter-select"
              value={filters.priority || ''}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value as any })}
            >
              <option value="">All</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Lab Order
            </button>
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <DataTable data={labOrders} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Lab Order</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Patient *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.patient_id}
                  onChange={(e) => setCreateForm({ ...createForm, patient_id: e.target.value })}
                >
                  <option value="">Select Patient</option>
                  {patients.map(patient => (
                    <option key={patient.id} value={patient.id}>
                      {patient.first_name} {patient.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.test_name}
                  onChange={(e) => setCreateForm({ ...createForm, test_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Test Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.test_code || ''}
                  onChange={(e) => setCreateForm({ ...createForm, test_code: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ordered By *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.ordered_by}
                  onChange={(e) => setCreateForm({ ...createForm, ordered_by: e.target.value })}
                >
                  <option value="">Select Physician</option>
                  {users.filter(u => u.role === 'physician').map(user => (
                    <option key={user.id} value={user.id}>
                      {user.first_name} {user.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.priority}
                  onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as any })}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Clinical Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.clinical_notes || ''}
                  onChange={(e) => setCreateForm({ ...createForm, clinical_notes: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Lab Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Lab Order</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Test Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={editForm.test_name}
                  onChange={(e) => setEditForm({ ...editForm, test_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority}
                  onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any })}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {LAB_ORDER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Lab Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}