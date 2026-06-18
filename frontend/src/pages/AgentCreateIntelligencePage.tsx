import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, get_models, recommend_model, update_agent } from '../api-client';
import type { ModelResponse, ModelRecommendResponse } from '../types';

interface PromptExample {
  id: string;
  text: string;
  visible: boolean;
}

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [models, setModels] = useState<ModelResponse[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(state.intelligence?.modelId || null);
  const [promptExamples, setPromptExamples] = useState<PromptExample[]>(
    state.intelligence?.promptExamples?.map((text, i) => ({ id: `${i}`, text, visible: true })) || []
  );
  const [recommendation, setRecommendation] = useState<ModelRecommendResponse | null>(null);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const fetchModels = async () => {
    const res = await get_models();
    setModels(res.items);
  };

  const fetchRecommendation = async () => {
    if (!state.instructions?.content) return;
    try {
      const res = await recommend_model({ instructions: state.instructions.content });
      setRecommendation(res);
      if (!selectedModelId && res.recommended_model_id) {
        setSelectedModelId(res.recommended_model_id);
      }
    } catch {
      // Recommendation is optional
    }
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        await Promise.all([fetchModels(), fetchRecommendation()]);
      } catch (e) {
        setSnackbar((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleModelSelect = (modelId: string) => {
    setSelectedModelId(modelId);
    setShowModelDropdown(false);
  };

  const handleAddExample = () => {
    setPromptExamples((prev) => [
      ...prev,
      { id: `${Date.now()}`, text: '', visible: true },
    ]);
  };

  const handleDeleteExample = (id: string) => {
    setPromptExamples((prev) => prev.filter((ex) => ex.id !== id));
  };

  const handleExampleChange = (id: string, text: string) => {
    setPromptExamples((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, text } : ex))
    );
  };

  const handleToggleVisibility = (id: string) => {
    setPromptExamples((prev) =>
      prev.map((ex) => (ex.id === id ? { ...ex, visible: !ex.visible } : ex))
    );
  };

  const handleNext = async () => {
    if (!selectedModelId) {
      setSnackbar('Please select a model');
      return;
    }
    setIsSubmitting(true);
    try {
      if (state.agentId) {
        await update_agent(state.agentId, {
          model_id: selectedModelId,
          prompt_examples: promptExamples.filter((ex) => ex.text.trim()).map((ex) => ex.text),
          current_step: 4,
        });
      }
      setState((prev) => ({
        ...prev,
        intelligence: {
          modelId: selectedModelId,
          promptExamples: promptExamples.filter((ex) => ex.text.trim()).map((ex) => ex.text),
        },
        currentStep: 4,
      }));
      navigate('/agents/create/knowledge');
    } catch (e) {
      setSnackbar((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/agents/create/instructions');
  };

  const selectedModel = models.find((m) => m.id === selectedModelId);
  const progressPercent = 20;

  return (
    <Layout>
      <style>{`
        .intelligence-page {
          display: flex;
          min-height: calc(100vh - 72px);
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          padding-top: 72px;
        }
        .intelligence-sidebar {
          width: 197px;
          min-width: 197px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          margin: var(--space-4);
          padding: var(--space-4);
          height: fit-content;
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-2);
        }
        .sidebar-progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          letter-spacing: -0.1px;
          margin-bottom: var(--space-2);
        }
        .progress-bar-track {
          width: 166px;
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-6);
        }
        .progress-bar-fill {
          height: 6px;
          background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .steps-divider {
          width: 100%;
          height: 1px;
          background: var(--color-border);
          margin-bottom: var(--space-5);
        }
        .wizard-steps {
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
        .step-indicator.active {
          background: transparent;
          border: 2px solid #46AFB8;
        }
        .step-indicator.pending {
          background: transparent;
          border: 1px solid var(--color-border);
        }
        .step-label {
          font-size: var(--font-size-md);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.completed, .step-label.active {
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .step-label.pending {
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
        }
        .intelligence-main {
          flex: 1;
          padding: var(--space-4);
          padding-top: var(--space-8);
          display: flex;
          flex-direction: column;
        }
        .intelligence-header {
          margin-bottom: var(--space-6);
        }
        .intelligence-header h1 {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .intelligence-header p {
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .form-section {
          margin-bottom: var(--space-6);
        }
        .form-label {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
          margin-bottom: var(--space-2);
          display: block;
        }
        .model-selector {
          position: relative;
          width: 771px;
          max-width: 100%;
        }
        .model-dropdown-trigger {
          width: 100%;
          height: 60px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 0 var(--space-4);
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          transition: border-color 0.2s;
        }
        .model-dropdown-trigger:hover {
          border-color: #46AFB8;
        }
        .model-dropdown-trigger span {
          font-size: var(--font-size-md);
          color: var(--color-primary);
          letter-spacing: -0.28px;
          line-height: 23px;
        }
        .model-dropdown-trigger span.selected {
          color: var(--color-accent);
        }
        .model-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
          z-index: 100;
          margin-top: var(--space-1);
          max-height: 240px;
          overflow-y: auto;
        }
        .model-option {
          padding: var(--space-3) var(--space-4);
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 2px;
          transition: background 0.15s;
        }
        .model-option:hover {
          background: var(--color-light);
        }
        .model-option.selected {
          background: rgba(70, 175, 184, 0.1);
        }
        .model-option-name {
          font-size: var(--font-size-md);
          color: var(--color-accent);
          font-weight: var(--font-weight-medium);
        }
        .model-option-desc {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
        }
        .model-option-recommended {
          font-size: var(--font-size-xs);
          color: #46AFB8;
          font-weight: var(--font-weight-medium);
        }
        .prompt-examples {
          width: 771px;
          max-width: 100%;
        }
        .prompt-examples-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: var(--space-3);
        }
        .prompt-examples-label {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .prompt-examples-label span {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .info-icon-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          position: relative;
        }
        .add-example-btn {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
          border-radius: 10px;
        }
        .add-example-icon {
          width: 20px;
          height: 20px;
          background: linear-gradient(151deg, #46AFB8 0%, #D9A439 100%);
          border-radius: 888px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .add-example-btn span {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          letter-spacing: -0.15px;
        }
        .examples-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .example-row {
          display: flex;
          gap: var(--space-2);
          width: 100%;
        }
        .example-input {
          flex: 1;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 0 var(--space-4);
          font-size: var(--font-size-md);
          color: var(--color-accent);
          letter-spacing: -0.28px;
          line-height: 23px;
        }
        .example-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .example-btn {
          width: 50px;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s;
        }
        .example-btn:hover {
          background: var(--color-light);
        }
        .visibility-toggle {
          width: 24px;
          height: 12px;
          position: relative;
          cursor: pointer;
        }
        .visibility-track {
          width: 24px;
          height: 8px;
          background: var(--color-border);
          border-radius: 777px;
          position: absolute;
          top: 2px;
        }
        .visibility-thumb {
          width: 12px;
          height: 12px;
          background: var(--color-primary);
          border-radius: 50%;
          position: absolute;
          top: 0;
          transition: left 0.2s;
        }
        .visibility-toggle.visible .visibility-thumb {
          left: 12px;
          background: #46AFB8;
        }
        .visibility-toggle.hidden .visibility-thumb {
          left: 0;
        }
        .wizard-footer {
          position: fixed;
          bottom: 0;
          left: 240px;
          right: 0;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
          display: flex;
          justify-content: space-between;
          z-index: 50;
        }
        .btn-previous {
          height: 40px;
          padding: 0 var(--space-4);
          background: #FFFFFF;
          border: 1px solid #46AFB8;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-3);
        }
        .btn-next {
          height: 40px;
          padding: 0 var(--space-4);
          background: #46AFB8;
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 120px;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .tooltip-popup {
          position: absolute;
          top: 24px;
          left: 0;
          width: 229px;
          background: #FFFFFF;
          border: 1px solid var(--color-primary);
          border-radius: 4px;
          box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
          padding: 9px 11px;
          z-index: 200;
        }
        .tooltip-popup p {
          font-size: 11px;
          font-family: var(--font-family-graphik);
          color: var(--color-primary);
          line-height: 16px;
          letter-spacing: -0.22px;
        }
        .snackbar {
          position: fixed;
          bottom: 80px;
          left: 50%;
          transform: translateX(-50%);
          background: var(--color-accent);
          color: #FFFFFF;
          padding: var(--space-3) var(--space-4);
          border-radius: var(--radius-sm);
          z-index: 1000;
          font-size: var(--font-size-sm);
        }
        .loading-skeleton {
          width: 100%;
          height: 60px;
          background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: var(--radius-sm);
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          background: #FFFFFF;
          border-left: 1px solid var(--color-border);
          display: flex;
          flex-direction: column;
          height: calc(100vh - 72px);
        }
        .chat-header {
          padding: var(--space-4);
          border-bottom: 1px solid var(--color-border);
        }
        .chat-header-title {
          font-size: var(--font-size-sm);
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-description {
          font-size: var(--font-size-md);
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .chat-meta {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-meta-item {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .chat-meta-item span {
          font-size: 11px;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.12px;
        }
        .chat-input-area {
          padding: var(--space-3);
          border-top: 1px solid var(--color-border);
        }
        .chat-input-box {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-3);
        }
        .chat-input-box input {
          width: 100%;
          border: none;
          outline: none;
          font-size: var(--font-size-md);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .chat-input-box input::placeholder {
          color: var(--color-primary);
        }
        .chat-input-actions {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .chat-action-pill {
          height: 30px;
          padding: 0 var(--space-3);
          background: var(--color-light);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          gap: var(--space-2);
          border: none;
          cursor: pointer;
        }
        .chat-action-pill span {
          font-size: var(--font-size-md);
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-icon-btn {
          width: 30px;
          height: 30px;
          border: 1px solid var(--color-border);
          border-radius: 58px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
      `}</style>
      <div className="intelligence-page">
        <aside className="intelligence-sidebar">
          <h2 className="sidebar-title">Create Agent</h2>
          <p className="sidebar-progress-text">{progressPercent}% completed</p>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="steps-divider" />
          <div className="wizard-steps">
            <div className="wizard-step-item">
              <div className="step-indicator completed">
                <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 10, height: 10 }} />
              </div>
              <span className="step-label completed">Identity</span>
            </div>
            <div className="wizard-step-item">
              <div className="step-indicator completed">
                <img src={`${BASE}/icons/check.svg`} alt="done" style={{ width: 10, height: 10 }} />
              </div>
              <span className="step-label completed">Instructions</span>
            </div>
            <div className="wizard-step-item">
              <div className="step-indicator active" />
              <span className="step-label active">Intelligence</span>
            </div>
            <div className="wizard-step-item">
              <div className="step-indicator pending" />
              <span className="step-label pending">Knowledge</span>
            </div>
            <div className="wizard-step-item">
              <div className="step-indicator pending" />
              <span className="step-label pending">Test & Preview</span>
            </div>
            <div className="wizard-step-item">
              <div className="step-indicator pending" />
              <span className="step-label pending">Publish</span>
            </div>
          </div>
        </aside>
        <main className="intelligence-main">
          <div className="intelligence-header">
            <h1>Choose your model</h1>
            <p>Select the AI model that powers this agent, and provide example prompts to guide users.</p>
          </div>
          <div className="form-section">
            <label className="form-label">Model Selection</label>
            {isLoading ? (
              <div className="loading-skeleton" />
            ) : (
              <div className="model-selector">
                <div
                  className="model-dropdown-trigger"
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                >
                  <span className={selectedModel ? 'selected' : ''}>
                    {selectedModel ? selectedModel.name : 'Select the model the agent will use'}
                  </span>
                  <img
                    src={`${BASE}/icons/outline.svg`}
                    alt="dropdown"
                    style={{ width: 20, height: 20, transform: showModelDropdown ? 'rotate(180deg)' : 'rotate(90deg)' }}
                  />
                </div>
                {showModelDropdown && (
                  <div className="model-dropdown">
                    {models.map((model) => (
                      <div
                        key={model.id}
                        className={`model-option ${selectedModelId === model.id ? 'selected' : ''}`}
                        onClick={() => handleModelSelect(model.id)}
                      >
                        <span className="model-option-name">{model.name}</span>
                        <span className="model-option-desc">{model.description}</span>
                        {recommendation?.recommended_model_id === model.id && (
                          <span className="model-option-recommended">✦ Recommended</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="form-section prompt-examples">
            <div className="prompt-examples-header">
              <div className="prompt-examples-label">
                <span>Prompt Examples</span>
                <button
                  className="info-icon-btn"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                >
                  <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 15, height: 15 }} />
                  {showTooltip && (
                    <div className="tooltip-popup">
                      <p>Test your agent with example prompts. Improve it by adding conversation starters for common tasks.</p>
                    </div>
                  )}
                </button>
              </div>
              <button className="add-example-btn" onClick={handleAddExample}>
                <div className="add-example-icon">
                  <img src={`${BASE}/icons/button-34.svg`} alt="add" style={{ width: 12, height: 12 }} />
                </div>
                <span>Add Example</span>
              </button>
            </div>
            <div className="examples-list">
              {promptExamples.map((example, idx) => (
                <div key={example.id} className="example-row">
                  <input
                    type="text"
                    className="example-input"
                    placeholder={`Example ${idx + 1}: "What are the latest tech trends?"`}
                    value={example.text}
                    onChange={(e) => handleExampleChange(example.id, e.target.value)}
                  />
                  <button
                    className="example-btn"
                    onClick={() => handleToggleVisibility(example.id)}
                    title={example.visible ? 'Hide example' : 'Show example'}
                  >
                    <div className={`visibility-toggle ${example.visible ? 'visible' : 'hidden'}`}>
                      <div className="visibility-track" />
                      <div className="visibility-thumb" />
                    </div>
                  </button>
                  <button
                    className="example-btn"
                    onClick={() => handleDeleteExample(example.id)}
                    title="Delete example"
                  >
                    <img src={`${BASE}/icons/trash-01.svg`} alt="delete" style={{ width: 20, height: 20 }} />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="wizard-footer">
            <button className="btn-previous" onClick={handlePrevious}>
              Previous
            </button>
            <button
              className="btn-next"
              onClick={handleNext}
              disabled={isSubmitting || !selectedModelId}
            >
              {isSubmitting ? 'Saving...' : 'Next'}
            </button>
          </div>
        </main>
        <aside className="chat-panel">
          <div className="chat-header">
            <span className="chat-header-title">Chat</span>
          </div>
          <div className="chat-content">
            <p className="chat-description">
              Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
            </p>
            <div className="chat-meta">
              <div className="chat-meta-item">
                <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 16, height: 16 }} />
                <span>2s</span>
              </div>
              <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-up.svg`} alt="like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-down.svg`} alt="dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/container-6.svg`} alt="more" style={{ width: 16, height: 16, cursor: 'pointer' }} />
            </div>
          </div>
          <div className="chat-input-area">
            <div className="chat-input-box">
              <input type="text" placeholder="Type here" />
              <div className="chat-input-actions">
                <button className="chat-action-pill">
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 18, height: 18 }} />
                </button>
                <button className="chat-action-pill">
                  <span>Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 18, height: 18 }} />
                </button>
                <div style={{ flex: 1 }} />
                <button className="chat-icon-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="attach" style={{ width: 18, height: 18 }} />
                </button>
                <button className="chat-icon-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="voice" style={{ width: 18, height: 18 }} />
                </button>
                <button className="chat-icon-btn">
                  <img src={`${BASE}/icons/arrow-3-11.svg`} alt="send" style={{ width: 12, height: 12 }} />
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
      {snackbar && (
        <div className="snackbar" onClick={() => setSnackbar(null)}>
          {snackbar}
        </div>
      )}
    </Layout>
  );
}