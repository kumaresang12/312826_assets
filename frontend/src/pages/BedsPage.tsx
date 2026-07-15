import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_beds } from '../api-client'
import type { BedResponse } from '../types'
import { BED_STATUS_OPTIONS } from '../types'

export default function BedsPage() {
  const [beds, setBeds] = useState<BedResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [wardFilter, setWardFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const loadBeds = async () => {
    try {
      setLoading(true)
      const params: { ward?: string; status?: string } = {}
      if (wardFilter) params.ward = wardFilter
      if (statusFilter) params.status = statusFilter
      
      const response = await get_beds(params)
      setBeds(response)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBeds()
  }, [wardFilter, statusFilter])

  const columns = [
    { key: 'bed_number' as keyof BedResponse, header: 'Bed Number' },
    { key: 'ward' as keyof BedResponse, header: 'Ward' },
    { key: 'room_number' as keyof BedResponse, header: 'Room' },
    { 
      key: 'bed_type' as keyof BedResponse, 
      header: 'Type',
      render: (value: BedResponse[keyof BedResponse]) => 
        String(value).replace('_', ' ').charAt(0).toUpperCase() + String(value).replace('_', ' ').slice(1)
    },
    { 
      key: 'status' as keyof BedResponse, 
      header: 'Status',
      render: (value: BedResponse[keyof BedResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      )
    },
    { key: 'patient_name' as keyof BedResponse, header: 'Patient', render: (value: BedResponse[keyof BedResponse]) => String(value || 'N/A') }
  ]

  const uniqueWards = [...new Set(beds.map(b => b.ward))].sort()

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Beds</h1>
        <p className="page-subtitle">Monitor bed availability and occupancy</p>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Ward</label>
            <select
              className="select"
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
            >
              <option value="">All Wards</option>
              {uniqueWards.map(ward => (
                <option key={ward} value={ward}>
                  {ward}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All</option>
              {BED_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={beds}
          columns={columns}
          loading={loading}
          emptyMessage="No beds found"
        />
      </div>
    </div>
  )
}