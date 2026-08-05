import { useState, useEffect } from 'react'
import { get_currencies } from '../api-client'
import type { Currency, CurrencyParams } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CurrencyParams>({})

  const loadData = async (params: CurrencyParams) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_currencies(params)
      setCurrencies(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const columns: Column<Currency>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'symbol', header: 'Symbol' },
    {
      key: 'flag_url',
      header: 'Flag',
      render: (value, row) => 
        value ? (
          <img src={String(value)} alt={row.code} className="flag-icon" />
        ) : (
          <span>—</span>
        )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currencies</h1>
        <p className="page-description">Browse supported currencies</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by code or name"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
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
          <DataTable data={currencies} columns={columns} />
        )}
      </div>
    </div>
  )
}