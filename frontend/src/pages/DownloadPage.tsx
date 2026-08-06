import { useState, useEffect } from 'react'
import { download_document } from '../api-client'

export default function DownloadPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDownload = async (documentId: string, filename: string) => {
    setLoading(true)
    setError(null)
    try {
      const blob = await download_document(documentId)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Document Downloads</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-body">
          <p>This page handles document downloads. Use the Documents page to access individual files.</p>
          {loading && <div className="loading">Processing download...</div>}
        </div>
      </div>
    </div>
  )
}