import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAgentCreationWizard } from '../contexts/AgentCreationWizardContext';
import { BASE, update_agent, generate_agent_instructions, improve_agent_instructions } from '../api-client';
import type { InstructionTemplate } from '../types';
import { INSTRUCTION_TEMPLATE_OPTIONS } from '../types';

const TEMPLATE_LABELS: Record<InstructionTemplate, string> = {
  'News Digest': 'News Digest',
  'Data Analyst': 'Data Analyst',
  'Support Agent': 'Support Agent',
  'Researcher': 'Researcher',
  'Custom': 'Custom',
};

export default function AgentCreateInstructionsPage() {
  const navigate = useNavigate();
  const { state, setState } = useAgentCreationWizard();
  const [instructions, setInstructions] = useState<string>(state.instructions?.content || '');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(state.instructions?.template || null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (state.instructions) {
      setInstructions(state.instructions.content);
      setSelectedTemplate(state.instructions.template);
    }
  }, [state.instructions]);

  const handleTemplateSelect = async (template: InstructionTemplate) => {
    setSelectedTemplate(template);
    if (template === 'Custom') {
      setInstructions('');
      return;
    }
    setIsGenerating(true);
    setErrors({});
    try {
      const response = await generate_agent_instructions({
        template,
        agent_name: state.identity?.name,
        agent_description: state.identity?.description,
      });
      setInstructions(response.instructions);
    } catch (e) {
      setErrors({ generate: (e as Error).message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!selectedTemplate || selectedTemplate === 'Custom') return;
    setIsGenerating(true);
    setErrors({});
    try {
      const response = await generate_agent_instructions({
        template: selectedTemplate as InstructionTemplate,
        agent_name: state.identity?.name,
        agent_description: state.identity?.description,
      });
      setInstructions(response.instructions);
    } catch (e) {
      setErrors({ generate: (e as Error).message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImprove = async () => {
    if (!instructions.trim()) return;
    setIsGenerating(true);
    setErrors({});
    try {
      const response = await improve_agent_instructions({
        current_instructions: instructions,
      });
      setInstructions(response.instructions);
    } catch (e) {
      setErrors({ improve: (e as Error).message });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInstructionsChange = (value: string) => {
    setInstructions(value);
    if (errors.instructions) {
      setErrors((prev) => ({ ...prev, instructions: '' }));
    }
  };

  const handlePrevious = () => {
    setState((prev) => ({
      ...prev,
      instructions: { template: selectedTemplate, content: instructions },
    }));
    navigate('/agents/create');
  };

  const handleNext = async () => {
    if (!instructions.trim()) {
      setErrors({ instructions: 'Instructions are required' });
      return;
    }
    setIsSubmitting(true);
    setErrors({});
    try {
      if (state.agentId) {
        await update_agent(state.agentId, {
          instructions,
          instruction_template: selectedTemplate as InstructionTemplate | undefined,
          current_step: 3,
        });
      }
      setState((prev) => ({
        ...prev,
        instructions: { template: selectedTemplate, content: instructions },
        currentStep: 3,
      }));
      navigate('/agents/create/intelligence');
    } catch (e) {
      setErrors({ submit: (e as Error).message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const completionPercent = Math.round((state.currentStep / 6) * 100);

  return (
    <Layout>
      <div className="instructions-page">
        <div className="instructions-container">
          <div className="instructions-sidebar">
            <div className="sidebar-card">
              <h3 className="sidebar-title">Create Agent</h3>
              <div className="progress-section">
                <div className="progress-bar-container">
                  <div className="progress-bar" style={{ width: `${completionPercent}%` }} />
                </div>
                <span className="progress-text">{completionPercent}% completed</span>
              </div>
              <div className="steps-list">
                <div className="step-item completed">
                  <div className="step-indicator completed">
                    <img src={`${BASE}/icons/check.svg`} alt="check" style={{ width: 10, height: 10 }} />
                  </div>
                  <span className="step-label active">Identity</span>
                </div>
                <div className="step-item active">
                  <div className="step-indicator active" />
                  <span className="step-label active">Instructions</span>
                </div>
                <div className="step-item">
                  <div className="step-indicator" />
                  <span className="step-label">Intelligence</span>
                </div>
                <div className="step-item">
                  <div className="step-indicator" />
                  <span className="step-label">Knowledge</span>
                </div>
                <div className="step-item">
                  <div className="step-indicator" />
                  <span className="step-label">Test & Preview</span>
                </div>
                <div className="step-item">
                  <div className="step-indicator" />
                  <span className="step-label">Publish</span>
                </div>
              </div>
            </div>
          </div>
          <div className="instructions-main">
            <div className="wizard-header">
              <h1 className="wizard-title">Define Agent Instructions</h1>
              <p className="wizard-subtitle">Tell your agent how to behave and what to prioritize</p>
            </div>
            <div className="template-selector">
              <label className="template-label">Quick Templates</label>
              <div className="template-buttons">
                {INSTRUCTION_TEMPLATE_OPTIONS.map((template) => (
                  <button
                    key={template}
                    type="button"
                    className={`template-button ${selectedTemplate === template ? 'selected' : ''}`}
                    onClick={() => handleTemplateSelect(template)}
                    disabled={isGenerating}
                  >
                    <div className="template-icon-placeholder" />
                    <span>{TEMPLATE_LABELS[template]}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="instructions-editor">
              <div className="editor-header">
                <div className="editor-label-row">
                  <span className="editor-label">Agent Instructions*</span>
                  <img src={`${BASE}/icons/info-circle.svg`} alt="info" style={{ width: 15, height: 15 }} />
                </div>
                <div className="ai-buttons">
                  <button
                    type="button"
                    className="ai-button"
                    onClick={handleGenerateAI}
                    disabled={isGenerating || !selectedTemplate || selectedTemplate === 'Custom'}
                  >
                    <img src={`${BASE}/icons/button-26.svg`} alt="generate" style={{ width: 16, height: 16 }} />
                    <span>{isGenerating ? 'Generating...' : 'Generate with AI'}</span>
                  </button>
                  <div className="ai-divider" />
                  <button
                    type="button"
                    className="ai-button"
                    onClick={handleImprove}
                    disabled={isGenerating || !instructions.trim()}
                  >
                    <img src={`${BASE}/icons/button-27.svg`} alt="improve" style={{ width: 16, height: 16 }} />
                    <span>{isGenerating ? 'Improving...' : 'Improve'}</span>
                  </button>
                </div>
              </div>
              <div className="editor-divider" />
              <textarea
                className="instructions-textarea"
                value={instructions}
                onChange={(e) => handleInstructionsChange(e.target.value)}
                placeholder={`Your responsibilities include:\n[insert example task 1] \n[insert example task 2] \n[insert example task 3] \nYou may use [insert tools or resources] to perform tasks, provide answers, or guide users.\nRules\nUse Markdown formatting for clarity (e.g., bullet points, headings, code blocks).\nAlways [insert required behavior, e.g., verify facts before answering].\nNever [insert prohibited behavior, e.g., guess when uncertain].\nRespond in a tone that is [insert tone, e.g., professional, friendly, technical].\nIf you're unsure or need more information, say so clearly.\nOnly take actions when [insert condition, e.g., all required data is available].\nMaintain [insert standards, e.g., data privacy, compliance guidelines, internal policies] at all times.`}
                disabled={isGenerating}
              />
              {errors.instructions && <span className="error-text">{errors.instructions}</span>}
              {errors.generate && <span className="error-text">{errors.generate}</span>}
              {errors.improve && <span className="error-text">{errors.improve}</span>}
              {errors.submit && <span className="error-text">{errors.submit}</span>}
            </div>
          </div>
        </div>
        <div className="wizard-footer">
          <button type="button" className="btn-previous" onClick={handlePrevious} disabled={isSubmitting}>
            Previous
          </button>
          <button type="button" className="btn-next" onClick={handleNext} disabled={isSubmitting || isGenerating}>
            {isSubmitting ? 'Saving...' : 'Next'}
          </button>
        </div>
      </div>
      <style>{`
        .instructions-page {
          display: flex;
          flex-direction: column;
          min-height: calc(100vh - 72px);
          padding: var(--space-6);
          padding-top: 72px;
          background: linear-gradient(155deg, #FFFFFF 0%, #F6F9F8 100%);
        }
        .instructions-container {
          display: flex;
          gap: var(--space-6);
          flex: 1;
        }
        .instructions-sidebar {
          width: 197px;
          min-width: 197px;
        }
        .sidebar-card {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: var(--space-4);
        }
        .sidebar-title {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-3);
        }
        .progress-section {
          margin-bottom: var(--space-4);
        }
        .progress-bar-container {
          height: 6px;
          background: rgba(223, 231, 232, 0.6);
          border-radius: 888px;
          margin-bottom: var(--space-2);
          overflow: hidden;
        }
        .progress-bar {
          height: 100%;
          background: linear-gradient(153deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border-radius: 888px;
          transition: width 0.3s ease;
        }
        .progress-text {
          font-size: var(--font-size-xs);
          color: var(--color-primary);
          letter-spacing: -0.1px;
        }
        .steps-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
        }
        .step-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .step-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .step-indicator.completed {
          background: var(--color-teal-start);
          border-color: var(--color-teal-start);
        }
        .step-indicator.active {
          border: 2px solid var(--color-teal-start);
          background: transparent;
        }
        .step-label {
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 150%;
          letter-spacing: -0.14px;
        }
        .step-label.active {
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
        }
        .instructions-main {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
        }
        .wizard-header {
          margin-bottom: var(--space-2);
        }
        .wizard-title {
          font-size: var(--font-size-2xl);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          margin-bottom: var(--space-1);
        }
        .wizard-subtitle {
          font-size: var(--font-size-md);
          color: var(--color-primary);
        }
        .template-selector {
          display: flex;
          flex-direction: column;
          gap: var(--space-2);
        }
        .template-label {
          font-size: var(--font-size-sm);
          color: var(--color-primary);
          letter-spacing: -0.12px;
        }
        .template-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-3);
        }
        .template-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-2);
          padding: 9px 25px 8px 25px;
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          color: var(--color-primary);
          cursor: pointer;
          transition: all 0.2s ease;
          line-height: 23px;
          letter-spacing: -0.28px;
        }
        .template-button:hover {
          border-color: var(--color-teal-start);
        }
        .template-button.selected {
          border-color: var(--color-teal-start);
          background: rgba(70, 175, 184, 0.05);
        }
        .template-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .template-icon-placeholder {
          width: 20px;
          height: 20px;
          background: var(--color-border);
          border-radius: 4px;
        }
        .instructions-editor {
          background: #FFFFFF;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 15px;
        }
        .editor-label-row {
          display: flex;
          align-items: center;
          gap: var(--space-1);
        }
        .editor-label {
          font-size: var(--font-size-md);
          color: var(--color-primary);
          letter-spacing: -0.14px;
        }
        .ai-buttons {
          display: flex;
          align-items: center;
          gap: var(--space-2);
        }
        .ai-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 4px 0;
          background: transparent;
          border: none;
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-primary);
          cursor: pointer;
          line-height: 20px;
          letter-spacing: -0.15px;
        }
        .ai-button:hover:not(:disabled) {
          color: var(--color-accent);
        }
        .ai-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .ai-divider {
          width: 1px;
          height: 24px;
          background: var(--color-border);
          margin: 0 var(--space-2);
        }
        .editor-divider {
          height: 1px;
          background: var(--color-border);
        }
        .instructions-textarea {
          flex: 1;
          min-height: 400px;
          padding: var(--space-4);
          border: none;
          resize: none;
          font-family: var(--font-family);
          font-size: var(--font-size-md);
          color: var(--color-accent);
          line-height: 23px;
          letter-spacing: -0.28px;
          outline: none;
        }
        .instructions-textarea::placeholder {
          color: rgba(116, 119, 122, 0.5);
        }
        .instructions-textarea:disabled {
          background: #FAFAFA;
        }
        .error-text {
          color: #DC2626;
          font-size: var(--font-size-sm);
          padding: var(--space-2) var(--space-4);
        }
        .wizard-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-4) 0;
          margin-top: auto;
          background: #FFFEFE;
          border-radius: var(--radius-sm);
          box-shadow: 0px -2px 17px 0px rgba(55, 99, 103, 0.08);
          padding: var(--space-4) var(--space-6);
          margin: var(--space-4) 0;
        }
        .btn-previous {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: #FFFFFF;
          border: 1px solid var(--color-teal-start);
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: var(--color-accent);
          cursor: pointer;
          min-width: 96px;
        }
        .btn-previous:hover:not(:disabled) {
          background: rgba(70, 175, 184, 0.05);
        }
        .btn-previous:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .btn-next {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          background: var(--color-teal-start);
          border: none;
          border-radius: var(--radius-sm);
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-medium);
          color: #FFFFFF;
          cursor: pointer;
          min-width: 120px;
        }
        .btn-next:hover:not(:disabled) {
          background: #3A9DA5;
        }
        .btn-next:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        @media (max-width: 768px) {
          .instructions-container {
            flex-direction: column;
          }
          .instructions-sidebar {
            width: 100%;
            min-width: unset;
          }
          .template-buttons {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </Layout>
  );
}