import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard, WizardState } from '../contexts/AgentCreationWizardContext';
import { BASE, get_agent, get_models, update_agent } from '../api-client';
import type { ModelResponse } from '../types';

const WIZARD_STEPS = [
  { key: 'identity', label: 'Identity' },
  { key: 'instructions', label: 'Instructions' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'knowledge', label: 'Knowledge' },
  { key: 'preview', label: 'Test & Preview' },
  { key: 'publish', label: 'Publish' }
];

export default function AgentCreateIntelligencePage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [models, setModels] = useState<ModelResponse[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(state.intelligence?.modelId || null);
  const [promptExamples, setPromptExamples] = useState<string[]>(state.intelligence?.promptExamples || ['', '', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showTooltip, setShowTooltip] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [modelsRes, agentRes] = await Promise.all([
          get_models(),
          state.agentId ? get_agent(state.agentId) : Promise.resolve(null)
        ]);
        setModels(modelsRes.items);
        if (agentRes) {
          if (agentRes.model_id) setSelectedModelId(agentRes.model_id);
          if (agentRes.prompt_examples && agentRes.prompt_examples.length > 0) {
            setPromptExamples(agentRes.prompt_examples);
          }
        }
      } catch (e) {
        console.error('Failed to load data:', e);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [state.agentId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModelSelect = (modelId: string) => {
    setSelectedModelId(modelId);
    setShowModelDropdown(false);
  };

  const handleAddExample = () => {
    setPromptExamples([...promptExamples, '']);
  };

  const handleRemoveExample = (index: number) => {
    setPromptExamples(promptExamples.filter((_, i) => i !== index));
  };

  const handleExampleChange = (index: number, value: string) => {
    const updated = [...promptExamples];
    updated[index] = value;
    setPromptExamples(updated);
  };

  const handleSubmit = async () => {
    if (!state.agentId) return;
    setIsSubmitting(true);
    try {
      await update_agent(state.agentId, {
        model_id: selectedModelId,
        prompt_examples: promptExamples.filter(p => p.trim() !== '')
      });
      setState((prev: WizardState) => ({
        ...prev,
        intelligence: {
          modelId: selectedModelId,
          promptExamples: promptExamples.filter(p => p.trim() !== '')
        }
      }));
      navigate('/agents/create/knowledge');
    } catch (e) {
      console.error('Failed to save intelligence:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedModel = models.find(m => m.id === selectedModelId);
  const completionPercentage = 20;

  return (
    <Layout hideNav>
      <div className="wizard-container">
        <style>{`
          .wizard-container {
            position: relative;
            width: 100%;
            min-height: calc(100vh - 72px);
            background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
            overflow: hidden;
          }
          .wizard-bg-effects {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            pointer-events: none;
            overflow: hidden;
          }
          .wizard-bg-ellipse {
            position: absolute;
            border-radius: 50%;
            filter: blur(300px);
          }
          .wizard-bg-ellipse-1 {
            width: 496px;
            height: 496px;
            right: -70px;
            bottom: -200px;
            background: rgba(239, 227, 203, 0.15);
          }
          .wizard-bg-ellipse-2 {
            width: 496px;
            height: 496px;
            left: 400px;
            top: -400px;
            background: rgba(239, 236, 229, 0.54);
          }
          .wizard-main {
            position: relative;
            z-index: 1;
            display: flex;
            gap: 0;
            padding: 0;
            max-width: 1200px;
            margin: 0 auto;
          }
          .wizard-sidebar {
            width: 197px;
            min-width: 197px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: var(--space-4);
            margin: var(--space-4) 0 var(--space-4) var(--space-4);
            height: fit-content;
          }
          .wizard-sidebar-title {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            letter-spacing: -0.14px;
            margin-bottom: var(--space-2);
          }
          .wizard-sidebar-progress-text {
            font-size: 10px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.1px;
            margin-bottom: var(--space-2);
          }
          .wizard-sidebar-progress-bar {
            height: 6px;
            background: rgba(223, 231, 232, 0.6);
            border-radius: 888px;
            margin-bottom: var(--space-6);
            overflow: hidden;
          }
          .wizard-sidebar-progress-fill {
            height: 100%;
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            border-radius: 888px;
          }
          .wizard-sidebar-divider {
            height: 1px;
            background: var(--color-border);
            margin: var(--space-4) 0;
          }
          .wizard-steps {
            display: flex;
            flex-direction: column;
            gap: var(--space-5);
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
          .wizard-step-indicator.current {
            border: 2px solid #46AFB8;
            background: transparent;
          }
          .wizard-step-indicator.pending {
            border: 1px solid var(--color-border);
            background: transparent;
          }
          .wizard-step-indicator img {
            width: 10px;
            height: 10px;
          }
          .wizard-step-label {
            font-size: 14px;
            line-height: 150%;
            letter-spacing: -0.14px;
          }
          .wizard-step-label.completed,
          .wizard-step-label.current {
            font-weight: 500;
            color: var(--color-accent);
          }
          .wizard-step-label.pending {
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-content {
            flex: 1;
            padding: var(--space-6) var(--space-8);
          }
          .wizard-header {
            margin-bottom: var(--space-6);
          }
          .wizard-header-title {
            font-size: 18px;
            font-weight: 500;
            color: var(--color-accent);
            margin-bottom: var(--space-2);
          }
          .wizard-header-subtitle {
            font-size: 14px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .wizard-form {
            display: flex;
            flex-direction: column;
            gap: var(--space-6);
          }
          .wizard-form-group {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .wizard-form-label {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
            letter-spacing: -0.12px;
          }
          .model-selector {
            position: relative;
          }
          .model-selector-trigger {
            width: 100%;
            max-width: 771px;
            height: 60px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: 0 var(--space-4);
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
          }
          .model-selector-trigger:hover {
            border-color: #ABB2B3;
          }
          .model-selector-text {
            font-size: 14px;
            font-weight: 400;
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .model-selector-text.placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .model-selector-text.selected {
            color: var(--color-accent);
          }
          .model-selector-arrow {
            width: 20px;
            height: 20px;
            transition: transform 0.2s ease;
          }
          .model-selector-arrow.open {
            transform: rotate(180deg);
          }
          .model-dropdown {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            max-width: 771px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.1);
            z-index: 100;
            margin-top: var(--space-1);
            max-height: 240px;
            overflow-y: auto;
          }
          .model-dropdown-item {
            padding: var(--space-3) var(--space-4);
            cursor: pointer;
            display: flex;
            flex-direction: column;
            gap: 2px;
          }
          .model-dropdown-item:hover {
            background: rgba(70, 175, 184, 0.08);
          }
          .model-dropdown-item.selected {
            background: rgba(70, 175, 184, 0.12);
          }
          .model-dropdown-item-name {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .model-dropdown-item-desc {
            font-size: 12px;
            font-weight: 400;
            color: var(--color-primary);
          }
          .model-recommended-badge {
            background: linear-gradient(153deg, #46AFB8 0%, #D9A439 100%);
            color: #FFFFFF;
            font-size: 10px;
            font-weight: 500;
            padding: 2px 6px;
            border-radius: 4px;
          }
          .prompt-examples-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: var(--space-2);
          }
          .prompt-examples-label-wrapper {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            position: relative;
          }
          .prompt-examples-info {
            width: 15px;
            height: 15px;
            cursor: pointer;
          }
          .prompt-examples-tooltip {
            position: absolute;
            left: calc(100% + 8px);
            top: 50%;
            transform: translateY(-50%);
            width: 229px;
            padding: 9px 11px;
            background: #FFFFFF;
            border: 1px solid var(--color-primary);
            border-radius: 4px;
            box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.09);
            z-index: 50;
          }
          .prompt-examples-tooltip-text {
            font-size: 11px;
            font-weight: 400;
            font-family: var(--font-family-graphik);
            line-height: 16px;
            letter-spacing: -0.22px;
            color: var(--color-primary);
          }
          .add-example-btn {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            background: transparent;
            border: none;
            cursor: pointer;
            padding: 4px;
            border-radius: 10px;
          }
          .add-example-btn:hover {
            background: rgba(0, 0, 0, 0.02);
          }
          .add-example-icon {
            width: 20px;
            height: 20px;
            border-radius: 888px;
            background: linear-gradient(151deg, #46AFB8 0%, #D9A439 100%);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .add-example-icon img {
            width: 12px;
            height: 12px;
          }
          .add-example-text {
            font-size: 14px;
            font-weight: 500;
            color: var(--color-accent);
            letter-spacing: -0.15px;
          }
          .prompt-examples-list {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
          }
          .prompt-example-item {
            display: flex;
            gap: var(--space-2);
          }
          .prompt-example-input {
            flex: 1;
            max-width: 655px;
            height: 48px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: 8px;
            padding: 0 var(--space-4);
            font-size: 14px;
            font-weight: 400;
            color: var(--color-accent);
            letter-spacing: -0.28px;
            line-height: 23px;
          }
          .prompt-example-input::placeholder {
            color: rgba(116, 119, 122, 0.5);
          }
          .prompt-example-input:focus {
            outline: none;
            border-color: #46AFB8;
          }
          .prompt-example-btn {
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
          .prompt-example-btn:hover {
            background: rgba(0, 0, 0, 0.02);
          }
          .prompt-example-btn img {
            width: 20px;
            height: 20px;
          }
          .wizard-footer {
            position: fixed;
            bottom: 0;
            left: 197px;
            right: 0;
            background: #FFFEFE;
            border-radius: 8px;
            box-shadow: 0px -2px 17px rgba(55, 99, 103, 0.08);
            padding: var(--space-4) var(--space-8);
            display: flex;
            justify-content: space-between;
            align-items: center;
            z-index: 50;
            margin: 0 var(--space-4) var(--space-4) var(--space-4);
          }
          .wizard-btn {
            height: 40px;
            padding: 0 var(--space-4);
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-3);
            min-width: 96px;
          }
          .wizard-btn-secondary {
            background: #FFFFFF;
            border: 1px solid #46AFB8;
            color: var(--color-accent);
          }
          .wizard-btn-secondary:hover {
            background: rgba(70, 175, 184, 0.05);
          }
          .wizard-btn-primary {
            background: #46AFB8;
            border: none;
            color: #FFFFFF;
            min-width: 120px;
          }
          .wizard-btn-primary:hover {
            background: #3d9aa2;
          }
          .wizard-btn-primary:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }
          .wizard-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 400px;
            font-size: 14px;
            color: var(--color-primary);
          }
          @media (max-width: 768px) {
            .wizard-main {
              flex-direction: column;
            }
            .wizard-sidebar {
              width: 100%;
              min-width: 100%;
              margin: var(--space-4);
            }
            .wizard-footer {
              left: 0;
            }
          }
        `}</style>

        <div className="wizard-bg-effects">
          <div className="wizard-bg-ellipse wizard-bg-ellipse-1" />
          <div className="wizard-bg-ellipse wizard-bg-ellipse-2" />
        </div>

        <div className="wizard-main">
          <div className="wizard-sidebar">
            <div className="wizard-sidebar-title">Create Agent</div>
            <div className="wizard-sidebar-progress-text">{completionPercentage}% completed</div>
            <div className="wizard-sidebar-progress-bar">
              <div className="wizard-sidebar-progress-fill" style={{ width: `${completionPercentage}%` }} />
            </div>
            <div className="wizard-sidebar-divider" />
            <div className="wizard-steps">
              {WIZARD_STEPS.map((step, idx) => {
                const stepNum = idx + 1;
                const isCompleted = stepNum < 3;
                const isCurrent = stepNum === 3;
                const status = isCompleted ? 'completed' : isCurrent ? 'current' : 'pending';
                return (
                  <div key={step.key} className="wizard-step">
                    <div className={`wizard-step-indicator ${status}`}>
                      {isCompleted && <img src={`${BASE}/icons/check.svg`} alt="Completed" />}
                    </div>
                    <span className={`wizard-step-label ${status}`}>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="wizard-content">
            <div className="wizard-header">
              <h1 className="wizard-header-title">Choose your model</h1>
              <p className="wizard-header-subtitle">
                Select the AI model that powers this agent, and provide example prompts to guide users.
              </p>
            </div>

            {isLoading ? (
              <div className="wizard-loading">Loading...</div>
            ) : (
              <div className="wizard-form">
                <div className="wizard-form-group">
                  <label className="wizard-form-label">Model Selection</label>
                  <div className="model-selector" ref={dropdownRef}>
                    <div
                      className="model-selector-trigger"
                      onClick={() => setShowModelDropdown(!showModelDropdown)}
                    >
                      <span className={`model-selector-text ${selectedModel ? 'selected' : 'placeholder'}`}>
                        {selectedModel ? selectedModel.name : 'Select the model the agent will use'}
                      </span>
                      <img
                        src={`${BASE}/icons/outline.svg`}
                        alt="Expand"
                        className={`model-selector-arrow ${showModelDropdown ? 'open' : ''}`}
                      />
                    </div>
                    {showModelDropdown && (
                      <div className="model-dropdown">
                        {models.map(model => (
                          <div
                            key={model.id}
                            className={`model-dropdown-item ${selectedModelId === model.id ? 'selected' : ''}`}
                            onClick={() => handleModelSelect(model.id)}
                          >
                            <span className="model-dropdown-item-name">
                              {model.name}
                              {model.is_recommended && (
                                <span className="model-recommended-badge">Recommended</span>
                              )}
                            </span>
                            <span className="model-dropdown-item-desc">{model.description}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="wizard-form-group">
                  <div className="prompt-examples-header">
                    <div className="prompt-examples-label-wrapper">
                      <label className="wizard-form-label">Prompt Examples</label>
                      <img
                        src={`${BASE}/icons/info-circle.svg`}
                        alt="Info"
                        className="prompt-examples-info"
                        onMouseEnter={() => setShowTooltip(true)}
                        onMouseLeave={() => setShowTooltip(false)}
                      />
                      {showTooltip && (
                        <div className="prompt-examples-tooltip">
                          <span className="prompt-examples-tooltip-text">
                            Test your agent with example prompts. Improve it by adding conversation starters for common tasks.
                          </span>
                        </div>
                      )}
                    </div>
                    <button type="button" className="add-example-btn" onClick={handleAddExample}>
                      <span className="add-example-icon">
                        <img src={`${BASE}/icons/button-34.svg`} alt="Add" />
                      </span>
                      <span className="add-example-text">Add Example</span>
                    </button>
                  </div>
                  <div className="prompt-examples-list">
                    {promptExamples.map((example, idx) => (
                      <div key={idx} className="prompt-example-item">
                        <input
                          type="text"
                          className="prompt-example-input"
                          placeholder={`Example ${idx + 1}: "What are the latest tech trends?"`}
                          value={example}
                          onChange={e => handleExampleChange(idx, e.target.value)}
                        />
                        <button type="button" className="prompt-example-btn">
                          <img src={`${BASE}/icons/visible.svg`} alt="Toggle visibility" />
                        </button>
                        <button
                          type="button"
                          className="prompt-example-btn"
                          onClick={() => handleRemoveExample(idx)}
                        >
                          <img src={`${BASE}/icons/trash-01.svg`} alt="Delete" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="wizard-footer">
          <button
            type="button"
            className="wizard-btn wizard-btn-secondary"
            onClick={() => navigate('/agents/create/instructions')}
          >
            Previous
          </button>
          <button
            type="button"
            className="wizard-btn wizard-btn-primary"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Next'}
          </button>
        </div>
      </div>
    </Layout>
  );
}