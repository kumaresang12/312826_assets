import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const loadStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_dashboard_stats()
      setStats(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const getStatusPill = (status: string, type: 'patient' | 'provider' | 'note') => {
    if (type === 'patient') {
      switch (status) {
        case 'active': return <span className="status-pill status-active">Active</span>
        case 'inactive': return <span className="status-pill status-inactive">Inactive</span>
        case 'deceased': return <span className="status-pill status-deceased">Deceased</span>
        default: return <span className="status-pill status-inactive">{status}</span>
      }
    }
    if (type === 'provider') {
      switch (status) {
        case 'active': return <span className="status-pill status-active">Active</span>
        case 'inactive': return <span className="status-pill status-inactive">Inactive</span>
        default: return <span className="status-pill status-inactive">{status}</span>
      }
    }
    if (type === 'note') {
      switch (status) {
        case 'progress': return <span className="status-pill status-progress">Progress</span>
        case 'consultation': return <span className="status-pill status-consultation">Consultation</span>
        case 'discharge': return <span className="status-pill status-discharge">Discharge</span>
        case 'admission': return <span className="status-pill status-admission">Admission</span>
        default: return <span className="status-pill status-progress">{status}</span>
      }
    }
    return <span>{status}</span>
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return (
      <div>
        <div className="error">Error loading dashboard: {error}</div>
        <button className="btn btn-primary" onClick={loadStats}>
          Retry
        </button>
      </div>
    )
  }

  if (!stats) {
    return <div className="loading">No data available</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div
          className="stat-card"
          onClick={() => navigate('/patients')}
        >
          <div className="stat-value">{stats.total_patients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        
        <div
          className="stat-card"
          onClick={() => navigate('/patients?status=active')}
        >
          <div className="stat-value">{stats.active_patients}</div>
          <div className="stat-label">Active Patients</div>
        </div>
        
        <div
          className="stat-card"
          onClick={() => {
            const today = new Date().toISOString().split('T')[0]
            navigate(`/clinical-notes?date_from=${today}&date_to=${today}`)
          }}
        >
          <div className="stat-value">{stats.notes_today}</div>
          <div className="stat-label">Notes Today</div>
        </div>
        
        <div
          className="stat-card"
          onClick={() => navigate('/providers?status=active')}
        >
          <div className="stat-value">{stats.active_providers}</div>
          <div className="stat-label">Active Providers</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Clinical Notes</h3>
          </div>
          <div className="card-content">
            {stats.recent_notes.length === 0 ? (
              <p className="empty-state">No recent notes</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {stats.recent_notes.map((note) => (
                  <div
                    key={note.id}
                    style={{ 
                      padding: '1rem', 
                      border: '1px solid var(--gray-200)', 
                      borderRadius: 'var(--border-radius-sm)',
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(`/clinical-notes/${note.id}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: '500' }}>{note.patient_name}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>{note.provider_name}</div>
                      </div>
                      {getStatusPill(note.note_type, 'note')}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      {formatDate(note.created_at)}
                    </div>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
                      {note.content.length > 100 ? `${note.content.slice(0, 100)}...` : note.content}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Patients</h3>
          </div>
          <div className="card-content">
            {stats.recent_patients.length === 0 ? (
              <p className="empty-state">No recent patients</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {stats.recent_patients.map((patient) => (
                  <div
                    key={patient.id}
                    style={{ 
                      padding: '1rem', 
                      border: '1px solid var(--gray-200)', 
                      borderRadius: 'var(--border-radius-sm)',
                      cursor: 'pointer'
                    }}
                    onClick={() => navigate(`/patients/${patient.id}`)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: '500' }}>{patient.first_name} {patient.last_name}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>MRN: {patient.mrn}</div>
                      </div>
                      {getStatusPill(patient.status, 'patient')}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      Age: {patient.age} • {patient.gender.toUpperCase()}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      Added: {formatDate(patient.created_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}