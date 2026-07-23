import { useState, useEffect } from 'react'
import { get_current_member, get_member_coverage } from '../api-client'
import type { MemberResponse, CoverageResponse } from '../types'

export default function CoveragePage() {
  const [member, setMember] = useState<MemberResponse | null>(null)
  const [coverage, setCoverage] = useState<CoverageResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const memberData = await get_current_member()
      setMember(memberData)
      
      try {
        const coverageData = await get_member_coverage(memberData.id)
        setCoverage(coverageData)
      } catch (coverageErr) {
        console.warn('No coverage found for member')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading coverage details...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Coverage Details</h1>
      </div>

      {!coverage ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <p>No coverage information available.</p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '2rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Policy Information</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                <div>
                  <strong>Policy Number:</strong> {coverage.policy_number}
                </div>
                <div>
                  <strong>Effective Date:</strong> {coverage.effective_date}
                </div>
                {coverage.termination_date && (
                  <div>
                    <strong>Termination Date:</strong> {coverage.termination_date}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Deductibles</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                <div>
                  <strong>Individual Deductible:</strong> ${coverage.deductible_individual.toFixed(2)}
                </div>
                <div>
                  <strong>Family Deductible:</strong> ${coverage.deductible_family.toFixed(2)}
                </div>
                <div>
                  <strong>Individual Met:</strong> ${coverage.deductible_met_individual.toFixed(2)}
                </div>
                <div>
                  <strong>Family Met:</strong> ${coverage.deductible_met_family.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Out-of-Pocket Maximums</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                <div>
                  <strong>Individual Max:</strong> ${coverage.out_of_pocket_max_individual.toFixed(2)}
                </div>
                <div>
                  <strong>Family Max:</strong> ${coverage.out_of_pocket_max_family.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Copays</h2>
            </div>
            <div className="card-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                <div>
                  <strong>Primary Care:</strong> ${coverage.copay_primary_care.toFixed(2)}
                </div>
                <div>
                  <strong>Specialist:</strong> ${coverage.copay_specialist.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}