import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import type { 
  LabResultResponse, 
  LabResultRequest, 
  LabResultListParams, 
  LabResultStatus,
  PatientResponse
} from '../types'
import { LAB_RESULT_STATUS_OPTIONS } from '../types'
import { 
  get_lab_results, 
  create_lab_result, 
  update_lab_result,
  get_patients
} from '../api-client'

export default function LabResultsPage() {
  const navigate = useNavigate()
  const [labResults, setLabResults] = useState<LabResultResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LabResultListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingLabResult, setEditingLabResult] = useState<LabResultResponse | null>(null)
  const [formData, setFormData] = useState<LabResultRequest>({
    patient_id: '',
    test_type: '',
    test_name: '',
    result_value: null,
    reference_range: null,
    unit: null,
    status: 'pending',
    notes: null,
    specimen_id: null
  })
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: LabResultListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_lab_results(params)
      setLabResults(response.lab_results)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadPatients()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof LabResultListParams, value: string) => {
    if (key === 'test_type') {
      if (debounce) clearTimeout(debounce)
      
      const newDebounce = setTimeout(() => {
        setFilters(prev => ({
          ...prev,
          [key]: value === '' ? undefined : value
        }))
      }, 300)
      
      setDebounce(newDebounce)
    } else {
      setFilters(prev => ({
        ...prev,
        [key]: value === '' || value === 'all' ? undefined : value
      }))
    }
  }

  const openCreateModal = () => {
    setEditingLabResult(null)
    setFormData({
      patient_id: '',
      test_type: '',
      test_name: '',
      result_value: null,
      reference_range: null,
      unit: null,
      status: 'pending',
      notes: null,
      specimen_id: null
    })
    setShowModal(true)
  }

  const openEditModal = (labResult: LabResultResponse) => {
    setEditingLabResult(labResult)
    setFormData({
      patient_id: labResult.patient_id,
      test_type: labResult.test_type,
      test_name: labResult.test_name,
      result_value: labResult.result_value,
      reference_range: labResult.reference_range,
      unit: labResult.unit,
      status: labResult.status,
      notes: labResult.notes,
      specimen_id: labResult.specimen_id
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editingLabResult) {
        const updated = await update_lab_result(editingLabResult.id, formData)
        setLabResults(prev => prev.map(lr => lr.id === updated.id ? updated : lr))
        setToast('Lab result updated successfully')
      } else {
        const created = await create_lab_result(formData)
        setLabResults(prev => [created, ...prev])
        setToast('Lab result created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (labResult: LabResultResponse, status: LabResultStatus) => {
    try {
      const updated = await update_lab_result(labResult.id, { ...labResult, status })
      setLabResults(prev => prev.map(lr => lr.id === updated.id ? updated : lr))
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<LabResultResponse>[] = [
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'test_type', header: 'Test Type' },
    { key: 'test_name', header: 'Test Name' },
    { key: 'result_value', header: 'Result Value' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => updateStatus(row, e.target.value as LabResultStatus)}
        >
          {LAB_RESULT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'completed_at', 
      header: 'Completed At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/lab-results/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Lab Results</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Result
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Patient</label>
              <select className="select" onChange={(e) => handleFilterChange('patient_id', e.target.value)}>
                <option value="">All Patients</option>
                {patients.map(patient => (
                  <option key={patient.id} value={patient.id}>
                    {patient.first_name} {patient.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Test Type</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by test type..."
                onChange={(e) => handleFilterChange('test_type', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="select" onChange={(e) => handleFilterChange('status', e.target.value)}>
                <option value="all">All Statuses</option>
                {LAB_RESULT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={labResults}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No lab results found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingLabResult ? 'Edit Lab Result' : 'Add Lab Result'}
              </h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select
                      className="form-select"
                      value={formData.patient_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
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
                    <label className="form-label">Test Type <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.test_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, test_type: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.test_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, test_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Result Value</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.result_value ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, result_value: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Range</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.reference_range ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, reference_range: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.unit ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as LabResultStatus }))}
                    >
                      {LAB_RESULT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specimen ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.specimen_id ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, specimen_id: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={formData.notes ?? ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save'}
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