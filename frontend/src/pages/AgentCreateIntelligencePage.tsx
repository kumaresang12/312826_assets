import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { get_ai_models, BASE } from '../api-client';
import type { AIModelResponse } from '../types';

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [selectedModel, setSelectedModel] = useState<string>(state.intelligence?.model || 'GPT-5.4');
  const [promptExamples, setPromptExamples] = useState<string[]>(state.intelligence?.promptExamples || ['', '', '']);
  const [models, setModels] = useState<AIModelResponse[]>([]);
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [modelsRes] = await Promise.all([get_ai_models()]);
        setModels(modelsRes.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleModelSelect = (modelId: string) => {
    setSelectedModel(modelId);
    setIsModelDropdownOpen(false);
  };

  const handleAddExample = () => {
    if (promptExamples.length < 10) {
      setPromptExamples([...promptExamples, '']);
    }
  };

  const handleExampleChange = (index: number, value: string) => {
    const updated = [...promptExamples];
    updated[index] = value;
    setPromptExamples(updated);
  };

  const handleRemoveExample = (index: number) => {
    const updated = promptExamples.filter((_, i) => i !== index);
    setPromptExamples(updated);
  };

  const handleNext = () => {
    setState((prev) => ({
      ...prev,
      intelligence: { model: selectedModel, promptExamples },
    }));
    navigate('/agents/create/knowledge');
  };

  const handlePrevious = () => {
    setState((prev) => ({
      ...prev,
      intelligence: { model: selectedModel, promptExamples },
    }));
    navigate('/agents/create/instructions');
  };

  const selectedModelData = models.find((m) => m.id === selectedModel || m.name === selectedModel);

  const steps = [
    { label: 'Identity', completed: !!state.identity },
    { label: 'Instructions', completed: !!state.instructions },
    { label: 'Intelligence', completed: false, active: true },
    { label: 'Knowledge', completed: false },
    { label: 'Test & Preview', completed: false },
    { label: 'Publish', completed: false },
  ];

  return (
    <Layout>
      <div className="wizard-layout">
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-card">
            <h2 className="wizard-sidebar-title">Create Agent</h2>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill" style={{ width: '47%' }} />
            </div>
            <span className="wizard-progress-text">20% completed</span>
            <div className="wizard-divider" />
            <div className="wizard-steps">
              {steps.map((step, idx) => (
                <div key={step.label} className="wizard-step">
                  {step.completed ? (
                    <div className="wizard-step-icon wizard-step-icon--completed">
                      <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                    </div>
                  ) : step.active ? (
                    <div className="wizard-step-icon wizard-step-icon--active" />
                  ) : (
                    <div className="wizard-step-icon wizard-step-icon--pending" />
                  )}
                  <span className={`wizard-step-label ${step.active ? 'wizard-step-label--active' : ''} ${step.completed ? 'wizard-step-label--completed' : ''}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="wizard-content">
          <div className="wizard-content-inner">
            <div className="wizard-header">
              <h1 className="wizard-title">Choose your model</h1>
              <p className="wizard-subtitle">Select the AI model that powers this agent, and provide example prompts to guide users.</p>
            </div>
            <div className="wizard-form">
              <div className="form-group">
                <label className="form-label">Model Selection</label>
                <div className="model-selector" onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}>
                  <span className={selectedModelData ? 'model-selector-value' : 'model-selector-placeholder'}>
                    {selectedModelData?.name || 'Select the model the agent will use'}
                  </span>
                  <img
                    src={`${BASE}/icons/outline.svg`}
                    alt="chevron"
                    className="model-selector-chevron"
                    style={{ transform: isModelDropdownOpen ? 'rotate(180deg)' : 'rotate(90deg)' }}
                  />
                </div>
                {isModelDropdownOpen && (
                  <div className="model-dropdown">
                    {loading ? (
                      <div className="model-dropdown-loading">Loading models...</div>
                    ) : (
                      models.map((model) => (
                        <div
                          key={model.id}
                          className={`model-dropdown-item ${selectedModel === model.id || selectedModel === model.name ? 'model-dropdown-item--selected' : ''}`}
                          onClick={() => handleModelSelect(model.id)}
                        >
                          <span className="model-dropdown-name">{model.name}</span>
                          {model.is_recommended && <span className="model-dropdown-badge">Recommended</span>}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div className="form-group">
                <div className="prompt-examples-header">
                  <div className="prompt-examples-label-wrapper">
                    <label className="form-label">Prompt Examples</label>
                    <div className="info-icon-wrapper" onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}>
                      <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 15, height: 15 }} />
                      {showTooltip && (
                        <div className="tooltip">
                          Test your agent with example prompts. Improve it by adding conversation starters for common tasks.
                        </div>
                      )}
                    </div>
                  </div>
                  <button className="add-example-btn" onClick={handleAddExample} disabled={promptExamples.length >= 10}>
                    <div className="add-example-icon">
                      <img src={`${BASE}/icons/button-34.svg`} alt="plus" style={{ width: 12, height: 12 }} />
                    </div>
                    <span>Add Example</span>
                  </button>
                </div>
                <div className="prompt-examples">
                  {promptExamples.map((example, idx) => (
                    <div key={idx} className="example-row">
                      <input
                        type="text"
                        className="example-input"
                        placeholder={`Example ${idx + 1}: "What are the latest tech trends?"`}
                        value={example}
                        onChange={(e) => handleExampleChange(idx, e.target.value)}
                      />
                      <button className="example-toggle-btn">
                        <div className="toggle-track">
                          <div className="toggle-thumb" />
                        </div>
                      </button>
                      <button className="example-delete-btn" onClick={() => handleRemoveExample(idx)}>
                        <img src={`${BASE}/icons/trash-01.svg`} alt="delete" style={{ width: 20, height: 20 }} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button className="wizard-btn wizard-btn--secondary" onClick={handlePrevious}>Previous</button>
            <button className="wizard-btn wizard-btn--primary" onClick={handleNext}>Next</button>
          </div>
        </div>
        <div className="chat-panel">
          <div className="chat-panel-header">
            <span className="chat-panel-title">Chat</span>
            <div className="chat-panel-actions">
              <img src={`${BASE}/icons/clock-fast-forward.svg`} alt="history" style={{ width: 18, height: 18 }} />
              <div className="chat-panel-tabs">
                <img src={`${BASE}/icons/agent-creation-126.svg`} alt="tabs" style={{ width: 11, height: 11 }} />
              </div>
            </div>
          </div>
          <div className="chat-panel-content">
            <p className="chat-panel-intro">
              Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
            </p>
            <div className="chat-panel-meta">
              <div className="chat-meta-item">
                <img src={`${BASE}/icons/clock.svg`} alt="time" style={{ width: 16, height: 16 }} />
                <span>2s</span>
              </div>
              <img src={`${BASE}/icons/copy-06.svg`} alt="copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-up.svg`} alt="thumbs up" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <img src={`${BASE}/icons/thumbs-down.svg`} alt="thumbs down" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              <div className="chat-meta-more">
                <img src={`${BASE}/icons/container-6.svg`} alt="more" style={{ width: 3, height: 14 }} />
              </div>
            </div>
          </div>
          <div className="chat-panel-input-wrapper">
            <div className="chat-panel-input-box">
              <input type="text" placeholder="Type here" className="chat-panel-input" />
              <div className="chat-panel-input-actions">
                <div className="chat-input-tags">
                  <div className="chat-input-tag">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="chat-input-tag">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </div>
                </div>
                <div className="chat-input-btns">
                  <button className="chat-input-btn">
                    <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-input-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 18, height: 18 }} />
                  </button>
                  <button className="chat-input-btn chat-input-btn--send">
                    <img src={`${BASE}/icons/arrow-3-11.svg`} alt="send" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .wizard-layout {
          display: flex;
          min-height: calc(100vh - var(--topbar-height));
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
          position: relative;
        }
        .wizard-sidebar {
          width: 197px;
          min-width: 197px;
          padding: var(--space-4);
          padding-top: 66px;
        }
        .wizard-sidebar-card {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-4);
        }
        .wizard-sidebar-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.14px;
          margin-bottom: var(--space-3);
        }
        .wizard-progress-bar {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
        }
        .wizard-progress-fill {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start), var(--color-gold-end));
          border-radius: 888px;
        }
        .wizard-progress-text {
          font-size: 10px;
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .wizard-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-4) 0;
        }
        .wizard-steps {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .wizard-step {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .wizard-step-icon {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .wizard-step-icon--completed {
          background: var(--color-warning);
        }
        .wizard-step-icon--active {
          border: 2px solid var(--color-warning);
          background: transparent;
        }
        .wizard-step-icon--pending {
          border: 1px solid var(--color-border);
          background: transparent;
        }
        .wizard-step-label {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .wizard-step-label--active,
        .wizard-step-label--completed {
          font-weight: 500;
          color: var(--color-accent);
        }
        .wizard-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: var(--space-6);
          padding-top: 81px;
          max-width: 800px;
        }
        .wizard-content-inner {
          flex: 1;
        }
        .wizard-header {
          margin-bottom: var(--space-6);
        }
        .wizard-title {
          font-size: 18px;
          font-weight: 500;
          color: var(--color-accent);
          margin-bottom: var(--space-2);
        }
        .wizard-subtitle {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
        }
        .wizard-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-6);
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .form-label {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .model-selector {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-4) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          cursor: pointer;
          height: 60px;
        }
        .model-selector-placeholder {
          font-size: 14px;
          color: rgba(116, 119, 122, 0.5);
          letter-spacing: -0.28px;
        }
        .model-selector-value {
          font-size: 14px;
          color: var(--color-accent);
          letter-spacing: -0.28px;
        }
        .model-selector-chevron {
          width: 20px;
          height: 20px;
          transition: transform 0.2s;
        }
        .model-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
          z-index: 100;
          margin-top: var(--space-1);
        }
        .form-group {
          position: relative;
        }
        .model-dropdown-loading {
          padding: var(--space-4);
          font-size: 14px;
          color: var(--color-primary);
          text-align: center;
        }
        .model-dropdown-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-3) var(--space-4);
          cursor: pointer;
          transition: background 0.15s;
        }
        .model-dropdown-item:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .model-dropdown-item--selected {
          background: rgba(70, 175, 184, 0.1);
        }
        .model-dropdown-name {
          font-size: 14px;
          color: var(--color-accent);
        }
        .model-dropdown-badge {
          font-size: 10px;
          color: var(--color-warning);
          background: rgba(70, 175, 184, 0.1);
          padding: 2px 8px;
          border-radius: 4px;
        }
        .prompt-examples-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .prompt-examples-label-wrapper {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .info-icon-wrapper {
          position: relative;
          cursor: pointer;
        }
        .tooltip {
          position: absolute;
          top: 100%;
          left: 0;
          width: 229px;
          background: #FFFFFF;
          border: 1px solid var(--color-primary);
          border-radius: 4px;
          box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
          padding: 9px 11px;
          font-size: 11px;
          font-family: var(--font-graphik);
          line-height: 16px;
          letter-spacing: -0.22px;
          color: var(--color-primary);
          z-index: 100;
          margin-top: var(--space-2);
        }
        .add-example-btn {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 4px 5px;
          border-radius: 10px;
        }
        .add-example-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .add-example-icon {
          width: 20px;
          height: 20px;
          border-radius: 888px;
          background: linear-gradient(151deg, var(--color-teal-start), var(--color-gold-end));
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .add-example-btn span {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-accent);
          letter-spacing: -0.15px;
        }
        .prompt-examples {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .example-row {
          display: flex;
          gap: var(--space-2);
        }
        .example-input {
          flex: 1;
          padding: var(--space-3) var(--space-4);
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          font-size: 14px;
          color: var(--color-accent);
          letter-spacing: -0.28px;
          height: 48px;
        }
        .example-input::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .example-toggle-btn {
          width: 50px;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .toggle-track {
          width: 24px;
          height: 8px;
          background: var(--color-border);
          border-radius: 777px;
          position: relative;
        }
        .toggle-thumb {
          width: 12px;
          height: 12px;
          background: var(--color-primary);
          border-radius: 50%;
          position: absolute;
          top: -2px;
          right: 0;
        }
        .example-delete-btn {
          width: 50px;
          height: 48px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .example-delete-btn:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: var(--space-4) 0;
          background: #FFFEFE;
          border-radius: 8px;
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          margin-top: var(--space-8);
          padding: var(--space-4) var(--space-4);
        }
        .wizard-btn {
          padding: var(--space-3) var(--space-4);
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .wizard-btn:hover {
          opacity: 0.9;
        }
        .wizard-btn--secondary {
          background: #FFFFFF;
          border: 1px solid var(--color-warning);
          color: var(--color-accent);
        }
        .wizard-btn--primary {
          background: var(--color-warning);
          border: none;
          color: #FFFFFF;
          min-width: 120px;
        }
        .chat-panel {
          width: 376px;
          min-width: 376px;
          border-left: 1px solid var(--color-border);
          background: #FFFFFF;
          display: flex;
          flex-direction: column;
          padding-top: 15px;
        }
        .chat-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 var(--space-4);
          height: 48px;
          border-bottom: 1px solid var(--color-border);
        }
        .chat-panel-title {
          font-size: 12px;
          font-weight: 400;
          color: var(--color-accent);
          letter-spacing: -0.12px;
        }
        .chat-panel-actions {
          display: flex;
          align-items: center;
          gap: var(--space-4);
        }
        .chat-panel-tabs {
          cursor: pointer;
        }
        .chat-panel-content {
          flex: 1;
          padding: var(--space-4);
          overflow-y: auto;
        }
        .chat-panel-intro {
          font-size: 14px;
          font-weight: 400;
          color: var(--color-accent);
          line-height: 150%;
          letter-spacing: -0.15px;
          margin-bottom: var(--space-4);
        }
        .chat-panel-meta {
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
          font-weight: 400;
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .chat-meta-more {
          cursor: pointer;
        }
        .chat-panel-input-wrapper {
          padding: var(--space-3);
        }
        .chat-panel-input-box {
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: var(--space-3);
        }
        .chat-panel-input {
          width: 100%;
          border: none;
          outline: none;
          font-size: 14px;
          color: var(--color-accent);
          margin-bottom: var(--space-6);
        }
        .chat-panel-input::placeholder {
          color: var(--color-primary);
        }
        .chat-panel-input-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .chat-input-tags {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-tag {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          background: #F5F8F8;
          border-radius: 8px;
          padding: 5px var(--space-3);
        }
        .chat-input-tag span {
          font-size: 14px;
          color: var(--color-primary);
          letter-spacing: -0.28px;
        }
        .chat-input-btns {
          display: flex;
          gap: var(--space-2);
        }
        .chat-input-btn {
          width: 30px;
          height: 30px;
          border-radius: 58px;
          border: 1px solid var(--color-border);
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .chat-input-btn--send {
          background: transparent;
        }
      `}</style>
    </Layout>
  );
}