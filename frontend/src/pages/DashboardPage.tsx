import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats, get_migration_projects, create_migration_project } from '../api-client'
import type { DashboardStatsResponse, MigrationProjectRequest } from '../types'
import { PROJECT_STATUS_OPTIONS } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<MigrationProjectRequest>({
    name: '',
    description: '',
    target_completion_date: '',
    status: 'planning'
  })

  useEffect(() => {
    loadStats()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadStats = async () => {
    try {
      setLoading(true)
      const data = await get_dashboard_stats()
      setStats(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      await create_migration_project(form)
      setShowCreateModal(false)
      setForm({ name: '', description: '', target_completion_date: '', status: 'planning' })
      setToast('Project created successfully')
      navigate('/projects')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="page-header">
        <div className="loading"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-header">
        <div className="page-title">Dashboard</div>
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <p className="page-subtitle">Track your Angular to React migration progress</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-value">{stats?.total_projects || 0}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-value">{stats?.active_projects || 0}</div>
          <div className="stat-label">Active Projects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-value">{stats?.completed_projects || 0}</div>
          <div className="stat-label">Completed Projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.total_components || 0}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.migrated_components || 0}</div>
          <div className="stat-label">Migrated Components</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.in_progress_components || 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Overall Progress</div>
        </div>
        <div className="card-content">
          <div className="progress-bar">
            <div 
              className={`progress-fill ${
                (stats?.overall_progress || 0) <= 30 ? 'progress-low' :
                (stats?.overall_progress || 0) <= 70 ? 'progress-medium' : 'progress-high'
              }`}
              style={{ width: `${stats?.overall_progress || 0}%` }}
            ></div>
          </div>
          <p style={{ marginTop: '0.5rem', color: 'var(--gray-600)' }}>
            {stats?.overall_progress || 0}% Complete
          </p>
        </div>
      </div>

      <div style={{ marginTop: '2rem' }}>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + New Project
        </button>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Migration Project</h2>
              <button 
                className="modal-close" 
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={e => setForm({...form, description: e.target.value})}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Target Completion Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.target_completion_date}
                      onChange={e => setForm({...form, target_completion_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={e => setForm({...form, status: e.target.value as any})}
                    >
                      {PROJECT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Budget</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      step="0.01"
                      value={form.budget || ''}
                      onChange={e => setForm({...form, budget: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team Size</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={form.team_size || ''}
                      onChange={e => setForm({...form, team_size: e.target.value ? Number(e.target.value) : undefined})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? <div className="loading"></div> : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}