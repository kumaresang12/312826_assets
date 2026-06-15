import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_loans } from '../api-client'
import type { LoanResponse, LoanListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function LoansPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LoanListParams>({})
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await list_loans(filters)
        setData(res.items || [])
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [filters])
  const columns: Column<LoanResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'customer_id', header: 'Customer ID' },
    { key: 'loan_amount', header: 'Amount', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'interest_rate', header: 'Rate', render: v => `${v}%` },
    { key: 'status', header: 'Status' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/loans/${row.id}`)}>View</button>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Loans</h1>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by customer ID" onChange={e => setFilters({ ...filters, customer_id: e.target.value || undefined })} />
        <select onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as LoanListParams['status'] })}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="closed">Closed</option>
          <option value="defaulted">Defaulted</option>
          <option value="written_off">Written Off</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No loans found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
    </div>
  )
}