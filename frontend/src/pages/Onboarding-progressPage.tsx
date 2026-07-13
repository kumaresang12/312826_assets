import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_onboarding_progress, update_onboarding_progress } from '../api-client';
import type { OnboardingProgressResponse, UpdateOnboardingProgressRequest } from '../types';

export default function OnboardingProgressPage() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState<OnboardingProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadProgress();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadProgress = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (userId) {
        const progressData = await get_onboarding_progress(userId);
        setProgress(progressData);
        setCurrentStep(progressData.current_phase);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = async () => {
    const userId = localStorage.getItem('user_id');
    if (!userId || !progress) return;

    setUpdating(true);
    try {
      const nextPhase = Math.min(currentStep + 1, 4);
      const newCompletedPhases = [...progress.completed_phases, currentStep].filter((p, i, arr) => arr.indexOf(p) === i);
      
      const updateData: UpdateOnboardingProgressRequest = {
        current_phase: nextPhase,
        completed_phases: newCompletedPhases,
        phase_data: progress.phase_data
      };

      const updated = await update_onboarding_progress(userId, updateData);
      setProgress(updated);
      setCurrentStep(nextPhase);
      setToast('Progress updated successfully');

      if (nextPhase === 4 && newCompletedPhases.includes(4)) {
        setTimeout(() => navigate('/dashboard'), 1500);
      }
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleCompleteOnboarding = async () => {
    const userId = localStorage.getItem('user_id');
    if (!userId || !progress) return;

    setUpdating(true);
    try {
      const updateData: UpdateOnboardingProgressRequest = {
        current_phase: 4,
        completed_phases: [1, 2, 3, 4],
        phase_data: progress.phase_data
      };

      await update_onboarding_progress(userId, updateData);
      setToast('Onboarding completed successfully!');
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const getStepStatus = (step: number) => {
    if (!progress) return 'pending';
    if (progress.completed_phases.includes(step)) return 'completed';
    if (step === currentStep) return 'current';
    return 'pending';
  };

  const getPhaseTitle = (phase: number) => {
    switch (phase) {
      case 1: return 'Welcome & Setup';
      case 2: return 'Profile Creation';
      case 3: return 'Preferences';
      case 4: return 'Final Steps';
      default: return `Phase ${phase}`;
    }
  };

  const getPhaseContent = (phase: number) => {
    switch (phase) {
      case 1:
        return (
          <div>
            <h3>Welcome to the Student Platform!</h3>
            <p>Let's get you started with your learning journey.</p>
            <ul>
              <li>Verify your email address</li>
              <li>Review platform features</li>
              <li>Set up your account security</li>
            </ul>
          </div>
        );
      case 2:
        return (
          <div>
            <h3>Create Your Student Profile</h3>
            <p>Tell us about yourself to personalize your experience.</p>
            <ul>
              <li>Enter your personal information</li>
              <li>Select your grade level</li>
              <li>Add your learning goals</li>
            </ul>
          </div>
        );
      case 3:
        return (
          <div>
            <h3>Set Your Preferences</h3>
            <p>Customize how you want to learn and communicate.</p>
            <ul>
              <li>Choose your learning style</li>
              <li>Select preferred subjects</li>
              <li>Configure notifications</li>
            </ul>
          </div>
        );
      case 4:
        return (
          <div>
            <h3>You're All Set!</h3>
            <p>Complete your onboarding and start exploring the platform.</p>
            <ul>
              <li>Review your settings</li>
              <li>Access your dashboard</li>
              <li>Start your first lesson</li>
            </ul>
          </div>
        );
      default:
        return <div>Unknown phase</div>;
    }
  };

  if (loading) return <div className="loading">Loading onboarding progress...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Onboarding</h1>
        <p className="page-subtitle">Complete your setup to get started</p>
      </div>

      <div className="card">
        <div className="onboarding-steps">
          {[1, 2, 3, 4].map(step => (
            <div key={step} className="onboarding-step">
              <div className={`step-circle ${getStepStatus(step)}`}>
                {step}
              </div>
              <div className="step-label">{getPhaseTitle(step)}</div>
            </div>
          ))}
        </div>

        <div className="progress-section">
          <div className="progress-label">
            <span>Overall Progress</span>
            <span>{progress ? Math.round((progress.completed_phases.length / 4) * 100) : 0}%</span>
          </div>
          <div className="progress">
            <div 
              className="progress-bar"
              style={{ width: `${progress ? (progress.completed_phases.length / 4) * 100 : 0}%` }}
            />
          </div>
        </div>

        <div style={{ marginTop: '2rem' }}>
          {getPhaseContent(currentStep)}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
          <button 
            onClick={handlePreviousStep}
            className="btn btn-secondary"
            disabled={currentStep === 1}
          >
            Previous Step
          </button>

          <div style={{ display: 'flex', gap: '1rem' }}>
            {currentStep < 4 ? (
              <button 
                onClick={handleNextStep}
                className="btn btn-primary"
                disabled={updating}
              >
                {updating ? 'Updating...' : 'Next Step'}
              </button>
            ) : (
              <button 
                onClick={handleCompleteOnboarding}
                className="btn btn-success"
                disabled={updating}
              >
                {updating ? 'Completing...' : 'Complete Onboarding'}
              </button>
            )}
          </div>
        </div>
      </div>

      {progress && (
        <div className="card">
          <h2 className="card-title">Progress Details</h2>
          <div className="grid grid-2">
            <div>
              <strong>Current Phase:</strong> {progress.current_phase}
            </div>
            <div>
              <strong>Completed Phases:</strong> {progress.completed_phases.join(', ')}
            </div>
            <div>
              <strong>Started:</strong> {new Date(progress.created_at).toLocaleDateString()}
            </div>
            <div>
              <strong>Last Updated:</strong> {new Date(progress.updated_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}