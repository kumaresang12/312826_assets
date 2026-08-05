import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_conversions, get_currencies, delete_conversion } from '../api-client'
import type { Conversion, ConversionListParams, Currency } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function ConversionsPage() {
  const navigate = useNavigate()
  const [conversions, setConversions] = useState<Conversion[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [filters, setFilters] = useState<ConversionListParams>({})

  const loadData = async (params: ConversionListParams) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_conversions({ ...params, page, page_size: pageSize })
      setConversions(data.items)
      setTotal(data.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const data = await get_currencies()
        setCurrencies(data)
      } catch (err) {
        console.error('Failed to load currencies:', err)
      }
    }
    loadCurrencies()
  }, [])

  useEffect(() => {
    loadData(filters)
  }, [filters, page])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this conversion?')) return
    
    try {
      setDeletingId(id)
      await delete_conversion(id)
      setConversions(conversions.filter(c => c.id !== id))
      setToast('Conversion deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeletingId(null)
    }
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatAmount = (amount: number) => {
    return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const columns: Column<Conversion>[] = [
    {
      key: 'created_at',
      header: 'Date',
      render: (value) => formatDateTime(String(value))
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => formatAmount(Number(value))
    },
    {
      key: 'from_currency',
      header: 'From',
      render: (value) => (
        <span className="currency-pill">{String(value)}</span>
      )
    },
    {
      key: 'to_currency',
      header: 'To',
      render: (value) => (
        <span className="currency-pill">{String(value)}</span>
      )
    },
    {
      key: 'converted_amount',
      header: 'Converted Amount',
      render: (value) => formatAmount(Number(value))
    },
    {
      key: 'exchange_rate',
      header: 'Rate',
      render: (value) => Number(value).toFixed(6)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate(`/history/${row.id}`)}
            style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
          >
            View Details
          </button>
          <button
            className="btn btn-danger"
            onClick={() => handleDelete(row.id)}
            disabled={deletingId === row.id}
            style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
          >
            {deletingId === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Conversion History</h1>
        <p className="page-description">View and manage your currency conversion history</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">From Currency</label>
            <select
              className="form-select"
              value={filters.from_currency || ''}
              onChange={(e) => setFilters({ ...filters, from_currency: e.target.value || undefined })}
            >
              <option value="">All currencies</option>
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">To Currency</label>
            <select
              className="form-select"
              value={filters.to_currency || ''}
              onChange={(e) => setFilters({ ...filters, to_currency: e.target.value || undefined })}
            >
              <option value="">All currencies</option>
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="toast error">
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <>
            <DataTable data={conversions} columns={columns} />
            
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                >
                  Previous
                </button>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (page <= 3) {
                    pageNum = i + 1
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = page - 2 + i
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={page === pageNum ? 'active' : ''}
                    >
                      {pageNum}
                    </button>
                  )
                })}
                
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}