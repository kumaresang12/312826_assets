import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, update_agent, generate_agent_instructions } from '../api-client';
import { useAgentCreationWizard, AgentCreationWizardState } from '../contexts/AgentCreationWizardContext';
import type { InstructionTemplate } from '../types';

const WIZARD_STEPS = [
  { label: 'Identity', completed: true },
  { label: 'Instructions', active: true },
  { label: 'Intelligence', inactive: true },
  { label: 'Knowledge', inactive: true },
  { label: 'Test & Preview', inactive: true },
  { label: 'Publish', inactive: true }
];

const QUICK_TEMPLATES: { id: InstructionTemplate; label: string }[] = [
  { id: 'News Digest', label: 'News Digest' },
  { id: 'Data Analyst', label: 'Data Analyst' },
  { id: 'Support Agent', label: 'Support Agent' },
  { id: 'Researcher', label: 'Researcher' },
  { id: 'Custom', label: 'Custom' }
];

const DEFAULT_INSTRUCTIONS = `Your responsibilities include:
[insert example task 1] 
[insert example task 2] 
[insert example task 3] 
You may use [insert tools or resources] to perform tasks, provide answers, or guide users.
Rules
Use Markdown formatting for clarity (e.g., bullet points, headings, code blocks).
Always [insert required behavior, e.g., verify facts before answering].
Never [insert prohibited behavior, e.g., guess when uncertain].
Respond in a tone that is [insert tone, e.g., professional, friendly, technical].
If you're unsure or need more information, say so clearly.
Only take actions when [insert condition, e.g., all required data is available].
Maintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`;

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { state: wizardState, setState: setWizardState } = useAgentCreationWizard();
  const [instructions, setInstructions] = useState<string>(wizardState.instructions?.content || DEFAULT_INSTRUCTIONS);
  const [instructionTemplate, setInstructionTemplate] = useState<InstructionTemplate>(
    (wizardState.instructions?.template as InstructionTemplate) || 'Custom'
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState<boolean>(false);

  const handleTemplateSelect = (template: InstructionTemplate) => {
    setInstructionTemplate(template);
  };

  const handleInstructionsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInstructions(e.target.value);
  };

  const handleGenerateInstructions = async () => {
    if (!wizardState.agentId) {
      setError('Agent not created yet. Please go back to step 1.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      const response = await generate_agent_instructions(wizardState.agentId, {
        template: instructionTemplate,
        current_instructions: null,
        action: 'generate'
      });
      setInstructions(response.instructions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImproveInstructions = async () => {
    if (!wizardState.agentId) {
      setError('Agent not created yet. Please go back to step 1.');
      return;
    }
    if (!instructions.trim()) {
      setError('Please enter some instructions to improve.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      const response = await generate_agent_instructions(wizardState.agentId, {
        template: instructionTemplate,
        current_instructions: instructions,
        action: 'improve'
      });
      setInstructions(response.instructions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNext = async () => {
    if (!wizardState.agentId) {
      setError('Agent not created yet. Please go back to step 1.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await update_agent(wizardState.agentId, {
        instructions: instructions.trim(),
        instruction_template: instructionTemplate
      });
      setWizardState((prev: AgentCreationWizardState) => ({
        ...prev,
        instructions: { template: instructionTemplate, content: instructions.trim() },
        currentStep: 3
      }));
      navigate('/agents/create/intelligence');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrevious = () => {
    navigate('/agents/create');
  };

  const handleClose = () => {
    if (window.confirm('Discard changes?')) {
      navigate('/');
    }
  };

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
            width: 10%;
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
          .template-selector {
            margin-bottom: var(--space-4);
          }
          .template-selector-label {
            font-size: var(--font-size-sm);
            color: #74777A;
            letter-spacing: -0.12px;
            margin-bottom: var(--space-2);
            display: block;
          }
          .template-buttons {
            display: flex;
            gap: var(--space-3);
            flex-wrap: wrap;
          }
          .template-button {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: var(--space-2);
            padding: 9px 25px;
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #74777A;
            cursor: pointer;
            transition: border-color 0.2s ease, background-color 0.2s ease;
            line-height: 23px;
            letter-spacing: -0.28px;
          }
          .template-button:hover {
            border-color: #46AFB8;
          }
          .template-button.selected {
            border-color: #46AFB8;
            background: #F5F8F8;
          }
          .template-button img {
            width: 20px;
            height: 20px;
            object-fit: contain;
          }
          .instructions-editor {
            background: #FFFFFF;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-sm);
            position: relative;
          }
          .instructions-editor-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 15px;
            border-bottom: 1px solid var(--color-border);
          }
          .instructions-label-wrapper {
            display: flex;
            align-items: center;
            gap: var(--space-1);
            position: relative;
          }
          .instructions-label {
            font-size: var(--font-size-md);
            color: #74777A;
            letter-spacing: -0.14px;
          }
          .instructions-info-icon {
            width: 15px;
            height: 15px;
            cursor: pointer;
          }
          .instructions-tooltip {
            position: absolute;
            top: 100%;
            left: 104px;
            margin-top: var(--space-1);
            padding: 9px 11px;
            background: #FFFFFF;
            border: 1px solid #74777A;
            border-radius: 4px;
            box-shadow: 0 4px 10px 0 rgba(0, 0, 0, 0.09);
            z-index: 10;
            width: 173px;
          }
          .instructions-tooltip-text {
            font-size: 11px;
            font-family: var(--font-family-graphik);
            color: #74777A;
            line-height: 16px;
            letter-spacing: -0.22px;
          }
          .ai-actions {
            display: flex;
            align-items: center;
            gap: var(--space-2);
          }
          .ai-action-btn {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: 4px 0;
            background: transparent;
            border: none;
            font-size: var(--font-size-md);
            font-weight: var(--font-weight-medium);
            font-family: var(--font-family-primary);
            color: #74777A;
            cursor: pointer;
            line-height: 20px;
            letter-spacing: -0.15px;
          }
          .ai-action-btn:hover {
            color: #1D163D;
          }
          .ai-action-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }
          .ai-action-btn img {
            width: 16px;
            height: 16px;
          }
          .ai-actions-divider {
            width: 1px;
            height: 24px;
            background: var(--color-border);
            margin: 0 var(--space-2);
          }
          .instructions-textarea {
            width: 100%;
            min-height: 520px;
            padding: 15px;
            border: none;
            font-size: var(--font-size-md);
            font-family: var(--font-family-primary);
            color: #74777A;
            line-height: 23px;
            letter-spacing: -0.28px;
            resize: none;
            outline: none;
          }
          .instructions-textarea::placeholder {
            color: rgba(116, 119, 122, 0.5);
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
        `}</style>
        <div className="wizard-sidebar">
          <div className="wizard-sidebar-header">
            <span className="wizard-sidebar-title">Create Agent</span>
            <div className="wizard-progress-bar">
              <div className="wizard-progress-fill"></div>
            </div>
            <span className="wizard-progress-text">10% completed</span>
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
                <h1 className="wizard-header-title">Define Agent Instructions</h1>
                <p className="wizard-header-subtitle">Tell your agent how to behave and what to prioritize</p>
              </div>
              {error && (
                <div className="error-banner" role="alert">{error}</div>
              )}
              <div className="template-selector">
                <span className="template-selector-label">Quick Templates</span>
                <div className="template-buttons">
                  {QUICK_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      className={`template-button ${instructionTemplate === template.id ? 'selected' : ''}`}
                      onClick={() => handleTemplateSelect(template.id)}
                    >
                      <img src={`${BASE}/icons/grid-01.svg`} alt="" />
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="instructions-editor">
                <div className="instructions-editor-header">
                  <div className="instructions-label-wrapper">
                    <span className="instructions-label">Agent Instructions*</span>
                    <img
                      src={`${BASE}/icons/info-circle.svg`}
                      alt="Info"
                      className="instructions-info-icon"
                      onMouseEnter={() => setShowTooltip(true)}
                      onMouseLeave={() => setShowTooltip(false)}
                    />
                    {showTooltip && (
                      <div className="instructions-tooltip">
                        <span className="instructions-tooltip-text">Direct the behavior of the agent, including its tasks and how it completes them.</span>
                      </div>
                    )}
                  </div>
                  <div className="ai-actions">
                    <button
                      type="button"
                      className="ai-action-btn"
                      onClick={handleGenerateInstructions}
                      disabled={isGenerating}
                    >
                      <img src={`${BASE}/icons/button-26.svg`} alt="" />
                      {isGenerating ? 'Generating...' : 'Generate with AI'}
                    </button>
                    <div className="ai-actions-divider"></div>
                    <button
                      type="button"
                      className="ai-action-btn"
                      onClick={handleImproveInstructions}
                      disabled={isGenerating}
                    >
                      <img src={`${BASE}/icons/button-27.svg`} alt="" />
                      Improve
                    </button>
                  </div>
                </div>
                <textarea
                  className="instructions-textarea"
                  value={instructions}
                  onChange={handleInstructionsChange}
                  placeholder="Enter your agent instructions..."
                />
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