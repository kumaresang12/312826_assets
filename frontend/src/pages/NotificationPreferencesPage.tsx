import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_notification_preferences, 
  create_notification_preference, 
  update_notification_preference,
  delete_notification_preference,
  get_students
} from '../api-client'
import type { 
  NotificationPreferenceResponse, 
  NotificationPreferencesListParams, 
  CreateNotificationPreferenceInput,
  StudentResponse,
  NotificationType,
  NotificationChannel,
  NotificationPreferenceRequest
} from '../types'
import { NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_CHANNEL_OPTIONS } from '../types'

export default function NotificationPreferencesPage() {
  const [preferences, setPreferences] = useState<NotificationPreferenceResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedPreference, setSelectedPreference] = useState<NotificationPreferenceResponse | null>(null)
  const [filters, setFilters] = useState<NotificationPreferencesListParams>({})
  const [formData, setFormData] = useState<CreateNotificationPreferenceInput>({
    student_id: '',
    notification_type: 'absence_alert',
    channel: 'email',
    enabled: true
  })

  const loadPreferences = async (params: NotificationPreferencesListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_notification_preferences(params)
      setPreferences(response.preferences)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ page_size: 100 })
      setStudents(response.students)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadPreferences(filters)
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof NotificationPreferencesListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPreference = await create_notification_preference(formData)
      setPreferences(prev => [...prev, newPreference])
      setShowCreateModal(false)
      setFormData({
        student_id: '',
        notification_type: 'absence_alert',
        channel: 'email',
        enabled: true
      })
      setToast('Notification preference created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPreference) return
    
    try {
      const updatedPreference = await update_notification_preference(selectedPreference.id, formData)
      setPreferences(prev => 
        prev.map(p => p.id === selectedPreference.id ? updatedPreference : p)
      )
      setShowEditModal(false)
      setSelectedPreference(null)
      setToast('Notification preference updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (preference: NotificationPreferenceResponse) => {
    setSelectedPreference(preference)
    setFormData({
      student_id: preference.student_id,
      notification_type: preference.notification_type,
      channel: preference.channel,
      enabled: preference.enabled,
      quiet_hours_start: preference.quiet_hours_start || undefined,
      quiet_hours_end: preference.quiet_hours_end || undefined,
      delay_minutes: preference.delay_minutes || undefined
    })
    setShowEditModal(true)
  }

  const handleDelete = async (preference: NotificationPreferenceResponse) => {
    if (!window.confirm('Are you sure you want to delete this notification preference?')) {
      return
    }

    try {
      await delete_notification_preference(preference.id)
      setPreferences(prev => prev.filter(p => p.id !== preference.id))
      setToast('Notification preference deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEnabledToggle = async (preference: NotificationPreferenceResponse) => {
    try {
      const requestData: NotificationPreferenceRequest = {
        student_id: preference.student_id,
        notification_type: preference.notification_type,
        channel: preference.channel,
        enabled: !preference.enabled,
        quiet_hours_start: preference.quiet_hours_start || undefined,
        quiet_hours_end: preference.quiet_hours_end || undefined,
        delay_minutes: preference.delay_minutes || undefined
      }
      const updatedPreference = await update_notification_preference(preference.id, requestData)
      setPreferences(prev => 
        prev.map(p => p.id === preference.id ? updatedPreference : p)
      )
      setToast('Preference updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown Student'
  }

  const columns: Column<NotificationPreferenceResponse>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'notification_type',
      header: 'Notification Type',
      render: (value) => String(value).replace(/_/g, ' ')
    },
    {
      key: 'channel',
      header: 'Channel'
    },
    {
      key: 'enabled',
      header: 'Enabled',
      render: (_, row) => (
        <input
          type="checkbox"
          checked={row.enabled}
          onChange={() => handleEnabledToggle(row)}
        />
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notification Preferences</h1>
        <p className="page-subtitle">Configure notification settings for students</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Notification Settings</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            + Add Preference
          </button>
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">Student</label>
            <select
              className="form-select"
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={preferences}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No notification preferences found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Notification Preference</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({...prev, student_id: e.target.value}))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notification Type *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.notification_type}
                    onChange={(e) => setFormData(prev => ({...prev, notification_type: e.target.value as NotificationType}))}
                  >
                    {NOTIFICATION_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Channel *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.channel}
                    onChange={(e) => setFormData(prev => ({...prev, channel: e.target.value as NotificationChannel}))}
                  >
                    {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.enabled}
                      onChange={(e) => setFormData(prev => ({...prev, enabled: e.target.checked}))}
                    />
                    Enabled
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Quiet Hours Start</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.quiet_hours_start || ''}
                    onChange={(e) => setFormData(prev => ({...prev, quiet_hours_start: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quiet Hours End</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.quiet_hours_end || ''}
                    onChange={(e) => setFormData(prev => ({...prev, quiet_hours_end: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delay (minutes)</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    className="form-input"
                    value={formData.delay_minutes || ''}
                    onChange={(e) => setFormData(prev => ({...prev, delay_minutes: e.target.value ? Number(e.target.value) : undefined}))}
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
                <button type="submit" className="btn btn-primary">
                  Create Preference
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedPreference && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Notification Preference</h3>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({...prev, student_id: e.target.value}))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notification Type *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.notification_type}
                    onChange={(e) => setFormData(prev => ({...prev, notification_type: e.target.value as NotificationType}))}
                  >
                    {NOTIFICATION_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Channel *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.channel}
                    onChange={(e) => setFormData(prev => ({...prev, channel: e.target.value as NotificationChannel}))}
                  >
                    {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.enabled}
                      onChange={(e) => setFormData(prev => ({...prev, enabled: e.target.checked}))}
                    />
                    Enabled
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Quiet Hours Start</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.quiet_hours_start || ''}
                    onChange={(e) => setFormData(prev => ({...prev, quiet_hours_start: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quiet Hours End</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.quiet_hours_end || ''}
                    onChange={(e) => setFormData(prev => ({...prev, quiet_hours_end: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delay (minutes)</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    className="form-input"
                    value={formData.delay_minutes || ''}
                    onChange={(e) => setFormData(prev => ({...prev, delay_minutes: e.target.value ? Number(e.target.value) : undefined}))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Preference
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}