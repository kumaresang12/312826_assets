import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_ai_models, update_agent } from '../api-client';
import { useAgentCreationWizard, AgentCreationWizardState } from '../contexts/AgentCreationWizardContext';
import type { AIModelResponse } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', completed: true },
  { label: 'Intelligence', active: true },
  { label: 'Knowledge', inactive: true },
  { label: 'Test & Preview', inactive: true },
  { label: 'Publish', inactive: true }
];

interface PromptExample {
  text: string;
  visible: boolean;
}

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [models, setModels] = useState<AIModelResponse[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>(wizardState.intelligence?.model || 'GPT-5.4');
  const [promptExamples, setPromptExamples] = useState<PromptExample[]>(
    wizardState.intelligence?.promptExamples?.map((text: string) => ({ text, visible: true })) || [
      { text: '', visible: true },
      { text: '', visible: true },
      { text: '', visible: true }
    ]
  );
  const [showModelDropdown, setShowModelDropdown] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState<boolean>(false);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        const response = await get_ai_models();
        setModels(response.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchModels();
  }, []);

  const handleModelSelect = (modelId: string) => {
    setSelectedModel(modelId);
    setShowModelDropdown(false);
  };

  const handleAddExample = () => {
    setPromptExamples([...promptExamples, { text: '', visible: true }]);
  };

  const handleRemoveExample = (index: number) => {
    setPromptExamples(promptExamples.filter((_, i) => i !== index));
  };

  const handleExampleChange = (index: number, value: string) => {
    const updated = [...promptExamples];
    updated[index] = { ...updated[index], text: value };
    setPromptExamples(updated);
  };

  const handleToggleVisibility = (index: number) => {
    const updated = [...promptExamples];
    updated[index] = { ...updated[index], visible: !updated[index].visible };
    setPromptExamples(updated);
  };

  const handleNext = async () => {
    if (!wizardState.agentId) {
      setError('Agent not created yet. Please go back to step 1.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const visibleExamples = promptExamples.filter(e => e.visible && e.text.trim()).map(e => e.text.trim());
      await update_agent(wizardState.agentId, {
        model: selectedModel,
        prompt_examples: visibleExamples.length > 0 ? visibleExamples : null
      });
      setWizardState((prev: AgentCreationWizardState) => ({
        ...prev,
        intelligence: { model: selectedModel, promptExamples: visibleExamples },
        currentStep: 4
      }));
      navigate('/agents/create/knowledge');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/agents/create/instructions');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

  const selectedModelData = models.find(m => m.id === selectedModel || m.name === selectedModel);

  return (
    <Layout>
      <div className="wizard-page-container">
        <style>{`
          .wizard-page-container {
            display: flex;
            min-height: calc(100vh - var(--topbar-height));
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            position: relative;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            margin: var(--space-4);
            padding: var(--space-4);
            display: flex;
            flex-direction: column;
            gap: var(--space-4);
          }
          .wizard-sidebar-header {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-sidebar-title {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            letter-spacing: -0.14px;
          }
          .wizard-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            overflow: hidden;
          }
          .wizard-progress-fill {
            height: 100%;
            width: 28%;
            background: linear-gradient(153deg, #46AFB8, #D9A439);
            border-radius: 888px;
          }
          .wizard-progress-text {
            font-size: var(--font-size-xs);
            color: #74777A;
            letter-spacing: -0.1px;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
            margin-top: var(--space-4);
            border-top: 1px solid var(--color-border);
            padding-top: var(--space-4);
          }
          .wizard-step {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .wizard-step-indicator {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .wizard-step-indicator.completed {
            background: #46AFB8;
          }
          .wizard-step-indicator.active {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.inactive {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-label {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.inactive {
            font-weight: var(--font-weight-regular);
            color: #74777A;
          }
          .wizard-main {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: var(--space-4);
            padding-left: 0;
          }
          .wizard-content {
            flex: 1;
            display: flex;
            gap: var(--space-6);
          }
          .wizard-form-area {
            flex: 1;
            max-width: 771px;
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: var(--font-size-2xl);
            font-weight: var(--font-weight-medium);
            color: #1D163D;
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: var(--font-size-md);
            color: #74777A;
            line-height: 100%;
          }
          .model-selector {
            margin-bottom: var(--space-4);
          }
          .model-selector-label {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
            margin-bottom: var(--space-2);
            display: block;
          }
          .model-dropdown {
            position: relative;
          }
          .model-dropdown-trigger {
            width: 100%;
            height: 60px;
            padding: 0 var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #74777A;
            letter-spacing: -0.28px;
          }
          .model-dropdown-trigger:hover {
            border-color: #46AFB8;
          }
          .model-dropdown-trigger.open {
            border-color: #46AFB8;
          }
          .model-dropdown-trigger.has-value {
            color: #1D163D;
          }
          .model-dropdown-arrow {
            width: 20px;
            height: 20px;
            transition: transform 0.2s ease;
          }
          .model-dropdown-arrow.open {
            transform: rotate(180deg);
          }
          .model-dropdown-menu {
            position: absolute;
            top: calc(100% + 4px);
            left: 0;
            right: 0;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
            z-index: 100;
            max-height: 200px;
            overflow-y: auto;
          }
          .model-dropdown-option {
            padding: var(--space-3) var(--space-4);
            cursor: pointer;
            font-size: var(--font-size-md);
            color: #1D163D;
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .model-dropdown-option:hover {
            background: #F5F8F8;
          }
          .model-dropdown-option.selected {
            background: #F5F8F8;
          }
          .model-recommended-badge {
            font-size: 11px;
            color: #46AFB8;
            font-weight: var(--font-weight-medium);
          }
          .prompt-examples {
            background: transparent;
          }
          .prompt-examples-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: var(--space-3);
          }
          .prompt-examples-label-wrapper {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            position: relative;
          }
          .prompt-examples-label {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
          }
          .prompt-examples-info-icon {
            width: 15px;
            height: 15px;
            cursor: pointer;
          }
          .prompt-examples-tooltip {
            position: absolute;
            top: 100%;
            left: 106px;
            margin-top: var(--space-1);
            padding: 9px 11px;
            background: #FFFFFF;
            border: 1px solid #74777A;
            border-radius: 4px;
            box-shadow: 0px 4px 10px 0px rgba(0, 0, 0, 0.09);
            z-index: 10;
            width: 229px;
          }
          .prompt-examples-tooltip-text {
            font-size: 11px;
            font-family: var(--font-family-graphik);
            color: #74777A;
            line-height: 16px;
            letter-spacing: -0.22px;
          }
          .add-example-btn {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 0;
          }
          .add-example-icon {
            width: 20px;
            height: 20px;
            border-radius: 888px;
            background: linear-gradient(151deg, #46AFB8, #D9A439);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .add-example-icon img {
            width: 12px;
            height: 12px;
          }
          .add-example-text {
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #1D163D;
            letter-spacing: -0.15px;
          }
          .prompt-example-row {
            display: flex;
            gap: var(--space-2);
            margin-bottom: var(--space-2);
          }
          .prompt-example-input {
            flex: 1;
            height: 48px;
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #1D163D;
            letter-spacing: -0.28px;
          }
          .prompt-example-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .prompt-example-input:focus {
            outline: none;
            border-color: #46AFB8;
          }
          .prompt-example-action-btn {
            width: 50px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            cursor: pointer;
          }
          .prompt-example-action-btn:hover {
            border-color: #46AFB8;
          }
          .prompt-example-action-btn img {
            width: 20px;
            height: 20px;
          }
          .visibility-toggle {
            width: 24px;
            height: 24px;
            position: relative;
          }
          .visibility-toggle-track {
            width: 24px;
            height: 8px;
            background: #DFE7E8;
            border-radius: 777px;
            position: absolute;
            top: 8px;
            left: 0;
          }
          .visibility-toggle-thumb {
            width: 12px;
            height: 12px;
            background: #74777A;
            border-radius: 50%;
            position: absolute;
            top: 6px;
            left: 12px;
            transition: left 0.2s ease, background 0.2s ease;
          }
          .visibility-toggle.off .visibility-toggle-thumb {
            left: 0;
            background: #ABB2B3;
          }
          .wizard-chat-preview {
            width: 353px;
            min-width: 353px;
          }
          .chat-preview-content {
            font-size: var(--font-size-md);
            color: #1D163D;
            line-height: 150%;
            letter-spacing: -0.15px;
          }
          .chat-preview-actions {
            display: flex;
            align-items: center;
            gap: var(--space-4);
            margin-top: var(--space-6);
          }
          .chat-preview-action {
            display: flex;
            align-items: center;
            gap: var(--space-1);
          }
          .chat-preview-action img {
            width: 16px;
            height: 16px;
          }
          .chat-preview-action span {
            font-size: 11px;
            color: #74777A;
            line-height: 150%;
            letter-spacing: -0.12px;
          }
          .wizard-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: var(--space-4) var(--space-6);
            background: #FFFEFE;
            border-radius: var(--radius-sm);
            box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
            margin-top: var(--space-4);
          }
          .btn-previous {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #1D163D;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-previous:hover {
            background: #F5F8F8;
          }
          .btn-next {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            padding: var(--space-3) var(--space-4);
            min-width: 120px;
            background: #46AFB8;
            border: none;
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #FFFFFF;
            cursor: pointer;
            transition: background-color 0.2s ease;
          }
          .btn-next:hover:not(:disabled) {
            background: #3D9BA3;
          }
          .btn-next:disabled {
            opacity: 0.7;
            cursor: not-allowed;
          }
          .error-banner {
            padding: var(--space-3) var(--space-4);
            background: #FEF2F2;
            border: 1px solid #FCA5A5;
            border-radius: 6px;
            color: #DC2626;
            margin-bottom: var(--space-4);
          }
          .tab-bar {
            display: flex;
            align-items: center;
            border-bottom: 1px solid var(--color-border);
            margin-bottom: var(--space-4);
            position: relative;
          }
          .tab-item {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-2) var(--space-3);
            font-size: var(--font-size-sm);
            color: #1D163D;
            cursor: pointer;
            border: none;
            background: none;
            position: relative;
          }
          .tab-item.active::after {
            content: '';
            position: absolute;
            bottom: -1px;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, #1D163D, #FFFFFF);
          }
          .tab-close {
            width: 16px;
            height: 16px;
            cursor: pointer;
          }
          .tab-add {
            width: 14px;
            height: 14px;
            margin-left: var(--space-2);
            cursor: pointer;
          }
          .check-icon {
            width: 10px;
            height: 10px;
          }
          .loading-skeleton {
            height: 60px;
            background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite;
            border-radius: var(--radius-sm);
          }
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">20% completed</span>
          </div>
          <div className="wizard-steps">
            {WIZARD_STEPS.map((step) => (
              <div key={step.label} className="wizard-step">
                <div className={`wizard-step-indicator ${step.completed ? 'completed' : step.active ? 'active' : 'inactive'}`}>
                  {step.completed && (
                    <img src={`${BASE}/icons/check.svg`} alt="" className="check-icon" />
                  )}
                </div>
                <span className={`wizard-step-label ${step.inactive ? 'inactive' : ''}`}>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="wizard-main">
          <div className="tab-bar">
            <button className="tab-item active">
              <span>Agent creation</span>
              <img src={`${BASE}/icons/agent-creation-6.svg`} alt="Close" className="tab-close" onClick={handleClose} />
            </button>
            <img src={`${BASE}/icons/plus.svg`} alt="Add" className="tab-add" />
          </div>
          <div className="wizard-content">
            <div className="wizard-form-area">
              <div className="wizard-header">
                <h1 className="wizard-header-title">Choose your model</h1>
                <p className="wizard-header-subtitle">Select the AI model that powers this agent, and provide example prompts to guide users.</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="model-selector">
                <span className="model-selector-label">Model Selection</span>
                {isLoading ? (
                  <div className="loading-skeleton"></div>
                ) : (
                  <div className="model-dropdown">
                    <button
                      type="button"
                      className={`model-dropdown-trigger ${showModelDropdown ? 'open' : ''} ${selectedModel ? 'has-value' : ''}`}
                      onClick={() => setShowModelDropdown(!showModelDropdown)}
                    >
                      <span>{selectedModelData?.name || selectedModel || 'Select the model the agent will use'}</span>
                      <img
                        src={`${BASE}/icons/outline.svg`}
                        alt=""
                        className={`model-dropdown-arrow ${showModelDropdown ? 'open' : ''}`}
                      />
                    </button>
                    {showModelDropdown && (
                      <div className="model-dropdown-menu">
                        {models.map((model) => (
                          <div
                            key={model.id}
                            className={`model-dropdown-option ${selectedModel === model.id || selectedModel === model.name ? 'selected' : ''}`}
                            onClick={() => handleModelSelect(model.id)}
                          >
                            <span>{model.name}</span>
                            {model.is_recommended && (
                              <span className="model-recommended-badge">Recommended</span>
                            )}
                          </div>
                        ))}
                        {models.length === 0 && (
                          <>
                            <div className="model-dropdown-option" onClick={() => handleModelSelect('GPT-5.4')}>
                              <span>GPT-5.4</span>
                              <span className="model-recommended-badge">Recommended</span>
                            </div>
                            <div className="model-dropdown-option" onClick={() => handleModelSelect('GPT-5.3')}>
                              <span>GPT-5.3</span>
                            </div>
                            <div className="model-dropdown-option" onClick={() => handleModelSelect('GPT-40')}>
                              <span>GPT-40</span>
                            </div>
                            <div className="model-dropdown-option" onClick={() => handleModelSelect('Claude Sonnet')}>
                              <span>Claude Sonnet</span>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="prompt-examples">
                <div className="prompt-examples-header">
                  <div className="prompt-examples-label-wrapper">
                    <span className="prompt-examples-label">Prompt Examples</span>
                    <img
                      src={`${BASE}/icons/info-circle.svg`}
                      alt="Info"
                      className="prompt-examples-info-icon"
                      onMouseEnter={() => setShowTooltip(true)}
                      onMouseLeave={() => setShowTooltip(false)}
                    />
                    {showTooltip && (
                      <div className="prompt-examples-tooltip">
                        <span className="prompt-examples-tooltip-text">Test your agent with example prompts. Improve it by adding conversation starters for common tasks.</span>
                      </div>
                    )}
                  </div>
                  <button type="button" className="add-example-btn" onClick={handleAddExample}>
                    <div className="add-example-icon">
                      <img src={`${BASE}/icons/button-34.svg`} alt="" />
                    </div>
                    <span className="add-example-text">Add Example</span>
                  </button>
                </div>
                <div className="prompt-examples-list">
                  {promptExamples.map((example, index) => (
                    <div key={index} className="prompt-example-row">
                      <input
                        type="text"
                        className="prompt-example-input"
                        placeholder={`Example ${index + 1}: "What are the latest tech trends?"`}
                        value={example.text}
                        onChange={(e) => handleExampleChange(index, e.target.value)}
                      />
                      <button
                        type="button"
                        className="prompt-example-action-btn"
                        onClick={() => handleToggleVisibility(index)}
                        title={example.visible ? 'Hide example' : 'Show example'}
                      >
                        <div className={`visibility-toggle ${example.visible ? '' : 'off'}`}>
                          <div className="visibility-toggle-track"></div>
                          <div className="visibility-toggle-thumb"></div>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="prompt-example-action-btn"
                        onClick={() => handleRemoveExample(index)}
                        title="Delete example"
                      >
                        <img src={`${BASE}/icons/trash-01.svg`} alt="Delete" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="wizard-chat-preview">
              <p className="chat-preview-content">
                Create an agent to automate tasks, generate insights, and support your workflows. Customize its behavior, knowledge, and capabilities to get consistent, goal-driven results
              </p>
              <div className="chat-preview-actions">
                <div className="chat-preview-action">
                  <img src={`${BASE}/icons/clock.svg`} alt="Time" />
                  <span>2s</span>
                </div>
                <img src={`${BASE}/icons/copy-06.svg`} alt="Copy" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-up.svg`} alt="Like" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/thumbs-down.svg`} alt="Dislike" style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <img src={`${BASE}/icons/container-6.svg`} alt="More" style={{ width: 16, height: 16, cursor: 'pointer' }} />
              </div>
            </div>
          </div>
          <div className="wizard-footer">
            <button type="button" className="btn-previous" onClick={handlePrevious}>
              Previous
            </button>
            <button type="button" className="btn-next" onClick={handleNext} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}