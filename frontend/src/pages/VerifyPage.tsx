import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, get_customer_kyc, verify_customer_kyc } from '../api-client'
import type { CustomerResponse, KycResponse, KycVerify } from '../types'
export default function VerifyPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)
  const [kyc, setKyc] = useState<KycResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<KycVerify>({ verification_status: 'verified' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [c, k] = await Promise.all([get_customer(id), get_customer_kyc(id)])
        setCustomer(c)
        setKyc(k)
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleVerify = async () => {
    if (!id) return
    setSaving(true)
    try {
      await verify_customer_kyc(id, form)
      setToast({ msg: 'KYC verification updated', type: 'success' })
      setTimeout(() => navigate(`/customers/${id}/kyc`), 1000)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!customer || !kyc) return <div className="empty-state"><p className="empty-state-text">KYC not found</p></div>
  return (
    <div>
      <a className="back-link" onClick={() => navigate(`/customers/${id}/kyc`)}>← Back to Customer</a>
      <div className="page-header">
        <h1 className="page-title">Verify KYC - {customer.full_name}</h1>
      </div>
      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header"><h3 className="card-title">KYC Details</h3></div>
        <div style={{ padding: '1.5rem' }}>
          <div className="detail-row"><span className="detail-label">PAN</span><span className="detail-value">{kyc.pan_number_masked}</span></div>
          <div className="detail-row"><span className="detail-label">Aadhaar</span><span className="detail-value">{kyc.aadhaar_number_masked}</span></div>
          <div className="detail-row"><span className="detail-label">PAN Name</span><span className="detail-value">{kyc.pan_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Aadhaar Name</span><span className="detail-value">{kyc.aadhaar_name || '-'}</span></div>
          <hr style={{ margin: '1.5rem 0', border: 'none', borderTop: '1px solid var(--border-color)' }} />
          <div className="form-group">
            <label className="form-label required">Verification Decision</label>
            <select className="form-input" value={form.verification_status} onChange={e => setForm(f => ({ ...f, verification_status: e.target.value as KycVerify['verification_status'] }))}>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          {form.verification_status === 'rejected' && (
            <div className="form-group">
              <label className="form-label required">Rejection Reason</label>
              <textarea className="form-input" value={form.rejection_reason ?? ''} onChange={e => setForm(f => ({ ...f, rejection_reason: e.target.value }))} />
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/customers/${id}/kyc`)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving || (form.verification_status === 'rejected' && !form.rejection_reason)} onClick={handleVerify}>{saving ? 'Saving...' : 'Submit Decision'}</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}