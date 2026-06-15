import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, get_customer_kyc, submit_customer_kyc, list_loan_applications, list_loans } from '../api-client'
import type { CustomerResponse, KycResponse, KycCreate, LoanApplicationResponse, LoanResponse } from '../types'
export default function KycPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)
  const [kyc, setKyc] = useState<KycResponse | null>(null)
  const [apps, setApps] = useState<LoanApplicationResponse[]>([])
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showKycModal, setShowKycModal] = useState(false)
  const [kycForm, setKycForm] = useState<KycCreate>({ pan_number: '', aadhaar_number: '' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ profile: true, kyc: true, applications: false, loans: false })
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const c = await get_customer(id)
        setCustomer(c)
        try { const k = await get_customer_kyc(id); setKyc(k) } catch { setKyc(null) }
        const [a, l] = await Promise.all([list_loan_applications({ customer_id: id }), list_loans({ customer_id: id })])
        setApps(a.items)
        setLoans(l.items)
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleSubmitKyc = async () => {
    if (!id) return
    setSaving(true)
    try {
      const res = await submit_customer_kyc(id, kycForm)
      setKyc(res)
      setShowKycModal(false)
      setToast({ msg: 'KYC submitted', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN')
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const toggle = (key: string) => setOpenSections(s => ({ ...s, [key]: !s[key] }))
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!customer) return <div className="empty-state"><p className="empty-state-text">Customer not found</p></div>
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/customers')}>← Back to Customers</a>
      <div className="page-header">
        <h1 className="page-title">{customer.full_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {!kyc && <button className="btn btn-primary" onClick={() => setShowKycModal(true)}>Submit KYC</button>}
          {kyc && kyc.verification_status === 'pending' && <button className="btn btn-secondary" onClick={() => navigate(`/customers/${id}/kyc/verify`)}>Verify KYC</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="section-header" onClick={() => toggle('profile')}>
            <span className="section-title">Profile Details</span>
            <span className={`section-toggle ${openSections.profile ? 'open' : ''}`}>▼</span>
          </div>
          {openSections.profile && (
            <div className="section-body">
              <div className="detail-row"><span className="detail-label">Customer #</span><span className="detail-value">{customer.customer_number}</span></div>
              <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{customer.email}</span></div>
              <div className="detail-row"><span className="detail-label">Mobile</span><span className="detail-value">{customer.mobile_number_masked}</span></div>
              <div className="detail-row"><span className="detail-label">DOB</span><span className="detail-value">{formatDate(customer.date_of_birth)}</span></div>
              <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{customer.gender || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Employment</span><span className="detail-value">{customer.employment_type?.replace('_', ' ') || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{customer.employer_name || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Monthly Income</span><span className="detail-value currency">{customer.monthly_income ? formatCurrency(customer.monthly_income) : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${customer.status === 'active' ? 'green' : customer.status === 'blocked' ? 'red' : 'gray'}`}>{customer.status}</span></span></div>
            </div>
          )}
        </div>
        <div className="detail-section">
          <div className="section-header" onClick={() => toggle('kyc')}>
            <span className="section-title">KYC Information</span>
            <span className={`section-toggle ${openSections.kyc ? 'open' : ''}`}>▼</span>
          </div>
          {openSections.kyc && (
            <div className="section-body">
              {kyc ? (
                <>
                  <div className="detail-row"><span className="detail-label">PAN</span><span className="detail-value">{kyc.pan_number_masked}</span></div>
                  <div className="detail-row"><span className="detail-label">Aadhaar</span><span className="detail-value">{kyc.aadhaar_number_masked}</span></div>
                  <div className="detail-row"><span className="detail-label">PAN Verified</span><span className="detail-value">{kyc.pan_verified ? '✅' : '❌'}</span></div>
                  <div className="detail-row"><span className="detail-label">Aadhaar Verified</span><span className="detail-value">{kyc.aadhaar_verified ? '✅' : '❌'}</span></div>
                  <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${kyc.verification_status === 'verified' ? 'green' : kyc.verification_status === 'rejected' ? 'red' : 'yellow'}`}>{kyc.verification_status}</span></span></div>
                  {kyc.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{kyc.rejection_reason}</span></div>}
                </>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>No KYC submitted</p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="detail-section" style={{ marginTop: '1.5rem' }}>
        <div className="section-header" onClick={() => toggle('applications')}>
          <span className="section-title">Loan Applications ({apps.length})</span>
          <span className={`section-toggle ${openSections.applications ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.applications && (
          <div className="section-body">
            {apps.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No applications</p> : (
              <table className="data-table">
                <thead><tr><th>App #</th><th>Amount</th><th>Status</th><th>Date</th><th></th></tr></thead>
                <tbody>
                  {apps.map(a => (
                    <tr key={a.id}>
                      <td>{a.application_number}</td>
                      <td className="currency">{formatCurrency(a.requested_amount)}</td>
                      <td><span className={`pill pill-${a.status === 'approved' ? 'green' : a.status === 'rejected' ? 'red' : 'yellow'}`}>{a.status}</span></td>
                      <td>{formatDate(a.created_at)}</td>
                      <td><button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${a.id}`)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      <div className="detail-section" style={{ marginTop: '1.5rem' }}>
        <div className="section-header" onClick={() => toggle('loans')}>
          <span className="section-title">Active Loans ({loans.length})</span>
          <span className={`section-toggle ${openSections.loans ? 'open' : ''}`}>▼</span>
        </div>
        {openSections.loans && (
          <div className="section-body">
            {loans.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No loans</p> : (
              <table className="data-table">
                <thead><tr><th>Loan #</th><th>Disbursed</th><th>Outstanding</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {loans.map(l => (
                    <tr key={l.id}>
                      <td>{l.loan_number}</td>
                      <td className="currency">{formatCurrency(l.disbursed_amount)}</td>
                      <td className="currency">{formatCurrency(l.total_outstanding)}</td>
                      <td><span className={`pill pill-${l.status === 'active' ? 'green' : l.status === 'closed' ? 'gray' : 'red'}`}>{l.status}</span></td>
                      <td><button className="btn btn-sm btn-secondary" onClick={() => navigate(`/loans/${l.id}`)}>View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      {showKycModal && (
        <div className="modal-overlay" onClick={() => setShowKycModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Submit KYC</h3>
              <button className="modal-close" onClick={() => setShowKycModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">PAN Number</label>
                <input className="form-input" placeholder="ABCDE1234F" maxLength={10} value={kycForm.pan_number} onChange={e => setKycForm(f => ({ ...f, pan_number: e.target.value.toUpperCase() }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Aadhaar Number</label>
                <input className="form-input" placeholder="123456789012" maxLength={12} value={kycForm.aadhaar_number} onChange={e => setKycForm(f => ({ ...f, aadhaar_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Name as per PAN</label>
                <input className="form-input" value={kycForm.pan_name ?? ''} onChange={e => setKycForm(f => ({ ...f, pan_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Name as per Aadhaar</label>
                <input className="form-input" value={kycForm.aadhaar_name ?? ''} onChange={e => setKycForm(f => ({ ...f, aadhaar_name: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowKycModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !kycForm.pan_number || !kycForm.aadhaar_number} onClick={handleSubmitKyc}>{saving ? 'Submitting...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}