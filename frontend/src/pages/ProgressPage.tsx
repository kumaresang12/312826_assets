import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_onboarding_progress } from '../api-client'
import type { OnboardingProgressResponse } from '../types'

function ProgressPage() {
  const [progress, setProgress] = useState<OnboardingProgressResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadProgress()
  }, [])

  const loadProgress = async () => {
    setLoading(true)
    try {
      const progressData = await get_onboarding_progress()
      setProgress(progressData)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getStageStatus = (stageNumber: number) => {
    if (!progress) return 'pending'
    if (progress.completed_stages.includes(stageNumber)) return 'completed'
    if (progress.current_stage === stageNumber) return 'current'
    return 'pending'
  }

  const stageNames = [
    'Personal Information',
    'Education Background', 
    'Learning Preferences',
    'Language & Timezone',
    'Course Selection',
    'Profile Details',
    'Final Review'
  ]

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  if (error) {
    return <div className="error-message">{error}</div>
  }

  if (!progress) {
    return <div className="error-message">No onboarding progress found</div>
  }

  return (
    <div className="onboarding-container">
      <div className="card">
        <div className="card-header">
          <h1 className="card-title">Onboarding Progress</h1>
          <p style={{ marginTop: 'var(--spacing-sm)', color: 'var(--color-gray-600)' }}>
            Complete all stages to activate your account
          </p>
        </div>

        <div className="onboarding-progress">
          {stageNames.map((name, index) => {
            const stageNumber = index + 1
            const status = getStageStatus(stageNumber)
            
            return (
              <div key={stageNumber} className={`onboarding-step ${status}`}>
                <div className="onboarding-step-number">
                  {status === 'completed' ? '✓' : stageNumber}
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>
                  {name}
                </span>
              </div>
            )
          })}
        </div>

        <div style={{ textAlign: 'center', marginTop: 'var(--spacing-xl)' }}>
          {progress.is_complete ? (
            <div>
              <div className="success-message" style={{ marginBottom: 'var(--spacing-lg)' }}>
                Onboarding completed! Your account is now active.
              </div>
              <button 
                className="btn btn-primary"
                onClick={() => navigate('/courses')}
              >
                Go to Dashboard
              </button>
            </div>
          ) : (
            <div>
              <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
                Stage {progress.current_stage} of {stageNames.length}
              </p>
              <div className="progress-bar" style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div 
                  className={`progress-fill ${progress.completed_stages.length / stageNames.length > 0.7 ? 'progress-high' : 
                    progress.completed_stages.length / stageNames.length > 0.3 ? 'progress-medium' : 'progress-low'}`}
                  style={{ width: `${(progress.completed_stages.length / stageNames.length) * 100}%` }}
                />
              </div>
              <button 
                className="btn btn-primary"
                onClick={() => navigate(`/onboarding/stage/${progress.current_stage}`)}
              >
                Continue Onboarding
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProgressPage