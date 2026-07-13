import React, { useState, useEffect } from 'react'
import { export_employees, get_departments } from '../api-client'
import type { DepartmentResponse, EmployeeStatus } from '../types'
import { EMPLOYEE_STATUS_OPTIONS } from '../types'

function ExportPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [filters, setFilters] = useState({ department_id: '', status: '' as EmployeeStatus | '' })
  const [toast, setToast] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await get_departments()
        setDepartments(data)
      } catch (e) {
        setToast((e as Error).message)
      }
    }
    loadDepartments()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleExport = async () => {
    setExporting(true)
    try {
      const blob = await export_employees({
        department_id: filters.department_id || undefined,
        status: filters.status || undefined
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'employees.csv'
      a.click()
      URL.revokeObjectURL(url)
      setToast('Export completed successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Employees</h1>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Export Filters</h3>
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department_id}
              onChange={e => setFilters(prev => ({ ...prev, department_id: e.target.value }))}
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as EmployeeStatus | '' }))}
            >
              <option value="">All Statuses</option>
              {EMPLOYEE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ marginTop: '2rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting ? 'Exporting...' : 'Export to CSV'}
          </button>
        </div>
      </div>

      {toast && <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>{toast}</div>}
    </div>
  )
}

export default ExportPage