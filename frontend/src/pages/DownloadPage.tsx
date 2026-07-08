import { useState } from 'react'
import { download_transcript_pdf } from '../api-client'

export default function DownloadPage() {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDownload = async () => {
    try {
      setDownloading(true)
      setError(null)
      
      const blob = await download_transcript_pdf()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `transcript_${new Date().toISOString().split('T')[0]}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Download Transcript</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Official Transcript</h2>
        </div>
        
        <p>Download your official academic transcript as a PDF document.</p>
        
        {error && (
          <div style={{ color: 'var(--color-danger)', marginBottom: '1rem' }}>
            Error: {error}
          </div>
        )}
        
        <button 
          className="btn btn-primary" 
          onClick={handleDownload}
          disabled={downloading}
        >
          {downloading ? 'Downloading...' : 'Download PDF Transcript'}
        </button>
      </div>
    </div>
  )
}