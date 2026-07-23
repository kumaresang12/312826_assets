import { useState, useEffect } from 'react'
import { get_current_member, get_member_claims } from '../api-client'
import DataTable from '../components/DataTable'
import type { MemberResponse, ClaimResponse, ClaimListParams } from '../types'
import { CLAIM_STATUS_OPTIONS } from '../types'

export default function ClaimsPage() {
  const [member, setMember] = useState<MemberResponse | null>(null)
  const [claims, setClaims] = useState<ClaimResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ClaimListParams>({})

  useEffect(() => {
    loadMember()
  }, [])

  useEffect(() => {
    if (member) {
      loadClaims()
    }
  }, [filters, member])

  const loadMember = async () => {
    try {
      const memberData = await get_current_member()
      setMember(memberData)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const loadClaims = async () => {
    if (!member) return
    
    try {
      setLoading(true)
      const response = await get_member_claims(member.id, filters)
      setClaims(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { key: 'claim_number' as keyof ClaimResponse, header: 'Claim Number' },
    { key: 'service_date' as keyof ClaimResponse, header: 'Service Date' },
    { key: 'provider_name' as keyof ClaimResponse, header: 'Provider' },
    { key: 'diagnosis' as keyof ClaimResponse, header: 'Diagnosis' },
    { 
      key: 'total_amount' as keyof ClaimResponse, 
      header: 'Total Amount',
      render: (value: ClaimResponse[keyof ClaimResponse]) => `$${(value as number).toFixed(2)}`
    },
    { 
      key: 'status' as keyof ClaimResponse, 
      header: 'Status',
      render: (value: ClaimResponse[keyof ClaimResponse]) => (
        <span className={`status-pill status-${value}`}>
          {value as string}
        </span>
      )
    },
    { key: 'processed_date' as keyof ClaimResponse, header: 'Processed Date' }
  ]

  if (loading && !member) {
    return <div className="loading">Loading claims...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims History</h1>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Claims</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All</option>
                {CLAIM_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              />
            </div>
          </div>
          
          {loading ? (
            <div className="loading">Loading claims...</div>
          ) : (
            <DataTable data={claims} columns={columns} />
          )}
        </div>
      </div>
    </div>
  )
}