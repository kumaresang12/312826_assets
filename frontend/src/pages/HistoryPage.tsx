import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_calculation_history, delete_calculation, reuse_calculation, export_calculation_history } from '../api-client'
import DataTable from '../components/DataTable'
import type { Calculation, CalculationHistoryParams, Operator } from '../types'
import { OPERATOR_OPTIONS } from '../types'

export default function HistoryPage() {
  const navigate = useNavigate()
  const [calculations, setCalculations] = useState<Calculation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CalculationHistoryParams>({
    page: 1,
    page_size: 20
  })
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadHistory()
  }, [filters])

  const loadHistory = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await get_calculation_history(filters)
      setCalculations(response.calculations)
      setTotalPages(response.total_pages)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this calculation?')) return
    
    setActionLoading(id)
    try {
      await delete_calculation(id)
      setCalculations(calculations.filter(calc => calc.id !== id))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleReuse = async (id: string) => {
    setActionLoading(id)
    try {
      await reuse_calculation(id)
      navigate('/calculator')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleExport = async () => {
    setActionLoading('export')
    try {
      const csv = await export_calculation_history(filters)
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'calculation_history.csv'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns = [
    {
      key: 'created_at' as keyof Calculation,
      header: 'Date',
      render: (value: Calculation[keyof Calculation]) => 
        new Date(String(value)).toLocaleString()
    },
    {
      key: 'operand1' as keyof Calculation,
      header: 'Operand 1',
      render: (value: Calculation[keyof Calculation]) => Number(value).toFixed(2)
    },
    {
      key: 'operator' as keyof Calculation,
      header: 'Operator'
    },
    {
      key: 'operand2' as keyof Calculation,
      header: 'Operand 2',
      render: (value: Calculation[keyof Calculation]) => Number(value).toFixed(2)
    },
    {
      key: 'result' as keyof Calculation,
      header: 'Result',
      render: (value: Calculation[keyof Calculation]) => Number(value).toFixed(2)
    },
    {
      key: 'id' as keyof Calculation,
      header: 'Actions',
      render: (_: Calculation[keyof Calculation], row: Calculation) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleReuse(row.id)}
            disabled={actionLoading === row.id}
          >
            {actionLoading === row.id ? <span className="spinner"></span> : 'Reuse'}
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
            disabled={actionLoading === row.id}
          >
            {actionLoading === row.id ? <span className="spinner"></span> : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculation History</h1>
        <p className="page-subtitle">View and manage your calculation history</p>
      </div>

      {error && <div className="error-state">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Operator</label>
          <select
            className="form-select"
            value={filters.operator || ''}
            onChange={(e) => setFilters({ 
              ...filters, 
              operator: e.target.value ? e.target.value as Operator : undefined,
              page: 1
            })}
          >
            <option value="">All</option>
            {OPERATOR_OPTIONS.map(op => (
              <option key={op} value={op}>{op}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="form-label">From Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ 
              ...filters, 
              date_from: e.target.value || undefined,
              page: 1
            })}
          />
        </div>

        <div className="filter-group">
          <label className="form-label">To Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ 
              ...filters, 
              date_to: e.target.value || undefined,
              page: 1
            })}
          />
        </div>

        <div className="filter-group" style={{ display: 'flex', alignItems: 'end' }}>
          <button
            className="btn btn-success"
            onClick={handleExport}
            disabled={actionLoading === 'export'}
          >
            {actionLoading === 'export' ? <span className="spinner"></span> : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-state">
            <span className="spinner"></span> Loading calculations...
          </div>
        ) : (
          <>
            <DataTable<Calculation> data={calculations} columns={columns} />
            
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setFilters({ ...filters, page: Math.max(1, (filters.page || 1) - 1) })}
                  disabled={filters.page === 1}
                >
                  Previous
                </button>
                
                <div className="pagination-info">
                  Page {filters.page} of {totalPages} ({total} total)
                </div>
                
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setFilters({ ...filters, page: Math.min(totalPages, (filters.page || 1) + 1) })}
                  disabled={filters.page === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}