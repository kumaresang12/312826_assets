import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { complete_onboarding_stage } from '../api-client'
import type { OnboardingStageRequest } from '../types'

function StagePage() {
  const { stage } = useParams<{ stage: string }>()
  const stageNumber = Number(stage)
  const [form, setForm] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    
    try {
      const stageData: OnboardingStageRequest = { stage_data: form }
      const progress = await complete_onboarding_stage(stageNumber, stageData)
      
      if (progress.is_complete) {
        navigate('/onboarding/complete')
      } else {
        navigate('/onboarding/progress')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const renderStageForm = () => {
    switch (stageNumber) {
      case 1:
        return (
          <>
            <h2>Personal Information</h2>
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
              Tell us about yourself
            </p>
            
            <div className="form-group">
              <label className="form-label">
                First Name <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className="input"
                value={form.first_name || ''}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Last Name <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className="input"
                value={form.last_name || ''}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Date of Birth <span className="form-required">*</span>
              </label>
              <input
                type="date"
                className="input"
                value={form.date_of_birth || ''}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                required
              />
            </div>
          </>
        )

      case 2:
        return (
          <>
            <h2>Education Background</h2>
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
              Share your educational background
            </p>
            
            <div className="form-group">
              <label className="form-label">
                Institution <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className="input"
                value={form.institution || ''}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Program <span className="form-required">*</span>
              </label>
              <input
                type="text"
                className="input"
                value={form.program || ''}
                onChange={(e) => setForm({ ...form, program: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Graduation Year <span className="form-required">*</span>
              </label>
              <input
                type="number"
                className="input"
                min="1950"
                max="2050"
                value={form.graduation_year || ''}
                onChange={(e) => setForm({ ...form, graduation_year: Number(e.target.value) })}
                required
              />
            </div>
          </>
        )

      case 3:
        return (
          <>
            <h2>Learning Preferences</h2>
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
              Help us personalize your learning experience
            </p>
            
            <div className="form-group">
              <label className="form-label">Learning Goals</label>
              <div className="checkbox-group">
                {['Career advancement', 'Skill development', 'Academic requirements', 'Personal interest', 'Certification'].map((goal) => (
                  <div key={goal} className="checkbox-item">
                    <input
                      type="checkbox"
                      id={goal}
                      checked={form.learning_goals?.includes(goal) || false}
                      onChange={(e) => {
                        const goals = form.learning_goals || []
                        if (e.target.checked) {
                          setForm({ ...form, learning_goals: [...goals, goal] })
                        } else {
                          setForm({ ...form, learning_goals: goals.filter((g: string) => g !== goal) })
                        }
                      }}
                    />
                    <label htmlFor={goal}>{goal}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Learning Pace</label>
              <div className="radio-group">
                {['slow', 'moderate', 'fast'].map((pace) => (
                  <div key={pace} className="radio-item">
                    <input
                      type="radio"
                      id={pace}
                      name="learning_pace"
                      value={pace}
                      checked={form.learning_pace === pace}
                      onChange={(e) => setForm({ ...form, learning_pace: e.target.value })}
                    />
                    <label htmlFor={pace}>{pace}</label>
                  </div>
                ))}
              </div>
            </div>
          </>
        )

      case 4:
        return (
          <>
            <h2>Language & Timezone</h2>
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
              Set your preferences for a better experience
            </p>
            
            <div className="form-group">
              <label className="form-label">Preferred Language</label>
              <select
                className="select"
                value={form.language || ''}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              >
                <option value="">Select language</option>
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="zh">Chinese</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Timezone</label>
              <select
                className="select"
                value={form.timezone || ''}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              >
                <option value="">Select timezone</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
                <option value="Europe/London">London</option>
                <option value="Europe/Paris">Paris</option>
                <option value="Asia/Tokyo">Tokyo</option>
              </select>
            </div>
          </>
        )

      case 6:
        return (
          <>
            <h2>Profile Details</h2>
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-gray-600)' }}>
              Add some details to complete your profile
            </p>
            
            <div className="form-group">
              <label className="form-label">Bio</label>
              <textarea
                className="input"
                rows={4}
                value={form.bio || ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell us about yourself..."
              />
            </div>

            <div className="form-group">
              <label className="form-label">LinkedIn URL</label>
              <input
                type="url"
                className="input"
                value={form.linkedin_url || ''}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                placeholder="https://linkedin.com/in/yourprofile"
              />
            </div>

            <div className="form-group">
              <label className="form-label">GitHub URL</label>
              <input
                type="url"
                className="input"
                value={form.github_url || ''}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                placeholder="https://github.com/yourusername"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Portfolio URL</label>
              <input
                type="url"
                className="input"
                value={form.portfolio_url || ''}
                onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                placeholder="https://yourportfolio.com"
              />
            </div>
          </>
        )

      default:
        return (
          <>
            <h2>Stage {stageNumber}</h2>
            <p>Complete this stage to continue.</p>
          </>
        )
    }
  }

  return (
    <div className="onboarding-container">
      <div className="card">
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          {renderStageForm()}

          <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-xl)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/onboarding/progress')}
            >
              Back to Progress
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <span className="loading-spinner" /> : 'Next Stage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default StagePage