import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student, update_student, get_holds, get_payments, get_documents } from '../api-client'
import type { Student, UpdateStudentRequest, Hold, Payment, Document, AdmissionDecision } from '../types'
import { ADMISSION_DECISION_OPTIONS } from '../types'

function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<Student | null>(null)
  const [holds, setHolds] = useState<Hold[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('details')
  const [showEditModal, setShowEditModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  
  const [editForm, setEditForm] = useState<UpdateStudentRequest | null>(null)

  const loadStudent = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_student(id)
      setStudent(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadHolds = async () => {
    if (!id) return
    try {
      const response = await get_holds({ student_id: id })
      setHolds(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadPayments = async () => {
    if (!id) return
    try {
      const response = await get_payments({ student_id: id })
      setPayments(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadDocuments = async () => {
    if (!id) return
    try {
      const response = await get_documents({ student_id: id })
      setDocuments(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadStudent()
  }, [id])

  useEffect(() => {
    if (activeTab === 'holds') loadHolds()
    if (activeTab === 'payments') loadPayments()
    if (activeTab === 'documents') loadDocuments()
  }, [activeTab, id])

  const openEditModal = () => {
    if (!student) return
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
      admission_decision: student.admission_decision || undefined,
      enrollment_deposit_amount: student.enrollment_deposit_amount || 0
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!student || !editForm || !id) return
    
    try {
      const updatedStudent = await update_student(id, editForm)
      setStudent(updatedStudent)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Student updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray'
      case 'in_progress': return 'badge-blue'
      case 'on_hold': return 'badge-red'
      case 'completed': return 'badge-green'
      case 'withdrawn': return 'badge-gray'
      case 'active': return 'badge-red'
      case 'resolved': return 'badge-green'
      case 'escalated': return 'badge-yellow'
      case 'processing': return 'badge-yellow'
      case 'failed': return 'badge-red'
      case 'refunded': return 'badge-orange'
      case 'verified': return 'badge-green'
      case 'rejected': return 'badge-red'
      case 'expired': return 'badge-orange'
      default: return 'badge-gray'
    }
  }

  const getPhaseBadgeClass = (phase: string) => {
    switch (phase) {
      case 'application': return 'badge-gray'
      case 'financial': return 'badge-blue'
      case 'orientation': return 'badge-yellow'
      case 'provisioning': return 'badge-purple'
      case 'completed': return 'badge-green'
      default: return 'badge-gray'
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="card-content">
          <div>Loading student details...</div>
        </div>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="card">
        <div className="card-content">
          <div>Student not found</div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{student.first_name} {student.last_name}</h3>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              ← Back
            </button>
            <button className="btn btn-primary" onClick={openEditModal}>
              Edit
            </button>
          </div>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Details
        </button>
        <button
          className={`tab ${activeTab === 'holds' ? 'active' : ''}`}
          onClick={() => setActiveTab('holds')}
        >
          Holds
        </button>
        <button
          className={`tab ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          Payments
        </button>
        <button
          className={`tab ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          Documents
        </button>
      </div>

      {activeTab === 'details' && (
        <div className="card">
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Student Number</div>
                <div className="detail-value">{student.student_number}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{student.email}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{student.phone || 'Not provided'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Date of Birth</div>
                <div className="detail-value">{student.date_of_birth || 'Not provided'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Current Phase</div>
                <div className="detail-value">
                  <span className={`badge ${getPhaseBadgeClass(student.current_phase)}`}>
                    {student.current_phase}
                  </span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`badge ${getStatusBadgeClass(student.status)}`}>
                    {student.status}
                  </span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Admission Decision</div>
                <div className="detail-value">{student.admission_decision || 'Pending'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Enrollment Deposit</div>
                <div className="detail-value">
                  {student.enrollment_deposit_paid ? '✓ Paid' : '✗ Not Paid'}
                  {student.enrollment_deposit_amount && (
                    <span> (${student.enrollment_deposit_amount})</span>
                  )}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created</div>
                <div className="detail-value">{new Date(student.created_at).toLocaleDateString()}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Last Updated</div>
                <div className="detail-value">{new Date(student.updated_at).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'holds' && (
        <div className="card">
          <div className="card-content">
            {holds.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No holds found</div>
                <p>This student has no active or resolved holds.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holds.map((hold) => (
                      <tr key={hold.id}>
                        <td>{hold.hold_type}</td>
                        <td>{hold.reason}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(hold.status)}`}>
                            {hold.status}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${hold.priority === 1 ? 'badge-red' : hold.priority === 2 ? 'badge-yellow' : 'badge-blue'}`}>
                            {hold.priority}
                          </span>
                        </td>
                        <td>{new Date(hold.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="card">
          <div className="card-content">
            {payments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No payments found</div>
                <p>This student has no payment records.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Payment #</th>
                      <th>Amount</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{payment.payment_number}</td>
                        <td>${payment.amount}</td>
                        <td>{payment.payment_type}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(payment.status)}`}>
                            {payment.status}
                          </span>
                        </td>
                        <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="card">
          <div className="card-content">
            {documents.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No documents found</div>
                <p>This student has no uploaded documents.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Filename</th>
                      <th>Status</th>
                      <th>Verified By</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((document) => (
                      <tr key={document.id}>
                        <td>{document.document_type}</td>
                        <td>{document.filename}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(document.status)}`}>
                            {document.status}
                          </span>
                        </td>
                        <td>{document.verified_by || 'N/A'}</td>
                        <td>{new Date(document.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      className="input"
                      type="text"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      className="input"
                      type="text"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email</label>
                    <input
                      className="input"
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      className="input"
                      type="tel"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      className="input"
                      type="date"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admission Decision</label>
                    <select
                      className="select"
                      value={editForm.admission_decision || ''}
                      onChange={(e) => setEditForm({ ...editForm, admission_decision: e.target.value === '' ? undefined : e.target.value as AdmissionDecision })}
                    >
                      <option value="">Select decision</option>
                      {ADMISSION_DECISION_OPTIONS.map(decision => (
                        <option key={decision} value={decision}>{decision}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Deposit Amount</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.enrollment_deposit_amount || ''}
                      onChange={(e) => setEditForm({ ...editForm, enrollment_deposit_amount: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}
    </>
  )
}

export default StudentDetailPage