import { useState, useEffect } from 'react'
import { get_currencies, convert_currency } from '../api-client'
import type { Currency, ConversionRequest, ConversionResponse } from '../types'

export default function ConvertPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [form, setForm] = useState<ConversionRequest>({
    amount: 1,
    from_currency: 'USD',
    to_currency: 'EUR'
  })
  const [result, setResult] = useState<ConversionResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadCurrencies = async () => {
      try {
        const data = await get_currencies()
        setCurrencies(data)
      } catch (err) {
        setError((err as Error).message)
      }
    }
    loadCurrencies()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSwap = () => {
    setForm({
      ...form,
      from_currency: form.to_currency,
      to_currency: form.from_currency
    })
  }

  const handleConvert = async () => {
    if (!form.amount || form.amount <= 0) {
      setToast('Please enter a valid amount')
      return
    }
    
    try {
      setLoading(true)
      setError(null)
      const response = await convert_currency(form)
      setResult(response)
      setToast('Conversion completed successfully!')
    } catch (err) {
      setError((err as Error).message)
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setForm({
      amount: 1,
      from_currency: 'USD',
      to_currency: 'EUR'
    })
    setResult(null)
    setError(null)
  }

  const formatCurrency = (amount: number, currencyCode: string) => {
    const currency = currencies.find(c => c.code === currencyCode)
    return `${currency?.symbol || currencyCode} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currency Converter</h1>
        <p className="page-description">Convert between currencies with real-time rates</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Convert Currency</h2>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Amount</label>
            <input
              type="number"
              className="form-input"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              min="0.01"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label className="form-label">From Currency</label>
            <select
              className="form-select"
              value={form.from_currency}
              onChange={(e) => setForm({ ...form, from_currency: e.target.value })}
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'center' }}>
            <button
              type="button"
              className="swap-button"
              onClick={handleSwap}
              title="Swap currencies"
            >
              ⇄
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">To Currency</label>
            <select
              className="form-select"
              value={form.to_currency}
              onChange={(e) => setForm({ ...form, to_currency: e.target.value })}
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <button
            className="btn btn-primary"
            onClick={handleConvert}
            disabled={loading}
          >
            {loading ? <span className="loading-spinner"></span> : null}
            Convert
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleClear}
          >
            Clear
          </button>
        </div>

        {error && (
          <div className="toast error">
            {error}
          </div>
        )}

        {result && (
          <div className="conversion-result">
            <div className="conversion-amount">
              {formatCurrency(result.converted_amount, result.to_currency)}
            </div>
            <div className="conversion-rate">
              1 {result.from_currency} = {result.exchange_rate.toFixed(6)} {result.to_currency}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}