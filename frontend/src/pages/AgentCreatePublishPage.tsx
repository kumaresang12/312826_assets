import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import AgentCreationWizardShell from '../components/AgentCreationWizardShell';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_agent, publish_agent, BASE } from '../api-client';
import type { AgentResponse } from '../types';
import './AgentCreatePublishPage.css';
export default function AgentCreatePublishPage() {
  const navigate = useNavigate();
  const { state } = useAgentCreationWizard();
  const [agent, setAgent] = useState<AgentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAgent();
  }, [state.agentId]);
  const handlePublish = async () => {
    if (!state.agentId) {
      setError('No agent to publish');
      return;
    }
    setIsPublishing(true);
    setError(null);
    try {
      await publish_agent(state.agentId);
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
  const handleEditSection = (section: string) => {
    switch (section) {
      case 'identity':
        navigate('/agents/create');
        break;
      case 'instructions':
        navigate('/agents/create/instructions');
        break;
      case 'intelligence':
        navigate('/agents/create/intelligence');
        break;
      default:
        break;
    }
  };
  const identityName = state.identity?.name || agent?.name || 'Research Assistant';
  const identityDescription = state.identity?.description || agent?.description || 'A Research Assistant agent that gathers, analyzes, and synthesizes information ...';
  const identityIcon = state.identity?.icon || agent?.icon || '';
  const instructionsTemplate = state.instructions?.instruction_template || agent?.instruction_template || 'Custom Template';
  const instructionsContent = state.instructions?.instructions || agent?.instructions || 'Act as a reliable research partner that gathers, analyzes, and synthesizes information to deliver clear, ...';
  const modelName = agent?.model_name || 'GPT-5.4';
  if (isPublished) {
    return (
      <Layout>
        <div className="publish-page">
          <AgentCreationWizardShell />
          <div className="wizard-form">
            <div className="success-celebration">
              <div className="success-icon">
                <img src={`${BASE}/icons/check.svg`} alt="Success" style={{ width: 48, height: 48 }} />
              </div>
              <h2 className="success-title">Agent Published Successfully!</h2>
              <p className="success-message">Your agent "{identityName}" is now live and ready to use in your workspace.</p>
              <div className="success-actions">
                <button className="btn-secondary" onClick={handleCreateAnother}>Create Another Agent</button>
                <button className="btn-primary" onClick={() => navigate('/')}>Go to Dashboard</button>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }
  return (
    <Layout>
      <div className="publish-page">
        <AgentCreationWizardShell />
        <div className="wizard-form">
          <div className="publish-header">
            <h1 className="publish-title">Review & Publish</h1>
            <p className="publish-subtitle">Everything looks good? Hit publish to deploy your agent to the workspace.</p>
          </div>
          {error && <div className="error-banner">{error}</div>}
          {isLoading ? (
            <div className="loading-state">Loading agent details...</div>
          ) : (
            <div className="summary-sections">
              <div className="summary-section">
                <div className="summary-card">
                  <div className="summary-card-header">
                    <h3 className="summary-card-title">Identity</h3>
                    <button className="edit-button" onClick={() => handleEditSection('identity')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="summary-card-divider" />
                  <div className="summary-card-content identity-content">
                    <div className="identity-icon-wrap">
                      {identityIcon ? (
                        <img src={identityIcon} alt={identityName} className="identity-icon-img" />
                      ) : (
                        <div className="identity-icon-placeholder" />
                      )}
                    </div>
                    <div className="identity-details">
                      <span className="identity-name">{identityName}</span>
                      <span className="identity-description">{identityDescription}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="summary-section">
                <div className="summary-card">
                  <div className="summary-card-header">
                    <h3 className="summary-card-title">Instructions</h3>
                    <button className="edit-button" onClick={() => handleEditSection('instructions')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="summary-card-divider" />
                  <div className="summary-card-content instructions-content">
                    <span className="instructions-template">{instructionsTemplate}</span>
                    <span className="instructions-text">{instructionsContent}</span>
                  </div>
                </div>
              </div>
              <div className="summary-section">
                <div className="summary-card">
                  <div className="summary-card-header">
                    <h3 className="summary-card-title">Intelligence Model</h3>
                    <button className="edit-button" onClick={() => handleEditSection('intelligence')}>
                      <img src={`${BASE}/icons/button-30.svg`} alt="Edit" style={{ width: 14, height: 14 }} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="summary-card-divider" />
                  <div className="summary-card-content intelligence-content">
                    <div className="model-info">
                      <span className="model-name">{modelName}</span>
                      <span className="model-description">Most capable model for complex reasoning</span>
                    </div>
                    <div className="model-badge">
                      <span className="badge-dot" />
                      <span className="badge-text">Recommended</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="wizard-nav">
            <button className="btn-secondary" onClick={() => navigate('/agents/create/preview')}>Previous</button>
            <button className="btn-primary publish-btn" onClick={handlePublish} disabled={isPublishing || isLoading}>
              {isPublishing ? 'Publishing...' : 'Publish Agent'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}