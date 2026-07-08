import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { calculate_emi, get_application } from '../api-client'
import type { ApplicationResponse, EMICalculationResponse } from '../types'

export default function CalculateEmiPage() {
  const { id } = useParams<{ id: string }>()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [calculating, setCalculating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [result, setResult] = useState<EMICalculationResponse | null>(null)
  const [formData, setFormData] = useState({
    loan_amount: 100000,
    tenure_months: 12,
    interest_rate: 12.5
  })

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
      setFormData({
        loan_amount: response.loan_amount,
        tenure_months: response.tenure_months,
        interest_rate: response.interest_rate || 12.5
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCalculate = async () => {
    if (!id) return

    try {
      setCalculating(true)
      const response = await calculate_emi(id, formData)
      setResult(response)
      setToast('EMI calculated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCalculating(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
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
        <h1 className="page-title">EMI Calculator - {application.application_number}</h1>
      </div>

      <div className="filters-card">
        <h3>Loan Parameters</h3>
        <div className="form-grid">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Loan Amount (₹)</label>
              <input
                type="number"
                className="form-input"
                value={formData.loan_amount}
                onChange={(e) => setFormData(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                min="50000"
                max="5000000"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tenure (Months)</label>
              <input
                type="number"
                className="form-input"
                value={formData.tenure_months}
                onChange={(e) => setFormData(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                min="6"
                max="360"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Interest Rate (% per annum)</label>
            <input
              type="number"
              className="form-input"
              value={formData.interest_rate}
              onChange={(e) => setFormData(prev => ({ ...prev, interest_rate: Number(e.target.value) }))}
              min="0"
              max="50"
              step="0.1"
            />
          </div>
          <div className="form-group">
            <button
              className="btn btn-primary"
              onClick={handleCalculate}
              disabled={calculating}
            >
              {calculating ? <span className="loading-spinner"></span> : 'Calculate EMI'}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="filters-card">
          <h3>EMI Calculation Results</h3>
          <div className="form-grid">
            <div className="form-grid-2">
              <div style={{ padding: '20px', backgroundColor: 'var(--green-100)', borderRadius: '8px' }}>
                <h4 style={{ color: 'var(--green-600)', margin: '0 0 8px 0' }}>Monthly EMI</h4>
                <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: 'var(--green-600)' }}>
                  {formatCurrency(result.emi_amount)}
                </p>
              </div>
              <div style={{ padding: '20px', backgroundColor: 'var(--blue-100)', borderRadius: '8px' }}>
                <h4 style={{ color: 'var(--blue-600)', margin: '0 0 8px 0' }}>Total Interest</h4>
                <p style={{ fontSize: '18px', fontWeight: 'bold', margin: 0, color: 'var(--blue-600)' }}>
                  {formatCurrency(result.total_interest)}
                </p>
              </div>
            </div>
            <div style={{ padding: '20px', backgroundColor: 'var(--gray-100)', borderRadius: '8px' }}>
              <h4 style={{ color: 'var(--gray-700)', margin: '0 0 8px 0' }}>Total Amount Payable</h4>
              <p style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: 'var(--gray-700)' }}>
                {formatCurrency(result.total_amount)}
              </p>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}