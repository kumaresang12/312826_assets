import { useState, useEffect } from 'react';
import { useAgentCreation } from '../../contexts/AgentCreationContext';
import {
  update_agent,
  list_instruction_templates,
  generate_agent_instructions,
  improve_agent_instructions,
  BASE,
} from '../../api-client';
import type { InstructionTemplateResponse } from '../../types';
interface Step2Props {
  onToast: (msg: string) => void;
}
const TEMPLATE_DISPLAY_NAMES: Record<string, string> = {
  news_digest: 'News Digest',
  data_analyst: 'Data Analyst',
  support_agent: 'Support Agent',
  researcher: 'Researcher',
  custom: 'Custom',
};
export default function Step2Instructions({ onToast }: Step2Props) {
  const { formData, updateFormData, nextStep, prevStep } = useAgentCreation();
  const [templates, setTemplates] = useState<InstructionTemplateResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [improving, setImproving] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const data = await list_instruction_templates();
        setTemplates(data);
      } catch (e) {
        onToast((e as Error).message);
      }
    };
    loadTemplates();
  }, [onToast]);
  const handleTemplateSelect = async (templateId: string) => {
    updateFormData({ selectedTemplate: templateId });
    const template = templates.find((t) => t.id === templateId);
    if (template && template.category !== 'custom') {
      setGenerating(true);
      try {
        const result = await generate_agent_instructions({
          template_id: templateId,
          agent_name: formData.agentName,
          agent_description: formData.agentDescription,
        });
        updateFormData({ instructions: result.instructions });
      } catch (e) {
        onToast((e as Error).message);
      } finally {
        setGenerating(false);
      }
    }
  };
  const handleGenerate = async () => {
    if (!formData.selectedTemplate) {
      onToast('Please select a template first');
      return;
    }
    setGenerating(true);
    try {
      const result = await generate_agent_instructions({
        template_id: formData.selectedTemplate,
        agent_name: formData.agentName,
        agent_description: formData.agentDescription,
      });
      updateFormData({ instructions: result.instructions });
      onToast('Instructions generated successfully');
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setGenerating(false);
    }
  };
  const handleImprove = async () => {
    if (!formData.instructions.trim()) {
      onToast('Please enter instructions first');
      return;
    }
    setImproving(true);
    try {
      const result = await improve_agent_instructions({
        instructions: formData.instructions,
      });
      updateFormData({ instructions: result.instructions });
      onToast('Instructions improved successfully');
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setImproving(false);
    }
  };
  const handleNext = async () => {
    if (!formData.instructions.trim()) {
      onToast('Instructions are required');
      return;
    }
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    setLoading(true);
    try {
      await update_agent(formData.agentId, {
        instructions: formData.instructions,
        instruction_template_id: formData.selectedTemplate,
        current_step: 3,
      });
      nextStep();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Define Agent Instructions</h1>
        <p className="wizard-subtitle">Tell your agent how to behave and what to prioritize</p>
      </div>
      <div className="wizard-form">
        <div className="form-group">
          <label className="form-label">Quick Templates</label>
          <div className="template-grid">
            {templates.map((template) => (
              <div
                key={template.id}
                className={`template-chip ${formData.selectedTemplate === template.id ? 'selected' : ''}`}
                onClick={() => handleTemplateSelect(template.id)}
              >
                {TEMPLATE_DISPLAY_NAMES[template.category] || template.name}
              </div>
            ))}
          </div>
        </div>
        <div className="form-group" style={{ position: 'relative' }}>
          <label className="form-label">
            Agent Instructions*
            <img
              src={`${BASE}/icons/info-circle.svg`}
              alt="Info"
              className="info-icon"
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
            />
          </label>
          {showTooltip && (
            <div className="tooltip" style={{ top: 20, left: 140 }}>
              Direct the behavior of the agent, including its tasks and how it completes them.
            </div>
          )}
          <textarea
            className="form-textarea"
            style={{ minHeight: 180 }}
            placeholder="Your responsibilities include:
[insert example task 1] 
[insert example task 2"
            value={formData.instructions}
            onChange={(e) => updateFormData({ instructions: e.target.value })}
          />
          <div className="instructions-actions">
            <button
              className="btn btn-outline btn-icon"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <span className="loading-spinner" />
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 1V4M8 12V15M1 8H4M12 8H15M3 3L5 5M11 11L13 13M3 13L5 11M11 5L13 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Generate with AI
                </>
              )}
            </button>
            <button
              className="btn btn-outline btn-icon"
              onClick={handleImprove}
              disabled={improving}
            >
              {improving ? (
                <span className="loading-spinner" />
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M2 14L5 11M11 5L14 2M11 5L8 8M5 11L8 8M8 8L11 11M8 8L5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Improve
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      <div className="wizard-footer">
        <button className="btn btn-secondary" onClick={prevStep}>
          Previous
        </button>
        <button className="btn btn-primary" onClick={handleNext} disabled={loading}>
          {loading ? <span className="loading-spinner" /> : 'Next'}
        </button>
      </div>
    </>
  );
}