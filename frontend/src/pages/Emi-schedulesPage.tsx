import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_emi_schedules } from '../api-client'
import type { EmiScheduleResponse, EmiScheduleListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function EmiSchedulesPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<EmiScheduleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<EmiScheduleListParams>({})
  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await list_emi_schedules(filters)
        setData(res.items || [])
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [filters])
  const columns: Column<EmiScheduleResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'loan_id', header: 'Loan ID' },
    { key: 'total_emis', header: 'Total EMIs' },
    { key: 'emi_amount', header: 'EMI Amount', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/emi-schedules/${row.id}`)}>View</button>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>EMI Schedules</h1>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by loan ID" onChange={e => setFilters({ ...filters, skip: undefined, limit: undefined })} />
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No EMI schedules found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
    </div>
  )
}