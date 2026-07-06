import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_patients, get_appointments, get_medical_records } from '../api-client'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalPatients: 0,
    todayAppointments: 0,
    totalMedicalRecords: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const today = new Date().toISOString().split('T')[0]
      
      const [patients, appointments, records] = await Promise.all([
        get_patients({ page_size: 1 }),
        get_appointments({ date_from: today, date_to: today, page_size: 1 }),
        get_medical_records({ page_size: 1 })
      ])

      setStats({
        totalPatients: patients.total,
        todayAppointments: appointments.total,
        totalMedicalRecords: records.total
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>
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
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-value">{stats.totalPatients}</div>
          <div className="stat-label">Total Patients</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/appointments')}>
          <div className="stat-value">{stats.todayAppointments}</div>
          <div className="stat-label">Today's Appointments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/medical-records')}>
          <div className="stat-value">{stats.totalMedicalRecords}</div>
          <div className="stat-label">Total Medical Records</div>
        </div>
      </div>
    </div>
  )
}