import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_services, get_defects } from '../api-client'
import type { ServiceResponse, DefectResponse } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [defects, setDefects] = useState<DefectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [servicesRes, defectsRes] = await Promise.all([
          get_services({ page_size: 100 }),
          get_defects({ page_size: 100 })
        ])
        setServices(servicesRes.items)
        setDefects(defectsRes.items)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const servicesByStatus = services.reduce((acc, service) => {
    acc[service.status] = (acc[service.status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const defectsByPriority = defects.reduce((acc, defect) => {
    acc[defect.priority] = (acc[defect.priority] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  if (loading) {
    return (
      <div className="loading">
        Loading dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <div className="error">
        {error}
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <p className="page-subtitle">Overview of Java-to-Go migration progress and validation status</p>
      </div>

      <div className="card-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <h3>{services.length}</h3>
          <p>Total Services</p>
        </div>
        
        {Object.entries(servicesByStatus).map(([status, count]) => (
          <div key={status} className="stat-card" onClick={() => navigate(`/services?status=${status}`)}>
            <h3>{count}</h3>
            <p>Services - {status.replace('_', ' ')}</p>
          </div>
        ))}
      </div>

      <div className="card-grid">
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <h3>{defects.length}</h3>
          <p>Total Defects</p>
        </div>

        {Object.entries(defectsByPriority).map(([priority, count]) => (
          <div key={priority} className="stat-card" onClick={() => navigate(`/defects?priority=${priority}`)}>
            <h3>{count}</h3>
            <p>{priority} Priority Defects</p>
          </div>
        ))}

        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <h3>{defects.filter(d => d.status === 'open').length}</h3>
          <p>Open Defects</p>
        </div>

        <div className="stat-card" onClick={() => navigate('/defects?status=overdue')}>
          <h3>{defects.filter(d => d.is_overdue).length}</h3>
          <p>Overdue Defects</p>
        </div>
      </div>

      <div className="card">
        <button className="button primary" onClick={() => navigate('/services')}>
          + Add Service
        </button>
      </div>
    </div>
  )
}