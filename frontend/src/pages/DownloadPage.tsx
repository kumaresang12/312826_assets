import { useState } from 'react'
import { download_report } from '../api-client'
import type { Format } from '../types'
import { FORMAT_OPTIONS } from '../types'

interface DownloadPageProps {
  reportId: string;
}

export default function DownloadPage({ reportId }: DownloadPageProps) {
  const [format, setFormat] = useState<Format>('csv')
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDownload = async () => {
    try {
      setDownloading(true)
      setError(null)
      const blob = await download_report(reportId, { format })
      
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `report.${format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Download Report</h2>
      </div>

      <div className="form-group">
        <label className="form-label">Format</label>
        <select
          className="form-select"
          value={format}
          onChange={(e) => setFormat(e.target.value as Format)}
        >
          {FORMAT_OPTIONS.map(fmt => (
            <option key={fmt} value={fmt}>{fmt.toUpperCase()}</option>
          ))}
        </select>
      </div>

      {error && (
        <p style={{ color: 'var(--error)', marginBottom: '16px' }}>{error}</p>
      )}

      <button
        className="btn btn-primary"
        onClick={handleDownload}
        disabled={downloading}
      >
        {downloading ? 'Downloading...' : `Download ${format.toUpperCase()}`}
      </button>
    </div>
  )
}