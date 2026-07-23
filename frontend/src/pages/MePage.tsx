import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_current_member, get_member_coverage, get_member_dependents, get_member_claims, update_member } from '../api-client'
import type { MemberResponse, CoverageResponse, DependentResponse, ClaimResponse, UpdateMemberRequest } from '../types'

export default function MePage() {
  const [member, setMember] = useState<MemberResponse | null>(null)
  const [coverage, setCoverage] = useState<CoverageResponse | null>(null)
  const [dependents, setDependents] = useState<DependentResponse[]>([])
  const [recentClaims, setRecentClaims] = useState<ClaimResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [updateForm, setUpdateForm] = useState<UpdateMemberRequest>({})
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const memberData = await get_current_member()
      setMember(memberData)
      
      const [coverageData, dependentsData, claimsData] = await Promise.allSettled([
        get_member_coverage(memberData.id),
        get_member_dependents(memberData.id),
        get_member_claims(memberData.id, { page_size: 5 })
      ])
      
      if (coverageData.status === 'fulfilled') {
        setCoverage(coverageData.value)
      }
      if (dependentsData.status === 'fulfilled') {
        setDependents(dependentsData.value)
      }
      if (claimsData.status === 'fulfilled') {
        setRecentClaims(claimsData.value.items)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const openEditModal = () => {
    if (!member) return
    setUpdateForm({
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone,
      address: member.address
    })
    setShowEditModal(true)
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!member) return
    
    try {
      const updatedMember = await update_member(member.id, updateForm)
      setMember(updatedMember)
      setShowEditModal(false)
      setToast('Profile updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Member Dashboard</h1>
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="dashboard-card" onClick={() => navigate('/coverage')}>
          <div className="dashboard-card-title">Coverage Status</div>
          <div className="dashboard-card-value">
            {coverage ? 'Active' : 'No Coverage'}
          </div>
        </div>
        
        <div className="dashboard-card" onClick={() => navigate('/dependents')}>
          <div className="dashboard-card-title">Dependents</div>
          <div className="dashboard-card-value">{dependents.length}</div>
        </div>
        
        <div className="dashboard-card" onClick={() => navigate('/claims')}>
          <div className="dashboard-card-title">Recent Claims</div>
          <div className="dashboard-card-value">{recentClaims.length}</div>
        </div>
        
        {coverage && (
          <div className="dashboard-card">
            <div className="dashboard-card-title">Deductible Met</div>
            <div className="dashboard-card-value">
              ${coverage.deductible_met_individual.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Profile Information</h2>
          <button onClick={openEditModal} className="btn btn-primary">
            Edit Profile
          </button>
        </div>
        <div className="card-body">
          {member && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div>
                <strong>Member Number:</strong> {member.member_number}
              </div>
              <div>
                <strong>Name:</strong> {member.first_name} {member.last_name}
              </div>
              <div>
                <strong>Email:</strong> {member.email}
              </div>
              <div>
                <strong>Phone:</strong> {member.phone}
              </div>
              <div>
                <strong>Date of Birth:</strong> {member.date_of_birth}
              </div>
              <div>
                <strong>Status:</strong> 
                <span className={`status-pill status-${member.status}`} style={{ marginLeft: '0.5rem' }}>
                  {member.status}
                </span>
              </div>
              {member.address && (
                <div>
                  <strong>Address:</strong> {member.address}
                </div>
              )}
              {member.enrollment_date && (
                <div>
                  <strong>Enrollment Date:</strong> {member.enrollment_date}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showEditModal && member && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpdateSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.first_name || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, first_name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.last_name || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, last_name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={updateForm.email || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, email: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={updateForm.phone || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, phone: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={updateForm.address || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, address: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}