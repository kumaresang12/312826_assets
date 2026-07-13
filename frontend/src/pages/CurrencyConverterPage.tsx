import { useEffect, useState } from 'react'
import { get_currencies, convert_currency } from '../api-client'
import type { Currency, ConversionResponse } from '../types'

export default function CurrencyConverterPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [amount, setAmount] = useState('100')
  const [fromCurrency, setFromCurrency] = useState('USD')
  const [toCurrency, setToCurrency] = useState('EUR')
  const [result, setResult] = useState<ConversionResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadCurrencies()
  }, [])

  useEffect(() => {
    if (amount && fromCurrency && toCurrency && Number(amount) > 0) {
      convertCurrency()
    }
  }, [amount, fromCurrency, toCurrency])

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies()
      setCurrencies(data)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const convertCurrency = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await convert_currency({
        amount: Number(amount),
        from_currency: fromCurrency,
        to_currency: toCurrency
      })
      setResult(data)
    } catch (e) {
      setError((e as Error).message)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const swapCurrencies = () => {
    setFromCurrency(toCurrency)
    setToCurrency(fromCurrency)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Currency Converter</h1>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="converter-card">
        <div className="converter-input">
          <input
            type="number"
            className="converter-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            min="0"
            step="0.01"
          />
          <select
            className="converter-currency"
            value={fromCurrency}
            onChange={(e) => setFromCurrency(e.target.value)}
          >
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.code}
              </option>
            ))}
          </select>
        </div>

        <div style={{ textAlign: 'center', margin: '16px 0' }}>
          <button className="swap-button" onClick={swapCurrencies}>
            ⇅
          </button>
        </div>

        <div className="converter-input">
          <input
            type="text"
            className="converter-amount"
            value={result ? result.converted_amount.toFixed(2) : ''}
            readOnly
            placeholder="Converted amount"
          />
          <select
            className="converter-currency"
            value={toCurrency}
            onChange={(e) => setToCurrency(e.target.value)}
          >
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.code}
              </option>
            ))}
          </select>
        </div>

        {loading && (
          <div className="loading" style={{ padding: '20px' }}>
            Converting...
          </div>
        )}

        {result && !loading && (
          <div className="conversion-result">
            <div className="result-amount">
              {result.converted_amount.toFixed(2)} {result.to_currency}
            </div>
            <div className="result-rate">
              1 {result.from_currency} = {result.rate.toFixed(4)} {result.to_currency}
            </div>
            <div className="result-rate" style={{ fontSize: '12px', marginTop: '8px' }}>
              Last updated: {new Date(result.converted_at).toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}