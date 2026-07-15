import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_doctors } from '../api-client'
import type { DoctorResponse } from '../types'

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [specialization, setSpecialization] = useState('')

  const loadDoctors = async () => {
    try {
      setLoading(true)
      const params = specialization ? { specialization } : {}
      const response = await get_doctors(params)
      setDoctors(response)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDoctors()
  }, [specialization])

  const columns = [
    { key: 'first_name' as keyof DoctorResponse, header: 'First Name' },
    { key: 'last_name' as keyof DoctorResponse, header: 'Last Name' },
    { key: 'specialization' as keyof DoctorResponse, header: 'Specialization' },
    { key: 'phone' as keyof DoctorResponse, header: 'Phone' },
    { key: 'email' as keyof DoctorResponse, header: 'Email' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Doctors</h1>
        <p className="page-subtitle">View doctor information and specializations</p>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Specialization</label>
            <input
              type="text"
              className="input"
              placeholder="Filter by specialization..."
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
          </div>
        </div>

        <DataTable
          data={doctors}
          columns={columns}
          loading={loading}
          emptyMessage="No doctors found"
        />
      </div>
    </div>
  )
}