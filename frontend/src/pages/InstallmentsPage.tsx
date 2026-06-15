import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_emi_schedule, list_emi_installments } from '../api-client'
import type { EmiScheduleResponse, EmiInstallmentResponse } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function InstallmentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [schedule, setSchedule] = useState<EmiScheduleResponse | null>(null)
  const [installments, setInstallments] = useState<EmiInstallmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [scheduleData, installmentsData] = await Promise.all([
          get_emi_schedule(id),
          list_emi_installments(id)
        ])
        setSchedule(scheduleData)
        setInstallments(installmentsData.items || [])
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const columns: Column<EmiInstallmentResponse>[] = [
    { key: 'installment_number', header: '#' },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'principal_amount', header: 'Principal', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'interest_amount', header: 'Interest', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'total_amount', header: 'Total', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status' }
  ]
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>EMI Schedule Details</h1>
      </div>
      {schedule && (
        <div className="card">
          <p><strong>Loan ID:</strong> {schedule.loan_id}</p>
          <p><strong>EMI Amount:</strong> ₹{schedule.emi_amount.toLocaleString()}</p>
          <p><strong>Total EMIs:</strong> {schedule.total_emis}</p>
        </div>
      )}
      <h2>Installments</h2>
      {installments.length === 0 ? <div className="empty">No installments found.</div> : <DataTable data={installments} columns={columns} />}
    </div>
  )
}