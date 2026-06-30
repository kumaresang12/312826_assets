import { useState, useEffect } from 'react';
import { useAgentCreation } from '../../contexts/AgentCreationContext';
import { update_agent, list_ai_models, BASE } from '../../api-client';
import type { AIModelResponse } from '../../types';
interface Step3Props {
  onToast: (msg: string) => void;
}
export default function Step3Intelligence({ onToast }: Step3Props) {
  const { formData, updateFormData, nextStep, prevStep } = useAgentCreation();
  const [models, setModels] = useState<AIModelResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  useEffect(() => {
    const loadModels = async () => {
      try {
        const data = await list_ai_models();
        setModels(data);
        if (!formData.intelligenceModel && data.length > 0) {
          const recommended = data.find((m) => m.is_recommended) || data[0];
          updateFormData({ intelligenceModel: recommended.id, modelName: recommended.name });
        }
      } catch (e) {
        onToast((e as Error).message);
      }
    };
    loadModels();
  }, [onToast, formData.intelligenceModel, updateFormData]);
  const handleModelSelect = (model: AIModelResponse) => {
    updateFormData({ intelligenceModel: model.id, modelName: model.name });
    setShowModelDropdown(false);
  };
  const handleExampleChange = (index: number, value: string) => {
    const newExamples = [...formData.promptExamples];
    newExamples[index] = value;
    updateFormData({ promptExamples: newExamples });
  };
  const handleAddExample = () => {
    updateFormData({ promptExamples: [...formData.promptExamples, ''] });
  };
  const handleRemoveExample = (index: number) => {
    const newExamples = formData.promptExamples.filter((_, i) => i !== index);
    updateFormData({ promptExamples: newExamples });
  };
  const handleNext = async () => {
    if (!formData.intelligenceModel) {
      onToast('Please select a model');
      return;
    }
    if (!formData.agentId) {
      onToast('Agent not created. Please go back to step 1.');
      return;
    }
    setLoading(true);
    try {
      await update_agent(formData.agentId, {
        model_id: formData.intelligenceModel,
        prompt_examples: formData.promptExamples.filter((e) => e.trim()),
        current_step: 4,
      });
      nextStep();
    } catch (e) {
      onToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const selectedModel = models.find((m) => m.id === formData.intelligenceModel);
  return (
    <>
      <div className="wizard-header">
        <h1 className="wizard-title">Choose your model</h1>
        <p className="wizard-subtitle">
          Select the AI model that powers this agent, and provide example prompts to guide
        </p>
      </div>
      <div className="wizard-form">
        <div className="form-group">
          <label className="form-label">Model Selection</label>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--spacing-sm)' }}>
            Select the model the agent will use
          </p>
          <div style={{ position: 'relative' }}>
            <div className="model-selector" onClick={() => setShowModelDropdown(!showModelDropdown)}>
              <span className="model-selector-text">
                {selectedModel ? selectedModel.name : 'Select a model...'}
              </span>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="arrow-icon">
                <path d="M4 7L9 12L14 7" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            {showModelDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'var(--color-primary)',
                  border: '1px solid var(--color-border-light)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-card)',
                  zIndex: 100,
                  maxHeight: 200,
                  overflowY: 'auto',
                }}
              >
                {models.map((model) => (
                  <div
                    key={model.id}
                    style={{
                      padding: 'var(--spacing-md)',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--color-border-light)',
                      background: model.id === formData.intelligenceModel ? 'var(--color-bg-light)' : 'transparent',
                    }}
                    onClick={() => handleModelSelect(model)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                      <span style={{ fontWeight: 500 }}>{model.name}</span>
                      {model.is_recommended && (
                        <span
                          style={{
                            fontSize: 'var(--font-size-xs)',
                            padding: '2px 6px',
                            background: 'rgba(70,175,184,0.1)',
                            color: 'var(--color-teal)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          Recommended
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginTop: 4 }}>
                      {model.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="form-group" style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-sm)' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              Prompt Examples
              <img
                src={`${BASE}/icons/info-circle.svg`}
                alt="Info"
                className="info-icon"
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
              />
            </label>
            <button className="btn btn-outline btn-icon" onClick={handleAddExample}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add Example
            </button>
          </div>
          {showTooltip && (
            <div className="tooltip" style={{ top: 0, left: 140 }}>
              Test your agent with example prompts. Improve it by adding conversation starters
            </div>
          )}
          <div className="prompt-examples">
            {formData.promptExamples.map((example, index) => (
              <div key={index} className="prompt-example">
                <input
                  type="text"
                  className="prompt-example-input"
                  placeholder={`Example ${index + 1}: "What are the latest tech trends?"`}
                  value={example}
                  onChange={(e) => handleExampleChange(index, e.target.value)}
                />
                <button className="prompt-example-btn">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M2 8C2 8 5 3 8 3C11 3 14 8 14 8C14 8 11 13 8 13C5 13 2 8 2 8Z" stroke="#74777A" strokeWidth="1.5" />
                    <circle cx="8" cy="8" r="2" stroke="#74777A" strokeWidth="1.5" />
                  </svg>
                </button>
                <button className="prompt-example-btn" onClick={() => handleRemoveExample(index)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 4H13M6 4V3C6 2.5 6.5 2 7 2H9C9.5 2 10 2.5 10 3V4M12 4V13C12 13.5 11.5 14 11 14H5C4.5 14 4 13.5 4 13V4" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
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