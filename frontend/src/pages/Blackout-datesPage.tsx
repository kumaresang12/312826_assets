import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_blackout_dates, create_blackout_date, delete_blackout_date } from '../api-client'
import type { BlackoutDateResponse, BlackoutDateRequest, BlackoutDateListParams } from '../types'

export default function BlackoutDatesPage() {
  const [blackoutDates, setBlackoutDates] = useState<BlackoutDateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<BlackoutDateListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [form, setForm] = useState<BlackoutDateRequest>({
    start_date: '',
    end_date: '',
    reason: '',
    applies_to_all: true
  })
  const [submitting, setSubmitting] = useState(false)

  const loadBlackoutDates = async (params: BlackoutDateListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_blackout_dates(params)
      setBlackoutDates(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBlackoutDates(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof BlackoutDateListParams, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }))
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      await create_blackout_date(form)
      setToast('Blackout date created successfully')
      setShowCreateModal(false)
      setForm({
        start_date: '',
        end_date: '',
        reason: '',
        applies_to_all: true
      })
      loadBlackoutDates(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string, reason: string) => {
    if (!window.confirm(`Are you sure you want to delete the blackout date "${reason}"?`)) return
    try {
      await delete_blackout_date(id)
      setToast('Blackout date deleted successfully')
      loadBlackoutDates(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<BlackoutDateResponse>[] = [
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'reason', header: 'Reason' },
    { 
      key: 'department', 
      header: 'Department',
      render: (value) => value || 'All Departments'
    },
    { key: 'created_by', header: 'Created By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="icon-button"
            onClick={() => handleDelete(row.id, row.reason)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Blackout Dates</h1>
        <p className="page-description">Manage company-wide and department-specific blackout periods</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Year</label>
          <select
            className="select"
            value={filters.year || ''}
            onChange={(e) => handleFilterChange('year', e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">All Years</option>
            {Array.from({ length: 11 }, (_, i) => 2020 + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by department..."
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Blackout
        </button>
      </div>

      <div className="card">
        <DataTable
          data={blackoutDates}
          columns={columns}
          loading={loading}
          emptyMessage="No blackout dates found"
        />
      </div>

      {error && <div className="toast toast-error">{error}</div>}
      {toast && <div className="toast toast-success">{toast}</div>}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Blackout Date</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input
                className="input"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">End Date</label>
              <input
                className="input"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Reason</label>
              <input
                className="input"
                type="text"
                value={form.reason}
                onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="e.g., Year-end closure, Inventory period..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                className="input"
                type="text"
                value={form.department || ''}
                onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Leave blank for all departments"
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={form.applies_to_all}
                  onChange={(e) => setForm(prev => ({ ...prev, applies_to_all: e.target.checked }))}
                />
                Applies to All Departments
              </label>
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleCreate}
                disabled={submitting || !form.start_date || !form.end_date || !form.reason}
              >
                {submitting ? 'Creating...' : 'Create Blackout Date'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}