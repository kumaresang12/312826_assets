import React, { useState, useEffect } from 'react'
import { get_student_applications, get_programs, create_application, update_application, submit_application } from '../api-client'
import DataTable from '../components/DataTable'
import type { ApplicationResponse, ApplicationRequest, ProgramResponse } from '../types'
import { APPLICATION_STATUS_OPTIONS } from '../types'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([])
  const [programs, setPrograms] = useState<ProgramResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null)
  const [form, setForm] = useState<ApplicationRequest>({
    primary_program_id: '',
    secondary_program_id: '',
    personal_statement: '',
    additional_information: ''
  })
  const [filters, setFilters] = useState({ status: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<string | null>(null)

  const loadApplications = async () => {
    setLoading(true)
    try {
      const data = await get_student_applications(filters.status ? { status: filters.status } : {})
      setApplications(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPrograms = async () => {
    try {
      const data = await get_programs()
      setPrograms(data.filter(p => p.is_active))
    } catch (err) {
      console.error('Failed to load programs:', err)
    }
  }

  useEffect(() => {
    loadApplications()
  }, [filters])

  useEffect(() => {
    loadPrograms()
  }, [])

  const handleCreate = () => {
    setEditingApp(null)
    setForm({
      primary_program_id: '',
      secondary_program_id: '',
      personal_statement: '',
      additional_information: ''
    })
    setShowModal(true)
  }

  const handleEdit = (app: ApplicationResponse) => {
    setEditingApp(app)
    setForm({
      primary_program_id: app.primary_program_id,
      secondary_program_id: app.secondary_program_id || '',
      personal_statement: app.personal_statement,
      additional_information: app.additional_information || ''
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const cleanForm = {
        ...form,
        secondary_program_id: form.secondary_program_id || null,
        additional_information: form.additional_information || null
      }
      
      if (editingApp) {
        await update_application(editingApp.id, cleanForm)
        setToast('Application updated successfully')
      } else {
        await create_application(cleanForm)
        setToast('Application created successfully')
      }
      
      setShowModal(false)
      loadApplications()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSubmitApplication = async (id: string) => {
    setSubmitting(id)
    try {
      await submit_application(id)
      setToast('Application submitted successfully')
      loadApplications()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(null)
    }
  }

  const getProgramName = (id: string) => {
    const program = programs.find(p => p.id === id)
    return program?.name || 'Unknown Program'
  }

  const columns = [
    {
      key: 'primary_program_id' as keyof ApplicationResponse,
      header: 'Program',
      render: (value: any) => getProgramName(value)
    },
    {
      key: 'status' as keyof ApplicationResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    {
      key: 'submitted_at' as keyof ApplicationResponse,
      header: 'Submitted',
      render: (value: any) => value ? new Date(value).toLocaleDateString() : 'Not submitted'
    },
    {
      key: 'id' as keyof ApplicationResponse,
      header: 'Actions',
      render: (value: any, row: ApplicationResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.status === 'draft' && (
            <>
              <button className="btn btn-small btn-secondary" onClick={() => handleEdit(row)}>
                Edit
              </button>
              <button 
                className="btn btn-small btn-primary" 
                onClick={() => handleSubmitApplication(row.id)}
                disabled={submitting === row.id}
              >
                {submitting === row.id ? 'Submitting...' : 'Submit'}
              </button>
            </>
          )}
          {row.status !== 'draft' && (
            <button className="btn btn-small btn-secondary" onClick={() => handleEdit(row)}>
              View
            </button>
          )}
        </div>
      )
    }
  ]

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Applications</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + New Application
        </button>
      </div>
      
      {toast && <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>{toast}</div>}
      
      <div className="filters-section">
        <h3>Filters</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {loading ? (
        <div className="loading">Loading applications...</div>
      ) : (
        <DataTable
          data={applications}
          columns={columns}
          emptyMessage="No applications found. Create your first application to get started."
        />
      )}
      
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingApp ? 'Edit Application' : 'New Application'}
              </h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Primary Program *</label>
                <select
                  className="form-select"
                  value={form.primary_program_id}
                  onChange={(e) => setForm({ ...form, primary_program_id: e.target.value })}
                  required
                  disabled={editingApp?.status !== 'draft'}
                >
                  <option value="">Select a program</option>
                  {programs.map(program => (
                    <option key={program.id} value={program.id}>
                      {program.name} ({program.category})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Secondary Program (Optional)</label>
                <select
                  className="form-select"
                  value={form.secondary_program_id || ''}
                  onChange={(e) => setForm({ ...form, secondary_program_id: e.target.value })}
                  disabled={editingApp?.status !== 'draft'}
                >
                  <option value="">Select a program</option>
                  {programs.filter(p => p.id !== form.primary_program_id).map(program => (
                    <option key={program.id} value={program.id}>
                      {program.name} ({program.category})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Personal Statement *</label>
                <textarea
                  className="form-textarea"
                  value={form.personal_statement}
                  onChange={(e) => setForm({ ...form, personal_statement: e.target.value })}
                  maxLength={2000}
                  style={{ minHeight: '120px' }}
                  required
                  disabled={editingApp?.status !== 'draft'}
                />
                <small style={{ color: 'var(--text-secondary)' }}>
                  {form.personal_statement.length}/2000 characters
                </small>
              </div>
              
              <div className="form-group">
                <label className="form-label">Additional Information</label>
                <textarea
                  className="form-textarea"
                  value={form.additional_information || ''}
                  onChange={(e) => setForm({ ...form, additional_information: e.target.value })}
                  maxLength={1000}
                  disabled={editingApp?.status !== 'draft'}
                />
                <small style={{ color: 'var(--text-secondary)' }}>
                  {(form.additional_information || '').length}/1000 characters
                </small>
              </div>
              
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                {(!editingApp || editingApp.status === 'draft') && (
                  <button type="submit" className="btn btn-primary">
                    {editingApp ? 'Update' : 'Create'} Application
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}