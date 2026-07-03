import { useState, useEffect } from 'react'
import { upload_profile_picture } from '../api-client'

export default function ProfilePicturePage() {
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null)

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // For demo purposes, using a placeholder student ID
    const studentId = 'demo-student-id'

    try {
      setUploading(true)
      const response = await upload_profile_picture(studentId, file)
      setProfilePictureUrl(response.profile_picture_url)
      setToast('Profile picture uploaded successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile Picture</h1>
        <p className="page-subtitle">Upload and manage your profile picture</p>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="form-group">
            <label className="form-label">Current Profile Picture</label>
            {profilePictureUrl ? (
              <img
                src={profilePictureUrl}
                alt="Profile"
                style={{
                  width: '200px',
                  height: '200px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '1px solid var(--border-color)'
                }}
              />
            ) : (
              <div
                style={{
                  width: '200px',
                  height: '200px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-color)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)'
                }}
              >
                No picture uploaded
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Upload New Picture</label>
            <input
              type="file"
              accept="image/*"
              className="form-input"
              onChange={handleFileUpload}
              disabled={uploading}
            />
          </div>

          {uploading && (
            <div className="loading">
              Uploading profile picture...
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}