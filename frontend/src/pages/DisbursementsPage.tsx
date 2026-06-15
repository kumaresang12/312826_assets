import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_disbursements } from '../api-client'
import type { DisbursementResponse, DisbursementListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function DisbursementsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DisbursementResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DisbursementListParams>({})
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await list_disbursements(filters)
        setData(res.items || [])
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [filters])
  const columns: Column<DisbursementResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'loan_application_id', header: 'Loan Application ID' },
    { key: 'amount', header: 'Amount', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status' },
    { key: 'disbursement_date', header: 'Disbursed At', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/disbursements/${row.id}`)}>View</button>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Disbursements</h1>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by loan application ID" onChange={e => setFilters({ ...filters, loan_application_id: e.target.value || undefined })} />
        <select onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as DisbursementListParams['status'] })}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="reversed">Reversed</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No disbursements found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
    </div>
  )
}