import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { generate_class_qr_code, get_class } from '../api-client'
import type { QRCodeResponse, ClassResponse } from '../types'

export default function QrCodePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [classData, setClassData] = useState<ClassResponse | null>(null)
  const [qrCode, setQrCode] = useState<QRCodeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadClassData()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadClassData = async () => {
    if (!id) return
    
    setLoading(true)
    try {
      const cls = await get_class(id)
      setClassData(cls)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateQR = async () => {
    if (!id) return
    
    setGenerating(true)
    try {
      const qr = await generate_class_qr_code(id)
      setQrCode(qr)
      setToast('QR code generated successfully!')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="loading-skeleton">
        <div>Loading class details...</div>
      </div>
    )
  }

  if (!classData) {
    return (
      <div className="empty-state">
        <div className="empty-state-text">Class not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/classes')}>
          Back to Classes
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1>QR Code - {classData.name}</h1>
        <div className="page-actions">
          <button className="btn" onClick={() => navigate('/classes')}>
            Back to Classes
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h2>{classData.name}</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            {classData.course_code} • {classData.location}
          </p>
          <p style={{ color: 'var(--text-secondary)' }}>
            {new Date(classData.start_time).toLocaleString()} - {new Date(classData.end_time).toLocaleString()}
          </p>
        </div>

        {!qrCode && (
          <div style={{ textAlign: 'center' }}>
            <button 
              className="btn btn-primary"
              onClick={handleGenerateQR}
              disabled={generating}
              style={{ fontSize: '16px', padding: '12px 24px' }}
            >
              {generating ? 'Generating QR Code...' : 'Generate QR Code'}
            </button>
          </div>
        )}

        {qrCode && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              background: 'var(--bg-primary)', 
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '32px',
              maxWidth: '400px',
              margin: '0 auto',
              boxShadow: 'var(--shadow-md)'
            }}>
              {qrCode.qr_code_url && (
                <img 
                  src={qrCode.qr_code_url} 
                  alt="QR Code for class attendance" 
                  style={{ 
                    width: '100%', 
                    maxWidth: '300px', 
                    marginBottom: '20px',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius)'
                  }}
                />
              )}
              
              <div style={{ marginBottom: '16px' }}>
                <strong>Token:</strong>
                <div style={{ 
                  fontFamily: 'monospace', 
                  fontSize: '14px', 
                  color: 'var(--text-secondary)',
                  marginTop: '4px'
                }}>
                  {qrCode.qr_token}
                </div>
              </div>
              
              <div style={{ marginBottom: '20px' }}>
                <strong>Expires:</strong>
                <div style={{ 
                  fontSize: '14px', 
                  color: 'var(--text-secondary)',
                  marginTop: '4px'
                }}>
                  {new Date(qrCode.expires_at).toLocaleString()}
                </div>
              </div>

              <button 
                className="btn btn-primary"
                onClick={handleGenerateQR}
                disabled={generating}
              >
                {generating ? 'Generating...' : 'Generate New QR Code'}
              </button>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}