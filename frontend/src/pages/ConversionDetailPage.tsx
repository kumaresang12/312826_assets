import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_conversion, get_currencies } from '../api-client'
import type { Conversion, Currency } from '../types'

export default function ConversionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [conversion, setConversion] = useState<Conversion | null>(null)
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      navigate('/history')
      return
    }

    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [conversionData, currenciesData] = await Promise.all([
          get_conversion(id),
          get_currencies()
        ])
        setConversion(conversionData)
        setCurrencies(currenciesData)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id, navigate])

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatAmount = (amount: number, currencyCode: string) => {
    const currency = currencies.find(c => c.code === currencyCode)
    return `${currency?.symbol || currencyCode} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <div className="loading-spinner"></div>
        <p style={{ marginTop: '1rem' }}>Loading conversion details...</p>
      </div>
    )
  }

  if (error || !conversion) {
    return (
      <div>
        <div className="page-header">
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/history')}
            style={{ marginBottom: '1rem' }}
          >
            ← Back to History
          </button>
          <h1 className="page-title">Conversion Details</h1>
        </div>
        
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">❌</div>
            <h3>Error</h3>
            <p>{error || 'Conversion not found'}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <button
          className="btn btn-secondary"
          onClick={() => navigate('/history')}
          style={{ marginBottom: '1rem' }}
        >
          ← Back to History
        </button>
        <h1 className="page-title">Conversion Details</h1>
        <p className="page-description">Complete information for this currency conversion</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Conversion #{conversion.id.slice(0, 8)}</h2>
          <p className="card-description">
            Created on {formatDateTime(conversion.created_at)}
          </p>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Conversion ID</div>
            <div className="detail-value">{conversion.id}</div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Original Amount</div>
            <div className="detail-value">
              {formatAmount(conversion.amount, conversion.from_currency)}
            </div>
          </div>

          <div className="detail-item">
            <div className="detail-label">From Currency</div>
            <div className="detail-value">
              <span className="currency-pill">{conversion.from_currency}</span>
            </div>
          </div>

          <div className="detail-item">
            <div className="detail-label">To Currency</div>
            <div className="detail-value">
              <span className="currency-pill">{conversion.to_currency}</span>
            </div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Converted Amount</div>
            <div className="detail-value">
              {formatAmount(conversion.converted_amount, conversion.to_currency)}
            </div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Exchange Rate</div>
            <div className="detail-value">
              {conversion.exchange_rate.toFixed(6)}
            </div>
          </div>

          <div className="detail-item">
            <div className="detail-label">Conversion Date</div>
            <div className="detail-value">
              {formatDateTime(conversion.created_at)}
            </div>
          </div>
        </div>

        <div className="conversion-result" style={{ marginTop: '2rem' }}>
          <div className="conversion-amount">
            {formatAmount(conversion.converted_amount, conversion.to_currency)}
          </div>
          <div className="conversion-rate">
            {formatAmount(conversion.amount, conversion.from_currency)} × {conversion.exchange_rate.toFixed(6)} = {formatAmount(conversion.converted_amount, conversion.to_currency)}
          </div>
        </div>
      </div>
    </div>
  )
}