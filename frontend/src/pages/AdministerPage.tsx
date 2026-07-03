import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_medications, administer_medication, get_users } from '../api-client'
import type { MedicationResponse, MedicationListParams, UserResponse } from '../types'

export default function AdministerPage() {
  const [medications, setMedications] = useState<MedicationResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [administering, setAdministering] = useState<string | null>(null)
  const [showAdministerModal, setShowAdministerModal] = useState(false)
  const [selectedMedication, setSelectedMedication] = useState<MedicationResponse | null>(null)
  const [administerForm, setAdministerForm] = useState({
    administered_by: '',
    barcode: '',
    notes: ''
  })

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const params: MedicationListParams = { status: 'active' }
      const [medsData, usersData] = await Promise.all([
        get_medications(params),
        get_users()
      ])
      setMedications(medsData.items)
      setUsers(usersData.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAdminister = (medication: MedicationResponse) => {
    setSelectedMedication(medication)
    setAdministerForm({
      administered_by: '',
      barcode: '',
      notes: ''
    })
    setShowAdministerModal(true)
  }

  const handleAdministerSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMedication) return
    
    setAdministering(selectedMedication.id)
    try {
      const updatedMedication = await administer_medication(selectedMedication.id, administerForm)
      setMedications(medications.map(m => m.id === selectedMedication.id ? updatedMedication : m))
      setShowAdministerModal(false)
      setSelectedMedication(null)
      setToast('Medication administered successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setAdministering(null)
    }
  }

  const columns: Column<MedicationResponse>[] = [
    { key: 'order_number', header: 'Order Number' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'medication_name', header: 'Medication' },
    { key: 'dosage', header: 'Dosage' },
    { key: 'frequency', header: 'Frequency' },
    { 
      key: 'route',
      header: 'Route',
      render: (value) => String(value).toUpperCase()
    },
    { 
      key: 'last_administered',
      header: 'Last Administered',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-success" 
          onClick={() => handleAdminister(row)}
          disabled={administering === row.id}
        >
          {administering === row.id ? 'Processing...' : 'Administer'}
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medication Administration</h1>
        <p className="page-description">Record medication administration with barcode verification</p>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading active medications...</div>
      ) : (
        <DataTable data={medications} columns={columns} />
      )}

      {showAdministerModal && selectedMedication && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Administer Medication</h2>
              <button className="close-btn" onClick={() => setShowAdministerModal(false)}>×</button>
            </div>
            <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--background)', borderRadius: '4px' }}>
              <strong>{selectedMedication.medication_name}</strong> - {selectedMedication.dosage}<br />
              Patient: {selectedMedication.patient_name}<br />
              Route: {selectedMedication.route.toUpperCase()}
            </div>
            <form onSubmit={handleAdministerSubmit}>
              <div className="form-group">
                <label className="form-label">Administered By *</label>
                <select
                  className="form-select"
                  required
                  value={administerForm.administered_by}
                  onChange={(e) => setAdministerForm({ ...administerForm, administered_by: e.target.value })}
                >
                  <option value="">Select Staff Member</option>
                  {users.filter(u => u.role === 'nurse' || u.role === 'physician').map(user => (
                    <option key={user.id} value={user.id}>
                      {user.first_name} {user.last_name} ({user.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Barcode *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="Scan or enter medication barcode"
                  value={administerForm.barcode}
                  onChange={(e) => setAdministerForm({ ...administerForm, barcode: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  placeholder="Optional administration notes"
                  value={administerForm.notes}
                  onChange={(e) => setAdministerForm({ ...administerForm, notes: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdministerModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={administering !== null}>
                  {administering ? 'Recording...' : 'Record Administration'}
                </button>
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