import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_employees, get_training_modules, get_onboarding_progress } from '../api-client'
import type { EmployeesListResponse, TrainingModulesListResponse, OnboardingProgressListResponse, OnboardingProgressListParams } from '../types'

export default function DashboardPage() {
  const [employeeStats, setEmployeeStats] = useState<EmployeesListResponse | null>(null)
  const [trainingStats, setTrainingStats] = useState<TrainingModulesListResponse | null>(null)
  const [progressStats, setProgressStats] = useState<OnboardingProgressListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<OnboardingProgressListParams>({})
  const navigate = useNavigate()

  useEffect(() => {
    loadDashboardData()
  }, [filters])

  const loadDashboardData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [employees, modules, progress] = await Promise.all([
        get_employees({ page_size: 100 }),
        get_training_modules({ page_size: 100 }),
        get_onboarding_progress(filters)
      ])
      setEmployeeStats(employees)
      setTrainingStats(modules)
      setProgressStats(progress)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="toast toast-error">Error: {error}</div>
      </div>
    )
  }

  const activeEmployees = employeeStats?.employees.filter(e => e.status === 'active').length || 0
  const activeModules = trainingStats?.modules.filter(m => m.status === 'active').length || 0
  const thirtyDayProgress = progressStats?.progress.filter(p => p.milestone_day === 30).length || 0

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Employee onboarding overview and metrics</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/employees')}>
          <div className="stat-value">{employeeStats?.total || 0}</div>
          <div className="stat-label">Total Employees</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/training')}>
          <div className="stat-value">{trainingStats?.total || 0}</div>
          <div className="stat-label">Training Modules</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees')}>
          <div className="stat-value">{activeEmployees}</div>
          <div className="stat-label">Active Employees</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees')}>
          <div className="stat-value">{thirtyDayProgress}</div>
          <div className="stat-label">30-Day Progress Records</div>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Milestone Filter</label>
            <select 
              className="filter-input"
              value={filters.milestone_day || ''}
              onChange={(e) => setFilters({ 
                ...filters, 
                milestone_day: e.target.value ? Number(e.target.value) as 30 | 60 | 90 : undefined 
              })}
            >
              <option value="">All Milestones</option>
              <option value="30">30 Days</option>
              <option value="60">60 Days</option>
              <option value="90">90 Days</option>
            </select>
          </div>
          <button 
            className="btn btn-secondary"
            onClick={loadDashboardData}
          >
            Refresh
          </button>
        </div>

        {progressStats && (
          <div>
            <h3>Recent Progress Updates</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Milestone</th>
                    <th>Training Rate</th>
                    <th>Engagement</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {progressStats.progress.slice(0, 10).map(progress => (
                    <tr key={progress.id}>
                      <td>{progress.employee_name}</td>
                      <td>{progress.milestone_day} days</td>
                      <td>
                        {progress.training_completion_rate 
                          ? `${Math.round(progress.training_completion_rate * 100)}%`
                          : '-'
                        }
                      </td>
                      <td>
                        {progress.engagement_score 
                          ? `${progress.engagement_score}/10`
                          : '-'
                        }
                      </td>
                      <td>{new Date(progress.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}