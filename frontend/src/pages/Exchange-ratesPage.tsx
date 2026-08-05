import { useState, useEffect } from 'react'
import { get_exchange_rates, get_currencies } from '../api-client'
import type { ExchangeRateList, Currency, ExchangeRateParams } from '../types'

export default function ExchangeRatesPage() {
  const [rates, setRates] = useState<ExchangeRateList | null>(null)
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [baseCurrency, setBaseCurrency] = useState('USD')

  const loadRates = async (params: ExchangeRateParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_exchange_rates({ base_currency: baseCurrency, ...params })
      setRates(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    try {
      setRefreshing(true)
      await loadRates({ base_currency: baseCurrency })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const data = await get_currencies()
        setCurrencies(data)
      } catch (err) {
        console.error('Failed to load currencies:', err)
      }
    }
    loadCurrencies()
  }, [])

  useEffect(() => {
    loadRates({ base_currency: baseCurrency })
  }, [baseCurrency])

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exchange Rates</h1>
        <p className="page-description">Current exchange rates for all supported currencies</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 className="card-title">Current Rates</h2>
              {rates && (
                <p className="card-description">
                  Last updated: {formatDateTime(rates.updated_at)}
                </p>
              )}
            </div>
            <button
              className="btn btn-primary"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? <span className="loading-spinner"></span> : '🔄'}
              Refresh
            </button>
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <div className="form-group" style={{ maxWidth: '300px' }}>
            <label className="form-label">Base Currency</label>
            <select
              className="form-select"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value)}
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="toast error">
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="loading-spinner"></div>
          </div>
        ) : rates ? (
          <div className="rate-grid">
            {rates.rates.map((rate) => {
              const targetCurrency = currencies.find(c => c.code === rate.to_currency)
              return (
                <div key={rate.to_currency} className="rate-card">
                  <div className="rate-currency">
                    <span className="currency-pill">
                      {targetCurrency?.symbol || ''} {rate.to_currency}
                    </span>
                  </div>
                  <div className="rate-value">
                    {rate.rate.toFixed(6)}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                    1 {rate.from_currency} = {rate.rate.toFixed(6)} {rate.to_currency}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">💹</div>
            <h3>No rates available</h3>
            <p>Unable to load exchange rates at this time.</p>
          </div>
        )}
      </div>
    </div>
  )
}