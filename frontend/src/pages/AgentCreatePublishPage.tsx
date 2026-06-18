import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_agent, publish_agent, BASE } from '../api-client';
import type { AgentResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', route: '/agents/create' },
  { label: 'Instructions', route: '/agents/create/instructions' },
  { label: 'Intelligence', route: '/agents/create/intelligence' },
  { label: 'Knowledge', route: '/agents/create/knowledge' },
  { label: 'Test & Preview', route: '/agents/create/preview' },
  { label: 'Publish', route: '/agents/create/publish' }
];

export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { state } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAgent = async () => {
      if (!state.agentId) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await get_agent(state.agentId);
        setAgent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadAgent();
  }, [state.agentId]);

  const handlePublish = async () => {
    if (!state.agentId) return;
    setIsPublishing(true);
    setError(null);
    try {
      const published = await publish_agent(state.agentId);
      setAgent(published);
      setIsPublished(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCreateAnother = () => {
    navigate('/agents/create');
  };

  const completionPercentage = 97;

  if (isPublished) {
    return (
      <Layout hideNav>
        <div className="wizard-container">
          <div className="success-state">
            <div className="confetti" />
            <div className="success-icon">
              <img src={`${BASE}/icons/check.svg`} alt="Success" style={{ width: 48, height: 48 }} />
            </div>
            <h1 className="success-title">Agent Published!</h1>
            <p className="success-message">
              Your agent "{agent?.name || state.identity?.name}" has been successfully published to the workspace.
            </p>
            <div className="success-actions">
              <button className="btn-secondary" onClick={handleCreateAnother}>
                Create Another Agent
              </button>
              <button className="btn-primary" onClick={() => navigate('/marketplace')}>
                View in Marketplace
              </button>
            </div>
          </div>
        </div>
        <style>{publishPageStyles}</style>
      </Layout>
    );
  }

  return (
    <Layout hideNav>
      <div className="wizard-container">
        <div className="wizard-content">
          <div className="wizard-sidebar-panel">
            <div className="wizard-sidebar-header">
              <h2 className="wizard-sidebar-title">Create Agent</h2>
              <span className="wizard-completion">{completionPercentage}% completed</span>
              <div className="wizard-progress-bar">
                <div className="wizard-progress-fill" style={{ width: `${completionPercentage}%` }} />
              </div>
            </div>
            <div className="wizard-steps">
              {WIZARD_STEPS.map((step, idx) => {
                const isCompleted = idx < 5;
                const isCurrent = idx === 5;
                return (
                  <div key={step.label} className={`wizard-step ${isCurrent ? 'current' : ''}`}>
                    <div className={`wizard-step-indicator ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                      {isCompleted && <img src={`${BASE}/icons/check.svg`} alt="Done" style={{ width: 10, height: 10 }} />}
                    </div>
                    <span className="wizard-step-label">{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="wizard-main-panel">
            <div className="wizard-header">
              <h1 className="wizard-title">Review & Publish</h1>
              <p className="wizard-subtitle">Everything looks good? Hit publish to deploy your agent to the workspace.</p>
            </div>
            {error && <div className="error-banner">{error}</div>}
            {isLoading ? (
              <div className="loading-state">Loading agent details...</div>
            ) : (
              <div className="review-cards">
                <div className="review-card">
                  <div className="review-card-header">
                    <h3 className="review-card-title">Identity</h3>
                    <button className="edit-btn" onClick={() => navigate('/agents/create')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="review-card-divider" />
                  <div className="review-card-content identity-content">
                    <div className="identity-icon-wrapper">
                      {agent?.icon ? (
                        <img src={agent.icon} alt="Agent icon" className="identity-icon-img" />
                      ) : (
                        <div className="identity-icon-placeholder">🤖</div>
                      )}
                    </div>
                    <div className="identity-info">
                      <span className="identity-name">{agent?.name || state.identity?.name || 'Research Assistant'}</span>
                      <span className="identity-description">
                        {(agent?.description || state.identity?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...').slice(0, 80)}...
                      </span>
                    </div>
                  </div>
                </div>
                <div className="review-card">
                  <div className="review-card-header">
                    <h3 className="review-card-title">Instructions</h3>
                    <button className="edit-btn" onClick={() => navigate('/agents/create/instructions')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="review-card-divider" />
                  <div className="review-card-content">
                    <span className="instruction-template">{agent?.instruction_template || state.instructions?.template || 'Custom Template'}</span>
                    <span className="instruction-content">
                      {(agent?.instructions || state.instructions?.content || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...').slice(0, 100)}...
                    </span>
                  </div>
                </div>
                <div className="review-card">
                  <div className="review-card-header">
                    <h3 className="review-card-title">Intelligence Model</h3>
                    <button className="edit-btn" onClick={() => navigate('/agents/create/intelligence')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="review-card-divider" />
                  <div className="review-card-content model-content">
                    <div className="model-info">
                      <span className="model-name">{agent?.model_name || 'GPT-5.4'}</span>
                      <span className="model-description">Most capable model for complex reasoning</span>
                    </div>
                    <div className="recommended-badge">
                      <span className="recommended-dot" />
                      <span>Recommended</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="wizard-footer">
          <button className="btn-secondary" onClick={() => navigate('/agents/create/preview')}>
            Previous
          </button>
          <button className="btn-primary publish-btn" onClick={handlePublish} disabled={isPublishing || isLoading}>
            {isPublishing ? 'Publishing...' : 'Publish Agent'}
          </button>
        </div>
      </div>
      <style>{publishPageStyles}</style>
    </Layout>
  );
}

const publishPageStyles = `
.wizard-container {
  min-height: calc(100vh - 72px);
  display: flex;
  flex-direction: column;
  background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
  position: relative;
}
.wizard-content {
  flex: 1;
  display: flex;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-8);
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}
.wizard-sidebar-panel {
  width: 197px;
  min-width: 197px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: var(--space-4);
  height: fit-content;
}
.wizard-sidebar-header {
  margin-bottom: var(--space-6);
}
.wizard-sidebar-title {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  letter-spacing: -0.14px;
  margin-bottom: var(--space-2);
}
.wizard-completion {
  font-size: 10px;
  font-weight: 400;
  color: #74777A;
  letter-spacing: -0.1px;
  display: block;
  margin-bottom: var(--space-2);
}
.wizard-progress-bar {
  height: 6px;
  background: rgba(223, 231, 232, 0.6);
  border-radius: 888px;
  overflow: hidden;
}
.wizard-progress-fill {
  height: 100%;
  background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
  border-radius: 888px;
  transition: width 0.3s ease;
}
.wizard-steps {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.wizard-step {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wizard-step-indicator {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #46AFB8;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.wizard-step-indicator.completed {
  background: #46AFB8;
  border-color: #46AFB8;
}
.wizard-step-indicator.current {
  border-color: #46AFB8;
  background: transparent;
}
.wizard-step-label {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 150%;
  letter-spacing: -0.14px;
}
.wizard-main-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.wizard-header {
  margin-bottom: var(--space-2);
}
.wizard-title {
  font-size: 18px;
  font-weight: 500;
  color: #1D163D;
  margin-bottom: var(--space-2);
}
.wizard-subtitle {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
}
.review-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.review-card {
  background: #FFFFFF;
  border-radius: 8px;
  padding: var(--space-3) var(--space-4);
}
.review-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}
.review-card-title {
  font-size: 16px;
  font-weight: 500;
  color: #1F2937;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.edit-btn {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
}
.edit-btn span {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 20px;
  letter-spacing: -0.15px;
}
.review-card-divider {
  height: 1px;
  background: var(--color-border);
  margin-bottom: var(--space-3);
}
.review-card-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.identity-content {
  flex-direction: row;
  align-items: center;
  gap: var(--space-4);
}
.identity-icon-wrapper {
  width: 40px;
  height: 40px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.identity-icon-img {
  width: 24px;
  height: 24px;
  border-radius: 28px;
}
.identity-icon-placeholder {
  font-size: 20px;
}
.identity-info {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.identity-name {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.identity-description {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  line-height: 20px;
  letter-spacing: -0.15px;
}
.instruction-template {
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  line-height: 24px;
  letter-spacing: -0.31px;
}
.instruction-content {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  line-height: 23px;
  letter-spacing: -0.28px;
}
.model-content {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.model-info {
  display: flex;
  flex-direction: column;
}
.model-name {
  font-size: 14px;
  font-weight: 400;
  color: #1D163D;
  letter-spacing: -0.14px;
}
.model-description {
  font-size: 14px;
  font-weight: 400;
  color: #74777A;
  letter-spacing: -0.14px;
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
.recommended-badge span:last-child {
  font-size: 10px;
  font-weight: 400;
  color: #1D163D;
  line-height: 150%;
  letter-spacing: -0.1px;
}
.recommended-dot {
  width: 5px;
  height: 5px;
  background: #46AFB8;
  border-radius: 50%;
}
.wizard-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-8);
  background: #FFFEFE;
  border-radius: 8px;
  box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
  margin: 0 var(--space-4) var(--space-4) var(--space-4);
  max-width: 1184px;
  margin-left: auto;
  margin-right: auto;
  width: calc(100% - 32px);
}
.btn-secondary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: 12px 16px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #1D163D;
  cursor: pointer;
  transition: background 0.15s ease;
}
.btn-secondary:hover {
  background: #F5F8F8;
}
.btn-primary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: 12px 16px;
  background: #46AFB8;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #FFFFFF;
  cursor: pointer;
  transition: background 0.15s ease;
}
.btn-primary:hover:not(:disabled) {
  background: #3a9aa3;
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.publish-btn {
  min-width: 134px;
}
.error-banner {
  background: #FEE2E2;
  border: 1px solid #EF4444;
  border-radius: 8px;
  padding: var(--space-3) var(--space-4);
  color: #991B1B;
  font-size: 14px;
  margin-bottom: var(--space-4);
}
.loading-state {
  text-align: center;
  padding: var(--space-8);
  color: #74777A;
  font-size: 14px;
}
.success-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 144px);
  text-align: center;
  padding: var(--space-8);
}
.confetti {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  background: radial-gradient(circle at 50% 30%, rgba(70, 175, 184, 0.1) 0%, transparent 50%);
}
.success-icon {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #46AFB8 0%, #62D1D8 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: var(--space-6);
}
.success-icon img {
  filter: brightness(0) invert(1);
}
.success-title {
  font-size: 28px;
  font-weight: 600;
  color: #1D163D;
  margin-bottom: var(--space-3);
}
.success-message {
  font-size: 16px;
  font-weight: 400;
  color: #74777A;
  margin-bottom: var(--space-8);
  max-width: 400px;
}
.success-actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
@media (max-width: 768px) {
  .wizard-content {
    flex-direction: column;
    padding: var(--space-4);
  }
  .wizard-sidebar-panel {
    width: 100%;
    min-width: unset;
  }
  .wizard-footer {
    flex-direction: column;
    gap: var(--space-3);
  }
  .wizard-footer button {
    width: 100%;
  }
}
`;