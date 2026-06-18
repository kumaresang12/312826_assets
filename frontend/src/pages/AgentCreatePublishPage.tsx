import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_agent, publish_agent, BASE } from '../api-client';
import type { AgentResponse } from '../types';

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  useEffect(() => {
    setState(prev => ({ ...prev, currentStep: 6 }));
  }, [setState]);

  useEffect(() => {
    const fetchAgent = async () => {
      if (!state.agentId) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await get_agent(state.agentId);
        setAgent(data);
      } catch (e) {
        setPublishError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAgent();
  }, [state.agentId]);

  const handleEditSection = (route: string) => {
    navigate(route);
  };

  const handlePublish = async () => {
    if (!state.agentId) return;
    setIsPublishing(true);
    setPublishError(null);
    try {
      await publish_agent(state.agentId);
      setIsPublished(true);
    } catch (e) {
      setPublishError((e as Error).message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCreateAnother = () => {
    setState({
      agentId: null,
      identity: null,
      instructions: null,
      intelligence: null,
      knowledge: null,
      currentStep: 1,
    });
    navigate('/agents/create');
  };

  const steps = [
    { key: 'identity', label: 'Identity', completed: !!state.identity },
    { key: 'instructions', label: 'Instructions', completed: !!state.instructions },
    { key: 'intelligence', label: 'Intelligence', completed: !!state.intelligence },
    { key: 'knowledge', label: 'Knowledge', completed: !!state.knowledge },
    { key: 'preview', label: 'Test & Preview', completed: state.currentStep > 5 },
    { key: 'publish', label: 'Publish', completed: false },
  ];

  const completedCount = steps.filter(s => s.completed).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  return (
    <Layout>
      <style>{`
        .publish-page {
          display: flex;
          gap: var(--space-6);
          padding: var(--space-6);
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .publish-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
          height: fit-content;
        }
        .publish-sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .publish-sidebar-progress {
          font-size: var(--font-size-xs);
          color: #74777A;
          margin-bottom: var(--space-3);
        }
        .progress-bar-container {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .wizard-steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .wizard-step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-indicator.completed {
          background: #46AFB8;
        }
        .step-indicator.current {
          border: 2px solid #46AFB8;
          background: transparent;
        }
        .step-indicator.pending {
          border: 1px solid #DFE7E8;
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 150%;
        }
        .publish-main {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .publish-header {
          margin-bottom: var(--space-6);
        }
        .publish-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .publish-subtitle {
          font-size: var(--font-size-md);
          color: #74777A;
        }
        .summary-sections {
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          flex: 1;
        }
        .summary-card {
          background: #FFFFFF;
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .summary-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: var(--space-3);
          border-bottom: 1px solid var(--color-border);
          margin-bottom: var(--space-3);
        }
        .summary-card-title {
          font-size: var(--font-size-lg);
          font-weight: var(--font-weight-medium);
          color: #1F2937;
          line-height: 24px;
        }
        .edit-button {
          display: flex;
          align-items: center;
          gap: var(--space-1);
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .edit-button-text {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
        }
        .summary-card-content {
          display: flex;
          gap: var(--space-4);
        }
        .agent-icon-box {
          width: 40px;
          height: 40px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }
        .agent-icon-box img {
          width: 24px;
          height: 24px;
          border-radius: 28px;
        }
        .agent-info {
          display: flex;
          flex-direction: column;
        }
        .agent-name {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 24px;
        }
        .agent-description {
          font-size: var(--font-size-md);
          color: #74777A;
          line-height: 20px;
        }
        .instructions-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .instructions-template {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          line-height: 24px;
        }
        .instructions-text {
          font-size: var(--font-size-md);
          color: #74777A;
          line-height: 23px;
        }
        .model-content {
          display: flex;
          flex-direction: column;
          gap: var(--space-1);
        }
        .model-name {
          font-size: var(--font-size-md);
          color: #1D163D;
        }
        .model-description {
          font-size: var(--font-size-md);
          color: #74777A;
        }
        .model-row {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .recommended-badge {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: #FFFFFF;
          border: 1px solid #C3DDED;
          border-radius: 3px;
          padding: 3px 8px;
        }
        .recommended-dot {
          width: 5px;
          height: 5px;
          background: #46AFB8;
          border-radius: 50%;
        }
        .recommended-text {
          font-size: var(--font-size-xs);
          color: #1D163D;
          line-height: 150%;
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) 0;
          margin-top: var(--space-6);
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
        }
        .btn-previous:hover {
          background: var(--color-light);
        }
        .btn-publish {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 134px;
        }
        .btn-publish:hover:not(:disabled) {
          opacity: 0.9;
        }
        .btn-publish:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .error-banner {
          background: #FEE2E2;
          border: 1px solid #EF4444;
          border-radius: var(--radius-sm);
          padding: var(--space-3) var(--space-4);
          color: #DC2626;
          font-size: var(--font-size-md);
          margin-bottom: var(--space-4);
        }
        .loading-skeleton {
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skeleton-card {
          height: 121px;
          margin-bottom: var(--space-4);
        }
        .success-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .success-modal-content {
          background: #FFFFFF;
          border-radius: var(--radius-lg);
          padding: var(--space-8);
          text-align: center;
          max-width: 400px;
          width: 90%;
        }
        .success-icon {
          width: 64px;
          height: 64px;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto var(--space-4);
        }
        .success-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-semibold);
          color: #1D163D;
          margin-bottom: var(--space-2);
        }
        .success-message {
          font-size: var(--font-size-md);
          color: #74777A;
          margin-bottom: var(--space-6);
        }
        .success-actions {
          display: flex;
          gap: var(--space-3);
          justify-content: center;
        }
        .btn-home {
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #1D163D;
          cursor: pointer;
        }
        .btn-create-another {
          padding: var(--space-3) var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
        }
      `}</style>
      <div className="publish-page">
        <div className="publish-sidebar">
          <div className="publish-sidebar-title">Create Agent</div>
          <div className="publish-sidebar-progress">{progressPercent}% completed</div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="wizard-steps-list">
            {steps.map((step, idx) => (
              <div key={step.key} className="wizard-step-item">
                <div className={`step-indicator ${step.completed ? 'completed' : idx === 5 ? 'current' : 'pending'}`}>
                  {step.completed && (
                    <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                  )}
                </div>
                <span className="step-label">{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="publish-main">
          <div className="publish-header">
            <h1 className="publish-title">Review & Publish</h1>
            <p className="publish-subtitle">Everything looks good? Hit publish to deploy your agent to the workspace.</p>
          </div>
          {publishError && <div className="error-banner">{publishError}</div>}
          {isLoading ? (
            <div className="summary-sections">
              <div className="loading-skeleton skeleton-card" />
              <div className="loading-skeleton skeleton-card" />
              <div className="loading-skeleton skeleton-card" />
            </div>
          ) : (
            <div className="summary-sections">
              <div className="summary-card">
                <div className="summary-card-header">
                  <span className="summary-card-title">Identity</span>
                  <button className="edit-button" onClick={() => handleEditSection('/agents/create')}>
                    <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    <span className="edit-button-text">Edit</span>
                  </button>
                </div>
                <div className="summary-card-content">
                  <div className="agent-icon-box">
                    {state.identity?.icon ? (
                      <img src={state.identity.icon} alt="Agent" />
                    ) : (
                      <img src={`${BASE}/icons/stars-01.svg`} alt="Agent" style={{ width: 24, height: 24 }} />
                    )}
                  </div>
                  <div className="agent-info">
                    <span className="agent-name">{state.identity?.name || agent?.name || 'Research Assistant'}</span>
                    <span className="agent-description">
                      {state.identity?.description || agent?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="summary-card">
                <div className="summary-card-header">
                  <span className="summary-card-title">Instructions</span>
                  <button className="edit-button" onClick={() => handleEditSection('/agents/create/instructions')}>
                    <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    <span className="edit-button-text">Edit</span>
                  </button>
                </div>
                <div className="instructions-content">
                  <span className="instructions-template">
                    {state.instructions?.template || agent?.instruction_template || 'Custom Template'}
                  </span>
                  <span className="instructions-text">
                    {state.instructions?.content || agent?.instructions || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...'}
                  </span>
                </div>
              </div>
              <div className="summary-card">
                <div className="summary-card-header">
                  <span className="summary-card-title">Intelligence Model</span>
                  <button className="edit-button" onClick={() => handleEditSection('/agents/create/intelligence')}>
                    <img src={`${BASE}/icons/button-30.svg`} alt="edit" style={{ width: 14, height: 14 }} />
                    <span className="edit-button-text">Edit</span>
                  </button>
                </div>
                <div className="model-content">
                  <div className="model-row">
                    <span className="model-name">{agent?.model_name || 'GPT-5.4'}</span>
                    <div className="recommended-badge">
                      <span className="recommended-dot" />
                      <span className="recommended-text">Recommended</span>
                    </div>
                  </div>
                  <span className="model-description">Most capable model for complex reasoning</span>
                </div>
              </div>
            </div>
          )}
          <div className="wizard-footer">
            <button className="btn-previous" onClick={() => navigate('/agents/create/preview')}>
              Previous
            </button>
            <button className="btn-publish" onClick={handlePublish} disabled={isPublishing || isLoading}>
              {isPublishing ? 'Publishing...' : 'Publish Agent'}
            </button>
          </div>
        </div>
      </div>
      {isPublished && (
        <div className="success-modal">
          <div className="success-modal-content">
            <div className="success-icon">
              <img src={`${BASE}/icons/check.svg`} alt="success" style={{ width: 32, height: 32 }} />
            </div>
            <h2 className="success-title">Agent Published!</h2>
            <p className="success-message">Your agent has been successfully published and is now available in the workspace.</p>
            <div className="success-actions">
              <button className="btn-home" onClick={() => navigate('/')}>
                Go to Dashboard
              </button>
              <button className="btn-create-another" onClick={handleCreateAnother}>
                Create Another
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}