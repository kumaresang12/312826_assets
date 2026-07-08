import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { initiate_credit_check, get_application } from '../api-client'
import type { ApplicationResponse } from '../types'

export default function CreditCheckPage() {
  const { id } = useParams<{ id: string }>()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [consent, setConsent] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [checkResult, setCheckResult] = useState<{ status: string; check_id: string } | null>(null)

  useEffect(() => {
    if (id) {
      loadApplication(id)
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApplication = async (applicationId: string) => {
    try {
      setLoading(true)
      const response = await get_application(applicationId)
      setApplication(response)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreditCheck = async () => {
    if (!id || !consent) return

    try {
      setProcessing(true)
      const result = await initiate_credit_check(id, { consent_given: true })
      setCheckResult(result)
      setToast('Credit check initiated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="page-header">
        <div className="loading-spinner"></div>
        <span>Loading application...</span>
      </div>
    )
  }

  if (!application) {
    return (
      <div className="page-header">
        <h1 className="page-title">Application not found</h1>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Credit Check - {application.application_number}</h1>
      </div>

      <div className="filters-card">
        <h3>Application Details</h3>
        <div className="form-grid-2">
          <div>
            <strong>Applicant:</strong> {(application.personal_info as any)?.first_name} {(application.personal_info as any)?.last_name}
          </div>
          <div>
            <strong>Loan Amount:</strong> ₹{application.loan_amount.toLocaleString()}
          </div>
          <div>
            <strong>Loan Type:</strong> {application.loan_type.toUpperCase()}
          </div>
          <div>
            <strong>Status:</strong> <span className={`status-badge status-${application.status}`}>{application.status}</span>
          </div>
        </div>
      </div>

      {!checkResult ? (
        <div className="filters-card">
          <h3>Initiate Credit Check</h3>
          <p>We need to perform a credit check with Equifax to assess your creditworthiness. This will help us determine your loan eligibility and interest rate.</p>
          
          <div className="form-group" style={{ marginTop: '20px' }}>
            <label className="form-label">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                style={{ marginRight: '8px' }}
              />
              I consent to the credit check being performed by Equifax
            </label>
          </div>

          <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={handleCreditCheck}
              disabled={!consent || processing}
            >
              {processing ? <span className="loading-spinner"></span> : 'Initiate Credit Check'}
            </button>
          </div>
        </div>
      ) : (
        <div className="filters-card">
          <h3>Credit Check Initiated</h3>
          <p><strong>Status:</strong> {checkResult.status}</p>
          <p><strong>Check ID:</strong> {checkResult.check_id}</p>
          <p>Your credit check has been successfully initiated. You will be notified once the results are available.</p>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}